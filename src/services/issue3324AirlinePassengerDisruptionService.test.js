import { describe, expect, it } from 'vitest';
import {
  AIRLINE_FIRST_COMPLAINT_STEPS,
  BAGGAGE_ISSUE_SUBTYPES,
  BOOKING_PAYMENT_CHANNELS,
  DISRUPTION_GUIDANCE_CATALOG,
  DISRUPTION_TYPES,
  EFFECTIVE_DATE_AND_CONDITION_DISCLAIMER,
  ESCALATION_CHANNELS,
  FLIGHT_SECTORS,
  ISSUE_3324_METADATA,
  OFFICIAL_AVIATION_SOURCES,
  REGULATORY_INSTRUMENTS_EFFECTIVE_DATES,
  TRANSPORT_GAME_DISTINCTION,
  buildAirlineComplaintAndEscalationPlan,
  buildPrintableAirlineDisputeSummaryHtml,
  detectSensitivePII,
  escapeHtml,
  evaluateBaggageClaimGuidance,
  evaluateDeniedBoardingGuidance,
  evaluateDisruptionRights,
  evaluateFlightCancellationGuidance,
  evaluateFlightDelayGuidance,
  evaluateSourceFreshness,
  evaluateTicketRefundGuidance,
  generateTravelDocumentAndExpenseChecklist,
  getAirlineDisruptionNavigatorOverview,
  getEffectiveDatesCatalog,
  isOfficialGovUrl,
  isValidIsoDate,
  sanitizePassengerText,
} from './issue3324AirlinePassengerDisruptionService.js';

