import { describe, expect, it } from 'vitest';
import { OFFICIAL_SOURCES, STATE_PROFILES } from './catalog.js';
import {
  buildComplianceExportCsv,
  buildComplianceExportJson,
  buildGapReportDraft,
  calculateRenewalWindow,
  evaluateSourceFreshness,
  filterStateMatrix,
  resolvePermissionPathway,
  summarizeCatalogHealth,
} from './engine.js';

describe('evaluateSourceFreshness', () => {
  it('flags verified, stale (>180d), missing date, conflicting, unavailable, superseded, and incomplete records', () => {
    const verified = OFFICIAL_SOURCES.find((s) => s.id === 'src-cgwa-bhuneer');
    expect(evaluateSourceFreshness(verified, '2026-12-29').code).toBe('verified');

    const stale = OFFICIAL_SOURCES.find((s) => s.id === 'src-tn-wrd');
    const staleEval = evaluateSourceFreshness(stale, '2026-12-29');
    expect(staleEval.code).toBe('stale');
    expect(staleEval.needsVerification).toBe(true);
    expect(staleEval.daysSinceVerified).toBeGreaterThan(180);

    const conflicting = OFFICIAL_SOURCES.find((s) => s.id === 'src-ka-kgwa');
    expect(evaluateSourceFreshness(conflicting, '2026-12-29').code).toBe('conflicting');

    const unavailable = OFFICIAL_SOURCES.find((s) => s.id === 'src-illustrative-unavailable');
    expect(evaluateSourceFreshness(unavailable, '2026-12-29').code).toBe('unavailable');

    const superseded = OFFICIAL_SOURCES.find((s) => s.id === 'src-cgwa-nocap-legacy');
    expect(evaluateSourceFreshness(superseded, '2026-12-29').code).toBe('superseded');

    const incomplete = OFFICIAL_SOURCES.find((s) => s.id === 'src-ap-wrd');
    expect(evaluateSourceFreshness(incomplete, '2026-12-29').code).toBe('incomplete');

    const missingDate = evaluateSourceFreshness(
      {
        id: 'x',
        title: 'Test',
        authority: 'Auth',
        jurisdiction: 'Test',
        level: 'state',
        url: 'https://example.gov.in/',
        lastVerifiedDate: '',
        applicableVersion: 'v1',
        dataKind: 'official_reference',
        dataStatus: 'verified',
      },
      '2026-12-29'
    );
    expect(missingDate.code).toBe('incomplete');

    const futureDate = evaluateSourceFreshness(
      {
        ...verified,
        lastVerifiedDate: '2027-05-01',
      },
      '2026-12-29'
    );
    expect(futureDate.code).toBe('incomplete');
  });
});

