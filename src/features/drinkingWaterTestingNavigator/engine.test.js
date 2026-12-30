import { describe, expect, it } from 'vitest';
import {
  IS_10500_REFERENCE_ROWS,
  OFFICIAL_SOURCES,
  STATE_PROFILES,
  getSourceById,
} from './catalog.js';
import {
  buildComplaintDraft,
  buildCorrectionDraft,
  buildCsvExport,
  buildJsonExport,
  buildSampleHandlingPlan,
  evaluateAdvisoryGuidance,
  evaluateSourceFreshness,
  filterSources,
  resolveWaterWorkflow,
  selectTestingLabOptions,
} from './engine.js';
import { validateSourceRecord } from './schema.js';

describe('catalog integrity and source freshness', () => {
  it('validates every catalog source record with unique IDs and valid metadata', () => {
    const ids = new Set();
    for (const src of OFFICIAL_SOURCES) {
      expect(ids.has(src.id)).toBe(false);
      ids.add(src.id);
      expect(validateSourceRecord(src)).toEqual([]);
    }
    expect(STATE_PROFILES.length).toBeGreaterThanOrEqual(12);
    for (const state of STATE_PROFILES) {
      for (const sid of state.sourceIds) {
        expect(getSourceById(sid)).not.toBeNull();
      }
    }
  });

  it('flags stale, unavailable, conflicting, expired, missing, and future-date sources honestly', () => {
    const refDate = '2026-12-29';
    expect(evaluateSourceFreshness(null, refDate).status).toBe('missing');

    const staleUpjn = getSourceById('src-upjn');
    expect(evaluateSourceFreshness(staleUpjn, refDate).status).toBe('stale');

    const unavailable = getSourceById('src-unavailable-legacy-lab');
    expect(evaluateSourceFreshness(unavailable, refDate).status).toBe('unavailable');
    expect(evaluateSourceFreshness(unavailable, refDate).hasValidHttpsUrl).toBe(false);

    const conflicting = getSourceById('src-conflicting-is10500-amendment');
    expect(evaluateSourceFreshness(conflicting, refDate).status).toBe('conflicting');

    const expired = getSourceById('src-expired-seasonal-advisory');
    expect(evaluateSourceFreshness(expired, refDate).status).toBe('expired');

    const futureCheck = {
      ...getSourceById('src-bis-standards'),
      lastVerifiedDate: '2027-02-01',
    };
    expect(evaluateSourceFreshness(futureCheck, refDate).status).toBe('missing');

    const reviewSoon = {
      ...getSourceById('src-bis-standards'),
      lastVerifiedDate: '2026-08-15',
    };
    expect(evaluateSourceFreshness(reviewSoon, refDate).status).toBe('review_soon');

    const fresh = getSourceById('src-bis-standards');
    expect(evaluateSourceFreshness(fresh, refDate).status).toBe('verified');
  });

  it('documents IS 10500 Amendment No. 1 conflict notes for Arsenic and Iron', () => {
    const arsenic = IS_10500_REFERENCE_ROWS.find((r) => r.code === 'arsenic');
    const iron = IS_10500_REFERENCE_ROWS.find((r) => r.code === 'iron');
    expect(arsenic.conflictNote).toMatch(/Amendment No\. 1/i);
    expect(arsenic.conflictNote).toMatch(/0\.05 mg\/L/);
    expect(iron.conflictNote).toMatch(/Amendment No\. 1/i);
    expect(iron.conflictNote).toMatch(/0\.3 mg\/L/);
  });
});

