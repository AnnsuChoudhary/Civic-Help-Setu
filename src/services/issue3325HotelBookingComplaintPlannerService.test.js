import { describe, it, expect } from 'vitest';
import {
  BOOKING_SOURCES,
  BOOKING_SOURCE_PROFILES,
  CANCELLATION_POLICY_TYPES,
  COMMUNICATION_CHANNELS,
  COMMUNICATION_COUNTERPARTIES,
  CONSUMER_COMMISSION_TIERS,
  DISPUTE_SCENARIOS,
  EVIDENCE_CHECKLIST_ITEMS,
  ISSUE_3325_METADATA,
  LOCAL_PLANNER_STORAGE_KEY,
  OFFICIAL_CONSUMER_CHANNELS,
  PROMISED_AMENITY_CATALOG,
  SOURCE_VERSION_INFO,
  appendCommunicationEntry,
  buildBookingComparisonRecord,
  buildHotelEscalationOptions,
  buildHotelEvidenceChecklist,
  clearLocalHotelComplaintPlanner,
  detectSensitivePII,
  evaluateSourceFreshness,
  exportHotelComplaintPlanText,
  generateHotelComplaintPlan,
  getHotelComplaintPlannerOverview,
  getSourceVersionDisplay,
  isOfficialGovUrl,
  isValidIsoDate,
  loadLocalHotelComplaintPlanner,
  maskBookingReference,
  neutralizeAccusatoryLanguage,
  removeLocalHotelCase,
  resolveConsumerCommissionTier,
  sanitizePlannerText,
  saveHotelBookingCaseLocally,
  summarizeCancellationTimelineAndCharges,
  updateCaseChecklistProgress,
} from './issue3325HotelBookingComplaintPlannerService.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  };
}

