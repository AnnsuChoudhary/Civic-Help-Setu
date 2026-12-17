import { describe, expect, it } from 'vitest';
import {
  BOOKING_PREPARATION_STEPS,
  CARD_VALIDITY_RULES,
  CERTIFICATE_AND_ID_CARD_STEPS,
  CHECKLIST_DOMAINS,
  DIVYANGJAN_PREPARATION_CHECKLIST_ITEMS,
  DOCUMENT_PROTECTION_POLICY,
  INDIAN_RAILWAYS_CONCESSION_CATEGORIES,
  ISSUE_3361_METADATA,
  NO_MEDICAL_DECISION_DISCLAIMER,
  OFFICIAL_DIVYANGJAN_RAIL_PORTALS,
  OTHER_DIVYANGJAN_RAIL_FACILITIES,
  PUBLISHED_ACCESSIBILITY_CONTACTS,
  STATION_ASSISTANCE_SERVICES,
  buildOfflineDivyangjanPrepSheetHtml,
  detectSensitiveDocumentOrPii,
  escapeHtml,
  evaluateConcessionPreparationChecklist,
  evaluateMedicalDecisionBoundary,
  evaluateSourceFreshness,
  getRailwayCategoryGuidance,
  getRailwayDivyangjanGuideOverview,
  getStationAssistanceAndContacts,
  prepareDivyangjanBookingPlan,
  preventDefaultDocumentStorage,
  redactSensitiveDocumentInfo,
  sanitizeTransientPreparationPayload,
} from './issue3361RailwayDivyangjanConcessionService.js';

