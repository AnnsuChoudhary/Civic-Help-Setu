import { describe, expect, it } from 'vitest';
import {
  buildReconciliationPlan,
  daysBetweenIso,
  evaluateSourceFreshness,
  filterOfficialSources,
  getSourceById,
} from './engine.js';
import { OFFICIAL_SOURCES, STATE_PROFILES } from './catalog.js';

describe('scholarship reconciliation engine (#6938)', () => {
  it('computes ISO date gaps and handles invalid dates safely', () => {
    expect(daysBetweenIso('2026-12-01', '2026-12-30')).toBe(29);
    expect(daysBetweenIso('bad-date', '2026-12-30')).toBeNull();
  });

  it('classifies verified, aging, stale, incomplete, conflicting, and unavailable sources', () => {
    const ref = '2026-12-30';
    expect(evaluateSourceFreshness(getSourceById('src-pfms', ref), ref).status).toBe('verified');
    expect(evaluateSourceFreshness(getSourceById('src-npci-apbs', ref), ref).status).toBe('aging');
    expect(evaluateSourceFreshness(getSourceById('src-up-scholarship', ref), ref).status).toBe('stale');
    expect(evaluateSourceFreshness(getSourceById('src-odisha-scholarship', ref), ref).status).toBe('incomplete');
    expect(evaluateSourceFreshness(getSourceById('src-bihar-pms', ref), ref).status).toBe('conflicting');
    expect(evaluateSourceFreshness(getSourceById('src-wb-oasis', ref), ref).status).toBe('unavailable');
    expect(evaluateSourceFreshness({ lastVerifiedDate: 'invalid', dataStatus: 'verified' }, ref).status).toBe('unavailable');
  });

  it('maps central, state, district, and local-body responsibilities per state and local body type', () => {
    const mh = buildReconciliationPlan({
      stateCode: 'MH',
      localBodyType: 'municipal_corporation',
      channelId: 'state_pfms_integrated',
      discrepancyType: 'partial_share_split',
    });
    expect(mh.tierBreakdown.map((t) => t.tier)).toEqual(['central', 'state', 'district', 'local_body']);
    expect(mh.tierBreakdown[1].authority).toContain('MahaDBT');
    expect(mh.tierBreakdown[3].responsibility).toContain('Urban Local Body');
    expect(mh.relevantDocuments.some((d) => d.id === 'doc-share-order')).toBe(true);

    const tn = buildReconciliationPlan({
      stateCode: 'TN',
      localBodyType: 'district_autonomous',
      channelId: 'state_treasury_non_pfms',
      discrepancyType: 'pending_at_pfms',
    });
    expect(tn.guidance.headline).toContain('State Treasury');
    expect(tn.tierBreakdown[3].responsibility).toContain('Autonomous District');
  });

  it('surfaces transparent cautions for stale, conflicting, incomplete, and unavailable jurisdictions', () => {
    const up = buildReconciliationPlan({ stateCode: 'UP', referenceDate: '2026-12-30' });
    expect(up.dataStatus).toBe('stale');
    expect(up.cautions.length).toBeGreaterThan(0);

    const br = buildReconciliationPlan({
      stateCode: 'BR',
      channelId: 'dual_portal_conflict',
      discrepancyType: 'portal_unavailable_or_stale',
    });
    expect(br.dataStatus).toBe('conflicting');
    expect(br.cautions.some((c) => c.toLowerCase().includes('duplicate'))).toBe(true);

    const od = buildReconciliationPlan({ stateCode: 'OD' });
    expect(od.dataStatus).toBe('incomplete');

    const wb = buildReconciliationPlan({ stateCode: 'WB' });
    expect(wb.dataStatus).toBe('unavailable');
  });

  it('covers NPCI seeding, PFMS success no credit, and frozen/returned account edge cases', () => {
    const npci = buildReconciliationPlan({ discrepancyType: 'apbs_npci_failure' });
    expect(npci.guidance.primaryTier).toBe('district');
    expect(npci.relevantDocuments.some((d) => d.id === 'doc-npci-status')).toBe(true);

    const successMissing = buildReconciliationPlan({ discrepancyType: 'pfms_success_no_credit' });
    expect(successMissing.guidance.primaryTier).toBe('central');
    expect(successMissing.relevantDocuments.some((d) => d.id === 'doc-bank-passbook')).toBe(true);

    const frozen = buildReconciliationPlan({ discrepancyType: 'account_reversal_or_frozen' });
    expect(frozen.matchedExplanation.id).toBe('exp-frozen-return');
  });

  it('filters official sources cleanly and keeps every catalog reference resolving', () => {
    expect(filterOfficialSources({ search: 'PFMS' }).some((s) => s.id === 'src-pfms')).toBe(true);
    expect(filterOfficialSources({ tier: 'state' }).length).toBeGreaterThanOrEqual(STATE_PROFILES.length);
    expect(filterOfficialSources({ status: 'stale' }).some((s) => s.id === 'src-up-scholarship')).toBe(true);
    expect(filterOfficialSources({ search: 'no-such-portal-xyz' })).toEqual([]);

    for (const profile of STATE_PROFILES) {
      expect(OFFICIAL_SOURCES.some((s) => s.id === profile.portalSourceId)).toBe(true);
      expect(OFFICIAL_SOURCES.some((s) => s.id === profile.grievanceSourceId)).toBe(true);
    }
  });
});
