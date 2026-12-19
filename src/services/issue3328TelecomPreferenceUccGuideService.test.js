import { describe, it, expect } from 'vitest';
import {
  ANTI_RETALIATION_NOTICE,
  APPELLATE_APPEAL_WINDOW_DAYS,
  CALLER_NUMBER_SERIES_TYPES,
  CHAKSHU_REPORT_WINDOW_DAYS,
  COMMUNICATION_MODES,
  COMPLAINT_TRACKING_STATUSES,
  ESCALATION_STAGES,
  EVIDENCE_CHECKLIST_ITEMS,
  INCIDENT_TYPES,
  ISSUE_3328_METADATA,
  OFFICIAL_REPORTING_CHANNELS,
  PHONE_MASKING_AND_NO_PUBLICATION_NOTICE,
  PREFERENCE_MODES,
  SMS_HEADER_SUFFIXES,
  SOURCE_VERSION_INFO,
  TELECOM_SERVICE_PROVIDERS,
  TRAI_PREFERENCE_CATEGORIES,
  UCC_COMPLAINT_WINDOW_DAYS,
  advanceComplaintEscalation,
  buildSafeUccEvidenceChecklist,
  captureLocalUccEvidence,
  classifyCallerOrSender,
  detectPhoneNumbers,
  detectRetaliationOrDoxxing,
  evaluateSourceFreshness,
  explainPreferenceCategoriesAndChannels,
  exportUccComplaintGuideText,
  generateUccComplaintGuidePackage,
  getUccGuideOverview,
  isOfficialGovUrl,
  isValidIsoDate,
  isVerifiedTspUrl,
  lookupTelecomProvider,
  maskPhoneNumber,
  maskReferenceId,
  redactNumbersAndPII,
  trackLocalComplaintReference,
} from './issue3328TelecomPreferenceUccGuideService.js';