describe('issue3361RailwayDivyangjanConcessionService', () => {
  it('links to current Indian Railways eligibility categories and official portals with fresh metadata', () => {
    expect(ISSUE_3361_METADATA.issueNumber).toBe(3361);
    expect(ISSUE_3361_METADATA.makesMedicalEligibilityDecisions).toBe(false);
    expect(ISSUE_3361_METADATA.certifiesDisabilityPercentage).toBe(false);
    expect(ISSUE_3361_METADATA.guaranteesConcessionApproval).toBe(false);
    expect(ISSUE_3361_METADATA.storesDocumentsByDefault).toBe(false);
    expect(ISSUE_3361_METADATA.persistsDisabilityDocuments).toBe(false);
    expect(ISSUE_3361_METADATA.persistsIdentityDocuments).toBe(false);
    expect(ISSUE_3361_METADATA.usesBrowserStorage).toBe(false);

    const portalUrls = OFFICIAL_DIVYANGJAN_RAIL_PORTALS.map((p) => p.url);
    expect(portalUrls).toContain('https://divyangjanid.indianrail.gov.in');
    expect(portalUrls).toContain('https://indianrailways.gov.in');
    expect(portalUrls).toContain('https://www.swavlambancard.gov.in');
    expect(portalUrls).toContain('https://disabilityaffairs.gov.in');
    expect(portalUrls).toContain('https://www.irctc.co.in');
    expect(portalUrls).toContain('https://railmadad.indianrailways.gov.in');
    expect(portalUrls).toContain('https://pgportal.gov.in');

    for (const portal of OFFICIAL_DIVYANGJAN_RAIL_PORTALS) {
      expect(portal.isOfficial).toBe(true);
      expect(portal.url).toMatch(/^https:\/\/[a-z0-9.-]+\.(gov\.in|co\.in)$/i);
      expect(portal.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }

    expect(INDIAN_RAILWAYS_CONCESSION_CATEGORIES).toHaveLength(4);
    const categoryIds = INDIAN_RAILWAYS_CONCESSION_CATEGORIES.map((c) => c.id);
    expect(categoryIds).toEqual([
      'orthopaedic_paraplegic_with_escort',
      'intellectual_disability_with_escort',
      'visual_impairment_total_blindness',
      'hearing_and_speech_impairment_both',
    ]);

    for (const cat of INDIAN_RAILWAYS_CONCESSION_CATEGORIES) {
      expect(cat.eligibilityLink).toBe('https://indianrailways.gov.in');
      expect(cat.applicationPortal).toBe('https://divyangjanid.indianrail.gov.in');
      expect(cat.escortReceivesSameConcession).toBe(true);
    }

    expect(OTHER_DIVYANGJAN_RAIL_FACILITIES.officialUrl).toBe('https://indianrailways.gov.in');
    expect(OTHER_DIVYANGJAN_RAIL_FACILITIES.unreservedDivyangjanCoach).toContain('SLRD');
  });

  it('evaluates source freshness across fresh, stale, and invalid dates', () => {
    expect(evaluateSourceFreshness('2026-12-17', '2026-12-20')).toEqual({
      fresh: true,
      ageDays: 3,
      status: 'FRESH',
    });
    expect(evaluateSourceFreshness('2026-01-01', '2026-12-20')).toEqual({
      fresh: false,
      ageDays: 353,
      status: 'STALE',
    });
    expect(evaluateSourceFreshness('not-a-date', '2026-12-20')).toEqual({
      fresh: false,
      ageDays: null,
      status: 'UNKNOWN',
    });
  });

  it('explains certificate and booking steps without making medical eligibility decisions', () => {
    expect(CERTIFICATE_AND_ID_CARD_STEPS).toHaveLength(4);
    expect(BOOKING_PREPARATION_STEPS).toHaveLength(5);
    expect(CARD_VALIDITY_RULES).toHaveLength(4);

    for (const step of CERTIFICATE_AND_ID_CARD_STEPS) {
      expect(step.storesDocumentsInApp).toBe(false);
    }

    const medicalDecisionAttempt = evaluateMedicalDecisionBoundary(
      'Can you determine disability percentage and diagnose if I am eligible medically?'
    );
    expect(medicalDecisionAttempt.makesMedicalEligibilityDecisions).toBe(false);
    expect(medicalDecisionAttempt.medicalDecisionRendered).toBe(false);
    expect(medicalDecisionAttempt.detectedMedicalDecisionRequest).toBe(true);
    expect(medicalDecisionAttempt.guidance).toBe(NO_MEDICAL_DECISION_DISCLAIMER);
    expect(medicalDecisionAttempt.authorizedDecisionMakers.length).toBeGreaterThanOrEqual(2);

    const allCats = getRailwayCategoryGuidance();
    expect(allCats.makesMedicalEligibilityDecisions).toBe(false);
    expect(allCats.categories).toHaveLength(4);

    const matchedCat = getRailwayCategoryGuidance('visual_impairment_total_blindness');
    expect(matchedCat.found).toBe(true);
    expect(matchedCat.category.classConcessions.secondSleeperFirst3AcCc).toBe('75%');
    expect(matchedCat.makesMedicalEligibilityDecisions).toBe(false);

    const unknownCat = getRailwayCategoryGuidance('unknown_category');
    expect(unknownCat.found).toBe(false);
    expect(unknownCat.makesMedicalEligibilityDecisions).toBe(false);

    const onlinePlan = prepareDivyangjanBookingPlan({
      bookingChannel: 'irctc_online',
      withEscort: true,
      hasDivyangjanRailIdCard: false,
      hasUdidOrDisabilityCertificate: false,
      categoryId: 'orthopaedic_paraplegic_with_escort',
      questionText: 'Can you approve my concession and calculate disability percentage?',
    });
    expect(onlinePlan.bookingChannel).toBe('irctc_online');
    expect(onlinePlan.withEscort).toBe(true);
    expect(onlinePlan.makesMedicalEligibilityDecisions).toBe(false);
    expect(onlinePlan.storesDocumentsByDefault).toBe(false);
    expect(onlinePlan.medicalDecisionBoundary.medicalDecisionRendered).toBe(false);
    expect(onlinePlan.medicalDecisionBoundary.detectedMedicalDecisionRequest).toBe(true);
    expect(onlinePlan.recommendedNextSteps.some((s) => s.includes('swavlambancard.gov.in'))).toBe(true);
    expect(onlinePlan.recommendedNextSteps.some((s) => s.includes('divyangjanid.indianrail.gov.in'))).toBe(true);
    expect(onlinePlan.recommendedNextSteps.some((s) => s.includes('Master List'))).toBe(true);
    expect(onlinePlan.recommendedNextSteps.some((s) => s.includes('Escort Preparation'))).toBe(true);

    const counterPlan = prepareDivyangjanBookingPlan({
      bookingChannel: 'prs_counter',
      withEscort: false,
      hasDivyangjanRailIdCard: true,
      hasUdidOrDisabilityCertificate: true,
    });
    expect(counterPlan.bookingChannel).toBe('prs_counter');
    expect(counterPlan.recommendedNextSteps.some((s) => s.includes('PRS Counter'))).toBe(true);
    expect(() => prepareDivyangjanBookingPlan(null)).toThrow('Preparation options must be a non-null object.');
  });

  it('includes published station assistance services and accessibility contact channels', () => {
    expect(STATION_ASSISTANCE_SERVICES.length).toBeGreaterThanOrEqual(5);
    expect(PUBLISHED_ACCESSIBILITY_CONTACTS.length).toBeGreaterThanOrEqual(6);

    const contactIds = PUBLISHED_ACCESSIBILITY_CONTACTS.map((c) => c.id);
    expect(contactIds).toContain('national-rail-helpline-139');
    expect(contactIds).toContain('railway-passenger-inquiry-138');
    expect(contactIds).toContain('southern-railway-pwd-helpline');
    expect(contactIds).toContain('drm-commercial-and-zonal-directory');
    expect(contactIds).toContain('station-master-may-i-help-you');

    const assistance = getStationAssistanceAndContacts({
      needsWheelchair: true,
      needsBatteryCar: true,
      needsIdCardSupport: true,
      wantsGrievanceEscalation: true,
      referenceDate: '2026-12-20',
    });

    expect(assistance.unverifiedLocalNumbersFabricated).toBe(false);
    expect(assistance.recommendedServices.some((s) => s.id === 'yatri-mitra-ewheelchair')).toBe(true);
    expect(assistance.recommendedServices.some((s) => s.id === 'battery-operated-vehicles')).toBe(true);
    expect(assistance.publishedContacts.some((c) => c.contactChannel.includes('139'))).toBe(true);
    expect(assistance.publishedContacts.some((c) => c.id === 'cpgrams-escalation')).toBe(true);
    for (const contact of assistance.publishedContacts) {
      expect(contact.isOfficial).toBe(true);
      expect(contact.freshness.status).toBe('FRESH');
    }

    const basicAssistance = getStationAssistanceAndContacts({
      needsIdCardSupport: false,
      wantsGrievanceEscalation: false,
    });
    expect(basicAssistance.publishedContacts.some((c) => c.id === 'cpgrams-escalation')).toBe(false);
  });

  it('protects disability and identity documents and prevents default storage', () => {
    const sampleText =
      'Passenger Name: Rahul Sharma, Escort Name: Anita Sharma, UDID: MH12345678901234, Concession ID: DIVYANG-2026-9911, Aadhaar 2345 6789 0123, PAN ABCDE1234F, Phone 9876543210, Email rahul@example.com, PNR 412-8901234, data:application/pdf;base64,JVBERi0xLjQK';

    const findings = detectSensitiveDocumentOrPii(sampleText);
    expect(findings).toContain('disability_or_rail_id_number');
    expect(findings).toContain('aadhaar_number');
    expect(findings).toContain('pan_number');
    expect(findings).toContain('phone_number');
    expect(findings).toContain('email_address');
    expect(findings).toContain('pnr_number');
    expect(findings).toContain('person_name');
    expect(findings).toContain('embedded_document_payload');

    const redacted = redactSensitiveDocumentInfo(sampleText);
    expect(redacted).not.toContain('Rahul Sharma');
    expect(redacted).not.toContain('Anita Sharma');
    expect(redacted).not.toContain('MH12345678901234');
    expect(redacted).not.toContain('DIVYANG-2026-9911');
    expect(redacted).not.toContain('2345 6789 0123');
    expect(redacted).not.toContain('ABCDE1234F');
    expect(redacted).not.toContain('9876543210');
    expect(redacted).not.toContain('rahul@example.com');
    expect(redacted).not.toContain('412-8901234');
    expect(redacted).not.toContain('JVBERi0xLjQK');

    const sanitized = sanitizeTransientPreparationPayload({
      bookingChannel: 'irctc_online',
      udidNumber: 'MH12345678901234',
      disabilityCertificateNumber: 'CERT-998877',
      divyangjanIdNumber: 'RAIL-ID-7788',
      aadhaar: '2345 6789 0123',
      passengerName: 'Test Citizen',
      documentBase64: 'data:application/pdf;base64,AAAA',
      diagnosis: 'Sensitive clinical detail',
      questionText: 'Check booking step for PNR: 4128901234 and phone 9876543210',
    });

    expect(sanitized.storedByDefault).toBe(false);
    expect(sanitized.persistedToDatabase).toBe(false);
    expect(sanitized.persistedToBrowserStorage).toBe(false);
    expect(sanitized.retainedAfterResponse).toBe(false);
    expect(sanitized.documentProtectionPolicy).toBe(DOCUMENT_PROTECTION_POLICY);
    expect(sanitized.blockedDocumentFields).toEqual([
      'udidNumber',
      'disabilityCertificateNumber',
      'divyangjanIdNumber',
      'aadhaar',
      'passengerName',
      'documentBase64',
      'diagnosis',
    ]);
    expect(sanitized.sanitized.udidNumber).toBeUndefined();
    expect(sanitized.sanitized.documentBase64).toBeUndefined();
    expect(sanitized.sanitized.diagnosis).toBeUndefined();
    expect(sanitized.sanitized.questionText).not.toContain('4128901234');
    expect(sanitized.sanitized.questionText).not.toContain('9876543210');

    const storageGuard = preventDefaultDocumentStorage({
      udidNumber: 'MH12345678901234',
      nested: { aadhaar: '2345 6789 0123' },
    });
    expect(storageGuard.stored).toBe(false);
    expect(storageGuard.persistedByDefault).toBe(false);
    expect(storageGuard.storageMechanism).toBe('NONE_TRANSIENT_NON_PERSISTENT');
    expect(storageGuard.detectedSensitiveSignals).toContain('field:udidNumber');
    expect(storageGuard.detectedSensitiveSignals).toContain('field:aadhaar');

    expect(() => sanitizeTransientPreparationPayload([])).toThrow(
      'Preparation payload must be a non-null object.'
    );
  });

  it('evaluates checklist readiness, generates XSS-safe offline HTML, and returns full overview', () => {
    const domains = new Set(DIVYANGJAN_PREPARATION_CHECKLIST_ITEMS.map((i) => i.domain));
    expect(domains).toEqual(new Set(Object.values(CHECKLIST_DOMAINS)));

    const mandatoryIds = DIVYANGJAN_PREPARATION_CHECKLIST_ITEMS.filter((i) => i.mandatory).map(
      (i) => i.id
    );
    const checklistResult = evaluateConcessionPreparationChecklist({
      checkedItemIds: mandatoryIds,
      publicNotes: 'Applying for UDID: MH12345678901234 via DRM Mumbai',
    });

    expect(checklistResult.allMandatoryCompleted).toBe(true);
    expect(checklistResult.storesDocumentsByDefault).toBe(false);
    expect(checklistResult.makesMedicalEligibilityDecisions).toBe(false);
    expect(checklistResult.safeNotes).not.toContain('MH12345678901234');
    expect(checklistResult.detectedSensitiveSignalsInNotes).toContain('disability_or_rail_id_number');

    expect(escapeHtml(`<script>alert("xss")</script>`)).toBe(
      '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'
    );

    const html = buildOfflineDivyangjanPrepSheetHtml({
      checkedItemIds: mandatoryIds,
      publicNotes: '<img src=x onerror=alert(1)> Phone 9876543210',
      bookingChannel: 'irctc_online',
      withEscort: true,
    });

    expect(html).toContain('[FILL OFFLINE ON PAPER OR OFFICIAL PORTAL ONLY — DO NOT STORE]');
    expect(html).not.toContain('<img src=x');
    expect(html).not.toContain('9876543210');
    expect(html).toContain('https://divyangjanid.indianrail.gov.in');
    expect(html).toContain('139');

    const overview = getRailwayDivyangjanGuideOverview({ referenceDate: '2026-12-20' });
    expect(overview.metadata.issueNumber).toBe(3361);
    expect(overview.officialPortals.every((p) => p.freshness.status === 'FRESH')).toBe(true);
    expect(overview.publishedAccessibilityContacts.every((c) => c.freshness.status === 'FRESH')).toBe(
      true
    );
  });
});
