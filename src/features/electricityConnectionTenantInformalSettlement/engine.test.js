import { describe, expect, it } from 'vitest';
import {
  buildCorrectionIssueDraft,
  buildFollowUpExportCsv,
  buildFollowUpExportJson,
  buildPrivacySafePrepDraft,
  compareJurisdictions,
  evaluateSourceFreshness,
  filterOccupancyDocuments,
  getSourceById,
  listAssessedSources,
  resolveConnectionGuidance,
  resolveTimelineGuidance,
} from './engine.js';

describe('evaluateSourceFreshness', () => {
  it('flags verified sources older than 180 days as stale', () => {
    const puvvnl = getSourceById('src-puvvnl-up');
    const result = evaluateSourceFreshness(puvvnl, '2026-12-29');
    expect(result.effectiveStatus).toBe('stale');
    expect(result.isStale).toBe(true);
    expect(result.daysSinceVerification).toBeGreaterThan(180);
    expect(result.needsAttention).toBe(true);
  });

  it('keeps recent verified sources as verified', () => {
    const act = getSourceById('src-ea2003-s43');
    const result = evaluateSourceFreshness(act, '2026-12-29');
    expect(result.effectiveStatus).toBe('verified');
    expect(result.hasSafeUrl).toBe(true);
    expect(result.needsAttention).toBe(false);
  });

  it('handles missing, conflicting, superseded, unavailable, and malformed records transparently', () => {
    expect(evaluateSourceFreshness(null).effectiveStatus).toBe('missing');
    expect(
      evaluateSourceFreshness(getSourceById('src-edge-superseded-cea-2010'), '2026-12-29')
        .effectiveStatus
    ).toBe('superseded');
    expect(
      evaluateSourceFreshness(getSourceById('src-edge-conflicting-desk'), '2026-12-29')
        .effectiveStatus
    ).toBe('conflicting');
    expect(
      evaluateSourceFreshness(getSourceById('src-edge-unavailable-fee-pdf'), '2026-12-29')
        .effectiveStatus
    ).toBe('unavailable');
    expect(
      evaluateSourceFreshness(getSourceById('src-edge-missing-state-profile'), '2026-12-29')
        .effectiveStatus
    ).toBe('missing');

    // Non-HTTPS URL is blocked and marked unavailable
    const insecure = evaluateSourceFreshness(
      {
        id: 'test-http',
        title: 'Insecure',
        sourceUrl: 'http://example.org/file',
        lastVerifiedDate: '2026-12-01',
        dataStatus: 'verified',
      },
      '2026-12-29'
    );
    expect(insecure.hasInvalidNonHttps).toBe(true);
    expect(insecure.safeUrl).toBe('');
    expect(insecure.effectiveStatus).toBe('unavailable');

    // Future-dated verification anomaly turns conflicting
    const future = evaluateSourceFreshness(
      {
        id: 'test-future',
        title: 'Future',
        sourceUrl: 'https://www.derc.gov.in/',
        lastVerifiedDate: '2027-06-01',
        dataStatus: 'verified',
      },
      '2026-12-29'
    );
    expect(future.effectiveStatus).toBe('conflicting');
    expect(future.needsAttention).toBe(true);

    // Verified status with missing lastVerifiedDate turns missing
    const noDate = evaluateSourceFreshness(
      {
        id: 'test-nodate',
        title: 'No date',
        sourceUrl: 'https://www.derc.gov.in/',
        lastVerifiedDate: null,
        dataStatus: 'verified',
      },
      '2026-12-29'
    );
    expect(noDate.effectiveStatus).toBe('missing');

    // Invalid calendar date turns conflicting
    const badDate = evaluateSourceFreshness(
      {
        id: 'test-baddate',
        title: 'Bad date',
        sourceUrl: 'https://www.derc.gov.in/',
        lastVerifiedDate: '2026-02-30',
        dataStatus: 'verified',
      },
      '2026-12-29'
    );
    expect(badDate.effectiveStatus).toBe('conflicting');
  });
});

describe('resolveTimelineGuidance', () => {
  it('returns 2024 Amendment Rules vs 2020 baseline for existing-line areas', () => {
    expect(
      resolveTimelineGuidance({
        areaType: 'metro',
        hasExistingLine: true,
        tenancySituation: 'tenant_no_noc',
      })
    ).toMatchObject({
      mode: 'standard_existing_line',
      amendment2024Days: 3,
      baseline2020Days: 7,
    });

    expect(
      resolveTimelineGuidance({
        areaType: 'municipal',
        hasExistingLine: true,
        tenancySituation: 'tenant_with_consent',
      }).amendment2024Days
    ).toBe(7);

    expect(
      resolveTimelineGuidance({
        areaType: 'rural',
        hasExistingLine: true,
        tenancySituation: 'tenant_with_consent',
      }).amendment2024Days
    ).toBe(15);

    expect(
      resolveTimelineGuidance({
        areaType: 'rural_hilly',
        hasExistingLine: true,
        tenancySituation: 'tenant_with_consent',
      }).amendment2024Days
    ).toBe(30);
  });

  it('switches to mains-extension / un-electrified proviso when no line exists', () => {
    const res = resolveTimelineGuidance({
      areaType: 'metro',
      hasExistingLine: false,
      tenancySituation: 'tenant_with_consent',
    });
    expect(res.mode).toBe('extension_or_unelectrified_proviso');
    expect(res.amendment2024Days).toBeNull();

    const hamlet = resolveTimelineGuidance({
      areaType: 'rural',
      hasExistingLine: true,
      tenancySituation: 'rural_unelectrified',
    });
    expect(hamlet.mode).toBe('extension_or_unelectrified_proviso');
  });
});

