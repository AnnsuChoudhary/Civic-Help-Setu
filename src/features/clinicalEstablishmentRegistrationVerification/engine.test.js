import { describe, expect, it } from 'vitest';
import { getSourceById, OFFICIAL_SOURCES } from './catalog.js';
import {
  buildCorrectionReportDraft,
  buildSanitizedDraft,
  computeChecklistProgress,
  evaluateSourceFreshness,
  exportEntriesToCsv,
  exportEntriesToJson,
  filterSourcesDirectory,
  resolveVerificationWorkflow,
} from './engine.js';

const BASE_INPUT = {
  stateId: 'UP',
  facilityType: 'hospital_nursing_home',
  issueCategory: 'verify_registration',
  localBodyType: 'municipal_corporation',
  hasDisplayedCert: false,
  isPublicFacility: false,
  isUrgentClinicalRisk: false,
  hasWrittenBillsOrReceipts: true,
  observedDate: '2026-12-20',
};

describe('evaluateSourceFreshness', () => {
  it('classifies fresh, aging, stale, conflicting, unavailable, superseded, and unverified records', () => {
    expect(evaluateSourceFreshness(getSourceById('src-cea-central'), '2026-12-30').status).toBe('fresh');
    expect(evaluateSourceFreshness(getSourceById('src-gj-health'), '2026-12-30').status).toBe('aging');
    expect(evaluateSourceFreshness(getSourceById('src-od-health'), '2026-12-30').status).toBe('stale');
    expect(evaluateSourceFreshness(getSourceById('src-dl-dghs'), '2026-12-30').status).toBe('conflicting');
    expect(evaluateSourceFreshness(getSourceById('src-edge-conflicting-tariff'), '2026-12-30').status).toBe('conflicting');
    const legacy = evaluateSourceFreshness(getSourceById('src-edge-legacy-http'), '2026-12-30');
    expect(legacy.status).toBe('unavailable');
    expect(legacy.linkAllowed).toBe(false);
    expect(evaluateSourceFreshness(getSourceById('src-edge-superseded-circular'), '2026-12-30').status).toBe('superseded');
    expect(evaluateSourceFreshness(getSourceById('src-edge-unverified-notice'), '2026-12-30').status).toBe('unverified');
  });

  it('flags future-dated records and non-HTTPS URLs safely', () => {
    const future = evaluateSourceFreshness(
      {
        id: 'test-future',
        title: 'Future Source',
        authority: 'Test Authority',
        url: 'https://mohfw.gov.in/?token=secret#frag',
        lastVerifiedDate: '2027-02-15',
        registryStatus: 'active',
      },
      '2026-12-30',
    );
    expect(future.status).toBe('future_dated');
    expect(future.safeUrl).toBe('https://mohfw.gov.in/');

    const insecure = evaluateSourceFreshness(
      {
        id: 'test-http',
        title: 'Insecure Source',
        authority: 'Test Authority',
        url: 'http://mohfw.gov.in/',
        lastVerifiedDate: '2026-12-20',
        registryStatus: 'active',
      },
      '2026-12-30',
    );
    expect(insecure.status).toBe('unavailable');
    expect(insecure.linkAllowed).toBe(false);
  });

  it('ensures every official_reference uses a clean HTTPS link', () => {
    const officials = OFFICIAL_SOURCES.filter((s) => s.dataKind === 'official_reference');
    expect(officials.length).toBeGreaterThanOrEqual(15);
    for (const src of officials) {
      expect(src.url.startsWith('https://')).toBe(true);
      expect(src.authority.length).toBeGreaterThan(3);
      expect(src.geography.length).toBeGreaterThan(2);
      expect(src.ruleVersion.length).toBeGreaterThan(2);
    }
  });
});

