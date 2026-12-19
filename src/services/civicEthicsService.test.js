import { describe, it, expect } from 'vitest';
import { ETHICS_SCENARIOS } from '../data/civicEthicsScenarios';
import {
  applyBranchDecision,
  checkTextForProhibitedPrompts,
  computePrincipleSummary,
  createSessionState,
  EDUCATIONAL_DISCLAIMER,
  isRedactionNodeReady,
  isSourceStale,
  migrateProgressPayload,
  revealNextHint,
  SCHEMA_VERSION,
  setRedactionChoice,
  submitRedactionNode,
  validateScenario,
} from './civicEthicsService';

describe('civicEthicsService', () => {
  const level1 = ETHICS_SCENARIOS.find((s) => s.id === 'ward-relief-roster-release');

  it('rejects scenarios with missing provenance or prohibited Aadhaar prompts', () => {
    const bad = {
      ...level1,
      synthetic: false,
      summary: 'Please enter your Aadhaar 1234 5678 9012 to begin.',
      sources: [],
    };
    const res = validateScenario(bad);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes('synthetic'))).toBe(true);
    expect(res.errors.some((e) => e.includes('source citation'))).toBe(true);
    expect(checkTextForProhibitedPrompts(bad.summary).length).toBeGreaterThan(0);
  });

  it('transitions deterministically through branch, hints, redaction, and debrief', () => {
    let session = createSessionState(level1, { mode: 'practice' });
    expect(session.currentNodeId).toBe('stage-intake');

    session = revealNextHint(level1, session, 'stage-intake');
    expect(session.revealedHints['stage-intake']).toBe(1);

    // Branch to damage control path
    session = applyBranchDecision(level1, session, 'stage-intake', 'release-raw-csv');
    expect(session.currentNodeId).toBe('stage-damage-control');

    // Contain the leak and move to redaction
    session = applyBranchDecision(level1, session, 'stage-damage-control', 'takedown-and-replace');
    expect(session.currentNodeId).toBe('stage-redaction');
    expect(isRedactionNodeReady(level1, session, 'stage-redaction')).toBe(false);

    // Complete every redaction field
    session = setRedactionChoice(level1, session, 'stage-redaction', 'field-ward-code', 'publish');
    session = setRedactionChoice(level1, session, 'stage-redaction', 'field-shelter-flag', 'redact');
    session = setRedactionChoice(level1, session, 'stage-redaction', 'field-home-address', 'aggregate');
    session = setRedactionChoice(level1, session, 'stage-redaction', 'field-beneficiary-name', 'pseudonymize');
    expect(isRedactionNodeReady(level1, session, 'stage-redaction')).toBe(true);

    session = submitRedactionNode(level1, session, 'stage-redaction');
    expect(session.completed).toBe(true);

    const summary = computePrincipleSummary(level1, session);
    expect(summary.totalMax).toBeGreaterThan(0);
    expect(summary.evidenceTrail.length).toBe(6);
    expect(summary.disclaimer).toBe(EDUCATIONAL_DISCLAIMER);
  });

  it('flags stale and unverified sources correctly', () => {
    expect(
      isSourceStale({ verificationStatus: 'verified', lastReviewedDate: '2024-01-01' }, new Date('2026-12-01'))
    ).toBe(true);
    expect(
      isSourceStale({ verificationStatus: 'unverified', lastReviewedDate: '2026-11-01' }, new Date('2026-12-01'))
    ).toBe(true);
    expect(
      isSourceStale({ verificationStatus: 'verified', lastReviewedDate: '2026-10-01' }, new Date('2026-12-01'))
    ).toBe(false);
  });

  it('migrates legacy v0 progress payloads to current schemaVersion', () => {
    const legacy = {
      scenarioId: 'ward-relief-roster-release',
      stageId: 'stage-redaction',
      completed: false,
      history: [],
    };
    const migrated = migrateProgressPayload(legacy);
    expect(migrated.schemaVersion).toBe(SCHEMA_VERSION);
    expect(migrated.currentNodeId).toBe('stage-redaction');
  });
});
