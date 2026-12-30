import { describe, expect, it } from 'vitest';
import {
  DOCUMENT_CHECKLIST,
  OFFICIAL_SOURCES,
} from './catalog.js';
import {
  buildCorrectionDraft,
  buildSafeDraftText,
  computeChecklistProgress,
  evaluateSourceFreshness,
  explainClaimStatus,
  exportEntriesCsv,
  exportEntriesJson,
  filterSourcesDirectory,
  resolveDisputeRoute,
} from './engine.js';

describe('evaluateSourceFreshness', () => {
  it('classifies fresh, aging, stale, future-dated, missing date, unavailable, conflicting, and superseded states', () => {
    const ref = '2026-12-30';

    expect(
      evaluateSourceFreshness(
        { url: 'https://pmjay.gov.in/', lastVerifiedDate: '2026-12-01', dataStatus: 'verified' },
        ref
      ).status
    ).toBe('fresh');

    expect(
      evaluateSourceFreshness(
        { url: 'https://pmjay.gov.in/', lastVerifiedDate: '2026-09-01', dataStatus: 'verified' },
        ref
      ).status
    ).toBe('aging');

    const stale = evaluateSourceFreshness(
      { url: 'https://www.sachis.in/', lastVerifiedDate: '2026-04-15', dataStatus: 'verified' },
      ref
    );
    expect(stale.status).toBe('stale');
    expect(stale.needsReview).toBe(true);
    expect(stale.ageDays).toBeGreaterThan(180);

    expect(
      evaluateSourceFreshness(
        { url: 'https://pmjay.gov.in/', lastVerifiedDate: '2027-01-15', dataStatus: 'verified' },
        ref
      ).status
    ).toBe('future_dated');

    expect(
      evaluateSourceFreshness(
        { url: 'https://pmjay.gov.in/', lastVerifiedDate: '', dataStatus: 'verified' },
        ref
      ).status
    ).toBe('unverified');

    expect(
      evaluateSourceFreshness(
        { url: 'http://insecure.gov.in/', lastVerifiedDate: '2026-12-30', dataStatus: 'verified' },
        ref
      ).status
    ).toBe('unavailable');

    expect(
      evaluateSourceFreshness(
        { url: '', lastVerifiedDate: '', dataStatus: 'unavailable' },
        ref
      ).status
    ).toBe('unavailable');

    expect(
      evaluateSourceFreshness(
        { url: 'https://cgrms.nha.gov.in/', lastVerifiedDate: '2026-12-30', dataStatus: 'conflicting' },
        ref
      ).status
    ).toBe('conflicting');

    expect(
      evaluateSourceFreshness(
        { url: 'https://pmjay.gov.in/', lastVerifiedDate: '2026-01-01', dataStatus: 'superseded' },
        ref
      ).status
    ).toBe('superseded');

    expect(evaluateSourceFreshness(null, ref).status).toBe('unavailable');
  });
});

describe('resolveDisputeRoute jurisdiction variations', () => {
  it('routes central employee schemes (CGHS, ECHS, ESIC) to central authorities', () => {
    const cghs = resolveDisputeRoute({
      stateId: 'maharashtra',
      schemeTier: 'cghs',
      disputeType: 'claim_rejection',
      localContext: 'private_empanelled',
      hasWrittenRejection: true,
    });
    expect(cghs.primaryLevel).toBe('central');
    expect(cghs.primaryAuthority).toContain('CGHS');
    expect(cghs.sources.some((s) => s.id === 'src-cghs')).toBe(true);

    const echs = resolveDisputeRoute({
      stateId: 'delhi',
      schemeTier: 'echs',
      disputeType: 'preauth_denied',
      localContext: 'private_empanelled',
    });
    expect(echs.primaryAuthority).toContain('ECHS');

    const esic = resolveDisputeRoute({
      stateId: 'karnataka',
      schemeTier: 'esic',
      disputeType: 'cashless_refusal',
      localContext: 'district_hospital_sha',
    });
    expect(esic.primaryAuthority).toContain('ESIC');
  });

  it('routes local body health clinics to local body level and shows all 4 government tiers', () => {
    const route = resolveDisputeRoute({
      stateId: 'kerala',
      schemeTier: 'local_body_health',
      disputeType: 'cashless_refusal',
      localContext: 'urban_local_body',
    });
    expect(route.primaryLevel).toBe('local_body');
    const levels = route.jurisdictionMatrix.map((m) => m.level);
    expect(levels).toEqual(['central', 'state', 'district', 'local_body']);
  });

  it('flags state-only vs PM-JAY jurisdiction conflict and portability caveat for West Bengal', () => {
    const route = resolveDisputeRoute({
      stateId: 'west_bengal',
      schemeTier: 'pmjay',
      disputeType: 'portability_mismatch',
      localContext: 'private_empanelled',
      hasWrittenRejection: false,
    });
    const codes = route.warnings.map((w) => w.code);
    expect(codes).toContain('state_only_vs_pmjay_conflict');
    expect(codes).toContain('portability_not_automatic');
    expect(codes).toContain('missing_written_record');
  });

  it('routes provider-side empanelment disputes to SHA Empanelment Committee & HEM', () => {
    const route = resolveDisputeRoute({
      stateId: 'tamil_nadu',
      schemeTier: 'pmjay',
      disputeType: 'empanelment_dispute_provider',
      localContext: 'provider_facility',
    });
    expect(route.isProvider).toBe(true);
    expect(route.primaryLevel).toBe('state');
    expect(route.primaryAuthority).toContain('HEM');
    expect(route.warnings.some((w) => w.code === 'provider_track')).toBe(true);
  });

  it('triggers critical emergency banner and flags stale UP SACHIS source', () => {
    const route = resolveDisputeRoute(
      {
        stateId: 'uttar_pradesh',
        schemeTier: 'pmjay',
        disputeType: 'preauth_denied',
        localContext: 'private_empanelled',
        isEmergency: true,
        hasWrittenRejection: true,
      },
      '2026-12-30'
    );
    expect(route.warnings.some((w) => w.severity === 'critical' && w.code === 'emergency_care_first')).toBe(true);
    expect(route.warnings.some((w) => w.code === 'stale_or_unverified_sources')).toBe(true);
    expect(route.sources.find((s) => s.id === 'src-sha-uttar-pradesh')?.freshness.status).toBe('stale');
  });

  it('falls back gracefully for unknown state IDs', () => {
    const route = resolveDisputeRoute({
      stateId: 'non_existent_state',
      schemeTier: 'pmjay',
      disputeType: 'claim_rejection',
      localContext: 'rural_phc_chc',
    });
    expect(route.stateProfile.id).toBe('other_state_ut');
    expect(route.notAGovernmentDecision).toBe(true);
  });
});