describe('resolvePermissionPathway — representative jurisdictions', () => {
  it('routes CGWA-regulated states (Rajasthan) and enforces KLD threshold alerts', () => {
    const exemptDomestic = resolvePermissionPathway({
      stateCode: 'RJ',
      useCategory: 'individual_domestic',
      assessmentUnit: 'over_exploited',
      notifiedArea: 'notified',
      wellType: 'existing_borewell',
    });
    expect(exemptDomestic.pathwayBadge).toContain('Likely Exempt');
    expect(exemptDomestic.alerts.some((a) => a.title.includes('Notified area'))).toBe(true);
    expect(exemptDomestic.alerts.some((a) => a.title.includes('Over-Exploited'))).toBe(true);
    expect(exemptDomestic.sources.some((s) => s.id === 'src-cgwa-bhuneer')).toBe(true);

    const msmeOverThreshold = resolvePermissionPathway({
      stateCode: 'RJ',
      useCategory: 'msme_under_10',
      extractionKld: 12,
      assessmentUnit: 'semi_critical',
      notifiedArea: 'non_notified',
      wellType: 'proposed_borewell',
    });
    expect(msmeOverThreshold.pathwayBadge).toContain('Threshold Exceeded');

    const drinkingOver5 = resolvePermissionPathway({
      stateCode: 'GJ',
      useCategory: 'drinking_only_small_project',
      extractionKld: 8,
    });
    expect(drinkingOver5.pathwayBadge).toContain('Threshold Exceeded');

    const highVolIndustry = resolvePermissionPathway({
      stateCode: 'MP',
      useCategory: 'industrial',
      extractionKld: 150,
    });
    expect(highVolIndustry.reportingDuties.some((d) => d.includes('≥100 KLD'))).toBe(true);
  });

  it('routes State SGWA jurisdictions distinctly from central CGWA', () => {
    const mh = resolvePermissionPathway({
      stateCode: 'MH',
      districtLabel: 'Pune',
      useCategory: 'industrial',
      assessmentUnit: 'safe',
      notifiedArea: 'notified',
      wellType: 'proposed_borewell',
    });
    expect(mh.pathwayBadge).toBe('State SGWA Pathway');
    expect(mh.state.regulator).toContain('GSDA');
    expect(mh.districtLabel).toBe('Pune');

    const ka = resolvePermissionPathway({
      stateCode: 'KA',
      useCategory: 'individual_domestic',
    });
    expect(ka.hasStaleOrUncertainSource).toBe(true);
    expect(ka.alerts.some((a) => a.message.includes('antharjala'))).toBe(true);

    const tn = resolvePermissionPathway({
      stateCode: 'TN',
      useCategory: 'commercial_institutional',
    });
    expect(tn.hasStaleOrUncertainSource).toBe(true);
    expect(tn.alerts.some((a) => a.message.includes('2026-03-15'))).toBe(true);
  });

  it('never applies blanket CGWA domestic exemptions to NCT of Delhi', () => {
    const delhi = resolvePermissionPathway({
      stateCode: 'DL',
      districtLabel: 'New Delhi',
      useCategory: 'individual_domestic',
      assessmentUnit: 'over_exploited',
      notifiedArea: 'notified',
      wellType: 'proposed_borewell',
    });
    expect(delhi.pathwayBadge).toContain('Prior Permission');
    expect(delhi.pathwayDetail).toContain('Do NOT rely on central CGWA');
    expect(delhi.sources.some((s) => s.id === 'src-dl-djb')).toBe(true);
    expect(delhi.sources.some((s) => s.id === 'src-dl-dpcc')).toBe(true);
    expect(delhi.sources.some((s) => s.id === 'src-dl-dm-example')).toBe(true);
  });

  it('falls back safely when jurisdiction is OTHER without guessing exemptions', () => {
    const other = resolvePermissionPathway({
      stateCode: 'OTHER',
      useCategory: 'agriculture',
    });
    expect(other.pathwayBadge).toBe('Verify Jurisdiction First');
    expect(other.hasStaleOrUncertainSource).toBe(false);
    expect(other.alerts.some((a) => a.title.includes('Incomplete state coverage'))).toBe(true);
  });
});

describe('calculateRenewalWindow', () => {
  it('computes 90-day advance filing deadlines and statuses accurately', () => {
    const onTrack = calculateRenewalWindow({
      expiryDate: '2027-06-30',
      referenceDate: '2026-12-29',
    });
    expect(onTrack.ok).toBe(true);
    expect(onTrack.filingDeadlineDate).toBe('2027-04-01');
    expect(onTrack.status).toBe('on_track');

    const overdueWindow = calculateRenewalWindow({
      expiryDate: '2027-02-01',
      referenceDate: '2026-12-29',
    });
    expect(overdueWindow.status).toBe('window_open_overdue');

    const expired = calculateRenewalWindow({
      expiryDate: '2026-12-01',
      referenceDate: '2026-12-29',
    });
    expect(expired.status).toBe('expired');

    const filedOnTime = calculateRenewalWindow({
      expiryDate: '2027-06-30',
      submissionDate: '2027-03-20',
      referenceDate: '2026-12-29',
    });
    expect(filedOnTime.status).toBe('filed_on_time');

    const filedLate = calculateRenewalWindow({
      expiryDate: '2027-06-30',
      submissionDate: '2027-05-01',
      referenceDate: '2026-12-29',
    });
    expect(filedLate.status).toBe('filed_late_before_expiry');

    const filedAfter = calculateRenewalWindow({
      expiryDate: '2027-06-30',
      submissionDate: '2027-07-05',
      referenceDate: '2026-12-29',
    });
    expect(filedAfter.status).toBe('filed_after_expiry');

    expect(calculateRenewalWindow({ expiryDate: '2026-02-30' }).ok).toBe(false);
  });
});

