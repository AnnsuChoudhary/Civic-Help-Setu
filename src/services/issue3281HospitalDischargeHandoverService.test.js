import { describe, expect, it } from 'vitest';
import {
  ISSUE_3281_METADATA,
  CLINICAL_ADVICE_BOUNDARY_NOTICE,
  PHI_AND_PRIVACY_PROTECTION_NOTICE,
  STATUTORY_RECORD_TIMELINE_NOTICE,
  DISCHARGE_DOCUMENT_CATEGORIES,
  CARE_CONTEXTS,
  DELAY_SCENARIO_TYPES,
  ESCALATION_TIERS,
  REQUEST_TARGETS,
  VERIFIED_PATIENT_RIGHTS_SOURCES,
  PATIENT_RIGHTS_GUIDANCE,
  DISCHARGE_DOCUMENT_CHECKLIST_ITEMS,
  CLINICAL_VS_ADMINISTRATIVE_COMPARISON,
  ESCALATION_CONTACT_CHECKLIST_ITEMS,
  STATE_DISCHARGE_ESCALATION_CONTACTS,
  evaluateSourceFreshness,
  containsSensitiveHealthOrPii,
  redactSensitiveHealthAndPII,
  inspectClinicalAndPrivacyBoundaries,
  buildDischargeDocumentChecklist,
  distinguishClinicalVsAdministrativeDelay,
  buildDischargeDocumentRequestNote,
  locateDischargeEscalationContacts,
  prepareDischargeHandoverPacket,
  exportDischargeHandoverSummary,
  getDischargeHandoverOverview,
} from './issue3281HospitalDischargeHandoverService';