describe('resolveVerificationWorkflow', () => {
  it('routes UP under CEA 2010 with District Registering Authority', () => {
    const res = resolveVerificationWorkflow(BASE_INPUT, '2026-12-30');
    expect(res.valid).toBe(true);
    expect(res.stateProfile.regime).toBe('cea_2010_adopted');
    expect(res.primaryAuthority).toContain('District Registering Authority');
    expect(res.governanceTiers).toHaveLength(4);
    expect(res.warnings.some((w) => w.title.includes('Missing Display'))).toBe(true);
  });

  it('routes Maharashtra municipal corporation to ULB Medical Officer of Health (BNHRA 1949)', () => {
    const res = resolveVerificationWorkflow(
      { ...BASE_INPUT, stateId: 'MH', localBodyType: 'municipal_corporation' },
      '2026-12-30',
    );
    expect(res.valid).toBe(true);
    expect(res.stateProfile.regime).toBe('state_act');
    expect(res.primaryAuthority).toContain('Municipal Corporation Medical Officer of Health');
    expect(res.governanceTiers.find((t) => t.tier === 'local').role).toContain('BNHRA 1949');
  });

  it('surfaces conflicting scope warning for Delhi outpatient clinics', () => {
    const res = resolveVerificationWorkflow(
      { ...BASE_INPUT, stateId: 'DL', facilityType: 'outpatient_clinic' },
      '2026-12-30',
    );
    expect(res.valid).toBe(true);
    expect(res.warnings.some((w) => w.level === 'conflict')).toBe(true);
  });

  it('surfaces Armed Forces exemption notice and CPGRAMS/RTI sources for central establishments', () => {
    const res = resolveVerificationWorkflow(
      { ...BASE_INPUT, facilityType: 'central_govt_cantt', isPublicFacility: true },
      '2026-12-30',
    );
    expect(res.valid).toBe(true);
    expect(res.warnings.some((w) => w.title.includes('Armed Forces Exemption'))).toBe(true);
    expect(res.relevantSources.some((s) => s.id === 'src-cpgrams')).toBe(true);
    expect(res.relevantSources.some((s) => s.id === 'src-rti-online')).toBe(true);
  });

  it('adds emergency 112/108 alert when urgent clinical risk is checked', () => {
    const res = resolveVerificationWorkflow(
      { ...BASE_INPUT, isUrgentClinicalRisk: true },
      '2026-12-30',
    );
    expect(res.warnings.some((w) => w.level === 'urgent' && w.message.includes('112'))).toBe(true);
  });

  it('handles other_india fallback with an explicit Jurisdiction Gap Notice', () => {
    const res = resolveVerificationWorkflow(
      { ...BASE_INPUT, stateId: 'other_india' },
      '2026-12-30',
    );
    expect(res.valid).toBe(true);
    expect(res.stateProfile.coverageStatus).toBe('incomplete');
    expect(res.warnings.some((w) => w.level === 'gap')).toBe(true);
  });

  it('includes NMC ethics route for qualification concerns and NCH/e-Jagriti for billing disputes', () => {
    const qual = resolveVerificationWorkflow(
      { ...BASE_INPUT, issueCategory: 'qualification_scope_concern' },
      '2026-12-30',
    );
    expect(qual.relevantSources.some((s) => s.id === 'src-nmc-ethics')).toBe(true);
    expect(qual.escalationChain.some((t) => t.id === 'tier-4-practitioner')).toBe(true);

    const billing = resolveVerificationWorkflow(
      { ...BASE_INPUT, issueCategory: 'billing_receipt_dispute' },
      '2026-12-30',
    );
    expect(billing.relevantSources.some((s) => s.id === 'src-ejagriti')).toBe(true);
    expect(billing.relevantSources.some((s) => s.id === 'src-nch')).toBe(true);
    expect(billing.escalationChain.some((t) => t.id === 'tier-4-consumer')).toBe(true);
  });

  it('rejects invalid decision input cleanly', () => {
    const res = resolveVerificationWorkflow(
      { ...BASE_INPUT, stateId: 'INVALID', observedDate: '2026-02-30' },
      '2026-12-30',
    );
    expect(res.valid).toBe(false);
    expect(res.errors.length).toBeGreaterThanOrEqual(2);
  });
});