describe('filtering, catalog health, exports, and gap draft', () => {
  it('filters state matrix by regime, text query, and caveat toggle', () => {
    expect(filterStateMatrix(STATE_PROFILES, { regime: 'national_cgwa' }).length).toBeGreaterThanOrEqual(4);
    expect(filterStateMatrix(STATE_PROFILES, { query: 'WALTA' }).map((s) => s.code)).toEqual(
      expect.arrayContaining(['TS', 'AP'])
    );
    expect(filterStateMatrix(STATE_PROFILES, { onlyCaveats: true }).map((s) => s.code)).toEqual(
      expect.arrayContaining(['KA', 'TN', 'AP', 'DL', 'OTHER'])
    );
    expect(filterStateMatrix(STATE_PROFILES, { query: 'zzzz-no-such-state' })).toHaveLength(0);
  });

  it('summarizes catalog health counts consistently', () => {
    const health = summarizeCatalogHealth(OFFICIAL_SOURCES, '2026-12-29');
    expect(health.total).toBe(OFFICIAL_SOURCES.length);
    expect(health.stale).toBeGreaterThanOrEqual(1);
    expect(health.conflicting).toBeGreaterThanOrEqual(1);
    expect(health.unavailable).toBeGreaterThanOrEqual(1);
    expect(health.superseded).toBeGreaterThanOrEqual(1);
    expect(health.incomplete).toBeGreaterThanOrEqual(1);
    expect(health.illustrative).toBeGreaterThanOrEqual(2);
  });

  it('escapes spreadsheet formulas in CSV export and wraps JSON safely', () => {
    const entries = [
      {
        id: '1',
        label: '=CMD|calc!A0',
        stateCode: 'MH',
        useCategory: 'industrial',
        category: 'noc_renewal',
        status: 'planned',
        dueDate: '2027-04-01',
        notes: '+SUM(A1:A2)',
        createdAt: '2026-12-29',
      },
    ];
    const csv = buildComplianceExportCsv(entries);
    expect(csv).toContain(`"'=CMD|calc!A0"`);
    expect(csv).toContain(`"'+SUM(A1:A2)"`);

    const json = JSON.parse(buildComplianceExportJson(entries));
    expect(json.schema).toBe('civic-help-setu.groundwater-compliance-log.v1');
    expect(json.entries).toHaveLength(1);
  });

  it('scrubs PII and query strings from generated outdated-information drafts', () => {
    const draft = buildGapReportDraft({
      issueType: 'broken_link',
      jurisdiction: 'Tamil Nadu',
      suggestedUrl: 'https://tn.gov.in/water/notice?token=secret123#top',
      description: 'Contact 9876543210 or mail citizen@example.com for Khasra No. 45/2B update.',
    });
    expect(draft).toContain('https://tn.gov.in/water/notice');
    expect(draft).not.toContain('token=secret123');
    expect(draft).not.toContain('9876543210');
    expect(draft).not.toContain('citizen@example.com');
    expect(draft).not.toContain('45/2B');
    expect(draft).toContain('[REDACTED_PHONE]');
    expect(draft).toContain('[REDACTED_EMAIL]');
    expect(draft).toContain('[REDACTED_LAND_ID]');
  });
});