describe('resolveConnectionGuidance — branching & jurisdiction differences', () => {
  it('never promises eligibility and separates legal requirements from utility practices', () => {
    const res = resolveConnectionGuidance({
      stateId: 'delhi',
      tenancySituation: 'tenant_no_noc',
      areaType: 'metro',
      connectionScenario: 'new_domestic',
      hasExistingLine: true,
    });
    expect(res.ok).toBe(true);
    expect(res.eligibilityPromise).toBe(false);
    expect(res.legalRequirements.length).toBeGreaterThanOrEqual(4);
    expect(res.utilityPractices.length).toBeGreaterThanOrEqual(2);
    expect(res.legalRequirements.some((r) => r.id === 'leg-delhi-title')).toBe(true);
  });

  it('applies Delhi JJ cluster Reg. 10(3)(ix) only to Delhi and not other States', () => {
    const delhiJj = resolveConnectionGuidance({
      stateId: 'delhi',
      tenancySituation: 'informal_settlement_cluster',
      areaType: 'metro',
    });
    expect(delhiJj.verifiedDocuments.some((d) => d.id === 'doc-jj-ration-voter')).toBe(true);

    const mhJj = resolveConnectionGuidance({
      stateId: 'maharashtra',
      tenancySituation: 'informal_settlement_cluster',
      areaType: 'municipal',
    });
    expect(mhJj.verifiedDocuments.some((d) => d.id === 'doc-jj-ration-voter')).toBe(false);
    expect(mhJj.caveatsAndGaps.some((g) => g.kind === 'missing_local_rule')).toBe(true);
  });

  it('captures Tamil Nadu Reg. 27 Form-6 and 2x deposit, UP Annexure 4.2 stale flag, and WB wayleave', () => {
    const tn = resolveConnectionGuidance({
      stateId: 'tamil_nadu',
      tenancySituation: 'tenant_no_noc',
      areaType: 'metro',
    });
    expect(tn.legalRequirements.some((r) => r.id === 'leg-tn-r27')).toBe(true);
    expect(tn.feeTransparency).toContain('2×');
    expect(tn.verifiedDocuments.some((d) => d.id === 'doc-indemnity-bond-tn-form6')).toBe(true);

    const up = resolveConnectionGuidance({
      stateId: 'uttar_pradesh',
      tenancySituation: 'tenant_no_noc',
      areaType: 'municipal',
      referenceDate: '2026-12-29',
    });
    expect(up.legalRequirements.some((r) => r.id === 'leg-up-c44')).toBe(true);
    expect(up.staleOrGapCount).toBeGreaterThanOrEqual(1);

    const wb = resolveConnectionGuidance({
      stateId: 'west_bengal',
      tenancySituation: 'tenant_no_noc',
      areaType: 'municipal',
    });
    expect(wb.utilityPractices.some((p) => p.id === 'prac-wb-wayleave')).toBe(true);
    expect(wb.verifiedDocuments.some((d) => d.id === 'doc-wb-wayleave')).toBe(true);
  });

  it('handles Odisha caveat, Karnataka partial verification, Rajasthan arrears notice, and fallback State honestly', () => {
    const od = resolveConnectionGuidance({
      stateId: 'odisha',
      tenancySituation: 'tenant_no_noc',
      areaType: 'municipal',
    });
    expect(od.legalRequirements.some((r) => r.id === 'leg-od-r14')).toBe(true);
    expect(od.stateProfile.supportsIndemnityBypass).toBe(false);

    const ka = resolveConnectionGuidance({
      stateId: 'karnataka',
      tenancySituation: 'tenant_no_noc',
      areaType: 'metro',
    });
    expect(ka.outcomeStatus).toBe('jurisdiction_verification_required');

    const rj = resolveConnectionGuidance({
      stateId: 'rajasthan',
      tenancySituation: 'previous_arrears_dispute',
      areaType: 'municipal',
      hasPreviousArrears: true,
    });
    expect(rj.caveatsAndGaps.some((g) => g.text.includes('speaking order'))).toBe(true);

    const fallback = resolveConnectionGuidance({
      stateId: 'unlisted_state',
      tenancySituation: 'informal_settlement_cluster',
      areaType: 'rural',
    });
    expect(fallback.stateProfile.id).toBe('other_state_fallback');
    expect(fallback.verifiedDocuments.length).toBe(0);
    expect(fallback.caveatsAndGaps.some((g) => g.kind === 'missing_profile')).toBe(true);
  });

  it('prioritizes emergency safety when live hazard is checked and adds conditional Model Tenancy Act warning for landlord cutoff', () => {
    const res = resolveConnectionGuidance({
      stateId: 'delhi',
      tenancySituation: 'shared_submeter_dispute',
      areaType: 'metro',
      landlordWithholdingPower: true,
      hasLiveHazard: true,
    });
    expect(res.outcomeStatus).toBe('emergency_safety_first');
    expect(res.priorityEmergency).toBe(true);
    expect(res.legalRequirements.some((r) => r.id === 'leg-mta-conditional')).toBe(true);
    expect(res.caveatsAndGaps.some((g) => g.kind === 'jurisdiction_check')).toBe(true);
  });

  it('returns validation failure cleanly on invalid inputs', () => {
    const res = resolveConnectionGuidance({
      stateId: 'delhi',
      tenancySituation: 'not_a_situation',
      areaType: 'metro',
    });
    expect(res.ok).toBe(false);
    expect(res.eligibilityPromise).toBe(false);
    expect(res.errors.length).toBeGreaterThan(0);
  });
});

