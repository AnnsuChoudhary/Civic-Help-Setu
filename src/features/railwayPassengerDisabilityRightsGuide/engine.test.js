import { describe, expect, it } from 'vitest';
import { OFFICIAL_SOURCES } from './catalog.js';
import {
  buildAssistancePlan,
  buildFollowUpCsv,
  buildGapReportDraft,
  buildPrivacySafeDraft,
  buildRedactedExportJson,
  evaluateRefundAndTdrGuidance,
  evaluateSourceFreshness,
  filterOfficialSources,
  resolveJurisdictionPathway,
} from './engine.js';
import { DEFAULT_REFERENCE_DATE } from './schema.js';

describe('evaluateSourceFreshness', () => {
  it('marks current HTTPS official source as verified', () => {
    const src = OFFICIAL_SOURCES.find((s) => s.id === 'src-ir-portal');
    const result = evaluateSourceFreshness(src, DEFAULT_REFERENCE_DATE);
    expect(result.status).toBe('verified');
    expect(result.usableAsOfficialLink).toBe(true);
    expect(result.ageDays).toBe(0);
  });

  it('flags sources older than 180 days as stale', () => {
    const src = OFFICIAL_SOURCES.find((s) => s.id === 'src-sr-helpline-note');
    const result = evaluateSourceFreshness(src, DEFAULT_REFERENCE_DATE);
    expect(result.status).toBe('stale');
    expect(result.ageDays).toBeGreaterThan(180);
  });

  it('handles conflicting, expired, unavailable, missing URL, missing date, and future date transparently', () => {
    const conflicting = evaluateSourceFreshness(
      OFFICIAL_SOURCES.find((s) => s.id === 'src-wl-clerkage-conflict'),
      DEFAULT_REFERENCE_DATE,
    );
    expect(conflicting.status).toBe('conflicting');

    const expired = evaluateSourceFreshness(
      OFFICIAL_SOURCES.find((s) => s.id === 'src-expired-circular-example'),
      DEFAULT_REFERENCE_DATE,
    );
    expect(expired.status).toBe('expired');
    expect(expired.warning).toContain('2026-03-31');

    const unavailable = evaluateSourceFreshness(
      OFFICIAL_SOURCES.find((s) => s.id === 'src-live-station-availability'),
      DEFAULT_REFERENCE_DATE,
    );
    expect(unavailable.status).toBe('unavailable');
    expect(unavailable.usableAsOfficialLink).toBe(false);

    const missingUrl = evaluateSourceFreshness(
      {
        id: 'x',
        title: 'No URL',
        authority: 'Test',
        jurisdiction: 'indian_railways_national',
        url: '',
        lastVerifiedDate: '2026-12-20',
        dataStatus: 'verified',
        dataKind: 'official_reference',
      },
      DEFAULT_REFERENCE_DATE,
    );
    expect(missingUrl.status).toBe('unavailable');
    expect(missingUrl.badgeLabel).toBe('Missing URL');

    const missingDate = evaluateSourceFreshness(
      {
        id: 'y',
        title: 'No Date',
        authority: 'Test',
        jurisdiction: 'indian_railways_national',
        url: 'https://indianrailways.gov.in/',
        lastVerifiedDate: '',
        dataStatus: 'verified',
        dataKind: 'official_reference',
      },
      DEFAULT_REFERENCE_DATE,
    );
    expect(missingDate.status).toBe('stale');
    expect(missingDate.badgeLabel).toBe('Date Missing');

    const futureDate = evaluateSourceFreshness(
      {
        id: 'z',
        title: 'Future',
        authority: 'Test',
        jurisdiction: 'indian_railways_national',
        url: 'https://indianrailways.gov.in/',
        lastVerifiedDate: '2027-02-01',
        dataStatus: 'verified',
        dataKind: 'official_reference',
      },
      DEFAULT_REFERENCE_DATE,
    );
    expect(futureDate.status).toBe('stale');
    expect(futureDate.badgeLabel).toBe('Check Date');

    expect(evaluateSourceFreshness(null).status).toBe('unavailable');
  });
});

describe('filterOfficialSources', () => {
  it('filters by jurisdiction, status, and keyword query and returns empty array when unmatched', () => {
    const statutory = filterOfficialSources({ jurisdiction: 'statutory_disability_body' });
    expect(statutory.some((s) => s.id === 'src-ccpd-court')).toBe(true);
    expect(statutory.every((s) => s.jurisdiction === 'statutory_disability_body')).toBe(true);

    const conflicts = filterOfficialSources({ status: 'conflicting' });
    expect(conflicts.map((s) => s.id)).toContain('src-wl-clerkage-conflict');

    const none = filterOfficialSources({ query: 'nonexistent-keyword-xyz-999' });
    expect(none).toEqual([]);
  });
});