describe('resolveWaterWorkflow jurisdiction and safety branching', () => {
  it('routes Delhi urban to DJB with verified 1916 helpline and Maharashtra rural to MJP/JJM', () => {
    const delhi = resolveWaterWorkflow({
      stateId: 'delhi',
      supplySetting: 'urban_piped',
      issueCategory: 'discoloured_turbid_water',
    });
    expect(delhi.primaryAuthority).toMatch(/Delhi Jal Board/i);
    expect(delhi.helplineLabel).toMatch(/1916/);

    const mhRural = resolveWaterWorkflow({
      stateId: 'maharashtra',
      supplySetting: 'rural_jjm_handpump',
      issueCategory: 'discoloured_turbid_water',
    });
    expect(mhRural.primaryAuthority).toMatch(/MJP|JJM/i);
    expect(mhRural.feeStatus).toMatch(/Not verified/i);
  });

  it('handles private society, school/anganwadi, tanker, Tamil Nadu, and generic fallback', () => {
    const priv = resolveWaterWorkflow({
      stateId: 'karnataka',
      supplySetting: 'private_society',
      issueCategory: 'routine_safety_check',
    });
    expect(priv.primaryAuthority).toMatch(/NABL-Accredited Third-Party/i);

    const school = resolveWaterWorkflow({
      stateId: 'tamil_nadu',
      supplySetting: 'school_anganwadi',
      issueCategory: 'discoloured_turbid_water',
    });
    expect(school.primaryAuthority).toMatch(/School \/ Anganwadi/i);
    expect(school.primaryAuthority).toMatch(/CMWSSB|TWAD/i);

    const tanker = resolveWaterWorkflow({
      stateId: 'telangana',
      supplySetting: 'municipal_tanker',
      issueCategory: 'odour_taste_chemical',
    });
    expect(tanker.primaryAuthority).toMatch(/HMWSSB/i);
    expect(tanker.boilWarning.doNotRelyOnBoiling).toBe(true);

    const fallback = resolveWaterWorkflow({
      stateId: 'nonexistent-state',
      supplySetting: 'urban_piped',
      issueCategory: 'industrial_runoff_nearby',
    });
    expect(fallback.stateId).toBe('generic');
    expect(fallback.secondaryAuthorities.some((a) => /SPCB/i.test(a))).toBe(true);
  });

  it('surfaces emergency 112/108 alert for acute symptoms, clusters, or outbreak category', () => {
    const bySymptom = resolveWaterWorkflow({
      stateId: 'kerala',
      hasAcuteSymptoms: true,
    });
    expect(bySymptom.emergencyAlert.active).toBe(true);
    expect(bySymptom.priority).toBe('emergency');
    expect(bySymptom.emergencyAlert.title).toMatch(/112 \/ 108/);

    const byCluster = resolveWaterWorkflow({
      stateId: 'gujarat',
      multipleHouseholdsAffected: true,
    });
    expect(byCluster.emergencyAlert.active).toBe(true);

    const byCategory = resolveWaterWorkflow({
      stateId: 'odisha',
      issueCategory: 'suspected_illness_outbreak',
    });
    expect(byCategory.emergencyAlert.active).toBe(true);
  });

  it('marks UP route as having stale source reference', () => {
    const up = resolveWaterWorkflow({
      stateId: 'uttar_pradesh',
      supplySetting: 'rural_jjm_handpump',
      referenceDate: '2026-12-29',
    });
    expect(up.hasStaleOrUncertainSource).toBe(true);
  });
});

describe('lab selection and sample-handling plans', () => {
  it('ranks SPCB/CPCB for industrial runoff, NABL for disputed/private, and govt lab first for public supply', () => {
    expect(
      selectTestingLabOptions({ issueCategory: 'industrial_runoff_nearby' })[0].id,
    ).toBe('spcb_cpcb_referral');

    expect(
      selectTestingLabOptions({ supplySetting: 'private_society' })[0].id,
    ).toBe('nabl_accredited_lab');

    expect(
      selectTestingLabOptions({ issueCategory: 'discoloured_turbid_water', isDisputedOrLegal: true })[0].id,
    ).toBe('nabl_accredited_lab');

    expect(
      selectTestingLabOptions({ supplySetting: 'urban_piped', issueCategory: 'discoloured_turbid_water' })[0].id,
    ).toBe('govt_phed_ulb_lab');

    expect(
      selectTestingLabOptions({ supplySetting: 'rural_jjm_handpump' })[1].id,
    ).toBe('ftk_field_kit');
  });

  it('includes sodium thiosulfate, 4 C holding time, first-draw lead, and on-site chlorine cautions', () => {
    const chlor = buildSampleHandlingPlan({
      testPurpose: 'bacteriological',
      isChlorinatedSupply: true,
    });
    expect(chlor.contextualAlerts.some((a) => /sodium thiosulfate/i.test(a))).toBe(true);

    const unchlor = buildSampleHandlingPlan({
      testPurpose: 'bacteriological',
      isChlorinatedSupply: false,
    });
    expect(unchlor.contextualAlerts.some((a) => /6 hours/i.test(a) && /24 hours/i.test(a))).toBe(true);

    const metals = buildSampleHandlingPlan({
      testPurpose: 'heavy_metals_toxics',
      isStagnantPlumbingCheck: true,
    });
    expect(metals.contextualAlerts.some((a) => /FIRST-DRAW/i.test(a))).toBe(true);
    expect(metals.safetyNote).toMatch(/Do NOT boil/i);

    const chlorine = buildSampleHandlingPlan({ testPurpose: 'residual_chlorine' });
    expect(chlorine.contextualAlerts.some((a) => /DPD/i.test(a))).toBe(true);
  });
});