describe('Issue #3328: Unsolicited Commercial Communication and Telecom Preference Complaint Guide', () => {
  it('exposes accurate metadata, verified HTTPS channels, and zero published personal phone numbers', () => {
    expect(ISSUE_3328_METADATA.issueNumber).toBe(3328);
    expect(ISSUE_3328_METADATA.localOnlyPreparation).toBe(true);
    expect(ISSUE_3328_METADATA.remoteUploadEnabled).toBe(false);
    expect(ISSUE_3328_METADATA.masksPhoneNumbersByDefault).toBe(true);
    expect(ISSUE_3328_METADATA.publishesPhoneNumbers).toBe(false);
    expect(ISSUE_3328_METADATA.encouragesRetaliation).toBe(false);

    expect(isValidIsoDate(SOURCE_VERSION_INFO.lastVerified)).toBe(true);
    expect(isOfficialGovUrl(SOURCE_VERSION_INFO.officialReferenceUrl)).toBe(true);
    expect(UCC_COMPLAINT_WINDOW_DAYS).toBe(7);
    expect(CHAKSHU_REPORT_WINDOW_DAYS).toBe(30);
    expect(APPELLATE_APPEAL_WINDOW_DAYS).toBe(15);

    for (const channel of OFFICIAL_REPORTING_CHANNELS) {
      expect(channel.isOfficial).toBe(true);
      expect(isOfficialGovUrl(channel.officialUrl)).toBe(true);
      if (channel.alternateOfficialUrl) {
        expect(isOfficialGovUrl(channel.alternateOfficialUrl)).toBe(true);
      }
      expect(isValidIsoDate(channel.lastVerified)).toBe(true);
      // Ensure no raw 10-digit phone numbers are published in static channel definitions
      expect(detectPhoneNumbers(channel.howToUse)).toEqual([]);
    }

    for (const tsp of TELECOM_SERVICE_PROVIDERS) {
      expect(isVerifiedTspUrl(tsp.officialHomeUrl)).toBe(true);
      expect(isVerifiedTspUrl(tsp.dndPortalUrl)).toBe(true);
      expect(isValidIsoDate(tsp.lastVerified)).toBe(true);
      expect(detectPhoneNumbers(tsp.complaintChannelNote)).toEqual([]);
    }

    expect(isOfficialGovUrl('http://trai.gov.in')).toBe(false);
    expect(isVerifiedTspUrl('https://localhost:3000')).toBe(false);
    expect(isVerifiedTspUrl('https://127.0.0.1/dnd')).toBe(false);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
  });

  it('evaluates source verification freshness across fresh, aging, stale, and future-dated records', () => {
    expect(evaluateSourceFreshness('2026-12-19', '2026-12-19').status).toBe('fresh');
    expect(evaluateSourceFreshness('2026-08-01', '2026-12-19').status).toBe('aging');
    expect(evaluateSourceFreshness('2026-01-01', '2026-12-19').status).toBe('stale');
    expect(evaluateSourceFreshness('2027-01-10', '2026-12-19').status).toBe('future_dated');
    expect(evaluateSourceFreshness('invalid', '2026-12-19').status).toBe('stale');
  });

  it('explains current TRAI preference categories (0 and 1-8), SMS header suffixes, 140/160 series, and reporting channels', () => {
    expect(TRAI_PREFERENCE_CATEGORIES.map((c) => c.code)).toEqual([
      '0',
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
    ]);
    expect(TRAI_PREFERENCE_CATEGORIES[0].smsCommandTo1909).toBe('START 0');
    expect(TRAI_PREFERENCE_CATEGORIES[8].name).toContain('Food and Beverages');
    expect(SMS_HEADER_SUFFIXES.map((s) => s.suffix)).toEqual(['-P', '-S', '-T', '-G']);
    expect(CALLER_NUMBER_SERIES_TYPES.some((s) => s.id === '140_telemarketing_series')).toBe(true);
    expect(CALLER_NUMBER_SERIES_TYPES.some((s) => s.id === '160_service_transactional_series')).toBe(true);

    const fullGuide = explainPreferenceCategoriesAndChannels({ providerQuery: 'Airtel' });
    expect(fullGuide.categories).toHaveLength(9);
    expect(fullGuide.matchedProvider?.id).toBe('airtel');
    expect(fullGuide.reportingChannels.some((c) => c.shortCode === '1909')).toBe(true);
    expect(fullGuide.reportingChannels.some((c) => c.officialUrl === 'https://sancharsaathi.gov.in')).toBe(true);

    const category1 = explainPreferenceCategoriesAndChannels({ categoryCode: '1' });
    expect(category1.categories).toHaveLength(1);
    expect(category1.categories[0].smsCommandTo1909).toBe('START 1');

    const partialOnly = explainPreferenceCategoriesAndChannels({
      preferenceMode: PREFERENCE_MODES.PARTIALLY_BLOCKED,
    });
    expect(partialOnly.categories).toHaveLength(8);
    expect(lookupTelecomProvider('jio')?.id).toBe('jio');
    expect(lookupTelecomProvider('unknown-operator')).toBeNull();
  });

  it('masks phone numbers by default, classifies sender series, and redacts PII/OTPs while keeping shortcodes and dates intact', () => {
    expect(maskPhoneNumber('+91 9876543210')).toBe('********3210');
    expect(maskPhoneNumber('1401234567')).toBe('******4567');
    expect(maskPhoneNumber('1909')).toBe('1909');
    expect(maskPhoneNumber('1930')).toBe('1930');
    expect(maskPhoneNumber('AX-PROMO-P')).toBe('AX-PROMO-P');
    expect(maskPhoneNumber('1234')).toBe('****');

    expect(classifyCallerOrSender('1401234567').seriesId).toBe('140_telemarketing_series');
    expect(classifyCallerOrSender('1601234567').seriesId).toBe('160_service_transactional_series');
    expect(classifyCallerOrSender('+919876543210').seriesId).toBe('10_digit_unregistered_telemarketer');
    expect(classifyCallerOrSender('VM-FINXYZ-P').headerSuffix).toBe('-P');

    const rawText =
      'Call from +91 9876543210 and 1409876543 on 2026-12-15; OTP 482910; reply to user@example.com or pay@okaxis. Report to 1909 or 1930.';
    const detected = detectPhoneNumbers(rawText);
    expect(detected.length).toBeGreaterThanOrEqual(2);

    const scrubbed = redactNumbersAndPII(rawText);
    expect(scrubbed).not.toContain('9876543210');
    expect(scrubbed).not.toContain('1409876543');
    expect(scrubbed).not.toContain('482910');
    expect(scrubbed).not.toContain('user@example.com');
    expect(scrubbed).not.toContain('pay@okaxis');
    expect(scrubbed).toContain('2026-12-15');
    expect(scrubbed).toContain('1909');
    expect(scrubbed).toContain('1930');
    expect(detectPhoneNumbers(scrubbed)).toEqual([]);

    expect(maskReferenceId('UCC1234567890')).toBe('UCC******7890');
    expect(maskReferenceId('1234')).toBe('****');
  });

  it('enforces number masking by default in captured evidence and safe checklist even if maskByDefault=false is requested', () => {
    const captured = captureLocalUccEvidence({
      senderOrCaller: '+91 9876543210',
      subscriberNumber: '9123456780',
      communicationMode: COMMUNICATION_MODES.VOICE_CALL,
      incidentType: INCIDENT_TYPES.UNREGISTERED_TELEMARKETER,
      incidentDate: '2026-12-15',
      incidentTime: '14:25',
      providerName: 'Vi',
      activeDndPreferenceCode: '0',
      messageOrCallNotes: 'Pitched credit card from 9876543210 despite START 0.',
      maskByDefault: false,
    });

    expect(captured.status).toBe('captured_masked_local');
    expect(captured.masksPhoneNumbersByDefault).toBe(true);
    expect(captured.unmaskedOutputPermitted).toBe(false);
    expect(captured.maskingOverrideIgnored).toBe(true);
    expect(captured.maskedSender).toBe('********3210');
    expect(captured.maskedSubscriber).toBe('******6780');
    expect(captured.sanitizedNotes).not.toContain('9876543210');
    expect(captured.provider?.id).toBe('vi');

    const checklist = buildSafeUccEvidenceChecklist({
      communicationMode: COMMUNICATION_MODES.VOICE_CALL,
      incidentType: INCIDENT_TYPES.UNREGISTERED_TELEMARKETER,
      incidentDate: '2026-12-15',
      referenceDate: '2026-12-19',
    });

    expect(checklist.numberMaskingByDefault).toBe(true);
    expect(checklist.noRetaliationRequired).toBe(true);
    expect(checklist.within7DayUccWindow).toBe(true);
    expect(checklist.within30DayChakshuWindow).toBe(true);
    expect(checklist.items.every((item) => item.maskedByDefault === true)).toBe(true);
    expect(checklist.items.some((item) => item.id === 'no_retaliation_verification')).toBe(true);
    expect(EVIDENCE_CHECKLIST_ITEMS.length).toBeGreaterThanOrEqual(6);

    const agedChecklist = buildSafeUccEvidenceChecklist({
      communicationMode: COMMUNICATION_MODES.SMS,
      incidentDate: '2026-12-01',
      referenceDate: '2026-12-19',
    });
    expect(agedChecklist.within7DayUccWindow).toBe(false);
    expect(agedChecklist.within30DayChakshuWindow).toBe(true);
  });

  it('tracks complaint references locally and advances through the official 4-stage escalation sequence', () => {
    expect(ESCALATION_STAGES).toHaveLength(4);
    expect(ESCALATION_STAGES.map((s) => s.id)).toEqual([
      'preference_and_initial_ucc',
      'tsp_complaint_centre',
      'tsp_appellate_authority',
      'regulatory_and_consumer_escalation',
    ]);

    const tracked = trackLocalComplaintReference({
      referenceNumber: 'UCC-2026-987654',
      stageId: 'preference_and_initial_ucc',
      status: COMPLAINT_TRACKING_STATUSES.REGISTERED_1909_UCC,
      incidentDate: '2026-12-14',
      submittedDate: '2026-12-16',
      providerName: 'Jio',
      incidentType: INCIDENT_TYPES.DND_PROMOTIONAL_VIOLATION,
      resolutionNotes: 'Reported 1409876543 promotional call via 1909.',
      referenceDate: '2026-12-19',
    });

    expect(tracked.localOnlyTracking).toBe(true);
    expect(tracked.remoteUploadEnabled).toBe(false);
    expect(tracked.referenceCaptured).toBe(true);
    expect(tracked.maskedReference).toBe('UCC********7654');
    expect(tracked.within7DayActionWindow).toBe(true);
    expect(tracked.currentStage.stageOrder).toBe(1);
    expect(tracked.nextStage?.id).toBe('tsp_complaint_centre');
    expect(tracked.auditTrail).toHaveLength(1);
    expect(tracked.auditTrail[0].notes).not.toContain('1409876543');

    const stage2 = advanceComplaintEscalation(tracked, {
      nextStageId: 'tsp_complaint_centre',
      actionDate: '2026-12-20',
      newReferenceNumber: 'DKT-2026-554433',
      outcomeNotes: 'Escalated to Jio Complaint Centre as spam persisted.',
    });
    expect(stage2.currentStage.stageOrder).toBe(2);
    expect(stage2.nextStage?.id).toBe('tsp_appellate_authority');
    expect(stage2.trackingStatus).toBe(COMPLAINT_TRACKING_STATUSES.ESCALATED_COMPLAINT_CENTRE);
    expect(stage2.auditTrail).toHaveLength(2);

    const stage3 = advanceComplaintEscalation(stage2, {
      nextStageId: 'tsp_appellate_authority',
      actionDate: '2026-12-24',
      newReferenceNumber: 'APL-2026-112233',
      outcomeNotes: 'Appealed to Appellate Authority within 15-day statutory window.',
    });
    expect(stage3.currentStage.stageOrder).toBe(3);
    expect(stage3.nextStage?.id).toBe('regulatory_and_consumer_escalation');
    expect(stage3.trackingStatus).toBe(COMPLAINT_TRACKING_STATUSES.APPEALED_APPELLATE_AUTHORITY);
    expect(stage3.auditTrail).toHaveLength(3);

    const withinAppeal = trackLocalComplaintReference({
      referenceNumber: 'DKT-2026-554433',
      stageId: 'tsp_complaint_centre',
      complaintCentreClosureDate: '2026-12-10',
      referenceDate: '2026-12-19',
    });
    expect(withinAppeal.within15DayAppealWindow).toBe(true);

    const expiredAppeal = trackLocalComplaintReference({
      referenceNumber: 'DKT-2026-554433',
      stageId: 'tsp_complaint_centre',
      complaintCentreClosureDate: '2026-11-25',
      referenceDate: '2026-12-19',
    });
    expect(expiredAppeal.within15DayAppealWindow).toBe(false);

    const resolved = advanceComplaintEscalation(stage3, {
      actionDate: '2026-12-26',
      outcomeNotes: 'Appellate Authority confirmed telemarketer disconnection.',
      isResolved: true,
    });
    expect(resolved.trackingStatus).toBe(COMPLAINT_TRACKING_STATUSES.ACTION_TAKEN_OR_CLOSED);
    expect(resolved.nextStage).toBeNull();
    expect(resolved.auditTrail).toHaveLength(4);

    const fraudTracked = trackLocalComplaintReference({
      referenceNumber: 'CHK-2026-771122',
      incidentType: INCIDENT_TYPES.SUSPECTED_FRAUD_IMPERSONATION,
      incidentDate: '2026-12-18',
      submittedDate: '2026-12-19',
      referenceDate: '2026-12-19',
    });
    expect(fraudTracked.recommendedNextAction).toContain('https://sancharsaathi.gov.in');
    expect(fraudTracked.recommendedNextAction).toContain('1930');
  });

  it('blocks retaliation, call/SMS bombing, harassment, and doxxing in evidence, tracking, and full packages', () => {
    const retaliationCheck = detectRetaliationOrDoxxing(
      'Let us OTP bomb them and post their phone number online for revenge.'
    );
    expect(retaliationCheck.detected).toBe(true);

    const blockedEvidence = captureLocalUccEvidence({
      senderOrCaller: '9876543210',
      messageOrCallNotes: 'Call bomb the telemarketer back every hour.',
    });
    expect(blockedEvidence.retaliationBlocked).toBe(true);
    expect(blockedEvidence.status).toBe('blocked_retaliation_policy');

    const blockedPackage = generateUccComplaintGuidePackage({
      senderOrCaller: '9876543210',
      messageOrCallNotes: 'Doxx and publicly post their mobile number on social media.',
      referenceDate: '2026-12-19',
    });
    expect(blockedPackage.status).toBe('blocked_retaliation_policy');
    expect(blockedPackage.retaliationBlocked).toBe(true);
    expect(blockedPackage.safetyChecks.encouragesRetaliation).toBe(false);
    expect(blockedPackage.safetyChecks.publishesPhoneNumbers).toBe(false);

    const blockedExport = exportUccComplaintGuideText(blockedPackage);
    expect(blockedExport).toContain('Blocked by Anti-Retaliation');
    expect(blockedExport).toContain(ANTI_RETALIATION_NOTICE);
    expect(detectPhoneNumbers(blockedExport)).toEqual([]);
  });

  it('generates and exports a complete privacy-safe UCC guide package with zero unmasked numbers', () => {
    const pkg = generateUccComplaintGuidePackage({
      senderOrCaller: '+91 9876543210',
      subscriberNumber: '9123456789',
      communicationMode: COMMUNICATION_MODES.SMS,
      incidentType: INCIDENT_TYPES.HEADER_OR_CONSENT_MISUSE,
      incidentDate: '2026-12-16',
      incidentTime: '11:10',
      providerName: 'Airtel',
      activeDndPreferenceCode: '0',
      messageOrCallNotes: 'Received loan promo from 9876543210 on 2026-12-16 with OTP 998877.',
      referenceNumber: 'UCC-99887766',
      submittedDate: '2026-12-17',
      resolutionNotes: 'Filed via 1909 SMS.',
      referenceDate: '2026-12-19',
    });

    expect(pkg.status).toBe('ready_local_masked_guide');
    expect(pkg.retaliationBlocked).toBe(false);
    expect(pkg.safetyChecks.masksPhoneNumbersByDefault).toBe(true);
    expect(pkg.safetyChecks.publishesPhoneNumbers).toBe(false);
    expect(pkg.safetyChecks.encouragesRetaliation).toBe(false);

    const exported = exportUccComplaintGuideText(pkg);
    expect(exported).toContain(SOURCE_VERSION_INFO.versionId);
    expect(exported).toContain('********3210');
    expect(exported).toContain('******6789');
    expect(exported).toContain('UCC*****7766');
    expect(exported).toContain(PHONE_MASKING_AND_NO_PUBLICATION_NOTICE);
    expect(exported).toContain(ANTI_RETALIATION_NOTICE);
    expect(exported).not.toContain('9876543210');
    expect(exported).not.toContain('9123456789');
    expect(exported).not.toContain('998877');
    expect(exported.split('\n').length).toBeGreaterThan(15);
    expect(detectPhoneNumbers(exported)).toEqual([]);

    const overview = getUccGuideOverview({ referenceDate: '2026-12-19' });
    expect(overview.metadata.issueNumber).toBe(3328);
    expect(overview.preferenceCategoriesCount).toBe(9);
    expect(overview.freshness.status).toBe('fresh');
    expect(detectPhoneNumbers(JSON.stringify(overview))).toEqual([]);
  });
});
