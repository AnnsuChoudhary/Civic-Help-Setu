import { describe, expect, it } from 'vitest';
import {
  BOARD_PROFILES,
  CATALOG_REFERENCE_DATE,
  DEADLINE_VERSION_RECORDS,
  WORKFLOW_STAGES,
} from './catalog.js';
import {
  buildEnquiryDraft,
  buildEscalationPlan,
  evaluateSourceFreshness,
  evaluateStageChecklist,
  exportDeadlinesToCsv,
  filterDeadlineVersions,
  resolveBoardProfile,
  resolveBoardsForState,
  validateDraftInput,
} from './navigatorEngine.js';

describe('stateOpenSchoolNavigator engine', () => {
  it('validates every non-empty catalog URL against the official allowlist', () => {
    for (const board of BOARD_PROFILES) {
      const profile = resolveBoardProfile(board.id, CATALOG_REFERENCE_DATE);
      expect(profile.canSubmitApplication).toBe(false);
      expect(profile.canVerifyEligibility).toBe(false);
      if (board.officialUrl) {
        expect(profile.officialUrlCheck.valid).toBe(true);
      }
      if (board.learnerPortalUrl) {
        expect(profile.learnerPortalCheck.valid).toBe(true);
      }
      if (board.resultsUrl) {
        expect(profile.resultsUrlCheck.valid).toBe(true);
      }
    }

    for (const dl of DEADLINE_VERSION_RECORDS) {
      const enriched = filterDeadlineVersions({ boardId: dl.boardId }).find(
        (r) => r.id === dl.id,
      );
      if (dl.versionStatus === 'unavailable') {
        expect(enriched.isUnavailable).toBe(true);
      } else {
        expect(enriched.urlCheck.valid).toBe(true);
      }
    }
  });

  it('classifies fresh, aging, stale, superseded, and unavailable source dates', () => {
    expect(evaluateSourceFreshness('2026-12-20', '2026-12-27').status).toBe('fresh');
    expect(evaluateSourceFreshness('2026-10-20', '2026-12-27').status).toBe('aging');
    expect(evaluateSourceFreshness('2026-08-15', '2026-12-27').status).toBe('stale');
    expect(
      evaluateSourceFreshness('2025-04-01', '2026-12-27', 'superseded').status,
    ).toBe('stale');
    expect(
      evaluateSourceFreshness(null, '2026-12-27', 'unavailable').status,
    ).toBe('unavailable');
    expect(evaluateSourceFreshness('not-a-date', '2026-12-27').status).toBe('unavailable');
    expect(evaluateSourceFreshness('2027-02-01', '2026-12-27').ageDays).toBe(0);
  });

  it('resolves state boards and always includes NIOS + Other State / UT fallback', () => {
    const mahBoards = resolveBoardsForState('Maharashtra').map((b) => b.id);
    expect(mahBoards).toContain('nios');
    expect(mahBoards).toContain('msbos');
    expect(mahBoards).toContain('other_state_ut');

    const upBoards = resolveBoardsForState('Uttar Pradesh').map((b) => b.id);
    expect(upBoards).toContain('nios');
    expect(upBoards).toContain('other_state_ut');
  });

  it('marks URLs and freshness unavailable when simulateUnavailable is enabled', () => {
    const board = resolveBoardProfile('nios', CATALOG_REFERENCE_DATE, {
      simulateUnavailable: true,
    });
    expect(board.freshness.status).toBe('unavailable');
    expect(board.officialUrlCheck.valid).toBe(false);

    const rows = filterDeadlineVersions({ simulateUnavailable: true });
    expect(rows.length).toBe(DEADLINE_VERSION_RECORDS.length);
    expect(rows.every((r) => r.isUnavailable && r.freshness.status === 'unavailable')).toBe(true);
  });

  it('filters deadline versions by board, freshness, versionStatus, and search query', () => {
    const superseded = filterDeadlineVersions({ versionStatus: 'superseded' });
    expect(superseded.some((r) => r.id === 'nios-stream1-b1-2024-old')).toBe(true);

    const stale = filterDeadlineVersions({ freshness: 'stale' });
    expect(stale.some((r) => r.boardId === 'bbose')).toBe(true);
    expect(stale.some((r) => r.boardId === 'wbcros')).toBe(true);

    const searchTma = filterDeadlineVersions({ search: 'TMA' });
    expect(searchTma.some((r) => r.id === 'nios-tma-cutoff-2026')).toBe(true);

    const empty = filterDeadlineVersions({ search: 'zzz-nonexistent-cycle-999' });
    expect(empty).toHaveLength(0);
  });

  it('computes document readiness accurately for workflow stages', () => {
    const admission = WORKFLOW_STAGES.find((s) => s.id === 'admission');
    const requiredIds = admission.documents.filter((d) => d.required).map((d) => d.id);

    const partial = evaluateStageChecklist('admission', [requiredIds[0]]);
    expect(partial.isReadyToPrepare).toBe(false);
    expect(partial.requiredCompleted).toBe(1);
    expect(partial.missingRequired.length).toBe(requiredIds.length - 1);

    const complete = evaluateStageChecklist('admission', requiredIds);
    expect(complete.isReadyToPrepare).toBe(true);
    expect(complete.percentRequired).toBe(100);
  });

  it('builds escalation plans with tier recommendation, freshness alerts, and external portals', () => {
    const scamPlan = buildEscalationPlan({
      scenarioId: 'fake_portal_scam',
      boardId: 'bbose',
      district: 'Patna',
    });
    expect(scamPlan.tiers.find((t) => t.isRecommendedStart)?.tier).toBe(4);
    expect(scamPlan.freshnessWarning).toContain('Stale');
    expect(scamPlan.externalChannels.some((c) => c.id === 'cybercrime')).toBe(true);
    expect(scamPlan.externalChannels.some((c) => c.id === 'cobse')).toBe(true);

    const feePlan = buildEscalationPlan({
      scenarioId: 'payment_deducted_pending',
      boardId: 'mpsos',
    });
    expect(feePlan.primaryDepartmentContact).toContain('Accounts');
    expect(feePlan.freshnessWarning).toBeNull();
  });

  it('validates draft inputs, masks references, redacts PII, and exports safe CSV', () => {
    const invalid = validateDraftInput({
      state: '',
      boardId: '',
      cycleLabel: '',
      summary: 'short',
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.state).toBeTruthy();
    expect(invalid.errors.cycleLabel).toBeTruthy();
    expect(invalid.errors.summary).toBeTruthy();

    const draft = buildEnquiryDraft({
      state: 'Maharashtra',
      boardId: 'nios',
      district: 'Pune',
      cycleLabel: 'Stream 1 Block I',
      issueId: 'payment_deducted_pending',
      reference: '270011224821',
      summary: 'Payment debited via demo@okicici on 9876543210; Civic Help Setu submitted my admission.',
      isSample: true,
    });
    expect(draft.maskedRef).toBe('XXXX-4821');
    expect(draft.text).toContain('SAMPLE DATA — NON-PERSONAL');
    expect(draft.text).not.toContain('270011224821');
    expect(draft.text).not.toContain('demo@okicici');
    expect(draft.text).not.toContain('9876543210');
    expect(draft.validation.privacyWarnings.length).toBeGreaterThan(0);
    expect(draft.validation.unsafeClaimWarnings.length).toBeGreaterThan(0);

    const csv = exportDeadlinesToCsv([
      {
        boardLabel: 'NIOS',
        jurisdiction: 'National',
        stageId: 'admission',
        cycleLabel: '=FORMULA()',
        versionLabel: 'v1',
        versionStatus: 'current',
        freshness: { status: 'fresh' },
        lastVerifiedDate: '2026-12-20',
        urlCheck: { valid: true, normalizedUrl: 'https://sdmis.nios.ac.in/' },
        windowSummary: 'Contact test@example.com',
      },
    ]);
    expect(csv).toContain('"\'=FORMULA()"');
    expect(csv).toContain('[REDACTED-EMAIL]');
  });
});