describe('status explainer, checklist, filters, draft, exports, and correction draft', () => {
  it('explains verbal refusal vs formal rejection without legal determination', () => {
    const verbal = explainClaimStatus('verbal_refusal', { writtenOrderSeen: false, portalChecked: false });
    expect(verbal.isLegalDetermination).toBe(false);
    expect(verbal.outcomeGuarantee).toBe(false);
    expect(verbal.confidenceNote).toContain('Low clarity');

    const formal = explainClaimStatus('claim_rejected_coding', { writtenOrderSeen: true, portalChecked: true });
    expect(formal.confidenceNote).toContain('Higher clarity');
  });

  it('computes checklist progress accurately', () => {
    const progress = computeChecklistProgress(DOCUMENT_CHECKLIST, ['doc-written-rejection', 'doc-itemised-bills']);
    expect(progress.completed).toBe(2);
    expect(progress.total).toBe(DOCUMENT_CHECKLIST.length);
    expect(progress.percent).toBeGreaterThan(0);
    expect(progress.requiredRemaining).toBeLessThan(progress.requiredTotal);
  });

  it('filters sources directory cleanly including illustrative edge cases', () => {
    const edgeCases = filterSourcesDirectory(OFFICIAL_SOURCES, { dataKind: 'illustrative_edge_case' });
    expect(edgeCases.length).toBeGreaterThanOrEqual(2);

    const needsReview = filterSourcesDirectory(OFFICIAL_SOURCES, { freshness: 'needs_review' }, '2026-12-30');
    expect(needsReview.some((s) => s.id === 'src-sha-uttar-pradesh')).toBe(true);
    expect(needsReview.some((s) => s.id === 'src-edge-legacy-http')).toBe(true);
    expect(needsReview.some((s) => s.id === 'src-edge-conflicting-dual')).toBe(true);

    const none = filterSourcesDirectory(OFFICIAL_SOURCES, { query: 'zzzz-no-such-authority-123' });
    expect(none).toHaveLength(0);
  });

  it('redacts sensitive data inside generated draft, JSON export, CSV export, and correction report', () => {
    const route = resolveDisputeRoute({
      stateId: 'maharashtra',
      schemeTier: 'pmjay',
      disputeType: 'claim_rejection',
      localContext: 'private_empanelled',
    });

    const draft = buildSafeDraftText(route, {
      districtHint: 'Pune',
      hospitalRole: 'Ayushman Desk',
      incidentDate: '2026-12-20',
      issueSummary: 'Patient name: Ravi Kumar, Aadhaar 1234 5678 9012, PMJAY-AB123456, OTP: 458912, email test@example.com',
    });
    expect(draft).not.toContain('Ravi Kumar');
    expect(draft).not.toContain('1234 5678 9012');
    expect(draft).not.toContain('AB123456');
    expect(draft).not.toContain('458912');
    expect(draft).not.toContain('test@example.com');

    const entries = [
      {
        id: '1',
        shortLabel: '=SUM(A1:A2) Case',
        districtHint: 'Mumbai',
        stateId: 'maharashtra',
        schemeTier: 'pmjay',
        disputeType: 'claim_rejection',
        localContext: 'private_empanelled',
        stage: 'dgrc_submitted',
        eventDate: '2026-12-10',
        nextReviewDate: '2026-12-25',
        safeNotes: 'Call +91 9876543210 or check CLAIM-998877',
        writtenNoticeReceived: true,
      },
    ];

    const csv = exportEntriesCsv(entries);
    expect(csv).toContain(`"'=SUM(A1:A2) Case"`);
    expect(csv).not.toContain('9876543210');
    expect(csv).not.toContain('998877');

    const json = exportEntriesJson(entries);
    expect(json).toContain('local_draft_unverified');
    expect(json).not.toContain('9876543210');

    const corr = buildCorrectionDraft({
      issueType: 'broken_link',
      sourceId: 'src-sha-uttar-pradesh',
      geography: 'UP',
      suggestedUrl: 'http://insecure.gov.in/',
      verifiedOn: '2026-12-30',
      description: 'Portal moved; contact me at user@example.org or 9876543210',
    });
    expect(corr).not.toContain('http://insecure.gov.in/');
    expect(corr).not.toContain('user@example.org');
    expect(corr).not.toContain('9876543210');
  });
});
