import { describe, expect, it } from 'vitest';
import {
  AMBULANCE_SERVICE_DISTINCTIONS,
  AMBULANCE_SERVICE_TYPES,
  COMPLAINT_FOCUS_TYPES,
  EMERGENCY_CARE_FIRST_NOTICE,
  ISSUE_3287_METADATA,
  OFFICIAL_AMBULANCE_SOURCES,
  PRIVACY_AND_LOCAL_NOTES_NOTICE,
  PROMINENT_EMERGENCY_HELPLINES,
  STATE_HEALTH_AND_CONSUMER_CHANNELS,
  assessEmergencyFirst,
  buildResponseTimeline,
  compareQuotedVsBilledCharges,
  containsSensitivePII,
  distinguishAmbulanceService,
  evaluateSourceFreshness,
  exportLocalComplaintSummary,
  getAmbulanceComplaintOrganizerOverview,
  locateStateComplaintChannels,
  organizeAmbulanceComplaintPacket,
  redactSensitiveText,
} from './issue3287AmbulanceComplaintOrganizerService.js';

describe('issue3287AmbulanceComplaintOrganizerService', () => {
  it('exposes verified metadata, official sources, and prominent emergency helplines', () => {
    expect(ISSUE_3287_METADATA.issueNumber).toBe(3287);
    expect(ISSUE_3287_METADATA.localOnlyPreparation).toBe(true);
    expect(ISSUE_3287_METADATA.optionalNotesAndReceiptsOnly).toBe(true);
    expect(ISSUE_3287_METADATA.collectsSensitivePII).toBe(false);
    expect(ISSUE_3287_METADATA.neverDelaysEmergencyCare).toBe(true);

    expect(PROMINENT_EMERGENCY_HELPLINES.map((h) => h.number)).toEqual(['112', '108', '102', '1033']);
    for (const helpline of PROMINENT_EMERGENCY_HELPLINES) {
      expect(helpline.tollFree).toBe(true);
      expect(helpline.officialUrl).toMatch(/^https:\/\/[a-z0-9.-]+\.(gov|nic)\.in/i);
    }

    for (const source of OFFICIAL_AMBULANCE_SOURCES) {
      expect(source.isOfficial).toBe(true);
      expect(source.url).toMatch(/^https:\/\/[a-z0-9.-]+\.(gov|nic)\.in/i);
      expect(source.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('never delays emergency care and flags active emergencies immediately', () => {
    const active = assessEmergencyFirst({ activeEmergency: true, waitingForAmbulanceNow: true });
    expect(active.urgentActionRequired).toBe(true);
    expect(active.stopOrganizingAndSeekCare).toBe(true);
    expect(active.neverDelaysEmergencyCare).toBe(true);
    expect(active.emergencyNotice).toBe(EMERGENCY_CARE_FIRST_NOTICE);
    expect(active.prominentHelplines.map((h) => h.number)).toContain('112');
    expect(active.prominentHelplines.map((h) => h.number)).toContain('108');

    const retrospective = assessEmergencyFirst({ activeEmergency: false });
    expect(retrospective.urgentActionRequired).toBe(false);
    expect(retrospective.stopOrganizingAndSeekCare).toBe(false);
    expect(retrospective.neverDelaysEmergencyCare).toBe(true);
    expect(retrospective.prominentHelplines.length).toBeGreaterThanOrEqual(4);
  });

  it('distinguishes public emergency response from private ambulance services', () => {
    expect(AMBULANCE_SERVICE_DISTINCTIONS.map((d) => d.serviceType)).toEqual([
      AMBULANCE_SERVICE_TYPES.PUBLIC_EMERGENCY,
      AMBULANCE_SERVICE_TYPES.PRIVATE_AMBULANCE,
    ]);

    const publicService = distinguishAmbulanceService({ providerHint: 'State 108 NHM emergency ambulance' });
    expect(publicService.classified).toBe(true);
    expect(publicService.isPublicEmergency).toBe(true);
    expect(publicService.isPrivateAmbulance).toBe(false);
    expect(publicService.profile.chargePolicy).toContain('free of cost');

    const privateService = distinguishAmbulanceService({ serviceType: 'private_ambulance' });
    expect(privateService.classified).toBe(true);
    expect(privateService.isPublicEmergency).toBe(false);
    expect(privateService.isPrivateAmbulance).toBe(true);
    expect(privateService.profile.primaryChannels.some((c) => c.includes('1915'))).toBe(true);

    const unclassified = distinguishAmbulanceService({});
    expect(unclassified.classified).toBe(false);
    expect(unclassified.serviceType).toBe('unclassified');
    expect(unclassified.clarificationPrompt).toBeTruthy();
  });

  it('compares quoted vs billed charges and detects improper public fees or private surcharges', () => {
    const privateOvercharge = compareQuotedVsBilledCharges({
      serviceType: AMBULANCE_SERVICE_TYPES.PRIVATE_AMBULANCE,
      quotedChargeInr: 2500,
      billedChargeInr: 4800,
      baseFareInr: 1500,
      distanceChargeInr: 1000,
      equipmentChargeInr: 800,
      receiptIssued: true,
    });
    expect(privateOvercharge.valid).toBe(true);
    expect(privateOvercharge.discrepancyInr).toBe(2300);
    expect(privateOvercharge.itemizedSumInr).toBe(3300);
    expect(privateOvercharge.undisclosedSurchargeInr).toBe(1500);
    expect(privateOvercharge.billingStatus).toBe('billed_above_quote');

    const publicImproperFee = compareQuotedVsBilledCharges({
      serviceType: AMBULANCE_SERVICE_TYPES.PUBLIC_EMERGENCY,
      billedChargeInr: 1200,
    });
    expect(publicImproperFee.valid).toBe(true);
    expect(publicImproperFee.discrepancyInr).toBe(1200);
    expect(publicImproperFee.billingStatus).toBe('public_service_improper_charge_reported');

    const invalidCharge = compareQuotedVsBilledCharges({
      quotedChargeInr: -100,
      billedChargeInr: 'not-a-number',
    });
    expect(invalidCharge.valid).toBe(false);
    expect(invalidCharge.errors.length).toBe(2);
  });

  it('builds chronological response timelines and flags delay concerns or invalid order', () => {
    const timeline = buildResponseTimeline({
      callPlacedAt: '2026-12-16T10:00:00Z',
      dispatchConfirmedAt: '2026-12-16T10:12:00Z',
      ambulanceArrivedAt: '2026-12-16T10:55:00Z',
      hospitalReachedAt: '2026-12-16T11:25:00Z',
      promisedEtaMinutes: 20,
    });
    expect(timeline.valid).toBe(true);
    expect(timeline.events).toHaveLength(4);
    expect(timeline.metrics.dispatchDelayMinutes).toBe(12);
    expect(timeline.metrics.dispatchToArrivalMinutes).toBe(43);
    expect(timeline.metrics.totalResponseMinutes).toBe(55);
    expect(timeline.metrics.totalTransitMinutes).toBe(30);
    expect(timeline.metrics.exceededPromisedEtaByMinutes).toBe(35);
    expect(timeline.hasDelayConcern).toBe(true);

    const outOfOrder = buildResponseTimeline({
      callPlacedAt: '2026-12-16T10:30:00Z',
      ambulanceArrivedAt: '2026-12-16T10:10:00Z',
    });
    expect(outOfOrder.valid).toBe(false);
    expect(outOfOrder.errors[0]).toContain('cannot be earlier');
  });

  it('links to relevant state health authority and consumer grievance channels', () => {
    expect(STATE_HEALTH_AND_CONSUMER_CHANNELS.length).toBeGreaterThanOrEqual(10);

    const upPublic = locateStateComplaintChannels({
      state: 'UP',
      serviceType: AMBULANCE_SERVICE_TYPES.PUBLIC_EMERGENCY,
      complaintFocus: COMPLAINT_FOCUS_TYPES.RESPONSE_OR_DISPATCH_DELAY,
    });
    expect(upPublic.stateCode).toBe('UP');
    expect(upPublic.usedNationalFallback).toBe(false);
    expect(upPublic.stateHealthAuthority.url).toBe('https://uphealth.up.gov.in');
    expect(upPublic.stateGrievancePortal.url).toBe('https://jansunwai.up.nic.in');
    expect(upPublic.recommendedOrder[0].channelType).toBe('state_health_authority');

    const mhPrivate = locateStateComplaintChannels({
      state: 'Maharashtra',
      serviceType: AMBULANCE_SERVICE_TYPES.PRIVATE_AMBULANCE,
    });
    expect(mhPrivate.stateCode).toBe('MH');
    expect(mhPrivate.recommendedOrder[0].channelType).toBe('consumer_helpline');
    expect(mhPrivate.consumerGrievanceChannel.url).toBe('https://consumerhelpline.gov.in');
    expect(mhPrivate.consumerGrievanceChannel.commissionUrl).toBe('https://edaakhil.nic.in');

    const fallback = locateStateComplaintChannels({ state: 'UnknownRegion' });
    expect(fallback.stateCode).toBe('NATIONAL');
    expect(fallback.usedNationalFallback).toBe(true);
  });

  it('captures only optional local notes and receipt references, blocks raw PII fields, and redacts inline PII', () => {
    const emptyOptional = organizeAmbulanceComplaintPacket({
      state: 'DL',
      serviceType: AMBULANCE_SERVICE_TYPES.PUBLIC_EMERGENCY,
    });
    expect(emptyOptional.localOnly).toBe(true);
    expect(emptyOptional.remoteUploadEnabled).toBe(false);
    expect(emptyOptional.sanitizedLocalRecord.optionalNotesProvided).toBe(false);
    expect(emptyOptional.sanitizedLocalRecord.optionalReceiptRefProvided).toBe(false);
    expect(emptyOptional.blockedPiiFields).toEqual([]);

    const withPiiAndNotes = organizeAmbulanceComplaintPacket({
      state: 'KA',
      serviceType: AMBULANCE_SERVICE_TYPES.PRIVATE_AMBULANCE,
      bookingReference: 'BK-2026-4412',
      receiptReference: 'INV-8891 (UPI ref masked)',
      incidentNotes:
        'Driver asked extra cash; caller 9876543210, Aadhaar 1234 5678 9012, email user@example.com, otp: 9182',
      patientName: 'Should be blocked',
      patientDiagnosis: 'Should be blocked',
      rawReceiptFile: 'base64-blob',
      quotedChargeInr: 1800,
      billedChargeInr: 3200,
    });

    expect(withPiiAndNotes.blockedPiiFields).toEqual([
      'patientName',
      'patientDiagnosis',
      'rawReceiptFile',
    ]);
    expect(withPiiAndNotes.piiRedactedFromText).toBe(true);
    expect(withPiiAndNotes.sanitizedLocalRecord.incidentNotes).toContain('[REDACTED-PHONE]');
    expect(withPiiAndNotes.sanitizedLocalRecord.incidentNotes).toContain('[REDACTED-ID]');
    expect(withPiiAndNotes.sanitizedLocalRecord.incidentNotes).toContain('[REDACTED-EMAIL]');
    expect(withPiiAndNotes.sanitizedLocalRecord.incidentNotes).toContain('otp:[REDACTED]');
    expect(withPiiAndNotes.sanitizedLocalRecord.incidentNotes).not.toContain('9876543210');

    expect(containsSensitivePII('Call 9876543210')).toBe(true);
    expect(containsSensitivePII('Receipt ref INV-42')).toBe(false);
    expect(redactSensitiveText('PAN ABCDE1234F')).toBe('PAN [REDACTED-PAN]');

    const exported = exportLocalComplaintSummary(withPiiAndNotes);
    expect(exported.localOnly).toBe(true);
    expect(exported.containsSensitivePII).toBe(false);
    expect(exported.summaryText).toContain('112');
    expect(exported.summaryText).toContain('108');
    expect(exported.summaryText).toContain('https://consumerhelpline.gov.in');
    expect(exported.summaryText).toContain(PRIVACY_AND_LOCAL_NOTES_NOTICE);
    expect(exported.summaryText).not.toContain('9876543210');
  });

  it('evaluates source freshness and returns complete organizer overview', () => {
    expect(evaluateSourceFreshness('2026-12-16', new Date('2026-12-20')).status).toBe('fresh');
    expect(evaluateSourceFreshness('2026-01-01', new Date('2026-12-20')).status).toBe('stale');
    expect(evaluateSourceFreshness('2027-02-01', new Date('2026-12-20')).status).toBe('future-dated');
    expect(evaluateSourceFreshness('', new Date('2026-12-20')).status).toBe('unknown');

    const overview = getAmbulanceComplaintOrganizerOverview({
      referenceDate: '2026-12-16',
    });
    expect(overview.metadata.issueNumber).toBe(3287);
    expect(overview.prominentEmergencyHelplines).toHaveLength(4);
    expect(overview.serviceDistinctions).toHaveLength(2);
    expect(overview.officialSources.every((s) => s.freshness.status === 'fresh')).toBe(true);
    expect(overview.stateChannelsCount).toBe(STATE_HEALTH_AND_CONSUMER_CHANNELS.length);
  });
});