describe('Issue #3325: Hotel Booking Cancellation and Undelivered-Service Consumer Complaint Planner', () => {
  it('exposes accurate informational-only metadata, source version, and verified official URLs', () => {
    expect(ISSUE_3325_METADATA.issueNumber).toBe(3325);
    expect(ISSUE_3325_METADATA.localOnlyPreparation).toBe(true);
    expect(ISSUE_3325_METADATA.remoteUploadEnabled).toBe(false);
    expect(ISSUE_3325_METADATA.collectsSensitivePII).toBe(false);
    expect(ISSUE_3325_METADATA.isInformationalOnly).toBe(true);
    expect(ISSUE_3325_METADATA.determinesLiabilityAutomatically).toBe(false);

    const versionDisplay = getSourceVersionDisplay({ referenceDate: '2026-12-19' });
    expect(versionDisplay.versionId).toBe(SOURCE_VERSION_INFO.versionId);
    expect(versionDisplay.primaryStatute).toContain('Consumer Protection Act, 2019');
    expect(versionDisplay.freshness.status).toBe('fresh');
    expect(isOfficialGovUrl(versionDisplay.officialReferenceUrl)).toBe(true);

    for (const channel of OFFICIAL_CONSUMER_CHANNELS) {
      expect(isOfficialGovUrl(channel.officialUrl)).toBe(true);
      if (channel.alternateOfficialUrl) {
        expect(isOfficialGovUrl(channel.alternateOfficialUrl)).toBe(true);
      }
      expect(isValidIsoDate(channel.lastVerified)).toBe(true);
      expect(channel.isOfficial).toBe(true);
    }

    expect(isOfficialGovUrl('http://consumerhelpline.gov.in')).toBe(false);
    expect(isOfficialGovUrl('https://gov.in.fake.example')).toBe(false);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('2026-12-19')).toBe(true);

    expect(evaluateSourceFreshness('2026-12-19', '2026-12-19').status).toBe('fresh');
    expect(evaluateSourceFreshness('2026-08-01', '2026-12-19').status).toBe('aging');
    expect(evaluateSourceFreshness('2026-01-01', '2026-12-19').status).toBe('stale');
    expect(evaluateSourceFreshness('2027-01-01', '2026-12-19').status).toBe('future_dated');
    expect(evaluateSourceFreshness('bad-date', '2026-12-19').status).toBe('stale');
  });

  it('records booking source, cancellation policy, promised amenities, and communication dates locally', () => {
    const storage = createMemoryStorage();

    const saveResult = saveHotelBookingCaseLocally(
      {
        id: 'case-goa-stay',
        bookingSource: BOOKING_SOURCES.OTA_AGGREGATOR,
        disputeScenario: DISPUTE_SCENARIOS.MATERIALLY_DIFFERENT_ROOM_OR_AMENITIES,
        platformOrSellerName: 'Sample OTA Portal',
        hotelOrPropertyName: 'Sea Breeze Resort',
        cityState: 'North Goa, Goa',
        bookingReference: 'HTL987654321',
        roomCategoryBooked: 'Sea-View Deluxe Suite',
        roomCategoryDelivered: 'Standard Windowless Room',
        mealPlanBooked: 'Breakfast Included (CP)',
        promisedAmenities: ['air_conditioning', 'breakfast_or_meal_plan', 'wifi_connectivity'],
        missingOrDifferentAmenities: ['air_conditioning', 'room_category_view'],
        cancellationPolicyType: CANCELLATION_POLICY_TYPES.FREE_CANCELLATION_WINDOW,
        bookingDate: '2026-12-01',
        freeCancellationDeadline: '2026-12-15',
        cancellationRequestedDate: '2026-12-14',
        checkInDate: '2026-12-17',
        checkOutDate: '2026-12-19',
        totalPaidInr: 16000,
        cancellationChargeClaimedInr: 4000,
        refundPromisedInr: 12000,
        refundReceivedInr: 0,
        policySummaryText: 'Free cancellation up to 48 hours prior to check-in.',
        communications: [
          {
            date: '2026-12-17',
            channel: COMMUNICATION_CHANNELS.FRONT_DESK_WRITTEN,
            counterparty: COMMUNICATION_COUNTERPARTIES.HOTEL_FRONT_DESK,
            summary: 'Reported non-working AC and room downgrade at reception.',
          },
          {
            date: '2026-12-14',
            channel: COMMUNICATION_CHANNELS.OTA_IN_APP_CHAT,
            counterparty: COMMUNICATION_COUNTERPARTIES.OTA_SUPPORT,
            ticketOrCaseRef: 'TKT-44556677',
            summary: 'Requested cancellation inquiry inside window.',
          },
          {
            date: 'invalid-date',
            channel: COMMUNICATION_CHANNELS.EMAIL,
            summary: 'Should be skipped safely.',
          },
        ],
        checklistCompletedIds: ['receipt_booking_confirmation_voucher'],
      },
      storage
    );

    expect(saveResult.saved).toBe(true);
    expect(saveResult.savedLocallyOnly).toBe(true);
    expect(saveResult.submittedOfficially).toBe(false);
    expect(saveResult.isInformationalOnly).toBe(true);
    expect(saveResult.determinesLiabilityAutomatically).toBe(false);
    expect(saveResult.totalCasesStored).toBe(1);

    const record = saveResult.caseEntry.record;
    expect(record.bookingSource).toBe(BOOKING_SOURCES.OTA_AGGREGATOR);
    expect(record.bookingReferenceMasked).toBe('HTL*****4321');
    expect(record.promisedAmenities.length).toBe(3);
    expect(record.missingOrDifferentAmenities.length).toBe(2);
    expect(record.communicationDates).toEqual(['2026-12-14', '2026-12-17']);
    expect(record.invalidCommunicationEntriesSkipped).toBe(1);
    expect(record.legalLiabilityStatus).toBe('undetermined_informational_only');

    // Append another dated communication and verify chronological order
    const appended = appendCommunicationEntry(
      'case-goa-stay',
      {
        date: '2026-12-18',
        channel: COMMUNICATION_CHANNELS.GRIEVANCE_OFFICER,
        counterparty: COMMUNICATION_COUNTERPARTIES.OTA_GRIEVANCE_OFFICER,
        summary: 'Escalated unresolved ticket to OTA Grievance Officer.',
      },
      storage
    );
    expect(appended.updated).toBe(true);
    expect(appended.caseEntry.record.communicationDates).toEqual([
      '2026-12-14',
      '2026-12-17',
      '2026-12-18',
    ]);

    const checklistUpdate = updateCaseChecklistProgress(
      'case-goa-stay',
      [
        'receipt_booking_confirmation_voucher',
        'receipt_payment_and_gst_invoice',
        'receipt_cancellation_policy_snapshot',
        'listing_room_and_amenities_archive',
        'correspondence_seller_and_ota_trail',
        'privacy_redaction_check',
      ],
      storage
    );
    expect(checklistUpdate.updated).toBe(true);
    expect(checklistUpdate.checklist.readyForEscalationPrep).toBe(true);

    const loaded = loadLocalHotelComplaintPlanner(storage);
    expect(loaded.cases.length).toBe(1);
    expect(loaded.cases[0].completedChecklistIds.length).toBe(6);

    const removed = removeLocalHotelCase('case-goa-stay', storage);
    expect(removed.removed).toBe(true);
    expect(removed.remainingCount).toBe(0);

    // Malformed storage JSON and missing storage should recover cleanly
    storage.setItem(LOCAL_PLANNER_STORAGE_KEY, '{corrupted_json');
    expect(loadLocalHotelComplaintPlanner(storage).cases).toEqual([]);
    const cleared = clearLocalHotelComplaintPlanner(storage);
    expect(cleared.cases).toEqual([]);
    expect(loadLocalHotelComplaintPlanner(null).cases).toEqual([]);
  });

  it('summarizes cancellation timelines and charges without determining legal liability', () => {
    const withinWindow = summarizeCancellationTimelineAndCharges({
      cancellationPolicyType: CANCELLATION_POLICY_TYPES.FREE_CANCELLATION_WINDOW,
      bookingDate: '2026-12-01',
      freeCancellationDeadline: '2026-12-10',
      cancellationRequestedDate: '2026-12-08',
      checkInDate: '2026-12-15',
      checkOutDate: '2026-12-18',
      totalPaidInr: 12000,
      cancellationChargeClaimedInr: 3000,
      refundPromisedInr: 9000,
      refundReceivedInr: 5000,
    });

    expect(withinWindow.dates.bookedNights).toBe(3);
    expect(withinWindow.dates.daysBeforeFreeDeadline).toBe(2);
    expect(withinWindow.dates.daysBeforeCheckIn).toBe(7);
    expect(withinWindow.chargesInr.claimedChargePercent).toBe(25);
    expect(withinWindow.chargesInr.unrefundedPaidDifferenceInr).toBe(7000);
    expect(withinWindow.chargesInr.promisedVsReceivedGapInr).toBe(4000);
    expect(withinWindow.isInformationalOnly).toBe(true);
    expect(withinWindow.determinesLiabilityAutomatically).toBe(false);
    expect(withinWindow.legalDeterminationNote).toMatch(/do not establish/i);

    const afterDeadline = summarizeCancellationTimelineAndCharges({
      cancellationPolicyType: CANCELLATION_POLICY_TYPES.PARTIAL_OR_TIERED_PENALTY,
      freeCancellationDeadline: '2026-12-10',
      cancellationRequestedDate: '2026-12-12',
    });
    expect(afterDeadline.dates.daysBeforeFreeDeadline).toBe(-2);
    expect(afterDeadline.timelineObservation).toContain('2 day(s) after');
    expect(afterDeadline.determinesLiabilityAutomatically).toBe(false);
  });

  it('explains seller/platform escalation pathways, Consumer Commission tiers, and official channels', () => {
    expect(BOOKING_SOURCE_PROFILES.length).toBe(6);
    expect(PROMISED_AMENITY_CATALOG.length).toBeGreaterThanOrEqual(8);
    expect(CONSUMER_COMMISSION_TIERS.length).toBe(3);

    const otaEscalation = buildHotelEscalationOptions({
      bookingSource: BOOKING_SOURCES.OTA_AGGREGATOR,
      disputeScenario: DISPUTE_SCENARIOS.DENIED_CHECK_IN_OR_OVERBOOKED,
      considerationPaidInr: 45000,
      isPublicSectorTourismProperty: true,
      referenceDate: '2026-12-19',
    });

    expect(otaEscalation.isIntermediaryBooking).toBe(true);
    expect(otaEscalation.isInformationalOnly).toBe(true);
    expect(otaEscalation.determinesLiabilityAutomatically).toBe(false);
    expect(otaEscalation.escalationStages.some((s) => s.track === 'platform_ota_grievance_officer')).toBe(true);
    expect(otaEscalation.escalationStages.some((s) => s.officialUrl === 'https://consumerhelpline.gov.in')).toBe(true);
    expect(otaEscalation.escalationStages.some((s) => s.officialUrl === 'https://e-jagriti.gov.in')).toBe(true);
    expect(otaEscalation.escalationStages.some((s) => s.officialUrl === 'https://pgportal.gov.in')).toBe(true);

    const directEscalation = buildHotelEscalationOptions({
      bookingSource: BOOKING_SOURCES.DIRECT_HOTEL_WEBSITE,
      disputeScenario: DISPUTE_SCENARIOS.CANCELLATION_CHARGE_OR_REFUND_DISPUTE,
      considerationPaidInr: 7500000,
    });
    expect(directEscalation.isIntermediaryBooking).toBe(false);
    expect(directEscalation.escalationStages.some((s) => s.track === 'hotel_corporate_desk')).toBe(true);

    expect(resolveConsumerCommissionTier(50000).suggestedTier.tier).toContain('District');
    expect(resolveConsumerCommissionTier(6000000).suggestedTier.tier).toContain('State');
    expect(resolveConsumerCommissionTier(25000000).suggestedTier.tier).toContain('National');
  });

  it('builds a tailored receipt, listing, and correspondence evidence checklist', () => {
    expect(EVIDENCE_CHECKLIST_ITEMS.length).toBeGreaterThanOrEqual(8);

    const deniedChecklist = buildHotelEvidenceChecklist({
      disputeScenario: DISPUTE_SCENARIOS.DENIED_CHECK_IN_OR_OVERBOOKED,
      completedIds: [
        'receipt_booking_confirmation_voucher',
        'receipt_payment_and_gst_invoice',
        'receipt_cancellation_policy_snapshot',
        'listing_room_and_amenities_archive',
        'correspondence_seller_and_ota_trail',
        'privacy_redaction_check',
      ],
    });

    expect(deniedChecklist.byCategory.receipt.length).toBe(3);
    expect(deniedChecklist.byCategory.listing.length).toBe(3);
    expect(deniedChecklist.byCategory.correspondence.length).toBeGreaterThanOrEqual(1);
    expect(deniedChecklist.byCategory.privacy.length).toBe(1);
    expect(deniedChecklist.readyForEscalationPrep).toBe(true);
    expect(
      deniedChecklist.items.find((i) => i.id === 'listing_check_in_denial_and_replacement_bill')?.applicableNow
    ).toBe(true);

    const refundChecklist = buildHotelEvidenceChecklist({
      disputeScenario: DISPUTE_SCENARIOS.CANCELLATION_CHARGE_OR_REFUND_DISPUTE,
      completedIds: ['receipt_booking_confirmation_voucher'],
    });
    expect(refundChecklist.readyForEscalationPrep).toBe(false);
    expect(
      refundChecklist.items.find((i) => i.id === 'correspondence_cancellation_or_refund_notice')?.applicableNow
    ).toBe(true);
  });

  it('redacts sensitive PII, neutralizes liability-determining language, and exports local informational plans', () => {
    const raw =
      'Guest phone 9876543210, email guest@example.com, card 4111 2222 3333 4444, UPI guest@okicici. Hotel is 100% liable for this fraud scam and breach of contract!';
    expect(detectSensitivePII(raw)).toEqual(
      expect.arrayContaining([
        'email address',
        'phone number',
        'card/account number',
        'UPI handle',
      ])
    );

    const sanitized = sanitizePlannerText(raw);
    expect(sanitized).not.toContain('9876543210');
    expect(sanitized).not.toContain('guest@example.com');
    expect(sanitized).not.toContain('4111 2222 3333 4444');
    expect(sanitized).not.toContain('guest@okicici');

    const neutralized = neutralizeAccusatoryLanguage(raw);
    expect(neutralized.text).not.toMatch(/\b(fraud|scam|liable|breach of contract)\b/i);
    expect(neutralized.reframedTerms.length).toBeGreaterThanOrEqual(3);
    expect(maskBookingReference('BK123456789')).toBe('BK1****6789');

    const generated = generateHotelComplaintPlan({
      bookingSource: BOOKING_SOURCES.OTA_AGGREGATOR,
      disputeScenario: DISPUTE_SCENARIOS.UNDISCLOSED_CHECK_IN_SURCHARGE,
      platformOrSellerName: 'TravelMart App',
      hotelOrPropertyName: 'Hilltop Heritage Inn',
      cityState: 'Shimla, Himachal Pradesh',
      bookingReference: 'TM-99887766',
      roomCategoryBooked: 'Heritage Mountain Room',
      roomCategoryDelivered: 'Heritage Mountain Room',
      promisedAmenities: ['hot_water_private_bath', 'wifi_connectivity'],
      missingOrDifferentAmenities: ['hot_water_private_bath'],
      cancellationPolicyType: CANCELLATION_POLICY_TYPES.NON_REFUNDABLE_PREPAID,
      totalPaidInr: 9500,
      extraCheckInSurchargeInr: 2000,
      communications: [
        {
          date: '2026-12-18',
          channel: COMMUNICATION_CHANNELS.EMAIL,
          counterparty: COMMUNICATION_COUNTERPARTIES.OTA_SUPPORT,
          summary: 'Sent surcharge receipt and asked platform to review.',
        },
      ],
      notes: 'Front desk demanded extra Rs 2000 despite prepaid voucher. Call 9876543210 — hotel is guilty of fraud!',
      referenceDate: '2026-12-19',
    });

    expect(generated.status).toBe('ready_for_informational_preparation');
    expect(generated.plan.isInformationalOnly).toBe(true);
    expect(generated.plan.determinesLiabilityAutomatically).toBe(false);
    expect(generated.plan.legalLiabilityStatus).toBe('undetermined_informational_only');
    expect(generated.plan.bookingRecord.notes).not.toContain('9876543210');
    expect(generated.plan.bookingRecord.notes).not.toMatch(/\b(fraud|guilty)\b/i);

    const exported = exportHotelComplaintPlanText(generated);
    expect(exported).toContain(SOURCE_VERSION_INFO.versionId);
    expect(exported).toContain('Determines Liability Automatically: No');
    expect(exported).toContain('https://consumerhelpline.gov.in');
    expect(exported).toContain('https://e-jagriti.gov.in');
    expect(exported).toContain('2026-12-18');

    const overview = getHotelComplaintPlannerOverview({ referenceDate: '2026-12-19' });
    expect(overview.metadata.determinesLiabilityAutomatically).toBe(false);
    expect(overview.sourceVersion.versionId).toBe(SOURCE_VERSION_INFO.versionId);
    expect(overview.officialConsumerChannels.length).toBe(5);

    const directRecord = buildBookingComparisonRecord({
      bookingSource: BOOKING_SOURCES.DIRECT_WALKIN_OR_PHONE,
    });
    expect(directRecord.determinesLiabilityAutomatically).toBe(false);
  });
});