describe('jurisdiction & assistance plan branching', () => {
  it('separates national policy from station-level availability for Indian Railways', () => {
    const plan = buildAssistancePlan({
      jurisdiction: 'indian_railways_national',
      ticketChannel: 'e_ticket',
      needs: ['wheelchair', 'bov'],
      travellingWithEscort: true,
      concessionCategoryId: 'orthopaedic_with_escort',
      stationNote: 'Pune Jn to Dadar',
    });
    expect(plan.ok).toBe(true);
    expect(plan.covered).toBe(true);
    expect(plan.nationalPolicyItems).toHaveLength(2);
    expect(plan.stationAvailabilityChecks).toHaveLength(2);
    expect(plan.stationAvailabilityChecks[0].availabilityStatus).toContain('Not verified live');
    expect(plan.companionConcessionNote).toContain('escort');
    expect(plan.safeguards.isGovernmentAffiliated).toBe(false);
    expect(plan.safeguards.submitsApplicationsOnBehalf).toBe(false);
    expect(plan.safeguards.guaranteesAvailability).toBe(false);
    expect(plan.safeguards.makesMedicalEligibilityDecisions).toBe(false);
  });

  it('handles metro/state rail and international journeys as out of scope', () => {
    const metro = resolveJurisdictionPathway('metro_or_state_rail');
    expect(metro.coveredByIndianRailwaysGuide).toBe(false);
    expect(metro.nonScopeNotice).toContain('Metro');

    const intlPlan = buildAssistancePlan({
      jurisdiction: 'international_non_scope',
      needs: ['wheelchair'],
    });
    expect(intlPlan.ok).toBe(true);
    expect(intlPlan.covered).toBe(false);
    expect(intlPlan.nationalPolicyItems).toEqual([]);
  });

  it('rejects invalid assistance plan dates', () => {
    const bad = buildAssistancePlan({
      jurisdiction: 'indian_railways_national',
      journeyDate: '2026-02-30',
    });
    expect(bad.ok).toBe(false);
    expect(bad.errors.journeyDate).toBeTruthy();
  });
});

describe('evaluateRefundAndTdrGuidance', () => {
  it('separates e-ticket vs PRS counter rules and labels estimates as indicative', () => {
    const eticket = evaluateRefundAndTdrGuidance({
      jurisdiction: 'indian_railways_national',
      ticketChannel: 'e_ticket',
      bookingState: 'confirmed',
      disruptionReason: 'normal_cancel',
      railClass: '3A',
      hoursBeforeDeparture: 60,
      farePaidInr: 1500,
      passengerCount: 1,
      isConcessionalTicket: true,
    });
    expect(eticket.ok).toBe(true);
    expect(eticket.isIndicativeEstimate).toBe(true);
    expect(eticket.defersToOfficialTransactionStatus).toBe(true);
    expect(eticket.estimateLabel).toContain('INDICATIVE ESTIMATE ONLY');
    expect(eticket.channelRule).toContain('IRCTC E-Ticket');
    expect(eticket.indicativeEstimate.estimatedBaseDeductionInr).toBe(180);
    expect(eticket.indicativeEstimate.estimatedIndicativeRefundInr).toBe(1320);
    expect(eticket.conflictsAndCaveats.some((c) => c.includes('GST'))).toBe(true);
    expect(eticket.conflictsAndCaveats.some((c) => c.includes('concessional'))).toBe(true);

    const counter = evaluateRefundAndTdrGuidance({
      jurisdiction: 'indian_railways_national',
      ticketChannel: 'counter_ticket',
      bookingState: 'confirmed',
      disruptionReason: 'normal_cancel',
      railClass: 'SL',
      hoursBeforeDeparture: 24,
      farePaidInr: 800,
      passengerCount: 1,
    });
    expect(counter.channelRule).toContain('PRS Counter Ticket');
    expect(counter.indicativeEstimate.estimatedBaseDeductionInr).toBe(200);
    expect(counter.indicativeEstimate.estimatedIndicativeRefundInr).toBe(600);
  });

  it('handles 12-4h, <4h, Tatkal, RAC/WL clerkage conflict, and partially used journeys', () => {
    const slab12to4 = evaluateRefundAndTdrGuidance({
      jurisdiction: 'indian_railways_national',
      ticketChannel: 'e_ticket',
      bookingState: 'confirmed',
      disruptionReason: 'normal_cancel',
      railClass: 'SL',
      hoursBeforeDeparture: 8,
      farePaidInr: 600,
      passengerCount: 1,
    });
    expect(slab12to4.indicativeEstimate.estimatedBaseDeductionInr).toBe(300);

    const pastCutoff = evaluateRefundAndTdrGuidance({
      jurisdiction: 'indian_railways_national',
      ticketChannel: 'e_ticket',
      bookingState: 'confirmed',
      disruptionReason: 'normal_cancel',
      railClass: 'SL',
      hoursBeforeDeparture: 2,
      farePaidInr: 600,
      passengerCount: 1,
    });
    expect(pastCutoff.indicativeEstimate.estimatedIndicativeRefundInr).toBe(0);

    const tatkal = evaluateRefundAndTdrGuidance({
      jurisdiction: 'indian_railways_national',
      ticketChannel: 'e_ticket',
      bookingState: 'tatkal',
      disruptionReason: 'normal_cancel',
      railClass: '3A',
      farePaidInr: 1600,
      passengerCount: 1,
    });
    expect(tatkal.statusLabel).toContain('Tatkal');
    expect(tatkal.indicativeEstimate.estimatedIndicativeRefundInr).toBe(0);

    const wl = evaluateRefundAndTdrGuidance({
      jurisdiction: 'indian_railways_national',
      ticketChannel: 'e_ticket',
      bookingState: 'waitlisted',
      disruptionReason: 'normal_cancel',
      railClass: '3A',
      hoursBeforeDeparture: 6,
      farePaidInr: 1200,
      passengerCount: 2,
    });
    expect(wl.indicativeEstimate.estimatedBaseDeductionInr).toBe(120);
    expect(wl.conflictsAndCaveats.some((c) => c.includes('₹20'))).toBe(true);

    const wlLate = evaluateRefundAndTdrGuidance({
      jurisdiction: 'indian_railways_national',
      ticketChannel: 'counter_ticket',
      bookingState: 'rac',
      disruptionReason: 'normal_cancel',
      railClass: 'SL',
      hoursBeforeDeparture: 0.25,
    });
    expect(wlLate.statusLabel).toContain('30-Minute Cutoff');

    const partial = evaluateRefundAndTdrGuidance({
      jurisdiction: 'indian_railways_national',
      ticketChannel: 'e_ticket',
      bookingState: 'partially_used',
      disruptionReason: 'normal_cancel',
      railClass: '3A',
    });
    expect(partial.requiresCertificate).toBe(true);
  });

  it('handles TDR disruption reasons and non-Indian-Railways jurisdictions', () => {
    const cancelled = evaluateRefundAndTdrGuidance({
      jurisdiction: 'indian_railways_national',
      ticketChannel: 'e_ticket',
      bookingState: 'confirmed',
      disruptionReason: 'train_cancelled',
      railClass: 'SL',
      farePaidInr: 500,
      passengerCount: 1,
    });
    expect(cancelled.indicativeEstimate.estimatedIndicativeRefundInr).toBe(500);
    expect(cancelled.tdrAction).toContain('No manual TDR needed');

    const acFail = evaluateRefundAndTdrGuidance({
      jurisdiction: 'indian_railways_national',
      ticketChannel: 'counter_ticket',
      bookingState: 'confirmed',
      disruptionReason: 'ac_failure',
      railClass: '3A',
    });
    expect(acFail.requiresCertificate).toBe(true);
    expect(acFail.deadline).toContain('20 hours');

    const metro = evaluateRefundAndTdrGuidance({
      jurisdiction: 'metro_or_state_rail',
    });
    expect(metro.covered).toBe(false);
    expect(metro.indicativeEstimate).toBeNull();
  });

  it('returns validation errors for missing hours or out-of-range fare', () => {
    const bad = evaluateRefundAndTdrGuidance({
      jurisdiction: 'indian_railways_national',
      ticketChannel: 'e_ticket',
      bookingState: 'confirmed',
      disruptionReason: 'normal_cancel',
      hoursBeforeDeparture: '',
      farePaidInr: -50,
      passengerCount: 9,
    });
    expect(bad.ok).toBe(false);
    expect(bad.errors.hoursBeforeDeparture).toBeTruthy();
    expect(bad.errors.farePaidInr).toBeTruthy();
    expect(bad.errors.passengerCount).toBeTruthy();
  });
});

