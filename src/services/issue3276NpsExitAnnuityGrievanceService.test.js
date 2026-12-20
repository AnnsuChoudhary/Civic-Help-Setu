import { describe, expect, it } from 'vitest';
import {
  ISSUE_3276_METADATA,
  NPS_SECTORS,
  NPS_ROUTE_TYPES,
  QUERY_SCOPE_CATEGORIES,
  RULE_VERSIONS,
  NPS_THRESHOLDS,
  NPS_PATHWAY_GUIDES,
  INSTITUTIONAL_ROLES,
  GRIEVANCE_ESCALATION_SEQUENCE,
  NPS_VS_EPF_AND_GENERAL_PENSION_MATRIX,
  containsSensitivePII,
  redactSensitiveText,
  evaluateSourceFreshness,
  classifyPensionQuery,
  resolveNpsRouteAndThresholds,
  getDocumentChecklistForRoute,
  createDocumentReadinessChecklist,
  readSavedReadinessChecklist,
  buildPrintableNpsReadinessHtml,
  getNpsGuideOverview,
} from './issue3276NpsExitAnnuityGrievanceService.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
  };
}

describe('issue3276NpsExitAnnuityGrievanceService', () => {
  it('separates normal exit, premature exit, partial withdrawal, and death-claim pathways', () => {
    expect(NPS_PATHWAY_GUIDES.map((p) => p.routeType)).toEqual([
      NPS_ROUTE_TYPES.NORMAL_EXIT,
      NPS_ROUTE_TYPES.PREMATURE_EXIT,
      NPS_ROUTE_TYPES.PARTIAL_WITHDRAWAL,
      NPS_ROUTE_TYPES.DEATH_CLAIM,
    ]);
    expect(ISSUE_3276_METADATA.issueNumber).toBe(3276);
    expect(ISSUE_3276_METADATA.coversEpfOrGeneralPension).toBe(false);
  });

  it('displays rule version and effective date for every threshold and condition', () => {
    const thresholds = Object.values(NPS_THRESHOLDS);
    expect(thresholds.length).toBeGreaterThanOrEqual(15);
    for (const threshold of thresholds) {
      expect(threshold.ruleVersion).toBeTruthy();
      expect(threshold.effectiveDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(threshold.regulationRef).toBeTruthy();
      expect(threshold.officialUrl).toMatch(/^https:\/\//);
    }
    expect(RULE_VERSIONS.PFRDA_EXITS_AMENDMENT_2025.effectiveDate).toBe('2025-12-16');
    expect(RULE_VERSIONS.PFRDA_PARTIAL_MC_2024.effectiveDate).toBe('2024-02-01');
  });

  it('resolves non-govt and govt normal exit corpus slabs accurately with rule versions', () => {
    const smallNonGovt = resolveNpsRouteAndThresholds({
      routeType: NPS_ROUTE_TYPES.NORMAL_EXIT,
      sector: NPS_SECTORS.NON_GOVERNMENT,
      corpusInr: 750000,
    });
    expect(smallNonGovt.lumpSumPercent).toBe(100);
    expect(smallNonGovt.annuityMinPercent).toBe(0);
    expect(smallNonGovt.ruleVersionsApplied[0].effectiveDate).toBe('2025-12-16');

    const midNonGovt = resolveNpsRouteAndThresholds({
      routeType: NPS_ROUTE_TYPES.NORMAL_EXIT,
      sector: NPS_SECTORS.NON_GOVERNMENT,
      corpusInr: 1000000,
    });
    expect(midNonGovt.lumpSumMaxInr).toBe(600000);
    expect(midNonGovt.ruleVersionsApplied[0].thresholdId).toBe('normal_exit_non_govt_graded_slab');

    const largeNonGovt = resolveNpsRouteAndThresholds({
      routeType: NPS_ROUTE_TYPES.NORMAL_EXIT,
      sector: NPS_SECTORS.NON_GOVERNMENT,
      corpusInr: 2500000,
    });
    expect(largeNonGovt.lumpSumPercent).toBe(80);
    expect(largeNonGovt.annuityMinPercent).toBe(20);

    const largeGovt = resolveNpsRouteAndThresholds({
      routeType: NPS_ROUTE_TYPES.NORMAL_EXIT,
      sector: NPS_SECTORS.GOVERNMENT,
      corpusInr: 2500000,
    });
    expect(largeGovt.lumpSumPercent).toBe(60);
    expect(largeGovt.annuityMinPercent).toBe(40);
    expect(largeGovt.ruleVersionsApplied[0].effectiveDate).toBe('2015-05-11');
  });

  it('resolves premature exit, partial withdrawal eligibility, and death claims', () => {
    const prematureSmall = resolveNpsRouteAndThresholds({
      routeType: NPS_ROUTE_TYPES.PREMATURE_EXIT,
      sector: NPS_SECTORS.NON_GOVERNMENT,
      corpusInr: 450000,
    });
    expect(prematureSmall.lumpSumPercent).toBe(100);

    const prematureLarge = resolveNpsRouteAndThresholds({
      routeType: NPS_ROUTE_TYPES.PREMATURE_EXIT,
      sector: NPS_SECTORS.NON_GOVERNMENT,
      corpusInr: 900000,
    });
    expect(prematureLarge.lumpSumPercent).toBe(20);
    expect(prematureLarge.annuityMinPercent).toBe(80);

    const partialBlocked = resolveNpsRouteAndThresholds({
      routeType: NPS_ROUTE_TYPES.PARTIAL_WITHDRAWAL,
      tenureYears: 2,
      priorPartialWithdrawals: 1,
      yearsSinceLastWithdrawal: 2,
      age: 40,
    });
    expect(partialBlocked.eligible).toBe(false);
    expect(partialBlocked.blockers.length).toBe(2);

    const partialEligible = resolveNpsRouteAndThresholds({
      routeType: NPS_ROUTE_TYPES.PARTIAL_WITHDRAWAL,
      tenureYears: 6,
      priorPartialWithdrawals: 1,
      yearsSinceLastWithdrawal: 4,
      age: 40,
    });
    expect(partialEligible.eligible).toBe(true);
    expect(partialEligible.lumpSumPercent).toBe(25);

    const deathNoNominee = resolveNpsRouteAndThresholds({
      routeType: NPS_ROUTE_TYPES.DEATH_CLAIM,
      sector: NPS_SECTORS.NON_GOVERNMENT,
      hasValidNominee: false,
    });
    expect(deathNoNominee.modeSummary).toContain('Succession Certificate');
  });

  it('explains CRA, POP, PFRDA, NPS Trust, and ASP roles with official links and freshness', () => {
    const acronyms = INSTITUTIONAL_ROLES.map((r) => r.acronym);
    expect(acronyms).toContain('PFRDA');
    expect(acronyms).toContain('CRA');
    expect(acronyms).toContain('POP / Nodal Office');
    expect(acronyms).toContain('NPS Trust');

    const cra = INSTITUTIONAL_ROLES.find((r) => r.id === 'cra');
    expect(cra.alternateOfficialUrls.map((u) => u.url)).toEqual([
      'https://www.npscra.proteantech.in',
      'https://nps.kfintech.com',
      'https://www.camsnps.com',
    ]);

    const overview = getNpsGuideOverview({ referenceDate: new Date('2026-12-16') });
    expect(overview.roleFreshness.every((r) => r.freshness.state === 'fresh')).toBe(true);
    expect(evaluateSourceFreshness('2025-01-01', new Date('2026-12-16')).needsReview).toBe(true);
  });

  it('separates NPS from EPF and general/state pensions', () => {
    expect(classifyPensionQuery('EPFO UAN Form 19 withdrawal').category).toBe(
      QUERY_SCOPE_CATEGORIES.EPF_EPFO_OUT_OF_SCOPE
    );
    expect(classifyPensionQuery('UP old age pension SSPY Jeevan Pramaan').category).toBe(
      QUERY_SCOPE_CATEGORIES.GENERAL_PENSION_OUT_OF_SCOPE
    );
    expect(classifyPensionQuery('NPS Tier-I premature exit annuity via Protean CRA').category).toBe(
      QUERY_SCOPE_CATEGORIES.NPS_ELIGIBLE
    );
    expect(classifyPensionQuery('Should I withdraw EPF UAN or NPS PRAN?').category).toBe(
      QUERY_SCOPE_CATEGORIES.MIXED_PENSION_QUERY
    );
    expect(NPS_VS_EPF_AND_GENERAL_PENSION_MATRIX.filter((m) => m.coveredByThisGuide)).toHaveLength(1);
  });

  it('provides grievance escalation sequence and document-readiness checklist with PII & XSS guards', () => {
    expect(GRIEVANCE_ESCALATION_SEQUENCE.map((s) => s.level)).toEqual([0, 1, 2, 3, 4]);
    expect(GRIEVANCE_ESCALATION_SEQUENCE[1].officialUrl).toBe('https://pensionsahayak.pfrda.org.in');
    expect(GRIEVANCE_ESCALATION_SEQUENCE[2].officialUrl).toBe(
      'https://npstrust.org.in/index.php/lodge-a-grievance'
    );

    const checklistItems = getDocumentChecklistForRoute(NPS_ROUTE_TYPES.DEATH_CLAIM, true);
    expect(checklistItems.some((i) => i.id === 'doc-death-cert')).toBe(true);
    expect(checklistItems.some((i) => i.id === 'doc-txn-ref')).toBe(true);

    expect(containsSensitivePII('PRAN 110012345678')).toBe(true);
    expect(redactSensitiveText('PAN ABCDE1234F')).toBe('PAN [REDACTED-PAN]');

    const storage = createMemoryStorage();
    expect(() =>
      createDocumentReadinessChecklist({ pran: '110012345678' }, storage)
    ).toThrow(/Prohibited sensitive field/);
    expect(() =>
      createDocumentReadinessChecklist({ notes: 'Call 9876543210' }, storage)
    ).toThrow(/sensitive PII/i);

    const saved = createDocumentReadinessChecklist(
      {
        routeType: NPS_ROUTE_TYPES.NORMAL_EXIT,
        sector: NPS_SECTORS.NON_GOVERNMENT,
        includeGrievance: true,
        notes: 'Check bank penny-drop <script>alert(1)</script>',
      },
      storage
    );
    expect(readSavedReadinessChecklist(storage).routeType).toBe(NPS_ROUTE_TYPES.NORMAL_EXIT);
    const html = buildPrintableNpsReadinessHtml(saved);
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('[FILL OFFLINE]');
  });
});
