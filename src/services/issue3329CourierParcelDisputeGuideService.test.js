import { describe, it, expect } from 'vitest';
import {
  BOOKING_PARTIES,
  CONSUMER_REMEDY_PATHWAYS,
  DISPUTE_TYPES,
  EVIDENCE_CHECKLIST_ITEMS,
  INDIA_POST_SEPARATE_CHANNELS,
  ISSUE_3329_METADATA,
  OFFICIAL_CONSUMER_CHANNELS,
  PRIVATE_COURIER_PROVIDERS,
  SHIPMENT_MODES,
  SOURCE_VERSION_INFO,
  USER_ROLES,
  buildCourierEvidenceChecklist,
  buildVerifiedProviderAndConsumerLinks,
  captureLocalShipmentRecord,
  detectAddressAndPII,
  detectIndiaPostBoundary,
  evaluateSourceFreshness,
  exportCourierDisputeText,
  filterPrivateCourierProviders,
  generateCourierDisputePackage,
  getCourierDisputeGuideOverview,
  isOfficialGovUrl,
  isValidIsoDate,
  isVerifiedProviderUrl,
  lookupPrivateCourierProvider,
  maskTrackingReference,
  redactAddressAndPII,
  resolveComplaintRouteAndRemedies,
  resolveConsumerCommissionTier,
} from './issue3329CourierParcelDisputeGuideService.js';

