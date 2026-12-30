import { beforeEach, describe, expect, it } from 'vitest';
import {
  buildEvidenceChecklist,
  buildLinkedRulesFeesDeadlines,
  buildRedactedComplaintDraft,
  createSanitizedFollowUpEntry,
  evaluateSourceFreshness,
  exportEntriesAsCsv,
  exportEntriesAsJson,
  exportEntriesAsText,
  filterOfficialSources,
  resolveCompetentAuthority,
  summarizeSourceHealth,
} from './engine.js';
import {
  clearWorkflowState,
  loadWorkflowState,
  saveWorkflowState,
  STORAGE_KEY,
} from './storage.js';

describe('source freshness & health checks', () => {
  it('classifies verified, aging, stale, expired, conflicting, missing, and unavailable states', () => {
    const base = {
      sourceUrl: 'https://pgportal.gov.in/',
      catalogStatus: 'verified',
      lastVerifiedDate: '2026-12-20',
    };
    expect(evaluateSourceFreshness(base, '2026-12-29').status).toBe('verified');
    expect(
      evaluateSourceFreshness({ ...base, lastVerifiedDate: '2026-09-01' }, '2026-12-29').status,
    ).toBe('aging');
    expect(
      evaluateSourceFreshness({ ...base, lastVerifiedDate: '2026-06-01' }, '2026-12-29').status,
    ).toBe('stale');
    expect(
      evaluateSourceFreshness({ ...base, lastVerifiedDate: '2025-10-01' }, '2026-12-29').status,
    ).toBe('expired');
    expect(
      evaluateSourceFreshness({ ...base, lastVerifiedDate: '2027-02-01' }, '2026-12-29').status,
    ).toBe('conflicting');
    expect(
      evaluateSourceFreshness({ ...base, catalogStatus: 'conflicting' }, '2026-12-29').status,
    ).toBe('conflicting');
    expect(
      evaluateSourceFreshness({ ...base, catalogStatus: 'unavailable' }, '2026-12-29').status,
    ).toBe('unavailable');
    expect(
      evaluateSourceFreshness({ ...base, sourceUrl: '' }, '2026-12-29').status,
    ).toBe('missing');
    expect(
      evaluateSourceFreshness({ ...base, sourceUrl: 'http://insecure.gov.in/' }, '2026-12-29')
        .status,
    ).toBe('missing');
    expect(
      evaluateSourceFreshness({ ...base, lastVerifiedDate: '2026-02-31' }, '2026-12-29').status,
    ).toBe('missing');
  });

  it('summarizes health counts and links every rule row transparently', () => {
    const summary = summarizeSourceHealth();
    expect(summary.total).toBe(
      summary.verified +
        summary.aging +
        summary.stale +
        summary.expired +
        summary.conflicting +
        summary.missing +
        summary.unavailable,
    );
    expect(summary.conflicting).toBeGreaterThanOrEqual(1);
    expect(summary.missing).toBeGreaterThanOrEqual(1);
    expect(summary.unavailable).toBeGreaterThanOrEqual(1);

    const rules = buildLinkedRulesFeesDeadlines('2026-12-29');
    expect(rules.some((r) => r.effectiveStatus === 'missing')).toBe(true);
    expect(rules.some((r) => r.effectiveStatus === 'conflicting')).toBe(true);
    expect(rules.some((r) => r.effectiveStatus === 'unavailable')).toBe(true);
    expect(rules.find((r) => r.id === 'rule_rti_central')?.safeUrl).toBe(
      'https://rtionline.gov.in/',
    );
  });

  it('filters official sources by query, tier, and status', () => {
    const stf = filterOfficialSources({ query: 'STF', tier: 'development_authority' });
    expect(stf.some((s) => s.id === 'src_delhi_stf')).toBe(true);
    expect(filterOfficialSources({ status: 'conflicting' }).length).toBeGreaterThanOrEqual(1);
    expect(filterOfficialSources({ query: 'nonexistent-xyz-portal' })).toHaveLength(0);
  });
});

describe('jurisdiction & overlap routing engine', () => {
  it('routes NDMC, Cantonment, CMDA, KA transition, rural, and OTHER jurisdictions distinctly', () => {
    const ndmc = resolveCompetentAuthority({
      stateCode: 'DL',
      districtId: 'dl-ndmc',
      areaGovernanceType: 'special_ndmc_cantonment',
    });
    expect(ndmc.primaryAuthority).toMatch(/NDMC/i);
    expect(ndmc.violationDeclared).toBe(false);

    const cantt = resolveCompetentAuthority({
      stateCode: 'MH',
      areaGovernanceType: 'special_ndmc_cantonment',
    });
    expect(cantt.primaryAuthority).toMatch(/Cantonment/i);
    expect(cantt.recommendedSources.some((s) => s.id === 'src_echhawani')).toBe(true);

    const cmda = resolveCompetentAuthority({
      stateCode: 'TN',
      districtId: 'tn-cmda',
      areaGovernanceType: 'development_authority',
      sanctionCertainty: 'confirmed_no_public_record',
    });
    expect(cmda.primaryAuthority).toMatch(/CMDA/i);
    expect(cmda.routingMode).toBe('standard_complaint_prep');

    const ka = resolveCompetentAuthority({
      stateCode: 'KA',
      areaGovernanceType: 'municipal_corporation',
      sanctionCertainty: 'confirmed_no_public_record',
    });
    expect(ka.routingMode).toBe('verify_sanction_first');
    expect(ka.uncertaintyFlags.some((f) => /BBMP|GBA/i.test(f))).toBe(true);

    const other = resolveCompetentAuthority({
      stateCode: 'OTHER',
      areaGovernanceType: 'panchayat_rural',
    });
    expect(other.uncertaintyFlags.some((f) => /No state-specific portal URL/i.test(f))).toBe(
      true,
    );
    expect(other.uncertaintyFlags.some((f) => /Rural\/panchayat/i.test(f))).toBe(true);
  });

  it('adds coordinating overlap bodies and emergency callout when triggered', () => {
    const asiPlan = resolveCompetentAuthority({
      stateCode: 'DL',
      overlapIds: ['heritage_asi_zone', 'wetland_waterbody_buffer'],
      urgencyLevel: 'immediate_collapse_hazard',
    });
    expect(asiPlan.emergency?.numbers).toContain('112');
    expect(asiPlan.overlapAuthority).toMatch(/ASI/i);
    expect(asiPlan.recommendedSources.some((s) => s.id === 'src_asi')).toBe(true);
    expect(asiPlan.recommendedSources.some((s) => s.id === 'src_nmanoc')).toBe(true);

    const checklist = buildEvidenceChecklist({
      concernTypeId: 'structural_safety_concern',
      sanctionCertainty: 'unknown_uncertain',
      overlapIds: ['heritage_asi_zone'],
    });
    expect(checklist[0].isPriority).toBe(true);
    expect(checklist.some((i) => i.id === 'safety_distance_check' && i.isPriority)).toBe(true);
  });
});

