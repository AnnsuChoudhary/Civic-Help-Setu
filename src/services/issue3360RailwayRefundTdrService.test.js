import { describe, expect, it } from 'vitest';
import {
  CHANNEL_SEPARATION_RULES,
  CHECKLIST_DOMAINS,
  CONFIRMED_CANCELLATION_SLABS,
  INDICATIVE_REFUND_DISCLAIMER,
  ISSUE_3360_METADATA,
  JOURNEY_BOOKING_STATES,
  JOURNEY_STATE_PROCEDURES,
  LOCAL_JOURNEY_CHECKLIST_ITEMS,
  NO_CREDENTIALS_POLICY,
  OFFICIAL_RAILWAY_REFUND_SOURCES,
  RAILWAY_VS_AIRLINE_GUIDANCE_DISTINCTION,
  RAIL_CLASS_MINIMUM_CHARGES,
  RESERVED_CLERKAGE_CHARGE_INR,
  TDR_SCENARIO_RULES,
  TICKET_CHANNELS,
  buildOfflineRefundPrepSheetHtml,
  detectCredentialsOrPii,
  escapeHtml,
  estimateIndicativeRefund,
  evaluateLocalJourneyChecklist,
  evaluateSourceFreshness,
  getCancellationAndTdrGuidance,
  getRailwayRefundTdrNavigatorOverview,
  preventCredentialCollection,
  redactCredentialsAndPii,
  sanitizeLocalJourneyPayload,
} from './issue3360RailwayRefundTdrService.js';