describe('Issue #3329: Courier and Private Parcel Loss, Damage and Delivery-Proof Dispute Guide', () => {
  it('exposes accurate metadata, verified provider URLs, and official .gov.in/.nic.in channels', () => {
    expect(ISSUE_3329_METADATA.issueNumber).toBe(3329);
    expect(ISSUE_3329_METADATA.localOnlyPreparation).toBe(true);
    expect(ISSUE_3329_METADATA.remoteUploadEnabled).toBe(false);
    expect(ISSUE_3329_METADATA.exposesFullAddressesPublicly).toBe(false);
    expect(ISSUE_3329_METADATA.separatesIndiaPostServices).toBe(true);
    expect(ISSUE_3329_METADATA.guaranteesCompensationOrOutcome).toBe(false);

    expect(isValidIsoDate(SOURCE_VERSION_INFO.lastVerified)).toBe(true);
    expect(isOfficialGovUrl(SOURCE_VERSION_INFO.officialReferenceUrl)).toBe(true);

    for (const provider of PRIVATE_COURIER_PROVIDERS) {
      expect(provider.isPrivateCourier).toBe(true);
      expect(provider.name.toLowerCase()).not.toContain('india post');
      expect(isVerifiedProviderUrl(provider.officialHomeUrl)).toBe(true);
      expect(isVerifiedProviderUrl(provider.supportPortalUrl)).toBe(true);
      expect(isValidIsoDate(provider.lastVerified)).toBe(true);
    }

    for (const channel of OFFICIAL_CONSUMER_CHANNELS) {
      expect(channel.isOfficial).toBe(true);
      expect(isOfficialGovUrl(channel.officialUrl)).toBe(true);
      if (channel.alternateOfficialUrl) {
        expect(isOfficialGovUrl(channel.alternateOfficialUrl)).toBe(true);
      }
      expect(isValidIsoDate(channel.lastVerified)).toBe(true);
    }

    for (const postCh of INDIA_POST_SEPARATE_CHANNELS) {
      expect(postCh.isOfficial).toBe(true);
      expect(isOfficialGovUrl(postCh.officialUrl)).toBe(true);
      expect(isValidIsoDate(postCh.lastVerified)).toBe(true);
    }

    expect(isOfficialGovUrl('http://consumerhelpline.gov.in')).toBe(false);
    expect(isVerifiedProviderUrl('http://www.bluedart.com')).toBe(false);
    expect(isVerifiedProviderUrl('https://localhost:3000')).toBe(false);
    expect(isVerifiedProviderUrl('https://127.0.0.1/support')).toBe(false);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
  });

  it('evaluates source verification freshness accurately', () => {
    expect(evaluateSourceFreshness('2026-12-19', '2026-12-19').status).toBe('fresh');
    expect(evaluateSourceFreshness('2026-08-01', '2026-12-19').status).toBe('aging');
    expect(evaluateSourceFreshness('2026-01-01', '2026-12-19').status).toBe('stale');
    expect(evaluateSourceFreshness('2027-01-15', '2026-12-19').status).toBe('future_dated');
    expect(evaluateSourceFreshness('bad-date', '2026-12-19').status).toBe('stale');
  });

  it('strictly separates India Post services via keywords and 13-character S10 tracking IDs', () => {
    const speedPostByTracking = detectIndiaPostBoundary({
      serviceProviderQuery: 'Speed Post',
      trackingReference: 'EE123456789IN',
    });
    expect(speedPostByTracking.isIndiaPost).toBe(true);
    expect(speedPostByTracking.redirectChannels.some((c) => c.officialUrl === 'https://crmportal.indiapost.gov.in')).toBe(true);

    const registeredByCodeOnly = detectIndiaPostBoundary({
      serviceProviderQuery: '',
      trackingReference: 'RM987654321IN',
    });
    expect(registeredByCodeOnly.isIndiaPost).toBe(true);

    const privateCourier = detectIndiaPostBoundary({
      serviceProviderQuery: 'Delhivery',
      trackingReference: '14928374650123',
    });
    expect(privateCourier.isIndiaPost).toBe(false);
    expect(privateCourier.redirectChannels).toEqual([]);

    const redirectedPackage = generateCourierDisputePackage({
      trackingReference: 'CP123456789IN',
      serviceProviderName: 'India Post Parcel',
      disputeType: DISPUTE_TYPES.PARCEL_LOST,
      referenceDate: '2026-12-19',
    });
    expect(redirectedPackage.status).toBe('redirected_to_india_post');
    expect(redirectedPackage.routeAndRemedies.isIndiaPost).toBe(true);
    expect(redirectedPackage.verifiedLinks.some((l) => l.officialUrl === 'https://crmportal.indiapost.gov.in')).toBe(true);
  });

  it('captures tracking reference locally, booking party, and private service provider while masking public tracking and redacting addresses/PII', () => {
    const captured = captureLocalShipmentRecord({
      trackingReference: 'BDL9876543210',
      bookingParty: BOOKING_PARTIES.ECOMMERCE_SELLER_OR_MARKETPLACE,
      userRole: USER_ROLES.RECIPIENT,
      serviceProviderName: 'Blue Dart',
      disputeType: DISPUTE_TYPES.MARKED_DELIVERED_NO_RECEIPT,
      shipmentMode: SHIPMENT_MODES.ECOMMERCE_PREPAID,
      bookingDate: '2026-12-10',
      eventDate: '2026-12-15',
      localityCityState: 'Flat 402, Lotus Tower, MG Road, Pune 411001',
      declaredValueInr: 12500,
      freightPaidInr: 150,
      notes:
        'Marked delivered at Flat 402, Lotus Tower, Pune 411001 without OTP. Call 9876543210 or mail user@example.com, UPI buyer@okicici.',
    });

    expect(captured.localOnlyStorage).toBe(true);
    expect(captured.remoteUploadEnabled).toBe(false);
    expect(captured.isIndiaPost).toBe(false);
    expect(captured.trackingReferenceCaptured).toBe(true);
    expect(captured.localTrackingReference).toBe('BDL9876543210');
    expect(captured.maskedTrackingReference).toBe('BDL******3210');
    expect(captured.serviceProvider.id).toBe('bluedart');
    expect(captured.bookingParty).toBe(BOOKING_PARTIES.ECOMMERCE_SELLER_OR_MARKETPLACE);
    expect(captured.publicSafeLocality).not.toContain('Flat 402');
    expect(captured.publicSafeLocality).not.toContain('411001');
    expect(captured.sanitizedNotes).not.toContain('Flat 402');
    expect(captured.sanitizedNotes).not.toContain('411001');
    expect(captured.sanitizedNotes).not.toContain('9876543210');
    expect(captured.sanitizedNotes).not.toContain('user@example.com');
    expect(captured.sanitizedNotes).not.toContain('buyer@okicici');
    expect(captured.addressAndPiiRedacted).toEqual(
      expect.arrayContaining([
        'street/house/building address',
        '6-digit PIN code',
        'phone number',
        'email address',
        'UPI handle',
      ])
    );

    expect(maskTrackingReference('AB12')).toBe('****');
    expect(maskTrackingReference('DL123456')).toBe('*****456');
    expect(detectAddressAndPII('House No 12, Sector 5, Noida 201301')).toEqual(
      expect.arrayContaining(['street/house/building address', '6-digit PIN code'])
    );
    expect(redactAddressAndPII('Deliver to Road No 4, Jubilee Hills 500033')).not.toContain('500033');
  });

  it('explains sender and recipient complaint routes and consumer remedies across booking party scenarios', () => {
    const ecomBuyerRoute = resolveComplaintRouteAndRemedies({
      bookingParty: BOOKING_PARTIES.ECOMMERCE_SELLER_OR_MARKETPLACE,
      userRole: USER_ROLES.RECIPIENT,
      disputeType: DISPUTE_TYPES.MARKED_DELIVERED_NO_RECEIPT,
      shipmentMode: SHIPMENT_MODES.ECOMMERCE_PREPAID,
      claimValueInr: 18000,
    });
    expect(ecomBuyerRoute.isIndiaPost).toBe(false);
    expect(ecomBuyerRoute.primaryContractHolder).toMatch(/Seller \/ E-Commerce Marketplace/);
    expect(ecomBuyerRoute.disputeSpecificFocus).toMatch(/OTP|POD|GPS/i);
    expect(ecomBuyerRoute.remedyPathways.some((r) => r.id === 'ecommerce-seller-and-payment-route')).toBe(true);
    expect(ecomBuyerRoute.commissionTier.tier).toMatch(/District Consumer Disputes Redressal Commission/);

    const directRecipientRoute = resolveComplaintRouteAndRemedies({
      bookingParty: BOOKING_PARTIES.DIRECT_SENDER,
      userRole: USER_ROLES.RECIPIENT,
      disputeType: DISPUTE_TYPES.PARCEL_DAMAGED,
      claimValueInr: 6500000,
    });
    expect(directRecipientRoute.roleSpecificTip).toMatch(/authorization/i);
    expect(directRecipientRoute.remedyPathways.some((r) => r.id === 'ecommerce-seller-and-payment-route')).toBe(false);
    expect(directRecipientRoute.commissionTier.tier).toMatch(/State Consumer Disputes Redressal Commission/);

    expect(resolveConsumerCommissionTier(25000000).tier).toMatch(/National Consumer Disputes Redressal Commission/);
    expect(CONSUMER_REMEDY_PATHWAYS.length).toBeGreaterThanOrEqual(5);
  });

  it('builds tailored proof-of-value, packaging, and delivery-evidence checklists', () => {
    expect(EVIDENCE_CHECKLIST_ITEMS.length).toBeGreaterThanOrEqual(10);

    const damagedChecklist = buildCourierEvidenceChecklist({
      disputeType: DISPUTE_TYPES.PARCEL_DAMAGED,
      bookingParty: BOOKING_PARTIES.DIRECT_SENDER,
      shipmentMode: SHIPMENT_MODES.INSURED_OR_DECLARED_HIGH_VALUE,
      completedIds: [
        'booking_awb_receipt',
        'proof_of_value_invoice',
        'unboxing_and_damage_photos',
        'tracking_timeline_screenshot',
        'written_complaint_trail_and_redaction',
      ],
    });
    expect(damagedChecklist.readyForComplaintFiling).toBe(true);
    expect(damagedChecklist.byCategory.proof_of_value.total).toBeGreaterThanOrEqual(2);
    expect(damagedChecklist.byCategory.packaging_evidence.total).toBeGreaterThanOrEqual(2);
    expect(damagedChecklist.items.find((i) => i.id === 'unboxing_and_damage_photos')?.applicableNow).toBe(true);

    const ghostDeliveryChecklist = buildCourierEvidenceChecklist({
      disputeType: DISPUTE_TYPES.MARKED_DELIVERED_NO_RECEIPT,
      bookingParty: BOOKING_PARTIES.ECOMMERCE_SELLER_OR_MARKETPLACE,
      shipmentMode: SHIPMENT_MODES.REVERSE_RETURN_PICKUP,
    });
    expect(ghostDeliveryChecklist.readyForComplaintFiling).toBe(false);
    expect(ghostDeliveryChecklist.items.find((i) => i.id === 'pod_otp_signature_dispute_record')?.applicableNow).toBe(true);
    expect(ghostDeliveryChecklist.items.find((i) => i.id === 'reverse_pickup_handover_scan')?.applicableNow).toBe(true);
  });

  it('looks up and filters private courier providers and exports public-safe vs local-private dispute text', () => {
    expect(lookupPrivateCourierProvider('delhivery').supportPortalUrl).toBe('https://www.delhivery.com/support/');
    expect(lookupPrivateCourierProvider('unknown carrier xyz').id).toBe('other-private-courier');
    expect(filterPrivateCourierProviders('dhl').some((p) => p.id === 'dhl-india')).toBe(true);

    const links = buildVerifiedProviderAndConsumerLinks({
      serviceProviderId: 'dtdc',
      bookingParty: BOOKING_PARTIES.ECOMMERCE_SELLER_OR_MARKETPLACE,
    });
    expect(links[0].officialUrl).toBe('https://www.dtdc.com');
    expect(links.some((l) => l.officialUrl === 'https://consumerhelpline.gov.in')).toBe(true);
    expect(links.some((l) => l.officialUrl === 'https://e-jagriti.gov.in')).toBe(true);

    const pkg = generateCourierDisputePackage({
      trackingReference: 'DTDC7788990011',
      bookingParty: BOOKING_PARTIES.DIRECT_SENDER,
      userRole: USER_ROLES.SENDER,
      serviceProviderId: 'dtdc',
      disputeType: DISPUTE_TYPES.MISDELIVERED,
      localityCityState: 'Bengaluru, Karnataka',
      notes: 'Dropped at wrong building House No 22, Indiranagar 560038.',
      referenceDate: '2026-12-19',
    });

    expect(pkg.status).toBe('ready_for_local_preparation');
    expect(pkg.publicShareableSummary.fullAddressesExposed).toBe(false);
    expect(pkg.publicShareableSummary.publicSafeLocality).toBe('Bengaluru, Karnataka');

    const publicText = exportCourierDisputeText(pkg, { mode: 'public_safe' });
    expect(publicText).toContain('DTD*******0011');
    expect(publicText).not.toContain('DTDC7788990011');
    expect(publicText).not.toContain('House No 22');
    expect(publicText).not.toContain('560038');
    expect(publicText).toContain('https://www.dtdc.com');
    expect(publicText).toContain('https://consumerhelpline.gov.in');

    const localText = exportCourierDisputeText(pkg, { mode: 'local_private' });
    expect(localText).toContain('DTDC7788990011');
    expect(localText).toContain('KEEP OFFLINE ONLY');

    const overview = getCourierDisputeGuideOverview({ referenceDate: '2026-12-19' });
    expect(overview.metadata.issueNumber).toBe(3329);
    expect(overview.privateCourierProviders.length).toBeGreaterThanOrEqual(12);
    expect(overview.officialConsumerChannels.length).toBeGreaterThanOrEqual(5);
  });
});
