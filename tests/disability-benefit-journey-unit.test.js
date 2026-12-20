import { describe, it, expect, beforeEach } from 'vitest';
import {
  DISABILITY_JOURNEY_SCHEMA_VERSION,
  SOURCE_TYPES,
  VERIFICATION_STATUSES,
  evaluateSourceProvenance,
  findSensitivePersonalData,
  validateScenarioPack,
  validateStateRuleConfig,
} from '../src/data/disabilityJourneySchema.js';
import { DISABILITY_BENEFIT_SCENARIO_PACK } from '../src/data/disabilityJourneyScenarios.js';
import {
  advanceToNextLevel,
  applyDecision,
  changeSessionStateRule,
  computeLevelMaxScore,
  computePackMaxScore,
  createSimulationSession,
  getDataVersionStatus,
  getSessionSummary,
  getStateProvenanceBreakdown,
  restartCurrentLevel,
  revealHint,
} from '../src/services/disabilityJourneyEngine.js';
import {
  DISABILITY_JOURNEY_CONSENT_KEY,
  DISABILITY_JOURNEY_PROGRESS_KEY,
  deleteAllSimulatorData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  saveProgressWithConsent,
} from '../src/services/disabilityJourneyStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('Disability Benefit Journey Simulator — Unit Tests (#3554)', () => {
  describe('Schema validation & synthetic/PII guardrails', () => {
    it('validates the default synthetic scenario pack without errors', () => {
      const result = validateScenarioPack(DISABILITY_BENEFIT_SCENARIO_PACK);
      expect(result.valid).toBe(true);
      expect(result.errors).toEqual([]);
    });

    it('rejects unsupported schema versions and non-synthetic default packs', () => {
      const brokenPack = {
        ...DISABILITY_BENEFIT_SCENARIO_PACK,
        schemaVersion: '9.9.9',
        isSynthetic: false,
      };
      const result = validateScenarioPack(brokenPack);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.field === 'schemaVersion')).toBe(true);
      expect(result.errors.some((e) => e.field === 'isSynthetic')).toBe(true);
    });

    it('rejects sensitive personal data keys and Aadhaar/IFSC/OTP values', () => {
      const findings = findSensitivePersonalData({
        aadhaarNumber: '1234 5678 9012',
        bankAccount: '0011223344',
        note: 'IFSC SBIN0001234 and OTP: 482910',
      });
      expect(findings.length).toBeGreaterThanOrEqual(3);

      const unsafePack = structuredClone(DISABILITY_BENEFIT_SCENARIO_PACK);
      unsafePack.levels[0].nodes[0].prompt.standard =
        'Enter Aadhaar 1234 5678 9012 to proceed';
      const validation = validateScenarioPack(unsafePack);
      expect(validation.valid).toBe(false);
    });

    it('requires unavailableReason when state rule availability is unavailable', () => {
      const invalidState = validateStateRuleConfig({
        stateCode: 'IN-XX',
        stateName: 'Test State',
        availability: 'unavailable',
      });
      expect(invalidState.valid).toBe(false);
      expect(invalidState.errors.some((e) => e.field === 'unavailableReason')).toBe(true);
    });
  });

  describe('Data versioning & provenance separation', () => {
    it('separates verified requirements from user-reported experiences and flags stale/unverified sources', () => {
      const breakdown = getStateProvenanceBreakdown(
        DISABILITY_BENEFIT_SCENARIO_PACK,
        'IN-DL',
        '2026-12-19'
      );
      expect(breakdown.available).toBe(true);
      expect(breakdown.verifiedSources.length).toBeGreaterThan(0);
      expect(breakdown.userReportedSources.length).toBeGreaterThan(0);
      expect(
        breakdown.verifiedSources.every(
          (s) => s.sourceType === SOURCE_TYPES.VERIFIED_REQUIREMENT && s.provenance.isVerified
        )
      ).toBe(true);
      expect(
        breakdown.userReportedSources.every(
          (s) => s.sourceType === SOURCE_TYPES.USER_REPORTED_EXPERIENCE && s.provenance.isUnverified
        )
      ).toBe(true);

      // community-camp-counter-note was reviewed 2025-05-01 (>180 days before 2026-12-19)
      const staleNote = breakdown.flaggedSources.find((s) => s.id === 'community-camp-counter-note');
      expect(staleNote).toBeDefined();
      expect(staleNote.provenance.isStale).toBe(true);
      expect(staleNote.provenance.isUnverified).toBe(true);
    });

    it('reports version status and staleness deterministically for any reference date', () => {
      const sourceEval = evaluateSourceProvenance(
        {
          id: 'sample-official',
          title: 'Official Rule',
          sourceType: SOURCE_TYPES.VERIFIED_REQUIREMENT,
          verificationStatus: VERIFICATION_STATUSES.VERIFIED,
          official: true,
          reviewedAt: '2026-01-01',
          staleAfterDays: 90,
        },
        '2026-06-01'
      );
      expect(sourceEval.isVerified).toBe(true);
      expect(sourceEval.isStale).toBe(true);
      expect(sourceEval.flags).toContain('STALE_SOURCE');

      const versionStatus = getDataVersionStatus({
        pack: DISABILITY_BENEFIT_SCENARIO_PACK,
        stateCode: 'IN-UP',
        referenceDate: '2026-12-19',
      });
      expect(versionStatus.schemaVersion).toBe(DISABILITY_JOURNEY_SCHEMA_VERSION);
      expect(versionStatus.valid).toBe(true);
      expect(versionStatus.stateAvailable).toBe(true);
    });
  });

  describe('Deterministic branching, hints, scoring & non-inference', () => {
    it('routes barrier choices into detour remediation nodes and optimal choices forward', () => {
      const s0 = createSimulationSession({
        pack: DISABILITY_BENEFIT_SCENARIO_PACK,
        stateCode: 'IN-DL',
        referenceDate: '2026-12-19',
      });
      expect(s0.currentNodeId).toBe('l1-prep-checklist');
      expect(s0.untimed).toBe(true);

      // Hit barrier -> detour node
      const sDetour = applyDecision({
        session: s0,
        pack: DISABILITY_BENEFIT_SCENARIO_PACK,
        optionId: 'pay-kiosk-fast-track',
        referenceDate: '2026-12-19',
      });
      expect(sDetour.currentNodeId).toBe('l1-remediation-detour');
      expect(sDetour.scoreEarned).toBe(5);
      expect(sDetour.barriersEncountered).toBe(1);
      expect(sDetour.decisions[0].reasoning.standard).toContain('Process barrier encountered');
      expect(sDetour.decisions[0].evidence.length).toBeGreaterThan(0);

      // Fix detour -> rejoin board roster checkpoint
      const sRejoined = applyDecision({
        session: sDetour,
        pack: DISABILITY_BENEFIT_SCENARIO_PACK,
        optionId: 'recover-at-facilitation-desk',
        referenceDate: '2026-12-19',
      });
      expect(sRejoined.currentNodeId).toBe('l1-board-roster');
      expect(sRejoined.scoreEarned).toBe(20);
      expect(sRejoined.barriersFixed).toBe(1);
    });

    it('tracks hints without penalizing scores and supports deterministic level restart', () => {
      let session = createSimulationSession({
        pack: DISABILITY_BENEFIT_SCENARIO_PACK,
        stateCode: 'IN-KA',
        referenceDate: '2026-12-19',
      });

      session = revealHint({ session, pack: DISABILITY_BENEFIT_SCENARIO_PACK });
      expect(session.hintsRevealed['level-1-certificate:l1-prep-checklist']).toBe(1);

      session = applyDecision({
        session,
        pack: DISABILITY_BENEFIT_SCENARIO_PACK,
        optionId: 'verify-official-portal-prep',
        referenceDate: '2026-12-19',
      });
      // Score is not penalized for using a hint in untimed practice mode
      expect(session.scoreEarned).toBe(25);

      const restarted = restartCurrentLevel({
        session,
        pack: DISABILITY_BENEFIT_SCENARIO_PACK,
        referenceDate: '2026-12-19',
      });
      expect(restarted.currentNodeId).toBe('l1-prep-checklist');
      expect(restarted.scoreEarned).toBe(0);
      expect(restarted.decisions).toEqual([]);
    });

    it('computes max scores deterministically and never infers eligibility, credibility, legal outcomes, or risk', () => {
      const level1Max = computeLevelMaxScore(
        DISABILITY_BENEFIT_SCENARIO_PACK.levels[0],
        DISABILITY_BENEFIT_SCENARIO_PACK
      );
      expect(level1Max).toBe(50);
      expect(computePackMaxScore(DISABILITY_BENEFIT_SCENARIO_PACK)).toBe(200);

      let session = createSimulationSession({
        pack: DISABILITY_BENEFIT_SCENARIO_PACK,
        stateCode: 'IN-UP',
        referenceDate: '2026-12-19',
      });
      session = changeSessionStateRule({
        session,
        pack: DISABILITY_BENEFIT_SCENARIO_PACK,
        stateCode: 'IN-DL',
      });
      expect(session.stateCode).toBe('IN-DL');

      const summary = getSessionSummary({
        session,
        pack: DISABILITY_BENEFIT_SCENARIO_PACK,
        referenceDate: '2026-12-19',
      });
      expect(summary.competitiveRanking).toBe(false);
      expect(summary.inferredEligibility).toBeNull();
      expect(summary.inferredCredibility).toBeNull();
      expect(summary.inferredLegalOutcome).toBeNull();
      expect(summary.inferredRisk).toBeNull();
      expect(summary.nonInferenceNotice).toContain('does NOT determine statutory disability eligibility');
    });

    it('completes all levels deterministically through advanceToNextLevel', () => {
      let session = createSimulationSession({
        pack: DISABILITY_BENEFIT_SCENARIO_PACK,
        stateCode: 'IN-DL',
        referenceDate: '2026-12-19',
      });

      const optimalPath = [
        ['verify-official-portal-prep', 'request-stamped-diary-ref'],
        ['request-ground-floor-accommodation', 'request-accessible-format-support'],
        ['structured-status-followup', 'verify-at-official-bank-branch'],
        ['request-reasoned-order-and-appeal-route', 'chronological-non-pii-appeal-checklist'],
      ];

      optimalPath.forEach((choices, idx) => {
        choices.forEach((optionId) => {
          session = applyDecision({
            session,
            pack: DISABILITY_BENEFIT_SCENARIO_PACK,
            optionId,
            referenceDate: '2026-12-19',
          });
        });
        const advanced = advanceToNextLevel({
          session,
          pack: DISABILITY_BENEFIT_SCENARIO_PACK,
        });
        session = advanced.session;
        if (idx < optimalPath.length - 1) {
          expect(advanced.advanced).toBe(true);
        } else {
          expect(advanced.completedAllLevels).toBe(true);
        }
      });

      expect(session.scoreEarned).toBe(200);
      expect(session.completedLevelIds).toHaveLength(4);
      expect(session.barriersFixed).toBe(8);
    });
  });

  describe('Consent-gated persistence & versioning', () => {
    let storage;
    beforeEach(() => {
      storage = createMemoryStorage();
    });

    it('never persists progress without explicit consent', () => {
      const session = createSimulationSession({
        pack: DISABILITY_BENEFIT_SCENARIO_PACK,
        referenceDate: '2026-12-19',
      });
      const saveAttempt = saveProgressWithConsent(session, storage);
      expect(saveAttempt.ok).toBe(false);
      expect(saveAttempt.reason).toBe('consent_required');
      expect(storage.getItem(DISABILITY_JOURNEY_PROGRESS_KEY)).toBeNull();
    });

    it('saves, resumes, detects data version changes, resets, and deletes on revoke', () => {
      expect(readStorageConsent(storage)).toBe(false);
      grantStorageConsent(storage);
      expect(readStorageConsent(storage)).toBe(true);

      const session = createSimulationSession({
        pack: DISABILITY_BENEFIT_SCENARIO_PACK,
        referenceDate: '2026-12-19',
      });
      expect(saveProgressWithConsent(session, storage).ok).toBe(true);

      const resumed = loadProgressIfConsented(
        DISABILITY_BENEFIT_SCENARIO_PACK.dataVersion,
        storage
      );
      expect(resumed.status).toBe('resumed');
      expect(resumed.session.packId).toBe(DISABILITY_BENEFIT_SCENARIO_PACK.id);

      const versionChanged = loadProgressIfConsented('2027.01.01-r2', storage);
      expect(versionChanged.status).toBe('version_migrated');

      // Reset progress keeps consent
      expect(resetProgressOnly(storage)).toBe(true);
      expect(readStorageConsent(storage)).toBe(true);
      expect(loadProgressIfConsented(null, storage).status).toBe('empty');

      // Delete all clears both consent and progress
      saveProgressWithConsent(session, storage);
      deleteAllSimulatorData(storage);
      expect(readStorageConsent(storage)).toBe(false);
      expect(storage.getItem(DISABILITY_JOURNEY_CONSENT_KEY)).toBeNull();
      expect(storage.getItem(DISABILITY_JOURNEY_PROGRESS_KEY)).toBeNull();
    });

    it('blocks storing any session containing sensitive personal data and rejects incompatible schemas', () => {
      grantStorageConsent(storage);
      const badSession = {
        schemaVersion: DISABILITY_JOURNEY_SCHEMA_VERSION,
        aadhaarNumber: '1234 5678 9012',
      };
      const blocked = saveProgressWithConsent(badSession, storage);
      expect(blocked.ok).toBe(false);
      expect(blocked.reason).toBe('sensitive_data_rejected');

      storage.setItem(
        DISABILITY_JOURNEY_PROGRESS_KEY,
        JSON.stringify({ schemaVersion: '0.0.1-legacy', session: { ok: true } })
      );
      const incompatible = loadProgressIfConsented(null, storage);
      expect(incompatible.status).toBe('incompatible_schema');
    });
  });
});
