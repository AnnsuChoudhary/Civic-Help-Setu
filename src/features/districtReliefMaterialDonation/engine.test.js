import { describe, it, expect } from 'vitest';
import {
  COLLECTION_POINTS,
  FRAUD_RED_FLAGS,
  INVENTORY_NEEDS,
  JURISDICTION_VARIATIONS,
  MATERIAL_SPECIFICATIONS,
  OFFICIAL_SOURCES,
} from './catalog.js';
import {
  assessFraudRisk,
  buildPrintablePrepSummary,
  checkMaterialCompatibility,
  computeInventoryMetrics,
  daysSince,
  evaluateFreshness,
  extractFilterOptions,
  identifyAuthority,
  matchesFilters,
  summarizeInventory,
} from './engine.js';

describe('district relief material donation engine', () => {
  it('computes elapsed days safely and rejects invalid ISO dates', () => {
    expect(daysSince('2026-12-20', '2026-12-27')).toBe(7);
    expect(daysSince('2026-12-27', '2026-12-27')).toBe(0);
    expect(daysSince('not-a-date', '2026-12-27')).toBeNull();
    expect(daysSince('2026-02-30', '2026-12-27')).toBeNull();
  });

  it('classifies freshness accurately across verified, stale, conflicting, incomplete, superseded, and unavailable states', () => {
    expect(
      evaluateFreshness(
        { verificationStatus: 'verified', lastVerifiedAt: '2026-12-25' },
        { referenceDate: '2026-12-27', maxAgeDays: 7 },
      ).status,
    ).toBe('verified');

    expect(
      evaluateFreshness(
        { verificationStatus: 'verified', lastVerifiedAt: '2026-12-10' },
        { referenceDate: '2026-12-27', maxAgeDays: 7 },
      ),
    ).toMatchObject({ status: 'stale', isStale: true, ageDays: 17 });

    expect(
      evaluateFreshness({ verificationStatus: 'unavailable', lastVerifiedAt: '2026-12-27' }),
    ).toMatchObject({ status: 'unavailable', isStale: true });

    expect(
      evaluateFreshness({ verificationStatus: 'superseded', lastVerifiedAt: '2026-12-27' }),
    ).toMatchObject({ status: 'superseded', isStale: true });

    expect(
      evaluateFreshness({ verificationStatus: 'conflicting', lastVerifiedAt: '2026-12-27' }),
    ).toMatchObject({ status: 'conflicting', isStale: true });

    expect(
      evaluateFreshness({ verificationStatus: 'incomplete', lastVerifiedAt: '2026-12-27' }),
    ).toMatchObject({ status: 'incomplete', isStale: true });

    expect(evaluateFreshness(null)).toMatchObject({ status: 'unavailable', isStale: true });
    expect(
      evaluateFreshness({ verificationStatus: 'verified', lastVerifiedAt: '' }),
    ).toMatchObject({ status: 'incomplete', isStale: true });
  });

  it('extracts filter options and filters by state, district, department, query, and superseded flag', () => {
    const options = extractFilterOptions(JURISDICTION_VARIATIONS, COLLECTION_POINTS);
    expect(options.states).toContain('Kerala');
    expect(options.states).toContain('Odisha');
    expect(options.states).toContain('Assam');

    const defaultKL = COLLECTION_POINTS.filter((cp) =>
      matchesFilters(cp, { state: 'Kerala', district: 'Wayanad' }),
    );
    expect(defaultKL.some((cp) => cp.id === 'cp-kl-01')).toBe(true);
    expect(defaultKL.some((cp) => cp.id === 'cp-kl-01-v1')).toBe(false);

    const withSuperseded = COLLECTION_POINTS.filter((cp) =>
      matchesFilters(cp, {
        state: 'Kerala',
        district: 'Wayanad',
        includeSuperseded: true,
      }),
    );
    expect(withSuperseded.some((cp) => cp.id === 'cp-kl-01-v1')).toBe(true);

    const searched = COLLECTION_POINTS.filter((cp) =>
      matchesFilters(cp, { query: 'DEOC Central Godown' }),
    );
    expect(searched.map((cp) => cp.id)).toContain('cp-od-01');
  });

  it('identifies the lead district authority for selected filters', () => {
    const auth = identifyAuthority(JURISDICTION_VARIATIONS, {
      state: 'Odisha',
      district: 'Puri',
    });
    expect(auth?.leadAuthority).toContain('DEOC');
    expect(identifyAuthority(JURISDICTION_VARIATIONS, { state: 'UnknownState' })).toBeNull();
  });

  it('computes inventory balance, fulfillment, stale count, and deficit audit flags', () => {
    const deficitItem = INVENTORY_NEEDS.find((i) => i.id === 'inv-as-02');
    const metrics = computeInventoryMetrics(deficitItem, '2026-12-27');
    expect(metrics.depotBalance).toBe(-20);
    expect(metrics.auditFlag).toBe('DEFICIT_AUDIT_REQUIRED');
    expect(metrics.freshness.status).toBe('stale');

    const healthyItem = INVENTORY_NEEDS.find((i) => i.id === 'inv-kl-01');
    const healthyMetrics = computeInventoryMetrics(healthyItem, '2026-12-27');
    expect(healthyMetrics.depotBalance).toBe(110);
    expect(healthyMetrics.auditFlag).toBe('RECONCILED_HEALTHY');
    expect(healthyMetrics.freshness.status).toBe('verified');

    const summary = summarizeInventory(INVENTORY_NEEDS, '2026-12-27');
    expect(summary.totalEntries).toBe(INVENTORY_NEEDS.length);
    expect(summary.deficitAuditCount).toBe(1);
    expect(summary.staleCount).toBeGreaterThanOrEqual(2);
  });

  it('checks material compatibility including restricted, rejected, and unavailable points', () => {
    const klPoint = COLLECTION_POINTS.find((cp) => cp.id === 'cp-kl-01');
    const unavailablePoint = COLLECTION_POINTS.find((cp) => cp.id === 'cp-nat-unavailable');
    const water = MATERIAL_SPECIFICATIONS.find((m) => m.id === 'drinking-water');
    const cooked = MATERIAL_SPECIFICATIONS.find((m) => m.id === 'cooked-food');
    const clothing = MATERIAL_SPECIFICATIONS.find((m) => m.id === 'used-clothing');

    expect(checkMaterialCompatibility(klPoint, water).status).toBe('accepted');
    expect(checkMaterialCompatibility(klPoint, cooked).status).toBe('not_accepted');
    expect(checkMaterialCompatibility(unavailablePoint, water).status).toBe('unavailable');
    expect(checkMaterialCompatibility(klPoint, clothing).status).toBe('confirm');
  });

  it('evaluates fraud risk levels based on selected red flags', () => {
    expect(assessFraudRisk(FRAUD_RED_FLAGS, []).riskLevel).toBe('low');
    expect(assessFraudRisk(FRAUD_RED_FLAGS, ['rf-urgency-pressure']).riskLevel).toBe('medium');
    expect(assessFraudRisk(FRAUD_RED_FLAGS, ['rf-personal-upi']).riskLevel).toBe('high');
  });

  it('builds a redacted printable preparation summary without claiming official submission', () => {
    const summary = buildPrintablePrepSummary({
      draft: {
        state: 'Kerala',
        district: 'Wayanad',
        estimatedUnits: '12',
        receiptRef: 'RCPT-2026-9876',
        notes: 'Call me at 9876543210 or pay donor@okaxis',
      },
      authority: JURISDICTION_VARIATIONS[0],
      collectionPoint: COLLECTION_POINTS[0],
      materialSpec: MATERIAL_SPECIFICATIONS[1],
      source: OFFICIAL_SOURCES.find((s) => s.id === 'src-ksdma'),
      referenceDate: '2026-12-27',
    });

    expect(summary).toContain('NOT an official government receipt');
    expect(summary).not.toContain('9876543210');
    expect(summary).not.toContain('donor@okaxis');
    expect(summary).toContain('••••9876');
    expect(summary).toContain('https://sdma.kerala.gov.in');
  });
});