describe('drafts, CSV safety, JSON export, and gap reports', () => {
  it('redacts sensitive identifiers in drafts and neutralizes CSV formula injection', () => {
    const draft = buildPrivacySafeDraft({
      draftKind: 'refund_grievance',
      station: 'Pune Jn PNR 2415678901',
      summary: 'UDID: MH12345678901 diagnosis: back pain email test@example.org',
    });
    expect(draft).not.toContain('2415678901');
    expect(draft).not.toContain('MH12345678901');
    expect(draft).not.toContain('test@example.org');
    expect(draft).toContain('NOT submitted automatically');

    const csv = buildFollowUpCsv([
      { date: '2026-12-29', stage: 'planned', title: '=SUM(A1:A2)', nextActionDate: '', note: '+cmd' },
    ]);
    expect(csv).toContain('"\'=SUM(A1:A2)"');
    expect(csv).toContain('"\'+cmd"');

    const json = JSON.parse(
      buildRedactedExportJson({
        pnr: '2415678901',
        upload: 'secret-file',
        note: 'Call 9876543210',
      }),
    );
    expect(json.pnr).toBeUndefined();
    expect(json.upload).toBeUndefined();
    expect(json.note).not.toContain('9876543210');
  });

  it('validates and builds sanitized gap reports', () => {
    const invalid = buildGapReportDraft({ sourceId: '', issueType: 'broken_link', summary: 'short' });
    expect(invalid.ok).toBe(false);

    const valid = buildGapReportDraft({
      sourceId: 'src-sr-helpline-note',
      issueType: 'outdated_rule',
      proposedOfficialUrl: 'https://indianrailways.gov.in/',
      summary: 'Zonal contact page moved; PNR 2415678901 removed.',
    });
    expect(valid.ok).toBe(true);
    expect(valid.markdown).not.toContain('2415678901');
    expect(valid.markdown).toContain('https://indianrailways.gov.in/');
  });
});