describe('issue3360RailwayRefundTdrService', () => {
  it('explicitly distinguishes Indian Railways / IRCTC rules from airline disruption guidance', () => {
    expect(ISSUE_3360_METADATA.issueNumber).toBe(3360);
    expect(ISSUE_3360_METADATA.distinctFromAirlineGuidance).toBe(true);
    expect(ISSUE_3360_METADATA.requestsLoginCredentials).toBe(false);
    expect(ISSUE_3360_METADATA.labelsEstimatesAsIndicative).toBe(true);
    expect(ISSUE_3360_METADATA.defersToOfficialTransactionStatus).toBe(true);

    expect(RAILWAY_VS_AIRLINE_GUIDANCE_DISTINCTION.summary).toMatch(/DGCA/i);
    expect(RAILWAY_VS_AIRLINE_GUIDANCE_DISTINCTION.keyDifferences.length).toBeGreaterThanOrEqual(4);

    const guidance = getCancellationAndTdrGuidance();
    expect(guidance.distinctFromAirlineGuidance).toBe(true);
    expect(guidance.railwayVsAirlineDistinction.keyDifferences.some((d) => /hotel|meal/i.test(d.airlineGuidanceContrast))).toBe(true);
  });

  it('separates e-ticket, counter-ticket, waitlisted, RAC, confirmed, and partially used journeys', () => {
    expect(CHANNEL_SEPARATION_RULES.map((c) => c.channel)).toEqual([
      TICKET_CHANNELS.E_TICKET,
      TICKET_CHANNELS.COUNTER_TICKET,
    ]);

    const eTicketRule = CHANNEL_SEPARATION_RULES.find((c) => c.channel === TICKET_CHANNELS.E_TICKET);
    const counterRule = CHANNEL_SEPARATION_RULES.find((c) => c.channel === TICKET_CHANNELS.COUNTER_TICKET);

    expect(eTicketRule.cancellationMethod).toMatch(/online/i);
    expect(eTicketRule.waitlistDropRule).toMatch(/automatically cancelled/i);
    expect(counterRule.tdrMethod).toMatch(/NOT available/i);
    expect(counterRule.waitlistDropRule).toMatch(/NOT automatically refunded/i);

    expect(JOURNEY_STATE_PROCEDURES.map((s) => s.state)).toEqual([
      JOURNEY_BOOKING_STATES.CONFIRMED,
      JOURNEY_BOOKING_STATES.RAC,
      JOURNEY_BOOKING_STATES.WAITLISTED,
      JOURNEY_BOOKING_STATES.PARTIALLY_USED,
    ]);

    const eGuidance = getCancellationAndTdrGuidance({
      channel: TICKET_CHANNELS.E_TICKET,
      bookingState: JOURNEY_BOOKING_STATES.PARTIALLY_USED,
    });
    expect(eGuidance.channelGuidance).toHaveLength(1);
    expect(eGuidance.stateGuidance).toHaveLength(1);
    expect(eGuidance.stateGuidance[0].tdrEligibility).toMatch(/GC\/EFT/i);
  });

  it('provides deadlines, deductions, TDR scenarios, and verified official source links', () => {
    expect(CONFIRMED_CANCELLATION_SLABS).toHaveLength(4);
    expect(RAIL_CLASS_MINIMUM_CHARGES['1A'].flatChargeInr).toBe(240);
    expect(RAIL_CLASS_MINIMUM_CHARGES['2A'].flatChargeInr).toBe(200);
    expect(RAIL_CLASS_MINIMUM_CHARGES['3A'].flatChargeInr).toBe(180);
    expect(RAIL_CLASS_MINIMUM_CHARGES.SL.flatChargeInr).toBe(120);
    expect(RAIL_CLASS_MINIMUM_CHARGES['2S'].flatChargeInr).toBe(60);
    expect(RESERVED_CLERKAGE_CHARGE_INR).toBe(60);

    expect(TDR_SCENARIO_RULES.length).toBeGreaterThanOrEqual(7);
    const lateRule = TDR_SCENARIO_RULES.find((r) => r.id === 'train_late_more_than_3_hours');
    expect(lateRule.deadline).toMatch(/BEFORE actual departure/i);

    const partialRule = TDR_SCENARIO_RULES.find((r) => r.id === 'partially_used_journey_terminated');
    expect(partialRule.deadline).toMatch(/72 hours/i);
    expect(partialRule.requiresTteCertificate).toBe(true);

    const urls = OFFICIAL_RAILWAY_REFUND_SOURCES.map((s) => s.url);
    expect(urls).toContain('https://www.irctc.co.in');
    expect(urls).toContain('https://contents.irctc.co.in');
    expect(urls).toContain('https://www.operations.irctc.co.in');
    expect(urls).toContain('https://indianrailways.gov.in');
    expect(urls).toContain('https://enquiry.indianrail.gov.in');
    expect(urls).toContain('https://railmadad.indianrailways.gov.in');
    expect(urls).toContain('https://pgportal.gov.in');

    for (const source of OFFICIAL_RAILWAY_REFUND_SOURCES) {
      expect(source.isOfficial).toBe(true);
      expect(source.url).toMatch(/^https:\/\/[a-z0-9.-]+\.(gov\.in|co\.in)$/i);
    }

    expect(evaluateSourceFreshness('2026-12-17', '2026-12-20').status).toBe('FRESH');
    expect(evaluateSourceFreshness('2026-01-01', '2026-12-20').status).toBe('STALE');
    expect(evaluateSourceFreshness('invalid', '2026-12-20').status).toBe('UNKNOWN');
  });

  it('computes indicative refund estimates across all slabs and defers to official transaction status', () => {
    // >48h confirmed 3A (flat Rs. 180/pax)
    const gt48 = estimateIndicativeRefund({
      ticketChannel: TICKET_CHANNELS.E_TICKET,
      bookingStatus: JOURNEY_BOOKING_STATES.CONFIRMED,
      classCode: '3A',
      baseFarePerPassenger: 1200,
      passengerCount: 2,
      hoursBeforeDeparture: 72,
    });
    expect(gt48.isIndicativeEstimate).toBe(true);
    expect(gt48.defersToOfficialTransactionStatus).toBe(true);
    expect(gt48.estimateLabel).toMatch(/INDICATIVE ESTIMATE ONLY/i);
    expect(gt48.disclaimer).toBe(INDICATIVE_REFUND_DISCLAIMER);
    expect(gt48.indicativeDeductionPerPassengerInr).toBe(180);
    expect(gt48.indicativeRefundAmountInr).toBe(2040);

    // 48h-12h confirmed SL (25% of 800 = 200 > 120 min)
    const h24 = estimateIndicativeRefund({
      ticketChannel: TICKET_CHANNELS.COUNTER_TICKET,
      bookingStatus: JOURNEY_BOOKING_STATES.CONFIRMED,
      classCode: 'SL',
      baseFarePerPassenger: 800,
      passengerCount: 1,
      hoursBeforeDeparture: 24,
    });
    expect(h24.indicativeDeductionPerPassengerInr).toBe(200);
    expect(h24.indicativeRefundAmountInr).toBe(600);
    expect(h24.actionRequired).toMatch(/PRS counter/i);

    // 12h-4h confirmed 2A (50% of 2000 = 1000)
    const h8 = estimateIndicativeRefund({
      bookingStatus: JOURNEY_BOOKING_STATES.CONFIRMED,
      classCode: '2A',
      baseFarePerPassenger: 2000,
      hoursBeforeDeparture: 8,
    });
    expect(h8.indicativeDeductionPerPassengerInr).toBe(1000);
    expect(h8.indicativeRefundAmountInr).toBe(1000);

    // <4h confirmed -> 0% normal refund
    const lt4 = estimateIndicativeRefund({
      bookingStatus: JOURNEY_BOOKING_STATES.CONFIRMED,
      classCode: '3A',
      baseFarePerPassenger: 1500,
      hoursBeforeDeparture: 2,
    });
    expect(lt4.refundEligibleIndicative).toBe(false);
    expect(lt4.indicativeRefundAmountInr).toBe(0);

    // Tatkal confirmed -> non-refundable on voluntary cancellation
    const tatkal = estimateIndicativeRefund({
      bookingStatus: JOURNEY_BOOKING_STATES.CONFIRMED,
      isTatkal: true,
      baseFarePerPassenger: 1500,
      hoursBeforeDeparture: 48,
    });
    expect(tatkal.refundEligibleIndicative).toBe(false);
    expect(tatkal.indicativeRefundAmountInr).toBe(0);

    // Waitlisted auto-drop e-ticket
    const wlAuto = estimateIndicativeRefund({
      ticketChannel: TICKET_CHANNELS.E_TICKET,
      bookingStatus: JOURNEY_BOOKING_STATES.WAITLISTED,
      classCode: '3A',
      baseFarePerPassenger: 1000,
      disruptionReason: 'chart_waitlisted_auto_drop',
    });
    expect(wlAuto.indicativeDeductionPerPassengerInr).toBe(60);
    expect(wlAuto.indicativeRefundAmountInr).toBe(940);

    // RAC missed 30-min cutoff
    const racLate = estimateIndicativeRefund({
      bookingStatus: JOURNEY_BOOKING_STATES.RAC,
      baseFarePerPassenger: 900,
      hoursBeforeDeparture: 0.25,
    });
    expect(racLate.refundEligibleIndicative).toBe(false);
    expect(racLate.indicativeRefundAmountInr).toBe(0);

    // Train >3h late before departure
    const lateOver3h = estimateIndicativeRefund({
      bookingStatus: JOURNEY_BOOKING_STATES.CONFIRMED,
      isTatkal: true,
      baseFarePerPassenger: 1500,
      hoursBeforeDeparture: 1,
      disruptionReason: 'train_late_over_3h',
    });
    expect(lateOver3h.refundEligibleIndicative).toBe(true);
    expect(lateOver3h.indicativeRefundAmountInr).toBe(1500);

    // Partially used journey requires TTE/GC certificate
    const partialWithoutCert = estimateIndicativeRefund({
      bookingStatus: JOURNEY_BOOKING_STATES.PARTIALLY_USED,
      baseFarePerPassenger: 1000,
      untravelledFraction: 0.5,
      hasTteCertificate: false,
    });
    expect(partialWithoutCert.refundEligibleIndicative).toBe(false);
    expect(partialWithoutCert.indicativeRefundAmountInr).toBe(0);

    const partialWithCert = estimateIndicativeRefund({
      bookingStatus: JOURNEY_BOOKING_STATES.PARTIALLY_USED,
      baseFarePerPassenger: 1000,
      untravelledFraction: 0.4,
      hasTteCertificate: true,
    });
    expect(partialWithCert.refundEligibleIndicative).toBe(true);
    expect(partialWithCert.indicativeRefundAmountInr).toBe(400);
    expect(partialWithCert.defersToOfficialTransactionStatus).toBe(true);
  });

  it('provides a local journey/reference checklist without asking for or storing login credentials', () => {
    const domains = new Set(LOCAL_JOURNEY_CHECKLIST_ITEMS.map((item) => item.domain));
    expect(domains.has(CHECKLIST_DOMAINS.TICKET_IDENTIFICATION)).toBe(true);
    expect(domains.has(CHECKLIST_DOMAINS.STATUS_AND_TIMING)).toBe(true);
    expect(domains.has(CHECKLIST_DOMAINS.STAFF_AND_DISRUPTION_PROOF)).toBe(true);
    expect(domains.has(CHECKLIST_DOMAINS.REFUND_AND_TDR_TRACKING)).toBe(true);
    expect(domains.has(CHECKLIST_DOMAINS.CREDENTIAL_AND_PRIVACY_SAFETY)).toBe(true);

    const mandatoryIds = LOCAL_JOURNEY_CHECKLIST_ITEMS.filter((i) => i.mandatory).map((i) => i.id);
    const evaluated = evaluateLocalJourneyChecklist({
      checkedItemIds: mandatoryIds,
      localNotes: 'Password: mySecret99, OTP=482910, PNR: 245-1234567, mobile 9876543210',
    });

    expect(evaluated.requestsLoginCredentials).toBe(false);
    expect(evaluated.storesCredentials).toBe(false);
    expect(evaluated.policy).toBe(NO_CREDENTIALS_POLICY);
    expect(evaluated.readinessPercentage).toBe(100);
    expect(evaluated.credentialOrPiiDetectedInNotes).toBe(true);
    expect(evaluated.readyForOfficialSubmission).toBe(false);
    expect(evaluated.safeNotes).not.toContain('mySecret99');
    expect(evaluated.safeNotes).not.toContain('482910');
    expect(evaluated.safeNotes).not.toContain('245-1234567');
    expect(evaluated.safeNotes).not.toContain('9876543210');

    const cleanEvaluation = evaluateLocalJourneyChecklist({
      checkedItemIds: mandatoryIds,
      localNotes: 'Train 12951 delayed 4 hours; filed online TDR before departure.',
    });
    expect(cleanEvaluation.readyForOfficialSubmission).toBe(true);
    expect(cleanEvaluation.credentialOrPiiDetectedInNotes).toBe(false);
  });

  it('rejects and sanitizes login credentials, OTPs, PINs, and PII in payloads and printable sheets', () => {
    const dirtyPayload = {
      irctcUsername: 'citizen_user',
      irctcPassword: 'Password@123',
      otp: '991122',
      upiPin: '4321',
      pnrNumber: '4123456789',
      note: 'Check email citizen@example.com or card 4111-2222-3333-4444',
    };

    const detected = detectCredentialsOrPii(dirtyPayload);
    expect(detected).toContain('field:irctcPassword');
    expect(detected).toContain('field:otp');
    expect(detected).toContain('field:upiPin');

    const sanitized = sanitizeLocalJourneyPayload(dirtyPayload);
    expect(sanitized.requestsLoginCredentials).toBe(false);
    expect(sanitized.storesCredentials).toBe(false);
    expect(sanitized.strippedFields).toEqual(
      expect.arrayContaining(['irctcUsername', 'irctcPassword', 'otp', 'upiPin', 'pnrNumber'])
    );
    expect(sanitized.safePayload.irctcPassword).toBeUndefined();
    expect(sanitized.safePayload.note).not.toContain('citizen@example.com');
    expect(sanitized.safePayload.note).not.toContain('4111-2222-3333-4444');

    const blocked = preventCredentialCollection(dirtyPayload);
    expect(blocked.accepted).toBe(false);
    expect(blocked.stored).toBe(false);
    expect(blocked.requestsLoginCredentials).toBe(false);

    expect(redactCredentialsAndPii('UPI PIN 1234')).toContain('REDACTED');
    expect(escapeHtml('<script>alert(1)</script>')).toBe('&lt;script&gt;alert(1)&lt;/script&gt;');

    const html = buildOfflineRefundPrepSheetHtml({
      ticketChannel: TICKET_CHANNELS.COUNTER_TICKET,
      bookingStatus: JOURNEY_BOOKING_STATES.PARTIALLY_USED,
      localNotes: '<script>steal()</script> password=abc',
    });
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('password=abc');
    expect(html).toContain('[FILL OFFLINE ON PAPER ONLY]');
    expect(html).toContain('INDICATIVE ESTIMATE ONLY');

    const overview = getRailwayRefundTdrNavigatorOverview({ referenceDate: '2026-12-20' });
    expect(overview.metadata.issueNumber).toBe(3360);
    expect(overview.officialSources.every((s) => s.freshness.status === 'FRESH')).toBe(true);
  });
});
