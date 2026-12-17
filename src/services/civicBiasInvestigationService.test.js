import { describe, it, expect } from 'vitest';
import {
  advanceStage,
  applyStageDecision,
  BIAS_TYPES,
  computeFinalDebrief,
  computeSubgroupDisparities,
  createSessionState,
  EDUCATIONAL_DISCLAIMER,
  findScenario,
  GAME_MODES,
  isOfficialHttpsUrl,
  isReferenceStale,
  latestVerified,
  loadScenarios,
  migrateProgressPayload,
  NOT_LIVE_NOTICE,
  revealHint,
  sanitizeAnalystNote,
  SCHEMA_VERSION,
  setAlternativeHypothesisVerdict,
  setGameMode,
  summarizeSourceHealth,
  toggleLimitationItem,
  updateAnalystNote,
  validateScenario,
} from './civicBiasInvestigationService.js';

const scenarios = loadScenarios();

describe('published civic bias scenarios', () => {
  it('loads sampling, coverage, and proxy bias levels in level order with unique slugs', () => {
    expect(scenarios.length).toBeGreaterThanOrEqual(3);
    expect(scenarios.map((s) => s.primaryBiasType)).toEqual(
      expect.arrayContaining(BIAS_TYPES)
    );
    expect(new Set(scenarios.map((s) => s.slug)).size).toBe(scenarios.length);
  });

  for (const sc of scenarios) {
    describe(sc.slug, () => {
      it('passes full schema, branching, reference, and safety validation', () => {
        expect(validateScenario(sc)).toEqual([]);
      });

      it('has synthetic notices, jurisdiction, sourceVersion, effectiveDate, and zero PII requests', () => {
        expect(sc.jurisdiction).toMatch(/fictional|synthetic/i);
        expect(sc.sourceVersion).toBeTruthy();
        expect(sc.effectiveDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(sc.fictionalNotice).toMatch(/synthetic|fictional/i);
        expect(latestVerified(sc)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(JSON.stringify(sc)).not.toMatch(/enter your aadhaar|enter your otp|bank account/i);
      });
    });
  }
});

describe('validateScenario', () => {
  const cloneBase = () => structuredClone(findScenario('digital-kiosk-ration-feedback', scenarios));

  it('rejects null or missing scenarios', () => {
    expect(validateScenario(null)).toEqual(['scenario is missing']);
  });

  it('rejects unsupported schemaVersion and invalid biasType/level', () => {
    const sc = cloneBase();
    sc.schemaVersion = '99.0.0';
    sc.primaryBiasType = 'unknown_bias';
    sc.level = 'guru';
    const problems = validateScenario(sc).join(' | ');
    expect(problems).toContain('unsupported schemaVersion');
    expect(problems).toContain('invalid primaryBiasType');
    expect(problems).toContain('invalid level');
  });

  it('rejects non-official URLs on verified references and bad dates', () => {
    const sc = cloneBase();
    sc.officialReferences[0].url = 'https://example.org/untrusted';
    sc.officialReferences[0].checkedOn = 'bad-date';
    const problems = validateScenario(sc).join(' | ');
    expect(problems).toContain('gov.in or nic.in');
    expect(problems).toContain('checkedOn must be YYYY-MM-DD');
  });

  it('rejects HTML injection, legal/eligibility overclaims, and sensitive input prompts', () => {
    const sc = cloneBase();
    sc.summary = 'Unsafe <script>alert(1)</script>';
    sc.debrief.summary = 'This serves as an official eligibility decision for all citizens.';
    sc.stages[0].prompt = 'Please enter your Aadhaar number before continuing.';
    const problems = validateScenario(sc).join(' | ');
    expect(problems).toContain('needs summary');
    expect(problems).toContain('over-claim');
    expect(problems).toContain('sensitive input request');
  });

  it('detects branching cycles across stages', () => {
    const sc = cloneBase();
    sc.stages[1].options[0].nextStageId = sc.stages[0].id;
    expect(validateScenario(sc).join(' | ')).toContain('branching cycle detected');
  });
});

describe('subgroup disparity calculations', () => {
  it('computes coverage rate, representation ratios, and under/over-represented groups deterministically', () => {
    const sc = findScenario('digital-kiosk-ration-feedback', scenarios);
    const stats = computeSubgroupDisparities(sc.datasets[0]);
    expect(stats.coverageRatePct).toBe(5.0);
    expect(stats.maxNegativeGapPct).toBe(-28.0);
    expect(stats.underrepresentedGroups.map((r) => r.id)).toEqual(
      expect.arrayContaining(['row-older-adults', 'row-peri-urban', 'row-shared-phone'])
    );
    expect(stats.overrepresentedGroups.map((r) => r.id)).toContain('row-urban-tech');
    const older = stats.rows.find((r) => r.id === 'row-older-adults');
    expect(older.gapPct).toBe(-17.0);
    expect(older.representationRatio).toBe(0.19);
  });

  it('handles empty or zero-denominator datasets gracefully', () => {
    expect(computeSubgroupDisparities(null).rows).toEqual([]);
    const zero = computeSubgroupDisparities({
      id: 'ds-z',
      sampleSize: 10,
      populationDenominator: 0,
      rows: [{ id: 'r1', groupLabel: 'A', observedSharePct: 50, populationSharePct: 0 }],
    });
    expect(zero.coverageRatePct).toBeNull();
    expect(zero.rows[0].representationRatio).toBeNull();
  });
});

describe('deterministic branching, hints, alternative explanations, limitations, and scoring', () => {
  const sc = findScenario('digital-kiosk-ration-feedback', scenarios);

  it('branches to remedial stage on misconception and returns to stage 3', () => {
    let session = createSessionState(sc, { mode: GAME_MODES.INVESTIGATION });
    expect(session.currentStageId).toBe('stage-1-subgroup-audit');

    const d1 = applyStageDecision(sc, session, { optionId: 'opt-underrep-offline' });
    session = advanceStage(d1.nextSession, d1.feedback.nextStageId);
    expect(session.currentStageId).toBe('stage-2-bias-diagnosis');

    const d2 = applyStageDecision(sc, session, { optionId: 'opt-big-n-enough' });
    expect(d2.feedback.nextStageId).toBe('stage-2b-remedial');
    session = advanceStage(d2.nextSession, d2.feedback.nextStageId);
    expect(session.currentStageId).toBe('stage-2b-remedial');

    const d2b = applyStageDecision(sc, session, { optionId: 'opt-remedial-correct' });
    expect(d2b.feedback.nextStageId).toBe('stage-3-alternative-explanations');
    expect(d2b.feedback.evidenceCitation).toContain('ds-helpdesk-register');
    expect(d2b.feedback.ruleSource).toBeTruthy();
  });

  it('charges 0 hint cost in untimed practice mode and deducts hint cost in investigation mode', () => {
    const practice = createSessionState(sc, { mode: GAME_MODES.PRACTICE });
    const d1p = applyStageDecision(sc, practice, { optionId: 'opt-underrep-offline' });
    const afterHintPractice = revealHint(sc, d1p.nextSession, 'stage-1-subgroup-audit', 'h1-gap');
    expect(afterHintPractice.score).toBe(d1p.nextSession.score);

    const inv = setGameMode(createSessionState(sc, { mode: GAME_MODES.PRACTICE }), GAME_MODES.INVESTIGATION);
    const d1i = applyStageDecision(sc, inv, { optionId: 'opt-underrep-offline' });
    const afterHintInv = revealHint(sc, d1i.nextSession, 'stage-1-subgroup-audit', 'h1-gap');
    expect(afterHintInv.score).toBe(d1i.nextSession.score - 2);
    // Idempotent second call does not deduct twice
    const afterSecondHint = revealHint(sc, afterHintInv, 'stage-1-subgroup-audit', 'h1-gap');
    expect(afterSecondHint.score).toBe(afterHintInv.score);
  });

  it('scores alternative hypothesis evaluation, limitation checklist, and debrief deterministically', () => {
    let session = createSessionState(sc, { mode: GAME_MODES.PRACTICE });

    const d1 = applyStageDecision(sc, session, { optionId: 'opt-underrep-offline' });
    session = advanceStage(d1.nextSession, d1.feedback.nextStageId);

    const d2 = applyStageDecision(sc, session, { optionId: 'opt-sampling-bias' });
    session = advanceStage(d2.nextSession, d2.feedback.nextStageId);

    session = setAlternativeHypothesisVerdict(session, 'stage-3-alternative-explanations', 'hyp-older-switched', 'refuted_by_data');
    session = setAlternativeHypothesisVerdict(session, 'stage-3-alternative-explanations', 'hyp-peri-connectivity', 'supported_by_data');
    session = setAlternativeHypothesisVerdict(session, 'stage-3-alternative-explanations', 'hyp-urban-dissatisfied', 'partially_plausible_needs_data');

    const d3 = applyStageDecision(sc, session, { optionId: 'opt-alt-synthesis' });
    expect(d3.feedback.alternativeResults.every((r) => r.matched)).toBe(true);
    session = advanceStage(d3.nextSession, d3.feedback.nextStageId);

    session = toggleLimitationItem(session, 'stage-4-limitations', 'lim-channel-exclusion');
    session = toggleLimitationItem(session, 'stage-4-limitations', 'lim-walkin-missing');
    session = toggleLimitationItem(session, 'stage-4-limitations', 'lim-non-eligibility');

    const d4 = applyStageDecision(sc, session, { optionId: 'opt-retain-hybrid' });
    expect(d4.feedback.limitationResults.filter((l) => l.isEssential && l.selected).length).toBe(3);
    session = advanceStage(d4.nextSession, d4.feedback.nextStageId);
    expect(session.completed).toBe(true);

    const debrief = computeFinalDebrief(sc, session);
    expect(debrief.masteryPct).toBe(100);
    expect(debrief.preferredDecisions).toBe(4);
    expect(debrief.disclaimer).toBe(EDUCATIONAL_DISCLAIMER);
    expect(debrief.citations.length).toBeGreaterThan(0);
    expect(NOT_LIVE_NOTICE).toContain('100% synthetic');
  });
});

describe('source health, note sanitization, and payload migration', () => {
  it('flags stale (>180d) and unverified references', () => {
    const proxyScenario = findScenario('utility-arrears-priority-proxy', scenarios);
    const proxyHealth = summarizeSourceHealth(proxyScenario, '2026-12-17');
    expect(proxyHealth.hasWarnings).toBe(true);
    expect(proxyHealth.unverifiedCount).toBe(1);

    const rationScenario = findScenario('digital-kiosk-ration-feedback', scenarios);
    const rationHealth = summarizeSourceHealth(rationScenario, '2026-12-17');
    expect(rationHealth.staleCount).toBe(1);
    expect(isReferenceStale(rationScenario.officialReferences[1], '2026-12-17')).toBe(true);
    expect(isOfficialHttpsUrl('https://nfsa.gov.in/')).toBe(true);
    expect(isOfficialHttpsUrl('http://nfsa.gov.in/')).toBe(false);
  });

  it('blocks sensitive PII patterns and HTML in analyst notes', () => {
    expect(sanitizeAnalystNote('1234 5678 9012').ok).toBe(false);
    expect(sanitizeAnalystNote('ABCDE1234F').ok).toBe(false);
    expect(sanitizeAnalystNote('password=secret').ok).toBe(false);
    const clean = sanitizeAnalystNote('Missing rural denominator <tag>');
    expect(clean.value).toBe('Missing rural denominator tag');

    const sc = findScenario('digital-kiosk-ration-feedback', scenarios);
    const s = createSessionState(sc);
    const updated = updateAnalystNote(s, 'Checked 48,000 denominator');
    expect(updated.ok).toBe(true);
    expect(updated.nextSession.analystNote).toBe('Checked 48,000 denominator');
  });

  it('upcasts legacy 0.9.0 snapshots and safely resets incompatible versions', () => {
    const sc = findScenario('digital-kiosk-ration-feedback', scenarios);
    const legacy = {
      schemaVersion: '0.9.0',
      scenarioSlug: sc.slug,
      dataVersion: '0.9.0',
      currentStageId: 'stage-2-bias-diagnosis',
      decisions: {
        'stage-1-subgroup-audit': {
          optionId: 'opt-underrep-offline',
          isPreferred: true,
          pointsEarned: 25,
        },
      },
      score: 25,
    };
    const migrated = migrateProgressPayload(legacy, sc);
    expect(migrated.status).toBe('migrated');
    expect(migrated.session.schemaVersion).toBe(SCHEMA_VERSION);
    expect(migrated.session.dataVersion).toBe(sc.dataVersion);

    const broken = migrateProgressPayload({ ...legacy, currentStageId: 'deleted-stage' }, sc);
    expect(broken.status).toBe('incompatible_version');
    expect(broken.session).toBeNull();
  });
});