describe('issue3324AirlinePassengerDisruptionService', () => {
  it('exposes accurate metadata, official HTTPS .gov.in/.nic.in links, and explicit distinction from transport games', () => {
    expect(ISSUE_3324_METADATA.issueNumber).toBe(3324);
    expect(ISSUE_3324_METADATA.distinctFromTransportGames).toBe(true);
    expect(ISSUE_3324_METADATA.distinctFromRailwayGuidance).toBe(true);
    expect(ISSUE_3324_METADATA.guaranteesCompensationWithoutConditionChecks).toBe(false);
    expect(ISSUE_3324_METADATA.localOnlyPreparation).toBe(true);
    expect(ISSUE_3324_METADATA.remoteUploadEnabled).toBe(false);

    expect(TRANSPORT_GAME_DISTINCTION.distinctFromModules).toContain('transitDisruptionGameService.js (#3561)');
    expect(TRANSPORT_GAME_DISTINCTION.distinctFromModules).toContain('issue3360RailwayRefundTdrService.js (#3360)');
    expect(TRANSPORT_GAME_DISTINCTION.keyDifferences.length).toBeGreaterThanOrEqual(3);

    for (const src of OFFICIAL_AVIATION_SOURCES) {
      expect(src.isOfficial).toBe(true);
      expect(isOfficialGovUrl(src.url)).toBe(true);
      if (src.alternateUrl) {
        expect(isOfficialGovUrl(src.alternateUrl)).toBe(true);
      }
      expect(isValidIsoDate(src.lastVerified)).toBe(true);
    }

    for (const ch of ESCALATION_CHANNELS) {
      expect(isOfficialGovUrl(ch.officialUrl)).toBe(true);
      if (ch.alternateOfficialUrl) {
        expect(isOfficialGovUrl(ch.alternateOfficialUrl)).toBe(true);
      }
    }

    expect(isOfficialGovUrl('http://airsewa.gov.in')).toBe(false);
    expect(isOfficialGovUrl('https://airsewa.gov.in.fake.example')).toBe(false);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
  });

  it('shows effective dates for DGCA CARs, Passenger Charter, and Montreal Convention and evaluates freshness', () => {
    const dates = getEffectiveDatesCatalog({ referenceDate: '2026-12-19' });
    expect(dates.instruments).toHaveLength(REGULATORY_INSTRUMENTS_EFFECTIVE_DATES.length);
    expect(dates.disclaimer).toBe(EFFECTIVE_DATE_AND_CONDITION_DISCLAIMER);

    const carPartIv = dates.instruments.find((i) => i.id === 'car_section3_series_m_part_iv');
    expect(carPartIv.originalEffectiveDate).toBe('2010-08-15');
    expect(carPartIv.effectiveDate).toBe('2023-02-15');
    expect(carPartIv.freshness.status).toBe('fresh');

    const carPartIi = dates.instruments.find((i) => i.id === 'car_section3_series_m_part_ii');
    expect(carPartIi.effectiveDate).toBe('2026-03-26');

    const montreal = dates.instruments.find((i) => i.id === 'carriage_by_air_montreal_convention');
    expect(montreal.effectiveDate).toBe('2024-12-28');

    expect(evaluateSourceFreshness('2026-12-19', '2026-12-19').status).toBe('fresh');
    expect(evaluateSourceFreshness('2026-08-01', '2026-12-19').status).toBe('aging');
    expect(evaluateSourceFreshness('2026-01-01', '2026-12-19').status).toBe('stale');
    expect(evaluateSourceFreshness('2027-01-01', '2026-12-19').status).toBe('future_dated');
    expect(evaluateSourceFreshness('bad-date', '2026-12-19').status).toBe('stale');
  });

  it('separates every disruption type in the guidance catalog and never guarantees compensation without checking conditions', () => {
    expect(Object.keys(DISRUPTION_GUIDANCE_CATALOG)).toEqual([
      DISRUPTION_TYPES.FLIGHT_CANCELLATION,
      DISRUPTION_TYPES.FLIGHT_DELAY,
      DISRUPTION_TYPES.DENIED_BOARDING,
      DISRUPTION_TYPES.BAGGAGE_ISSUE,
      DISRUPTION_TYPES.TICKET_REFUND,
    ]);

    for (const type of Object.values(DISRUPTION_TYPES)) {
      const incomplete = evaluateDisruptionRights(type, {});
      expect(incomplete.compensationGuaranteed).toBe(false);
      expect(incomplete.requiresRuleConditionVerification).toBe(true);
      expect(incomplete.status).toBe('conditions_incomplete_check_required');
      expect(incomplete.unverifiedConditions.length).toBeGreaterThan(0);
      expect(incomplete.effectiveDates.instruments.length).toBeGreaterThan(0);
    }

    expect(() => evaluateDisruptionRights('unknown_type', {})).toThrow(/Unsupported disruptionType/);
  });

  it('evaluates flight cancellation notice windows, block-time caps, and Force Majeure exemptions', () => {
    const shortNotice = evaluateFlightCancellationGuidance({
      noticeHoursBeforeDeparture: 6,
      blockTimeHours: 2.5,
      oneWayBasicFarePlusFuelInr: 6800,
      hasConfirmedReservation: true,
      contactInfoProvidedAtBooking: true,
      extraordinaryCircumstances: false,
      referenceDate: '2026-12-19',
    });
    expect(shortNotice.compensationGuaranteed).toBe(false);
    expect(shortNotice.status).toBe('conditionally_applicable_subject_to_verification');
    expect(shortNotice.noticeBand).toBe('less_than_24_hours');
    expect(shortNotice.potentialCashCapInr).toBe(6800);

    const shortBlock = evaluateFlightCancellationGuidance({
      noticeHoursBeforeDeparture: 4,
      blockTimeHours: 0.9,
      oneWayBasicFarePlusFuelInr: 9000,
      hasConfirmedReservation: true,
      contactInfoProvidedAtBooking: true,
      extraordinaryCircumstances: false,
    });
    expect(shortBlock.potentialCashCapInr).toBe(5000);

    const mediumBlock = evaluateFlightCancellationGuidance({
      noticeHoursBeforeDeparture: 4,
      blockTimeHours: 1.5,
      oneWayBasicFarePlusFuelInr: 12000,
      hasConfirmedReservation: true,
      contactInfoProvidedAtBooking: true,
      extraordinaryCircumstances: false,
    });
    expect(mediumBlock.potentialCashCapInr).toBe(7500);

    const forceMajeure = evaluateFlightCancellationGuidance({
      noticeHoursBeforeDeparture: 3,
      blockTimeHours: 3,
      hasConfirmedReservation: true,
      contactInfoProvidedAtBooking: true,
      extraordinaryCircumstances: true,
      travelDate: '2022-05-10',
    });
    expect(forceMajeure.status).toBe('conditions_not_met_for_cash_compensation');
    expect(forceMajeure.unmetConditions.some((c) => /Force Majeure/i.test(c))).toBe(true);
    expect(forceMajeure.warnings.some((w) => /2023-02-15/.test(w))).toBe(true);
  });

  it('evaluates flight delay care thresholds (meals, 6h domestic alternate/refund, overnight hotel) without claiming cash payouts', () => {
    const longOvernightDelay = evaluateFlightDelayGuidance({
      delayHours: 7,
      blockTimeHours: 2,
      sector: FLIGHT_SECTORS.DOMESTIC,
      scheduledDepartureHourLocal: 22,
      checkedInOnTime: true,
      extraordinaryCircumstances: false,
    });
    expect(longOvernightDelay.compensationGuaranteed).toBe(false);
    expect(longOvernightDelay.mealCareTriggered).toBe(true);
    expect(longOvernightDelay.alternateOrRefundTriggered).toBe(true);
    expect(longOvernightDelay.hotelCareTriggered).toBe(true);
    expect(longOvernightDelay.warnings.some((w) => /not fixed cash compensation/i.test(w))).toBe(true);

    const lateCheckIn = evaluateFlightDelayGuidance({
      delayHours: 4,
      blockTimeHours: 3,
      checkedInOnTime: false,
      extraordinaryCircumstances: false,
    });
    expect(lateCheckIn.mealCareTriggered).toBe(false);
    expect(lateCheckIn.status).toBe('conditions_not_met_for_cash_compensation');
  });

  it('evaluates involuntary denied boarding 200%/400% caps and disqualifying conditions', () => {
    const tier24h = evaluateDeniedBoardingGuidance({
      hasConfirmedReservation: true,
      checkedInAndAtGateOnTime: true,
      isInvoluntary: true,
      validTravelDocsAndNoSafetyIssue: true,
      alternateFlightArrivalDelayHours: 5,
      oneWayBasicFarePlusFuelInr: 4200,
    });
    expect(tier24h.compensationGuaranteed).toBe(false);
    expect(tier24h.status).toBe('conditionally_applicable_subject_to_verification');
    expect(tier24h.potentialCashCapInr).toBe(8400);

    const declinedAlt = evaluateDeniedBoardingGuidance({
      hasConfirmedReservation: true,
      checkedInAndAtGateOnTime: true,
      isInvoluntary: true,
      validTravelDocsAndNoSafetyIssue: true,
      passengerDeclinedAlternate: true,
      oneWayBasicFarePlusFuelInr: 7000,
    });
    expect(declinedAlt.potentialCashCapInr).toBe(20000);

    const within1h = evaluateDeniedBoardingGuidance({
      hasConfirmedReservation: true,
      checkedInAndAtGateOnTime: true,
      isInvoluntary: true,
      validTravelDocsAndNoSafetyIssue: true,
      alternateFlightArrivalDelayHours: 0.75,
      oneWayBasicFarePlusFuelInr: 5000,
    });
    expect(within1h.potentialCashCapInr).toBe(0);

    const voluntary = evaluateDeniedBoardingGuidance({
      hasConfirmedReservation: true,
      checkedInAndAtGateOnTime: true,
      isInvoluntary: false,
      validTravelDocsAndNoSafetyIssue: true,
      alternateFlightArrivalDelayHours: 6,
    });
    expect(voluntary.status).toBe('conditions_not_met_for_cash_compensation');
  });

  it('evaluates baggage claims across domestic/international caps, PIR requirement, and 7/21-day notice windows', () => {
    const domesticDamaged = evaluateBaggageClaimGuidance({
      issueSubtype: BAGGAGE_ISSUE_SUBTYPES.DAMAGED,
      sector: FLIGHT_SECTORS.DOMESTIC,
      pirFiledAtAirport: true,
      daysSinceDeliveryOrArrival: 3,
      writtenClaimSubmitted: true,
      hasProvenItemizedReceipts: true,
    });
    expect(domesticDamaged.compensationGuaranteed).toBe(false);
    expect(domesticDamaged.statutoryNoticeWindowDays).toBe(7);
    expect(domesticDamaged.conditionalEntitlements[0]).toMatch(/Rs\. 20,000/);

    const intlLost = evaluateBaggageClaimGuidance({
      issueSubtype: BAGGAGE_ISSUE_SUBTYPES.LOST,
      sector: FLIGHT_SECTORS.INTERNATIONAL,
      pirFiledAtAirport: true,
      daysSinceDeliveryOrArrival: 25,
      writtenClaimSubmitted: true,
      hasProvenItemizedReceipts: true,
      flightDate: '2025-05-10',
    });
    expect(intlLost.conditionalEntitlements[0]).toMatch(/1519 SDRs/);

    const intlPre2024 = evaluateBaggageClaimGuidance({
      issueSubtype: BAGGAGE_ISSUE_SUBTYPES.LOST,
      sector: FLIGHT_SECTORS.INTERNATIONAL,
      pirFiledAtAirport: true,
      daysSinceDeliveryOrArrival: 25,
      writtenClaimSubmitted: true,
      hasProvenItemizedReceipts: true,
      flightDate: '2024-06-01',
    });
    expect(intlPre2024.conditionalEntitlements[0]).toMatch(/1288 SDRs/);

    const missingPir = evaluateBaggageClaimGuidance({
      issueSubtype: BAGGAGE_ISSUE_SUBTYPES.DAMAGED,
      pirFiledAtAirport: false,
      daysSinceDeliveryOrArrival: 10,
      writtenClaimSubmitted: false,
    });
    expect(missingPir.isPreliminaryEligibilitySupported).toBe(false);
    expect(missingPir.unmetConditions.length).toBeGreaterThanOrEqual(2);
  });

  it('evaluates CAR Part II refund timelines, 48-hour look-in conditions, and pre-effective-date caveats', () => {
    const otaRefund = evaluateTicketRefundGuidance({
      paymentChannel: BOOKING_PAYMENT_CHANNELS.OTA_OR_TRAVEL_AGENT,
      bookedDirectOnAirlineWebsite: false,
      airlineForcedCreditShell: true,
      bookingDate: '2026-04-01',
    });
    expect(otaRefund.expectedTimeline).toMatch(/14 working days/i);
    expect(otaRefund.lookIn48hPotentiallyApplicable).toBe(false);
    expect(otaRefund.conditionalEntitlements.some((e) => /credit shell/i.test(e))).toBe(true);

    const directLookIn = evaluateTicketRefundGuidance({
      paymentChannel: BOOKING_PAYMENT_CHANNELS.CREDIT_CARD,
      bookedDirectOnAirlineWebsite: true,
      hoursSinceBooking: 20,
      daysBeforeDepartureAtBooking: 16,
      sector: FLIGHT_SECTORS.INTERNATIONAL,
      bookingDate: '2026-04-10',
    });
    expect(directLookIn.lookIn48hPotentiallyApplicable).toBe(true);
    expect(directLookIn.expectedTimeline).toMatch(/7 days/i);

    const preEffective = evaluateTicketRefundGuidance({
      paymentChannel: BOOKING_PAYMENT_CHANNELS.OTA_OR_TRAVEL_AGENT,
      bookedDirectOnAirlineWebsite: false,
      bookingDate: '2026-01-15',
    });
    expect(preEffective.warnings.some((w) => /2026-03-26/.test(w))).toBe(true);
  });

  it('provides airline-first complaint steps, escalation routing, and PII-sanitized draft summaries', () => {
    expect(AIRLINE_FIRST_COMPLAINT_STEPS).toHaveLength(4);
    expect(AIRLINE_FIRST_COMPLAINT_STEPS[2].stage).toMatch(/Nodal Officer/i);
    expect(AIRLINE_FIRST_COMPLAINT_STEPS[3].stage).toMatch(/Appellate Authority/i);

    const initialPlan = buildAirlineComplaintAndEscalationPlan({
      disruptionType: DISRUPTION_TYPES.DENIED_BOARDING,
      airlineName: 'Sample Air',
      flightNumber: 'SA-104',
      flightDate: '2026-12-10',
      summaryNotes:
        'Offloaded at gate. Contact me at passenger@example.com, Aadhaar 1234 5678 9012, UPI user@okaxis, phone 9876543210.',
    });

    expect(initialPlan.airlineFirstMandatory).toBe(true);
    expect(initialPlan.escalationChannels.find((c) => c.level === 1).recommendedNow).toBe(true);
    expect(initialPlan.escalationChannels.find((c) => c.level === 2).recommendedNow).toBe(false);
    expect(initialPlan.piiDetectedAndRedacted).toEqual(
      expect.arrayContaining(['EMAIL', 'AADHAAR_LIKE', 'UPI_VPA', 'PHONE'])
    );
    expect(initialPlan.draftGrievanceText).not.toContain('passenger@example.com');
    expect(initialPlan.draftGrievanceText).not.toContain('1234 5678 9012');
    expect(initialPlan.draftGrievanceText).not.toContain('user@okaxis');
    expect(initialPlan.draftGrievanceText).not.toContain('9876543210');

    const escalatedPlan = buildAirlineComplaintAndEscalationPlan({
      disruptionType: DISRUPTION_TYPES.BAGGAGE_ISSUE,
      airlineCustomerCareRef: 'CC-1001',
      airlineNodalRef: 'NODAL-2002',
    });
    expect(escalatedPlan.escalationChannels.find((c) => c.level === 1).recommendedNow).toBe(false);
    expect(escalatedPlan.escalationChannels.find((c) => c.level === 2).recommendedNow).toBe(true);
  });

  it('generates tailored travel-document and expense-evidence checklists and XSS-safe printable HTML', () => {
    const checklist = generateTravelDocumentAndExpenseChecklist({
      disruptionType: DISRUPTION_TYPES.BAGGAGE_ISSUE,
      sector: FLIGHT_SECTORS.INTERNATIONAL,
      completedItemIds: ['ticket_itinerary_fare_breakup', 'baggage_pir_and_claim_tag'],
      expenseItems: [
        {
          category: 'essential_clothing',
          description: 'Warm jacket paid via 4111111111111111',
          amountInr: 3250.5,
          hasItemizedReceipt: true,
          date: '2026-12-12',
        },
        {
          category: 'toiletries',
          description: 'Basic toiletries',
          amountInr: 749.5,
          hasItemizedReceipt: false,
          date: '2026-12-12',
        },
      ],
    });

    expect(checklist.items.some((i) => i.id === 'baggage_pir_and_claim_tag')).toBe(true);
    expect(checklist.items.some((i) => i.id === 'international_sdr_and_passport_record_offline')).toBe(true);
    expect(checklist.mandatoryCompleted).toBe(2);
    expect(checklist.readyForAirlineSubmission).toBe(false);
    expect(checklist.loggedExpenseTotalInr).toBe(4000);
    expect(checklist.expensesWithItemizedReceipts).toBe(1);
    expect(checklist.expenses[0].description).not.toContain('4111111111111111');
    expect(checklist.expenses[0].description).toContain('[REDACTED_CARD]');

    expect(detectSensitivePII('Passport A1234567 and PAN ABCDE1234F')).toEqual(
      expect.arrayContaining(['PASSPORT_LIKE', 'PAN_LIKE'])
    );
    expect(sanitizePassengerText('OTP: 456789')).toContain('[REDACTED_SECRET]');

    const html = buildPrintableAirlineDisputeSummaryHtml(
      {
        disruptionType: 'flight_delay<script>alert(1)</script>',
        draftGrievanceText: '<img src=x onerror=alert(1)>',
      },
      checklist,
      { status: 'conditions_incomplete_check_required' }
    );
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<img src=x');
    expect(escapeHtml('<>"&\'')).toBe('&lt;&gt;&quot;&amp;&#39;');

    const overview = getAirlineDisruptionNavigatorOverview({ referenceDate: '2026-12-19' });
    expect(overview.distinctFromTransportGames).toBe(true);
    expect(overview.disruptionTypes).toHaveLength(5);
    expect(overview.checklistItemCount).toBeGreaterThanOrEqual(12);
  });
});