describe('filterOccupancyDocuments & compareJurisdictions', () => {
  it('never places unverified or insufficient-alone items inside verifiedDocuments', () => {
    const res = filterOccupancyDocuments({
      stateId: 'other_state_fallback',
      tenancySituation: 'informal_settlement_cluster',
    });
    expect(res.verifiedDocuments).toHaveLength(0);
    expect(res.checkWithUtility.length).toBeGreaterThanOrEqual(1);
    expect(res.notSufficientAlone.length).toBeGreaterThanOrEqual(1);
  });

  it('compares up to 3 unique jurisdictions side-by-side', () => {
    const rows = compareJurisdictions(
      ['delhi', 'tamil_nadu', 'uttar_pradesh', 'gujarat'],
      'tenant_no_noc',
      '2026-12-29'
    );
    expect(rows).toHaveLength(3);
    expect(rows[0].stateId).toBe('delhi');
    expect(rows[0].supportsJjClusterAltProof).toBe(true);
    expect(rows[1].specialDepositMultiplier).toContain('2×');
    expect(rows[2].hasStaleSource).toBe(true);
  });
});

describe('drafts, exports & source listing', () => {
  it('prep note includes explicit non-application disclaimer and redacts personal identifiers', () => {
    const guidance = resolveConnectionGuidance({
      stateId: 'delhi',
      tenancySituation: 'tenant_no_noc',
      areaType: 'metro',
    });
    const draft = buildPrivacySafePrepDraft({
      guidance,
      customNote: 'Call me at 9876543210, CA no 123456789012',
      checkedSafetyIds: ['safe-no-hooking'],
    });
    expect(draft).toContain('NOT AN OFFICIAL APPLICATION');
    expect(draft).toContain('Eligibility is NOT guaranteed');
    expect(draft).not.toContain('9876543210');
    expect(draft).not.toContain('123456789012');
  });

  it('neutralizes CSV formula injection and outputs valid JSON export', () => {
    const entries = [
      {
        shortLabel: '=CMD|calc',
        stateId: 'delhi',
        tenancySituation: 'tenant_no_noc',
        stage: 'preparing_documents',
        submittedDate: '2026-12-01',
        nextFollowUpDate: '2026-12-10',
        notes: '+SUM(1,2)',
      },
    ];
    const csv = buildFollowUpExportCsv(entries);
    expect(csv).toContain(`"'=CMD|calc"`);
    expect(csv).toContain(`"'+SUM(1,2)"`);

    const parsed = JSON.parse(buildFollowUpExportJson(entries));
    expect(parsed.dataKind).toBe('local_draft_unverified');
    expect(parsed.entries).toHaveLength(1);
  });

  it('validates correction drafts and filters assessed sources cleanly', () => {
    expect(buildCorrectionIssueDraft({ issueType: 'broken_official_link', note: 'too short' }).ok).toBe(
      false
    );
    const valid = buildCorrectionIssueDraft({
      issueType: 'broken_official_link',
      stateName: 'Kerala',
      officialUrl: 'https://www.erckerala.org/?ref=secret',
      note: 'Updated URL for KSERC Supply Code tenant clause call 9876543210.',
    });
    expect(valid.ok).toBe(true);
    expect(valid.markdown).not.toContain('9876543210');
    expect(valid.markdown).not.toContain('ref=secret');

    const staleOnly = listAssessedSources({ referenceDate: '2026-12-29', statusFilter: 'stale' });
    expect(staleOnly.some((s) => s.id === 'src-puvvnl-up')).toBe(true);

    const searchDer = listAssessedSources({ query: 'DERC' });
    expect(searchDer.some((s) => s.id === 'src-derc-2017')).toBe(true);
  });
});
