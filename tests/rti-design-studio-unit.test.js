import { describe, expect, it } from 'vitest';
import {
  RTI_STUDIO_SCHEMA_VERSION,
  classifySourceRecord,
  findSensitivePersonalData,
  resolveTextVariant,
  validatePersistedProgress,
  validateScenarioPack,
} from '../src/data/rtiStudioSchema.js';
import { RTI_STUDIO_SCENARIO_PACK } from '../src/data/rtiStudioScenarios.js';
import {
  advanceToNextLevel,
  applyStudioDecision,
  buildStudioSummary,
  createStudioSession,
  evaluateSourceProvenance,
  getCurrentLevel,
  getCurrentLevelState,
  getCurrentNode,
  inspectRecordClue,
  restartLevel,
  restartStudio,
  revealStudioHint,
  selectLevel,
} from '../src/services/rtiStudioEngine.js';
import {
  RTI_STUDIO_STORAGE_KEYS,
  deleteAllStudioData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  saveProgressWithConsent,
} from '../src/services/rtiStudioStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

describe('RTI Request Design Studio — Unit Tests (#3550)', () => {
  describe('Schema validation & synthetic safety', () => {
    it('validates the default RTI_STUDIO_SCENARIO_PACK cleanly with zero PII', () => {
      const validation = validateScenarioPack(RTI_STUDIO_SCENARIO_PACK);
      expect(validation.valid).toBe(true);
      expect(validation.errors).toEqual([]);
      expect(findSensitivePersonalData(RTI_STUDIO_SCENARIO_PACK)).toEqual([]);
    });

    it('rejects unsupported schemaVersion, non-synthetic packs, timed mode, and self-loops', () => {
      const badPack = {
        ...RTI_STUDIO_SCENARIO_PACK,
        schemaVersion: '9.9.9',
        isSynthetic: false,
        practiceMode: 'timed',
        levels: [
          {
            ...RTI_STUDIO_SCENARIO_PACK.levels[0],
            nodes: {
              ...RTI_STUDIO_SCENARIO_PACK.levels[0].nodes,
              l1_n1_frame_material_record: {
                ...RTI_STUDIO_SCENARIO_PACK.levels[0].nodes.l1_n1_frame_material_record,
                options: [
                  {
                    ...RTI_STUDIO_SCENARIO_PACK.levels[0].nodes.l1_n1_frame_material_record.options[0],
                    nextNodeId: 'l1_n1_frame_material_record',
                    sourceIds: ['nonexistent_source'],
                  },
                  RTI_STUDIO_SCENARIO_PACK.levels[0].nodes.l1_n1_frame_material_record.options[1],
                ],
              },
            },
          },
        ],
      };

      const res = validateScenarioPack(badPack);
      expect(res.valid).toBe(false);
      expect(res.errors.some((e) => e.includes('Unsupported schemaVersion'))).toBe(true);
      expect(res.errors.some((e) => e.includes('isSynthetic'))).toBe(true);
      expect(res.errors.some((e) => e.includes('practiceMode'))).toBe(true);
      expect(res.errors.some((e) => e.includes('cannot loop to itself'))).toBe(true);
      expect(res.errors.some((e) => e.includes('unknown sourceId'))).toBe(true);
    });

    it('detects sensitive personal data patterns (Aadhaar, PAN, IFSC, forbidden keys)', () => {
      const findings = findSensitivePersonalData({
        applicant: 'Test User',
        aadhaar: '1234 5678 9012',
        note: 'PAN ABCDE1234F and IFSC SBIN0001234',
        otp: '9911',
      });
      expect(findings.length).toBeGreaterThanOrEqual(4);
    });

    it('resolves plain-language and i18n text variants deterministically', () => {
      const block = {
        standard: 'Standard copy',
        plain: 'Simple copy',
        i18nKey: 'rtiStudio.sample',
      };
      const fakeT = (key, fb) =>
        key === 'rtiStudio.sample_plain' ? 'Translated Simple' : fb;

      expect(resolveTextVariant(block, { plainLanguage: false })).toBe('Standard copy');
      expect(resolveTextVariant(block, { plainLanguage: true })).toBe('Simple copy');
      expect(resolveTextVariant(block, { plainLanguage: true, t: fakeT })).toBe(
        'Translated Simple'
      );
    });
  });

  describe('Deterministic branching, scoring, hints, clues & draft updates', () => {
    it('follows the optimal record-seeking branch across Level 1 and updates draft readiness', () => {
      let session = createStudioSession(RTI_STUDIO_SCENARIO_PACK);
      expect(getCurrentLevel(RTI_STUDIO_SCENARIO_PACK, session).id).toBe(
        'level-1-records-vs-explanations'
      );
      expect(getCurrentNode(RTI_STUDIO_SCENARIO_PACK, session).id).toBe(
        'l1_n1_frame_material_record'
      );

      const step1 = applyStudioDecision(
        RTI_STUDIO_SCENARIO_PACK,
        session,
        'l1_n1_opt_records'
      );
      expect(step1.error).toBeNull();
      expect(step1.decision.outcomeType).toBe('record_seeking');
      expect(step1.decision.scoreDelta).toBe(25);
      session = step1.session;

      expect(getCurrentNode(RTI_STUDIO_SCENARIO_PACK, session).id).toBe(
        'l1_n2_followup_inspection'
      );
      let levelState = getCurrentLevelState(RTI_STUDIO_SCENARIO_PACK, session);
      expect(levelState.draftState.readinessChecks.recordSeeking).toBe(true);
      expect(levelState.draftState.readinessChecks.noExplanationDemand).toBe(true);

      const step2 = applyStudioDecision(
        RTI_STUDIO_SCENARIO_PACK,
        session,
        'l1_n2_opt_inspection_memos'
      );
      expect(step2.error).toBeNull();
      session = step2.session;
      levelState = getCurrentLevelState(RTI_STUDIO_SCENARIO_PACK, session);
      expect(levelState.completed).toBe(true);
      expect(levelState.score).toBe(50);
    });

    it('branches to the repair node when the player picks an explanation-seeking draft', () => {
      let session = createStudioSession(RTI_STUDIO_SCENARIO_PACK);
      const step1 = applyStudioDecision(
        RTI_STUDIO_SCENARIO_PACK,
        session,
        'l1_n1_opt_why_essay'
      );
      expect(step1.decision.outcomeType).toBe('asks_explanation');
      session = step1.session;

      expect(getCurrentNode(RTI_STUDIO_SCENARIO_PACK, session).id).toBe(
        'l1_n2_reframe_memo'
      );

      const step2 = applyStudioDecision(
        RTI_STUDIO_SCENARIO_PACK,
        session,
        'l1_n2_rep_opt_fix'
      );
      session = step2.session;
      const levelState = getCurrentLevelState(RTI_STUDIO_SCENARIO_PACK, session);
      expect(levelState.completed).toBe(true);
      expect(levelState.score).toBe(25);
    });

    it('tracks progressive hints, file-room clue inspection, level restart, and studio summary', () => {
      let session = createStudioSession(RTI_STUDIO_SCENARIO_PACK);

      const h1 = revealStudioHint(RTI_STUDIO_SCENARIO_PACK, session);
      expect(h1.revealedCount).toBe(1);
      session = h1.session;

      const h2 = revealStudioHint(RTI_STUDIO_SCENARIO_PACK, session);
      expect(h2.revealedCount).toBe(2);
      session = h2.session;

      const h3 = revealStudioHint(RTI_STUDIO_SCENARIO_PACK, session);
      expect(h3.revealedCount).toBe(2); // capped at totalHints

      session = inspectRecordClue(RTI_STUDIO_SCENARIO_PACK, session, 'l1_clue_mb42');
      expect(
        getCurrentLevelState(RTI_STUDIO_SCENARIO_PACK, session).inspectedClues.l1_clue_mb42
      ).toBe(true);

      session = applyStudioDecision(
        RTI_STUDIO_SCENARIO_PACK,
        session,
        'l1_n1_opt_records'
      ).session;
      session = restartLevel(RTI_STUDIO_SCENARIO_PACK, session);
      const resetState = getCurrentLevelState(RTI_STUDIO_SCENARIO_PACK, session);
      expect(resetState.score).toBe(0);
      expect(resetState.decisions).toEqual([]);
      expect(resetState.currentNodeId).toBe('l1_n1_frame_material_record');

      // Complete all 4 levels deterministically
      const optimalPath = [
        ['l1_n1_opt_records', 'l1_n2_opt_inspection_memos'],
        ['l2_n1_opt_narrow', 'l2_n2_opt_split'],
        ['l3_n1_opt_eng_cell', 'l3_n2_opt_via_authority'],
        ['l4_n1_opt_severed_totals', 'l4_n2_opt_inspect'],
      ];

      optimalPath.forEach(([optA, optB], idx) => {
        session = selectLevel(RTI_STUDIO_SCENARIO_PACK, session, idx);
        session = applyStudioDecision(RTI_STUDIO_SCENARIO_PACK, session, optA).session;
        session = applyStudioDecision(RTI_STUDIO_SCENARIO_PACK, session, optB).session;
        if (idx < optimalPath.length - 1) {
          session = advanceToNextLevel(RTI_STUDIO_SCENARIO_PACK, session);
        }
      });

      const summary = buildStudioSummary(RTI_STUDIO_SCENARIO_PACK, session);
      expect(summary.allLevelsCompleted).toBe(true);
      expect(summary.totalScore).toBe(200);
      expect(summary.maxPossibleScore).toBe(200);
      expect(summary.band.id).toBe('record_architect');

      session = restartStudio(RTI_STUDIO_SCENARIO_PACK);
      expect(buildStudioSummary(RTI_STUDIO_SCENARIO_PACK, session).totalScore).toBe(0);
    });
  });

  describe('Source provenance & staleness classification', () => {
    it('separates verified official sources from stale (>180d) and unverified material', () => {
      const refDate = new Date('2026-12-19T00:00:00Z');
      const result = evaluateSourceProvenance(RTI_STUDIO_SCENARIO_PACK.sources, refDate);

      expect(result.hasFlaggedMaterial).toBe(true);
      expect(result.verifiedOfficial.map((s) => s.id)).toContain('rti_act_sec_2f_2j');
      expect(result.staleOrUnverified.map((s) => s.id)).toContain(
        'state_portal_legacy_circular'
      );
      expect(result.staleOrUnverified.map((s) => s.id)).toContain(
        'community_blog_rti_draft_tip'
      );

      const staleCheck = classifySourceRecord(
        RTI_STUDIO_SCENARIO_PACK.sources.state_portal_legacy_circular,
        refDate
      );
      expect(staleCheck.status).toBe('stale');
      expect(staleCheck.isStale).toBe(true);
    });
  });

  describe('Consent-gated storage & data versioning', () => {
    it('blocks saves without consent, rejects PII, validates versions, and separates reset vs delete', () => {
      const storage = createMemoryStorage();
      const session = createStudioSession(RTI_STUDIO_SCENARIO_PACK);

      expect(readStorageConsent(storage)).toBe(false);
      expect(saveProgressWithConsent(session, storage)).toEqual({
        ok: false,
        reason: 'consent_required',
      });

      expect(grantStorageConsent(storage)).toBe(true);
      expect(readStorageConsent(storage)).toBe(true);

      // Sensitive data rejection
      const piiResult = saveProgressWithConsent(
        { ...session, aadhaar: '123456789012' },
        storage
      );
      expect(piiResult.ok).toBe(false);
      expect(piiResult.reason).toBe('sensitive_data_rejected');

      // Valid save & resume
      expect(saveProgressWithConsent(session, storage)).toEqual({ ok: true });
      const resumed = loadProgressIfConsented(
        RTI_STUDIO_SCENARIO_PACK.dataVersion,
        RTI_STUDIO_SCHEMA_VERSION,
        storage
      );
      expect(resumed.status).toBe('resumed');
      expect(resumed.session.packId).toBe(RTI_STUDIO_SCENARIO_PACK.id);

      // Data version mismatch handling
      const mismatch = loadProgressIfConsented(
        '2099.01.01-r9',
        RTI_STUDIO_SCHEMA_VERSION,
        storage
      );
      expect(mismatch.status).toBe('data_version_mismatch');
      expect(mismatch.session).toBeNull();

      // Schema mismatch handling
      const badSchema = validatePersistedProgress(
        { ...session, schemaVersion: '0.0.1' },
        { expectedSchemaVersion: RTI_STUDIO_SCHEMA_VERSION }
      );
      expect(badSchema.valid).toBe(false);
      expect(badSchema.reason).toBe('schema_mismatch');

      // Corrupted JSON handling
      storage.setItem(RTI_STUDIO_STORAGE_KEYS.progress, '{bad json');
      expect(
        loadProgressIfConsented(
          RTI_STUDIO_SCENARIO_PACK.dataVersion,
          RTI_STUDIO_SCHEMA_VERSION,
          storage
        ).status
      ).toBe('corrupted');

      // Reset progress keeps consent
      saveProgressWithConsent(session, storage);
      expect(resetProgressOnly(storage)).toBe(true);
      expect(readStorageConsent(storage)).toBe(true);
      expect(storage.getItem(RTI_STUDIO_STORAGE_KEYS.progress)).toBeNull();

      // Delete all removes both progress and consent
      saveProgressWithConsent(session, storage);
      expect(deleteAllStudioData(storage)).toBe(true);
      expect(readStorageConsent(storage)).toBe(false);
      expect(storage.getItem(RTI_STUDIO_STORAGE_KEYS.progress)).toBeNull();
    });
  });
});
