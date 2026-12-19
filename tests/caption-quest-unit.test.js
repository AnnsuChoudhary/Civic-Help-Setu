import { describe, expect, it } from 'vitest';
import {
  CAPTION_QUEST_SCHEMA_VERSION,
  findSensitivePersonalData,
  resolveTextVariant,
  validatePersistedProgress,
  validateScenarioPack,
} from '../src/data/captionQuestSchema.js';
import { CAPTION_QUEST_SCENARIO_PACK } from '../src/data/captionQuestScenarios.js';
import {
  PRACTICE_MODE,
  advanceToNextLevel,
  applyDecision,
  createQuestSession,
  evaluateSourceProvenance,
  getCurrentNode,
  restartLevel,
  revealHint,
  runAutomatedNoticeChecks,
  summarizeQuestCompletion,
  toggleHumanReviewCheck,
} from '../src/services/captionQuestEngine.js';
import {
  CAPTION_QUEST_STORAGE_KEYS,
  deleteAllQuestData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  saveProgressWithConsent,
} from '../src/services/captionQuestStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

describe('Civic Accessibility Caption Quest — Unit Tests (#3551)', () => {
  it('validates the bundled synthetic scenario pack cleanly', () => {
    const result = validateScenarioPack(CAPTION_QUEST_SCENARIO_PACK);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(CAPTION_QUEST_SCENARIO_PACK.isSynthetic).toBe(true);
    expect(CAPTION_QUEST_SCENARIO_PACK.practiceMode).toBe(PRACTICE_MODE);
  });

  it('rejects unsupported schemaVersion, unreachable terminal nodes, and sensitive PII in packs', () => {
    const brokenPack = structuredClone(CAPTION_QUEST_SCENARIO_PACK);
    brokenPack.schemaVersion = '9.9.9';
    brokenPack.levels[0].nodes[0].options.forEach((opt) => {
      opt.nextNodeId = 'l1-heading-structure';
    });
    brokenPack.levels[0].nodes[0].prompt.standard = 'Enter Aadhaar 1234 5678 9012 now';

    const result = validateScenarioPack(brokenPack);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('Unsupported schemaVersion'))).toBe(true);
    expect(result.errors.some((e) => e.includes('no reachable terminal node'))).toBe(true);
    expect(result.errors.some((e) => e.includes('sensitive PII'))).toBe(true);
  });

  it('resolves plain-language vs standard variants and i18n keys', () => {
    const block = {
      standard: 'Standard descriptive label',
      plain: 'Simple label',
      i18nKey: 'captionQuest.level1Title',
    };
    const tMock = (key) => (key.endsWith('_plain') ? 'Translated plain' : 'Translated standard');
    expect(resolveTextVariant(block, false, tMock)).toBe('Translated standard');
    expect(resolveTextVariant(block, true, tMock)).toBe('Translated plain');
    expect(resolveTextVariant(block, true, null)).toBe('Simple label');
  });

  it('runs deterministic automated checks and updates findings after repair patches', () => {
    const session = createQuestSession({
      pack: CAPTION_QUEST_SCENARIO_PACK,
      referenceDate: new Date('2026-12-19T00:00:00Z'),
    });
    const entryNode = getCurrentNode(session, CAPTION_QUEST_SCENARIO_PACK);
    const beforeReport = runAutomatedNoticeChecks(session.activeNoticeArtifact, entryNode.automatedRules);
    expect(beforeReport.passedCount).toBe(0);
    expect(beforeReport.findings.some((f) => f.status === 'fail')).toBe(true);

    // Best-practice Level 1 fixes headings then reading order
    const afterHeadings = applyDecision(session, 'l1-opt-semantic-h2', CAPTION_QUEST_SCENARIO_PACK);
    const node2 = getCurrentNode(afterHeadings, CAPTION_QUEST_SCENARIO_PACK);
    const midReport = runAutomatedNoticeChecks(afterHeadings.activeNoticeArtifact, node2.automatedRules);
    expect(midReport.findings.find((f) => f.type === 'heading_hierarchy')?.status).toBe('pass');

    const afterReadingOrder = applyDecision(afterHeadings, 'l1-ro-dom-fix', CAPTION_QUEST_SCENARIO_PACK);
    const finalReport = runAutomatedNoticeChecks(afterReadingOrder.activeNoticeArtifact, node2.automatedRules);
    expect(finalReport.passedCount).toBe(finalReport.totalCount);
  });

  it('branches differently on barrier choices and allows remediation before completing Level 1', () => {
    const session = createQuestSession({
      pack: CAPTION_QUEST_SCENARIO_PACK,
      referenceDate: new Date('2026-12-19T00:00:00Z'),
    });

    const branched = applyDecision(session, 'l1-opt-keep-bold', CAPTION_QUEST_SCENARIO_PACK);
    expect(branched.currentNodeId).toBe('l1-reading-order-remediation');
    expect(branched.lastFeedback.outcomeKind).toBe('barrier_remains');
    expect(branched.lastFeedback.points).toBe(0);

    const remediated = applyDecision(branched, 'l1-remed-fix-both', CAPTION_QUEST_SCENARIO_PACK);
    expect(remediated.currentNodeId).toBe('l1-terminal');
    expect(remediated.completedLevelIds).toContain('level-1-headings-reading-order');
  });

  it('tracks hints, human review checkboxes, level restarts, and deterministic 4-level completion', () => {
    let session = createQuestSession({
      pack: CAPTION_QUEST_SCENARIO_PACK,
      referenceDate: new Date('2026-12-19T00:00:00Z'),
    });

    session = revealHint(session, 'l1-heading-structure', CAPTION_QUEST_SCENARIO_PACK);
    session = revealHint(session, 'l1-heading-structure', CAPTION_QUEST_SCENARIO_PACK);
    expect(session.revealedHintIds['l1-heading-structure']).toEqual(['l1-h1', 'l1-h2']);

    session = toggleHumanReviewCheck(session, 'l1-heading-structure', 'hr-l1-meaningful-title');
    expect(session.humanReviewChecksDone['l1-heading-structure']).toEqual(['hr-l1-meaningful-title']);

    // Complete Level 1
    session = applyDecision(session, 'l1-opt-semantic-h2', CAPTION_QUEST_SCENARIO_PACK);
    session = applyDecision(session, 'l1-ro-dom-fix', CAPTION_QUEST_SCENARIO_PACK);
    expect(session.completedLevelIds).toEqual(['level-1-headings-reading-order']);

    // Restart Level 1 and verify score & completion reset cleanly
    const restarted = restartLevel(session, CAPTION_QUEST_SCENARIO_PACK, 'level-1-headings-reading-order');
    expect(restarted.totalScore).toBe(0);
    expect(restarted.completedLevelIds).toEqual([]);

    // Complete all 4 levels along best-practice paths
    session = applyDecision(restarted, 'l1-opt-semantic-h2', CAPTION_QUEST_SCENARIO_PACK);
    session = applyDecision(session, 'l1-ro-dom-fix', CAPTION_QUEST_SCENARIO_PACK);

    session = advanceToNextLevel(session, CAPTION_QUEST_SCENARIO_PACK);
    session = applyDecision(session, 'l2-opt-concise-plus-text', CAPTION_QUEST_SCENARIO_PACK);
    session = applyDecision(session, 'l2-seal-null-alt', CAPTION_QUEST_SCENARIO_PACK);

    session = advanceToNextLevel(session, CAPTION_QUEST_SCENARIO_PACK);
    session = applyDecision(session, 'l3-opt-full-caption-transcript', CAPTION_QUEST_SCENARIO_PACK);
    session = applyDecision(session, 'l3-t-descriptive-html', CAPTION_QUEST_SCENARIO_PACK);

    session = advanceToNextLevel(session, CAPTION_QUEST_SCENARIO_PACK);
    session = applyDecision(session, 'l4-opt-plain-plus-ref', CAPTION_QUEST_SCENARIO_PACK);
    session = applyDecision(session, 'l4-m-fix-parity', CAPTION_QUEST_SCENARIO_PACK);

    expect(session.isQuestComplete).toBe(true);
    const summary = summarizeQuestCompletion(session, CAPTION_QUEST_SCENARIO_PACK);
    expect(summary.totalScore).toBe(200);
    expect(summary.maxPossibleScore).toBe(200);
    expect(summary.band.id).toBe('exemplary-publisher');
    expect(summary.skillBreakdown).toHaveLength(6);
  });

  it('flags stale (>180 days) and unverified community sources separately from verified official sources', () => {
    const provenance = evaluateSourceProvenance(
      CAPTION_QUEST_SCENARIO_PACK.sources,
      new Date('2026-12-19T00:00:00Z')
    );
    expect(provenance.hasFlaggedSources).toBe(true);
    expect(provenance.verifiedOfficial.some((s) => s.id === 'wcag-2-2-aa')).toBe(true);
    expect(provenance.staleOrUnverified.some((s) => s.id === 'stale-municipal-circular-2024')).toBe(true);
    expect(provenance.staleOrUnverified.some((s) => s.id === 'unverified-community-checklist')).toBe(true);
  });

  it('enforces explicit consent, rejects PII, handles version mismatch, and supports reset vs delete', () => {
    const storage = createMemoryStorage();
    const session = createQuestSession({
      pack: CAPTION_QUEST_SCENARIO_PACK,
      referenceDate: new Date('2026-12-19T00:00:00Z'),
    });

    // Without consent, nothing is saved
    expect(readStorageConsent(storage)).toBe(false);
    expect(saveProgressWithConsent(session, storage)).toEqual({
      ok: false,
      reason: 'consent_required',
    });

    // Grant consent and save
    grantStorageConsent(storage);
    expect(readStorageConsent(storage)).toBe(true);
    expect(saveProgressWithConsent(session, storage)).toEqual({ ok: true });

    // Reject sensitive PII payloads
    const piiFindings = findSensitivePersonalData({ note: 'OTP 451290 or bank account no 123' });
    expect(piiFindings.length).toBeGreaterThan(0);
    expect(saveProgressWithConsent({ ...session, otp: '123456' }, storage).reason).toBe('sensitive_data_rejected');

    // Resume succeeds with matching version
    const resumed = loadProgressIfConsented(
      CAPTION_QUEST_SCENARIO_PACK.dataVersion,
      CAPTION_QUEST_SCHEMA_VERSION,
      storage
    );
    expect(resumed.status).toBe('resumed');
    expect(resumed.session.packId).toBe(CAPTION_QUEST_SCENARIO_PACK.id);

    // Data/schema version mismatch is flagged cleanly
    const mismatchData = loadProgressIfConsented('2099.01.01-r9', CAPTION_QUEST_SCHEMA_VERSION, storage);
    expect(mismatchData.status).toBe('data_version_mismatch');
    const mismatchSchema = validatePersistedProgress(session, { expectedSchemaVersion: '2.0.0' });
    expect(mismatchSchema.reason).toBe('schema_version_mismatch');

    // Reset progress keeps consent
    expect(resetProgressOnly(storage)).toBe(true);
    expect(readStorageConsent(storage)).toBe(true);
    expect(storage.getItem(CAPTION_QUEST_STORAGE_KEYS.progress)).toBeNull();

    // Delete all data wipes both progress and consent
    expect(saveProgressWithConsent(session, storage)).toEqual({ ok: true });
    expect(deleteAllQuestData(storage)).toBe(true);
    expect(readStorageConsent(storage)).toBe(false);
    expect(storage.getItem(CAPTION_QUEST_STORAGE_KEYS.progress)).toBeNull();
  });
});