describe('checklist, directory filters, drafts, and exports', () => {
  it('computes checklist progress accurately', () => {
    expect(computeChecklistProgress([], [])).toEqual({ completed: 0, total: 0, percent: 0 });
    expect(
      computeChecklistProgress([{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }], ['a', 'c']),
    ).toEqual({ completed: 2, total: 4, percent: 50 });
  });

  it('filters source directory by search text, freshness status, and dataKind', () => {
    const staleOnly = filterSourcesDirectory({ freshnessStatus: 'stale' }, '2026-12-30');
    expect(staleOnly.some((s) => s.id === 'src-od-health')).toBe(true);

    const edgeOnly = filterSourcesDirectory({ dataKind: 'illustrative_edge_case' }, '2026-12-30');
    expect(edgeOnly.every((s) => s.dataKind === 'illustrative_edge_case')).toBe(true);

    const wb = filterSourcesDirectory({ search: 'WBCERC' }, '2026-12-30');
    expect(wb.map((s) => s.id)).toContain('src-wb-health');
  });

  it('auto-redacts sensitive values and flags scope boundaries in draft builder', () => {
    const routeResult = resolveVerificationWorkflow(BASE_INPUT, '2026-12-30');
    const draft = buildSanitizedDraft({
      routeInput: BASE_INPUT,
      routeResult,
      checkedDocIds: ['doc-facility-identity'],
      summaryText:
        'Patient name: Rajesh Kumar, Aadhaar 1234 5678 9012, phone 9876543210, is this medical negligence?',
      referenceDate: '2026-12-30',
    });
    expect(draft.redactedCount).toBeGreaterThan(0);
    expect(draft.text).not.toContain('Rajesh Kumar');
    expect(draft.text).not.toContain('1234 5678 9012');
    expect(draft.text).not.toContain('9876543210');
    expect(draft.scopeGuard.flagged).toBe(true);
    expect(draft.scopeGuard.categories).toContain('legal_determination');
  });

  it('builds sanitized correction reports and rejects non-HTTPS suggested URLs', () => {
    const bad = buildCorrectionReportDraft({
      issueType: 'broken_link',
      sourceId: 'src-od-health',
      suggestedUrl: 'http://example.gov.in/',
      summary: 'Old link stopped working yesterday.',
    });
    expect(bad.valid).toBe(false);
    expect(bad.errors.suggestedUrl).toBeTruthy();

    const good = buildCorrectionReportDraft({
      issueType: 'broken_link',
      sourceId: 'src-od-health',
      suggestedUrl: 'https://health.odisha.gov.in/new?utm=123',
      summary: 'Updated state portal path; call 9876543210 for nothing.',
    });
    expect(good.valid).toBe(true);
    expect(good.markdown).toContain('https://health.odisha.gov.in/new');
    expect(good.markdown).not.toContain('utm=123');
    expect(good.markdown).not.toContain('9876543210');
  });

  it('exports formula-safe CSV and JSON with officiallyConfirmed always false', () => {
    const entries = [
      {
        id: 'e1',
        shortLabel: '=SUM(A1:A2)',
        stateId: 'UP',
        facilityType: 'outpatient_clinic',
        issueCategory: 'verify_registration',
        localBodyType: 'municipal_corporation',
        statusId: 'preparing_evidence',
        observedDate: '2026-12-20',
        nextReviewDate: '',
        provenance: 'user_entered_local_only',
        officiallyConfirmed: true,
        notes: 'Contact test@example.com or BILL-99887766',
      },
    ];
    const csv = exportEntriesToCsv(entries);
    expect(csv).toContain(`"'=SUM(A1:A2)"`);
    expect(csv).not.toContain('test@example.com');
    expect(csv).not.toContain('BILL-99887766');
    expect(csv).toContain('"false"');

    const json = JSON.parse(exportEntriesToJson(entries, '2026-12-30'));
    expect(json.entries[0].officiallyConfirmed).toBe(false);
    expect(json.entries[0].notes).not.toContain('test@example.com');
  });
});