describe('sanitized entry creation, draft, exports, and storage', () => {
  beforeEach(() => {
    clearWorkflowState();
  });

  it('auto-redacts PII, flags accusatory words, and blocks unsafe flags', () => {
    const res = createSanitizedFollowUpEntry({
      maskedRef: 'UC-MH-2026-09',
      stateCode: 'MH',
      areaGovernanceType: 'municipal_corporation',
      issueTypeId: 'extra_floors_height',
      sanctionCertainty: 'unknown_uncertain',
      stageId: 'acknowledgement_recorded',
      observedDate: '2026-12-20',
      submittedDate: '2026-12-21',
      followUpDueDate: '2027-01-20',
      publicLocationLabel: 'Link Road near depot',
      approxCoords: '19.07, 72.87',
      officialChannelUsed: 'MyBMC portal',
      acknowledgementRef: 'ACK-BMC-XX91',
      observationNotes: 'Illegal construction noted; contact 9876543210, Builder: Amit Verma.',
      evidenceMeta: [
        {
          id: 'ev-1',
          category: 'exterior_photo',
          name: 'photo_9876543210.jpg',
          type: 'image/jpeg',
          size: 50000,
          note: 'Owner: Demo Name',
        },
      ],
      officiallyConfirmed: true,
      violationDeclared: true,
    });

    expect(res.valid).toBe(true);
    expect(res.redactionCount).toBeGreaterThanOrEqual(2);
    expect(res.neutralityCheck.isNeutral).toBe(false);
    expect(res.entry.officiallyConfirmed).toBe(false);
    expect(res.entry.violationDeclared).toBe(false);
    expect(res.entry.observationNotes).toContain('[REDACTED-PHONE]');
    expect(res.entry.observationNotes).toContain('[REDACTED-PARTY]');
    expect(res.entry.evidenceMeta[0].name).toContain('[REDACTED-PHONE]');

    const draft = buildRedactedComplaintDraft(res.entry);
    expect(draft).toContain('NOT SUBMITTED BY CIVIC HELP SETU');
    expect(draft).toContain('NO VIOLATION DECLARED');
    expect(draft).toContain('ACK-BMC-XX91');

    const json = JSON.parse(exportEntriesAsJson([res.entry]));
    expect(json.entries[0].violationDeclared).toBe(false);

    const csv = exportEntriesAsCsv([
      { ...res.entry, observationNotes: '=HYPERLINK("http://evil")' },
    ]);
    expect(csv).toContain('"\'=HYPERLINK(""http://evil"")"');

    expect(exportEntriesAsText([res.entry])).toContain('UC-MH-2026-09');
    expect(exportEntriesAsText([])).toMatch(/No local follow-up records/i);
  });

  it('returns clear validation errors for invalid inputs', () => {
    const res = createSanitizedFollowUpEntry({
      maskedRef: '9876543210',
      acknowledgementRef: 'a@b.com',
      approxCoords: '28.61399, 77.20901',
      publicLocationLabel: 'A',
      observedDate: '2026-02-31',
    });
    expect(res.valid).toBe(false);
    expect(res.errors.maskedRef).toBeTruthy();
    expect(res.errors.acknowledgementRef).toBeTruthy();
    expect(res.errors.approxCoords).toBeTruthy();
    expect(res.errors.publicLocationLabel).toBeTruthy();
    expect(res.errors.observedDate).toBeTruthy();
  });

  it('persists safely in memory/fallback mode and drops tampered flags', () => {
    const valid = createSanitizedFollowUpEntry({
      maskedRef: 'UC-KL-2026-01',
      stateCode: 'KL',
      areaGovernanceType: 'municipal_corporation',
      issueTypeId: 'no_visible_permit_board',
      sanctionCertainty: 'unknown_uncertain',
      stageId: 'observation_logged',
      observedDate: '2026-12-20',
      publicLocationLabel: 'East Public Road',
    });
    saveWorkflowState({
      entries: [{ ...valid.entry, officiallyConfirmed: true, violationDeclared: true }],
      checkedEvidence: ['public_vantage_photo'],
    });
    const loaded = loadWorkflowState();
    expect(loaded.entries).toHaveLength(1);
    expect(loaded.entries[0].officiallyConfirmed).toBe(false);
    expect(loaded.entries[0].violationDeclared).toBe(false);
    expect(loaded.checkedEvidence).toContain('public_vantage_photo');
    expect(STORAGE_KEY).toContain('unauthorized_construction');
  });
});