describe('issue3281HospitalDischargeHandoverService', () => {
  it('provides a discharge document checklist with patient-friendly explanations and context filtering', () => {
    expect(ISSUE_3281_METADATA.issueNumber).toBe(3281);
    expect(ISSUE_3281_METADATA.createsClinicalAdvice).toBe(false);
    expect(ISSUE_3281_METADATA.interpretsLabReports).toBe(false);
    expect(ISSUE_3281_METADATA.recommendsDischargeReadiness).toBe(false);
    expect(ISSUE_3281_METADATA.collectsProtectedHealthInfo).toBe(false);
    expect(ISSUE_3281_METADATA.collectsSensitivePII).toBe(false);

    const fullChecklist = buildDischargeDocumentChecklist({
      completedItemIds: ['signed-discharge-summary', 'investigation-lab-and-imaging-reports'],
    });

    expect(fullChecklist.localOnly).toBe(true);
    expect(fullChecklist.remoteUploadEnabled).toBe(false);
    expect(fullChecklist.createsClinicalAdvice).toBe(false);
    expect(fullChecklist.accessibility.readingLevel).toBe('plain-language');
    expect(fullChecklist.accessibility.includesScreenReaderCues).toBe(true);
    expect(fullChecklist.totalCount).toBe(DISCHARGE_DOCUMENT_CHECKLIST_ITEMS.length);
    expect(fullChecklist.completedCount).toBe(2);
    expect(fullChecklist.pendingCount).toBe(DISCHARGE_DOCUMENT_CHECKLIST_ITEMS.length - 2);

    const titles = fullChecklist.items.map((item) => item.id);
    expect(titles).toContain('signed-discharge-summary');
    expect(titles).toContain('investigation-lab-and-imaging-reports');
    expect(titles).toContain('discharge-prescription-and-medication-list');
    expect(titles).toContain('referral-and-follow-up-notes');

    for (const item of fullChecklist.items) {
      expect(item.patientFriendlyExplanation.length).toBeGreaterThan(40);
      expect(item.whoIssuesIt).toBeTruthy();
      expect(item.whenToRequest).toBeTruthy();
      expect(item.screenReaderCue).toBeTruthy();
    }

    const surgicalChecklist = buildDischargeDocumentChecklist({
      careContext: CARE_CONTEXTS.SURGICAL_OR_IMPLANT,
    });
    expect(surgicalChecklist.items.some((i) => i.id === 'operative-notes-and-implant-stickers')).toBe(
      true,
    );
    expect(surgicalChecklist.items.some((i) => i.id === 'mlc-or-vital-event-copy')).toBe(false);

    const filteredByCategory = buildDischargeDocumentChecklist({
      categories: [DISCHARGE_DOCUMENT_CATEGORIES.PRESCRIPTIONS_AND_MEDICATIONS],
    });
    expect(filteredByCategory.items).toHaveLength(1);
    expect(filteredByCategory.items[0].id).toBe('discharge-prescription-and-medication-list');
  });

  it('distinguishes clinical discharge decisions from administrative document delays and flags unlawful detention', () => {
    const clinicalDecision = distinguishClinicalVsAdministrativeDelay({
      clinicalClearanceConfirmed: false,
      pendingDoctorFitnessCheck: true,
    });
    expect(clinicalDecision.scenarioType).toBe(DELAY_SCENARIO_TYPES.CLINICAL_DISCHARGE_DECISION);
    expect(clinicalDecision.createsClinicalAdvice).toBe(false);
    expect(clinicalDecision.clinicalTrack.isMedicalDecision).toBe(true);
    expect(clinicalDecision.clinicalTrack.guidance).toContain('Do not rush or bypass clinical clearance');
    expect(clinicalDecision.urgentRightsAlert).toBe(false);

    const adminDelay = distinguishClinicalVsAdministrativeDelay({
      clinicalClearanceConfirmed: true,
      waitingOnSummaryTypingOrSignoff: true,
      delayHours: 80,
    });
    expect(adminDelay.scenarioType).toBe(DELAY_SCENARIO_TYPES.ADMINISTRATIVE_DOCUMENT_DELAY);
    expect(adminDelay.exceeds72HourNmcLimit).toBe(true);
    expect(adminDelay.urgentRightsAlert).toBe(true);
    expect(adminDelay.administrativeTrack.statutoryTimelineNotice).toBe(
      STATUTORY_RECORD_TIMELINE_NOTICE,
    );

    const mixedScenario = distinguishClinicalVsAdministrativeDelay({
      clinicalClearanceConfirmed: false,
      pendingDoctorFitnessCheck: true,
      waitingOnBillingOrTpa: true,
    });
    expect(mixedScenario.scenarioType).toBe(DELAY_SCENARIO_TYPES.MIXED_CLINICAL_AND_ADMIN_NEEDS);

    const billingHold = distinguishClinicalVsAdministrativeDelay({
      clinicalClearanceConfirmed: true,
      waitingOnBillingOrTpa: true,
    });
    expect(billingHold.scenarioType).toBe(DELAY_SCENARIO_TYPES.BILLING_OR_TPA_CLEARANCE_HOLD);

    const unlawfulDetention = distinguishClinicalVsAdministrativeDelay({
      clinicalClearanceConfirmed: true,
      patientDetainedAfterClinicalClearance: true,
      recordsWithheldOverBill: true,
    });
    expect(unlawfulDetention.scenarioType).toBe(
      DELAY_SCENARIO_TYPES.UNLAWFUL_DETENTION_OR_RECORD_REFUSAL,
    );
    expect(unlawfulDetention.urgentRightsAlert).toBe(true);
    expect(CLINICAL_VS_ADMINISTRATIVE_COMPARISON).toHaveLength(4);
  });

  it('builds a structured request note with offline placeholders and redacts sensitive inputs', () => {
    const note = buildDischargeDocumentRequestNote({
      requestTarget: REQUEST_TARGETS.MEDICAL_SUPERINTENDENT_GRO,
      hospitalLabel: 'City General Hospital',
      departmentOrWard: 'Ward 4B',
      optionalTicketRef: 'DESK-2026-19',
      delayHours: 36,
      requesterRole: 'attendant',
      requestedDocumentIds: [
        'signed-discharge-summary',
        'investigation-lab-and-imaging-reports',
        'discharge-prescription-and-medication-list',
        'referral-and-follow-up-notes',
      ],
      optionalNotes:
        'Awaiting typed summary; call 9876543210, UHID: HOSP-88219, diagnosis: fever, email patient@example.com',
      patientName: 'Rohan Sharma',
      diagnosis: 'Acute appendicitis',
      labValues: 'WBC 14000',
    });

    expect(note.localOnly).toBe(true);
    expect(note.remoteUploadEnabled).toBe(false);
    expect(note.containsProtectedHealthInfo).toBe(false);
    expect(note.createsClinicalAdvice).toBe(false);
    expect(note.requestTarget).toBe(REQUEST_TARGETS.MEDICAL_SUPERINTENDENT_GRO);
    expect(note.requestedItemsList).toHaveLength(4);
    expect(note.blockedSensitiveFields).toEqual(['patientName', 'diagnosis', 'labValues']);
    expect(note.piiOrPhiRedactedFromText).toBe(true);
    expect(note.plainTextNote).toContain('[PATIENT_NAME — FILL OFFLINE]');
    expect(note.plainTextNote).toContain('[REDACTED-PHONE]');
    expect(note.plainTextNote).toContain('[REDACTED-HEALTH-ID]');
    expect(note.plainTextNote).toContain('[REDACTED-CLINICAL-INFO]');
    expect(note.plainTextNote).toContain('[REDACTED-EMAIL]');
    expect(note.plainTextNote).not.toContain('Rohan Sharma');
    expect(note.plainTextNote).not.toContain('9876543210');
    expect(note.plainTextNote).not.toContain('HOSP-88219');
    expect(note.plainTextNote).not.toContain('WBC 14000');
  });

  it('provides an ordered escalation contact checklist and verified patient-rights links', () => {
    const escalation = locateDischargeEscalationContacts({
      stateCode: 'mh',
      completedEscalationIds: ['confirm-clinical-vs-admin-status'],
      referenceDate: new Date('2026-12-20'),
    });

    expect(escalation.resolvedStateCode).toBe('MH');
    expect(escalation.usedNationalFallback).toBe(false);
    expect(escalation.stateContacts.stateHealthPortal).toBe('https://arogya.maharashtra.gov.in');
    expect(escalation.stateContacts.freshness.status).toBe('fresh');
    expect(escalation.escalationChecklist).toHaveLength(ESCALATION_CONTACT_CHECKLIST_ITEMS.length);
    expect(escalation.escalationChecklist[0].tier).toBe(ESCALATION_TIERS.WARD_AND_TREATING_UNIT);
    expect(escalation.escalationChecklist[0].completed).toBe(true);
    expect(escalation.escalationChecklist[4].tier).toBe(
      ESCALATION_TIERS.EXTERNAL_STATUTORY_AND_REGULATORY,
    );

    const fallback = locateDischargeEscalationContacts({ stateCode: 'XX' });
    expect(fallback.resolvedStateCode).toBe('NATIONAL');
    expect(fallback.usedNationalFallback).toBe(true);
    expect(fallback.stateContacts.stateHealthPortal).toBe('https://mohfw.gov.in');

    for (const source of VERIFIED_PATIENT_RIGHTS_SOURCES) {
      expect(source.url).toMatch(/^https:\/\//);
      expect(source.isOfficial).toBe(true);
      expect(source.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    for (const state of Object.values(STATE_DISCHARGE_ESCALATION_CONTACTS)) {
      expect(state.stateHealthPortal).toMatch(/^https:\/\//);
      expect(state.grievancePortal).toMatch(/^https:\/\//);
    }

    expect(PATIENT_RIGHTS_GUIDANCE).toHaveLength(4);
    expect(evaluateSourceFreshness('2026-12-16', new Date('2026-12-20')).status).toBe('fresh');
    expect(evaluateSourceFreshness('2026-08-01', new Date('2026-12-20')).status).toBe('aging');
    expect(evaluateSourceFreshness('2026-01-01', new Date('2026-12-20')).status).toBe('stale');
    expect(evaluateSourceFreshness('2027-02-01', new Date('2026-12-20')).status).toBe('future-dated');
    expect(evaluateSourceFreshness('', new Date('2026-12-20')).status).toBe('unknown');
  });

  it('refuses clinical advice prompts and protects health information across boundaries', () => {
    const boundary = inspectClinicalAndPrivacyBoundaries({
      query: 'Am I safe for discharge and can I sign LAMA? Also interpret my lab scan.',
      aadhaar: '1234 5678 9012',
      uhid: 'UHID-9921',
      medications: 'Amoxicillin 500mg',
      rawReportFile: 'base64-pdf',
    });

    expect(boundary.createsClinicalAdvice).toBe(false);
    expect(boundary.clinicalAdviceRefused).toBe(true);
    expect(boundary.clinicalReasons.length).toBeGreaterThan(0);
    expect(boundary.sensitiveFieldsBlocked).toBe(true);
    expect(boundary.blockedSensitiveFields).toEqual([
      'aadhaar',
      'uhid',
      'medications',
      'rawReportFile',
    ]);
    expect(boundary.clinicalBoundaryNotice).toBe(CLINICAL_ADVICE_BOUNDARY_NOTICE);
    expect(boundary.privacyNotice).toBe(PHI_AND_PRIVACY_PROTECTION_NOTICE);

    expect(containsSensitiveHealthOrPii('MRN: 12345AB and PAN ABCDE1234F')).toBe(true);
    expect(containsSensitiveHealthOrPii('Waiting at MRD counter 2 for discharge copy')).toBe(false);
    expect(redactSensitiveHealthAndPII('Aadhaar 1234 5678 9012, otp: 4412')).toBe(
      'Aadhaar [REDACTED-ID], [REDACTED-CREDENTIAL]',
    );
  });

  it('prepares a full discharge handover packet, exports clean plain text, and returns overview', () => {
    const packet = prepareDischargeHandoverPacket({
      stateCode: 'DL',
      careContext: CARE_CONTEXTS.INSURED_OR_PMJAY,
      clinicalClearanceConfirmed: true,
      waitingOnSummaryTypingOrSignoff: true,
      waitingOnBillingOrTpa: true,
      delayHours: 28,
      completedItemIds: ['signed-discharge-summary'],
      optionalNotes: 'Waiting at TPA counter; phone 9876543210',
    });

    expect(packet.issueNumber).toBe(3281);
    expect(packet.localOnly).toBe(true);
    expect(packet.remoteUploadEnabled).toBe(false);
    expect(packet.createsClinicalAdvice).toBe(false);
    expect(packet.collectsProtectedHealthInfo).toBe(false);
    expect(packet.checklist.items.some((i) => i.id === 'insurance-tpa-or-pmjay-pack')).toBe(true);
    expect(packet.escalation.resolvedStateCode).toBe('DL');

    const exported = exportDischargeHandoverSummary(packet);
    expect(exported.localOnly).toBe(true);
    expect(exported.containsProtectedHealthInfo).toBe(false);
    expect(exported.containsSensitivePII).toBe(false);
    expect(exported.summaryText).toContain('STRUCTURED REQUEST NOTE');
    expect(exported.summaryText).toContain('https://nhrc.nic.in');
    expect(exported.summaryText).toContain('https://www.nmc.org.in');
    expect(exported.summaryText).toContain('[REDACTED-PHONE]');
    expect(exported.summaryText).not.toContain('9876543210');

    expect(() => exportDischargeHandoverSummary(null)).toThrow(
      'A valid discharge handover preparation packet is required.',
    );

    const overview = getDischargeHandoverOverview({ referenceDate: '2026-12-16' });
    expect(overview.metadata.issueNumber).toBe(3281);
    expect(overview.verifiedRightsSources.every((s) => s.freshness.status === 'fresh')).toBe(true);
    expect(overview.supportedStates).toContain('NATIONAL');
    expect(overview.supportedStates).toContain('DL');
  });
});