describe('advisory interpreter and draft/export helpers', () => {
  it('never treats missing/unconfirmed/conflicting/out-of-scope notices as safe', () => {
    expect(evaluateAdvisoryGuidance({ advisoryType: 'none_checked' }).status).toBe('unconfirmed');
    expect(
      evaluateAdvisoryGuidance({
        advisoryType: 'boil_water',
        noticeScope: 'expired_or_older_area',
      }).status,
    ).toBe('out_of_scope');
    expect(
      evaluateAdvisoryGuidance({
        advisoryType: 'conflicting_notices',
        noticeScope: 'current_same_supply',
      }).status,
    ).toBe('conflicting');
  });

  it('blocks boiling reliance for chemical risk, do-not-drink, and do-not-use notices', () => {
    const boilChemical = evaluateAdvisoryGuidance({
      advisoryType: 'boil_water',
      noticeScope: 'current_same_supply',
      issueCategory: 'odour_taste_chemical',
      issuedDate: '2026-12-28',
      referenceDate: '2026-12-29',
    });
    expect(boilChemical.status).toBe('conflict_warning');
    expect(boilChemical.doNotBoilForChemicals).toBe(true);

    const dnd = evaluateAdvisoryGuidance({
      advisoryType: 'do_not_drink',
      noticeScope: 'current_same_supply',
      issuedDate: '2026-10-01',
      referenceDate: '2026-12-29',
    });
    expect(dnd.doNotBoilForChemicals).toBe(true);
    expect(dnd.warnings.some((w) => /days old/i.test(w))).toBe(true);

    const futureNotice = evaluateAdvisoryGuidance({
      advisoryType: 'lifting_notice',
      noticeScope: 'current_same_supply',
      issuedDate: '2027-01-10',
      referenceDate: '2026-12-29',
    });
    expect(futureNotice.warnings.some((w) => /future/i.test(w))).toBe(true);
  });

  it('redacts sensitive data in complaint drafts, JSON/CSV exports, and correction drafts', () => {
    const draft = buildComplaintDraft({
      stateId: 'delhi',
      supplySetting: 'urban_piped',
      issueCategory: 'sewage_cross_connection',
      areaHint: 'Flat 204 Sector 9',
      symptomNotes: 'Call 9876543210 or mail user@example.org ref DJB-2026-9988',
      checkedEvidenceLabels: ['Daylight photo'],
    });
    expect(draft).not.toContain('9876543210');
    expect(draft).not.toContain('user@example.org');
    expect(draft).not.toContain('DJB-2026-9988');
    expect(draft).not.toContain('Flat 204');
    expect(draft).toContain('Nothing was submitted automatically');

    const csv = buildCsvExport([
      {
        id: '1',
        shortLabel: '=SUM(A1:A2)',
        areaHint: '+cmd|calc',
        stateId: 'delhi',
        supplySetting: 'urban_piped',
        issueCategory: 'discoloured_turbid_water',
        labPathway: 'govt_phed_ulb_lab',
        stage: 'reported_to_authority',
        reportedDate: '2026-12-28',
        authorityResponseNote: 'Phone 9876543210',
        remediationAction: '-danger',
        retestConfirmed: false,
      },
    ]);
    expect(csv).toContain(`"'=SUM(A1:A2)"`);
    expect(csv).toContain(`"'+cmd|calc"`);
    expect(csv).toContain(`"'-danger"`);
    expect(csv).not.toContain('9876543210');

    const json = JSON.parse(
      buildJsonExport([
        {
          id: '1',
          shortLabel: 'Tap 1',
          areaHint: 'Ward 2',
          authorityResponseNote: 'email test@example.com',
          remediationAction: 'Flushed line',
        },
      ]),
    );
    expect(json.dataKind).toBe('local_draft_unverified');
    expect(json.entries[0].authorityResponseNote).not.toContain('test@example.com');

    const corr = buildCorrectionDraft({
      sourceId: 'src-upjn',
      reason: 'Broken or moved official URL',
      details: 'Link changed contact 9876543210 for details',
      officialReferenceUrl: 'https://upjn.co.in/status?token=secret',
    });
    expect(corr).not.toContain('9876543210');
    expect(corr).not.toContain('token=secret');
    expect(corr).toContain('https://upjn.co.in/status');
  });

  it('filters sources accurately by query, category, and freshness status', () => {
    expect(filterSources({ statusFilter: 'stale' }).some((s) => s.id === 'src-upjn')).toBe(true);
    expect(filterSources({ statusFilter: 'unavailable' }).length).toBeGreaterThanOrEqual(1);
    expect(filterSources({ statusFilter: 'expired' }).map((s) => s.id)).toEqual([
      'src-expired-seasonal-advisory',
    ]);
    expect(
      filterSources({ category: 'health', query: 'Terminology Reference' }).map((s) => s.id),
    ).toEqual(['src-cdc-advisories']);
    expect(filterSources({ query: 'nonexistent-zz-qq' })).toEqual([]);
  });
});
