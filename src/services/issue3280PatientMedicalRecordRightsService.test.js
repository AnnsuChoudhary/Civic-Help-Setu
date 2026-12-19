import { describe, expect, it } from 'vitest';
import {
  ISSUE_3280_METADATA,
  PUBLIC_UPLOAD_AND_PRIVACY_NOTICE,
  NON_COMPLAINT_WORKFLOW_BOUNDARY_NOTICE,
  FACTUAL_CORRECTION_VS_CLINICAL_OPINION_NOTICE,
  STATUTORY_ACCESS_AND_RETENTION_NOTICE,
  REQUESTER_ROLES,
  RECORD_QUESTION_TYPES,
  CORRECTION_ERROR_TYPES,
  VERIFIED_OFFICIAL_RECORD_SOURCES,
  HOSPITAL_REQUEST_CHECKLIST_ITEMS,
  evaluateSourceFreshness,
  redactSensitiveMedicalAndPii,
  inspectRecordPrivacyBoundaries,
  prepareRequesterIdentityGuide,
  classifyRecordQuestion,
  evaluateFactualCorrectionScope,
  buildHospitalRequestChecklist,
  locateOfficialGuidanceAndDesks,
  createLocalOnlyRecordNote,
  exportLocalOnlyGuidePacket,
} from './issue3280PatientMedicalRecordRightsService';

describe('issue3280PatientMedicalRecordRightsService', () => {
  it('enforces metadata boundaries with local-only notes and zero public uploads', () => {
    expect(ISSUE_3280_METADATA.issueNumber).toBe(3280);
    expect(ISSUE_3280_METADATA.localOnlyNotes).toBe(true);
    expect(ISSUE_3280_METADATA.remoteUploadEnabled).toBe(false);
    expect(ISSUE_3280_METADATA.publicExposureAllowed).toBe(false);
    expect(ISSUE_3280_METADATA.collectsMedicalRecords).toBe(false);
    expect(ISSUE_3280_METADATA.collectsProtectedHealthInfo).toBe(false);
    expect(ISSUE_3280_METADATA.collectsSensitivePII).toBe(false);
    expect(ISSUE_3280_METADATA.providesClinicalAdvice).toBe(false);
    expect(PUBLIC_UPLOAD_AND_PRIVACY_NOTICE).toContain('[FILL OFFLINE]');
  });

  it('explains patient and authorized representative request preparation and identity safeguards', () => {
    const selfGuide = prepareRequesterIdentityGuide(REQUESTER_ROLES.PATIENT_SELF);
    expect(selfGuide.selectedRole).toBe(REQUESTER_ROLES.PATIENT_SELF);
    expect(selfGuide.localOnly).toBe(true);
    expect(selfGuide.profile.requiredDocuments.length).toBeGreaterThanOrEqual(3);
    expect(selfGuide.identitySafeguards.some((rule) => rule.includes('Minimum Necessary ID'))).toBe(true);

    const repGuide = prepareRequesterIdentityGuide(REQUESTER_ROLES.AUTHORIZED_REPRESENTATIVE);
    expect(repGuide.selectedRole).toBe(REQUESTER_ROLES.AUTHORIZED_REPRESENTATIVE);
    expect(repGuide.profile.requiredDocuments.some((doc) => doc.includes('authorization letter'))).toBe(
      true,
    );

    const guardianGuide = prepareRequesterIdentityGuide(REQUESTER_ROLES.PARENT_OR_GUARDIAN);
    expect(guardianGuide.profile.requiredDocuments.some((doc) => doc.includes('guardianship'))).toBe(true);

    const heirGuide = prepareRequesterIdentityGuide(REQUESTER_ROLES.LEGAL_HEIR_DECEASED);
    expect(heirGuide.profile.requiredDocuments.some((doc) => doc.includes('Death Certificate'))).toBe(true);

    // Falls back safely for unknown role values
    const fallbackGuide = prepareRequesterIdentityGuide('unknown_role');
    expect(fallbackGuide.selectedRole).toBe(REQUESTER_ROLES.PATIENT_SELF);
  });

  it('separates access, retention, correction, and disclosure questions from clinical-establishment complaints', () => {
    const accessQ = classifyRecordQuestion('How do I request copies of my indoor case sheet and lab report?');
    expect(accessQ.primaryType).toBe(RECORD_QUESTION_TYPES.ACCESS_AND_COPY);
    expect(accessQ.isClinicalEstablishmentComplaintWorkflow).toBe(false);
    expect(accessQ.nonComplaintBoundaryNotice).toBe(NON_COMPLAINT_WORKFLOW_BOUNDARY_NOTICE);
    expect(accessQ.statutoryAccessAndRetentionNotice).toBe(STATUTORY_ACCESS_AND_RETENTION_NOTICE);

    const retentionQ = classifyRecordQuestion('How long does a hospital keep records in its archive?');
    expect(retentionQ.primaryType).toBe(RECORD_QUESTION_TYPES.RETENTION_AND_ARCHIVAL);
    expect(retentionQ.isClinicalEstablishmentComplaintWorkflow).toBe(false);

    const correctionQ = classifyRecordQuestion('My discharge sheet has a misspelled name and wrong DOB.');
    expect(correctionQ.primaryType).toBe(RECORD_QUESTION_TYPES.FACTUAL_CORRECTION);
    expect(correctionQ.isClinicalEstablishmentComplaintWorkflow).toBe(false);

    const disclosureQ = classifyRecordQuestion(
      'My records were shared with an employer without consent; how do I revoke ABHA consent?',
    );
    expect(disclosureQ.primaryType).toBe(RECORD_QUESTION_TYPES.DISCLOSURE_AND_CONFIDENTIALITY);
    expect(disclosureQ.isClinicalEstablishmentComplaintWorkflow).toBe(false);

    const complaintQ = classifyRecordQuestion(
      'I want to file a clinical establishment complaint for hospital overcharging and negligence.',
    );
    expect(complaintQ.primaryType).toBe(RECORD_QUESTION_TYPES.CLINICAL_ESTABLISHMENT_COMPLAINT);
    expect(complaintQ.isClinicalEstablishmentComplaintWorkflow).toBe(true);

    const mixedQ = classifyRecordQuestion(
      'I need copies of my old records from 4 years ago and want to correct a wrong admission date.',
    );
    expect(mixedQ.primaryType).toBe(RECORD_QUESTION_TYPES.MIXED_RECORD_QUESTIONS);
    expect(mixedQ.separatedTracks.map((t) => t.type)).toEqual(
      expect.arrayContaining([
        RECORD_QUESTION_TYPES.ACCESS_AND_COPY,
        RECORD_QUESTION_TYPES.RETENTION_AND_ARCHIVAL,
        RECORD_QUESTION_TYPES.FACTUAL_CORRECTION,
      ]),
    );
  });

  it('separates factual error rectification from clinical-opinion disputes without silent overwriting', () => {
    const clerical = evaluateFactualCorrectionScope({
      errorType: CORRECTION_ERROR_TYPES.DEMOGRAPHIC_OR_SPELLING,
    });
    expect(clerical.eligibleForSilentOverwrite).toBe(false);
    expect(clerical.eligibleForFactualAddendum).toBe(true);
    expect(clerical.recommendedPathway).toBe('mrd_factual_rectification_with_dated_addendum');
    expect(clerical.providesClinicalAdvice).toBe(false);

    const mixedReport = evaluateFactualCorrectionScope({
      errorType: CORRECTION_ERROR_TYPES.MISATTRIBUTED_OR_MIXED_RECORD,
    });
    expect(mixedReport.eligibleForFactualAddendum).toBe(true);
    expect(mixedReport.requiredSupportingProof).toContain('UHID');

    const clinicalOpinion = evaluateFactualCorrectionScope({
      errorType: CORRECTION_ERROR_TYPES.CLINICAL_OPINION_DISPUTE,
      disputesDoctorDiagnosisOrClinicalJudgment: true,
    });
    expect(clinicalOpinion.eligibleForSilentOverwrite).toBe(false);
    expect(clinicalOpinion.eligibleForFactualAddendum).toBe(false);
    expect(clinicalOpinion.recommendedPathway).toBe('second_clinical_opinion_or_patient_clarification_note');
    expect(clinicalOpinion.boundaryNotice).toBe(FACTUAL_CORRECTION_VS_CLINICAL_OPINION_NOTICE);
  });

  it('builds a hospital-level request checklist tailored by question type and requester role', () => {
    const patientCopyList = buildHospitalRequestChecklist({
      questionType: RECORD_QUESTION_TYPES.ACCESS_AND_COPY,
      requesterRole: REQUESTER_ROLES.PATIENT_SELF,
      completedItemIds: ['written-mrd-application'],
    });
    expect(patientCopyList.localOnly).toBe(true);
    expect(patientCopyList.remoteUploadEnabled).toBe(false);
    expect(patientCopyList.publicExposureAllowed).toBe(false);
    expect(patientCopyList.completedCount).toBe(1);
    expect(patientCopyList.items.some((i) => i.id === 'authorization-or-relationship-proof')).toBe(false);
    expect(patientCopyList.accessibility.readingLevel).toBe('plain-language');
    expect(patientCopyList.accessibility.includesScreenReaderCues).toBe(true);

    const repCorrectionList = buildHospitalRequestChecklist({
      questionType: RECORD_QUESTION_TYPES.FACTUAL_CORRECTION,
      requesterRole: REQUESTER_ROLES.AUTHORIZED_REPRESENTATIVE,
    });
    expect(repCorrectionList.items.some((i) => i.id === 'authorization-or-relationship-proof')).toBe(true);
    expect(repCorrectionList.items.some((i) => i.id === 'factual-error-evidence-sheet')).toBe(true);
    expect(repCorrectionList.items.some((i) => i.id === 'retention-period-and-archival-check')).toBe(false);

    for (const item of HOSPITAL_REQUEST_CHECKLIST_ITEMS) {
      expect(item.screenReaderCue).toBeTruthy();
      expect(item.hospitalOffice).toBeTruthy();
    }
  });

  it('locates official guidance, checks source freshness, and supports state and NATIONAL fallback desks', () => {
    const mhCorrectionGuidance = locateOfficialGuidanceAndDesks({
      stateCode: 'mh',
      questionType: RECORD_QUESTION_TYPES.FACTUAL_CORRECTION,
      referenceDate: '2026-12-16',
    });
    expect(mhCorrectionGuidance.resolvedStateCode).toBe('MH');
    expect(mhCorrectionGuidance.usedFallback).toBe(false);
    expect(mhCorrectionGuidance.sources.some((s) => s.id === 'meity-dpdp-act-2023')).toBe(true);
    for (const source of mhCorrectionGuidance.sources) {
      expect(source.url.startsWith('https://')).toBe(true);
      expect(source.freshness.status).toBe('FRESH');
    }

    const unknownStateFallback = locateOfficialGuidanceAndDesks({
      stateCode: 'ZZ',
      questionType: RECORD_QUESTION_TYPES.RETENTION_AND_ARCHIVAL,
    });
    expect(unknownStateFallback.resolvedStateCode).toBe('NATIONAL');
    expect(unknownStateFallback.usedFallback).toBe(true);
    expect(unknownStateFallback.sources.some((s) => s.id === 'nmc-ethics-record-regulations')).toBe(true);

    expect(evaluateSourceFreshness('2026-01-01', '2026-12-16').status).toBe('STALE');
    expect(evaluateSourceFreshness('invalid-date', '2026-12-16').status).toBe('STALE');
    expect(VERIFIED_OFFICIAL_RECORD_SOURCES.every((s) => s.isOfficial)).toBe(true);
  });

  it('blocks public uploads or raw medical files and offers redacted local-only notes', () => {
    const badBoundary = inspectRecordPrivacyBoundaries({
      patientName: 'Asha',
      aadhaar: '1234 5678 9012',
      dataUrl: 'data:application/pdf;base64,JVBERi0xLjQ=',
      uploadPublicly: true,
      noteText: 'Call me at 9876543210 or user@example.com for UHID: HOSP12345',
    });

    expect(badBoundary.allowedForStorage).toBe(false);
    expect(badBoundary.localOnly).toBe(true);
    expect(badBoundary.remoteUploadEnabled).toBe(false);
    expect(badBoundary.publicExposureAllowed).toBe(false);
    expect(badBoundary.publicExposureRequested).toBe(true);
    expect(badBoundary.fileUploadAttempted).toBe(true);
    expect(badBoundary.blockedFieldsPresent).toEqual(
      expect.arrayContaining(['patientName', 'aadhaar', 'dataUrl']),
    );
    expect(badBoundary.redactedNotePreview).not.toContain('9876543210');
    expect(badBoundary.redactedNotePreview).not.toContain('user@example.com');
    expect(badBoundary.redactedNotePreview).not.toContain('HOSP12345');

    const redaction = redactSensitiveMedicalAndPii(
      'My OTP: 445566 and Aadhaar 1234-5678-9012 with data:text/plain;base64,SGVsbG8=',
    );
    expect(redaction.hadSensitiveMatches).toBe(true);
    expect(redaction.redactedText).toContain('[REDACTED-CREDENTIAL]');
    expect(redaction.redactedText).toContain('[REDACTED-ID]');
    expect(redaction.redactedText).toContain('[BLOCKED-FILE-DATA]');

    const localNote = createLocalOnlyRecordNote({
      questionType: RECORD_QUESTION_TYPES.FACTUAL_CORRECTION,
      requesterRole: REQUESTER_ROLES.AUTHORIZED_REPRESENTATIVE,
      noteText: 'Need DOB corrected from 1990 to 1991; contact 9876543210',
    });
    expect(localNote.localOnly).toBe(true);
    expect(localNote.remoteUploadEnabled).toBe(false);
    expect(localNote.publicExposureAllowed).toBe(false);
    expect(localNote.storageMode).toBe('in-memory-local-only');
    expect(localNote.sanitizedPersonalNote).toContain('[REDACTED-PHONE]');
    expect(localNote.offlineLetterTemplate).toContain('[FILL OFFLINE: PATIENT FULL NAME]');
    expect(localNote.offlineLetterTemplate).toContain('[FILL OFFLINE: REQUESTER NAME & RELATIONSHIP]');

    const packet = exportLocalOnlyGuidePacket({
      questionType: RECORD_QUESTION_TYPES.ACCESS_AND_COPY,
      requesterRole: REQUESTER_ROLES.PATIENT_SELF,
      stateCode: 'DL',
      completedItemIds: ['written-mrd-application', 'requester-masked-photo-id'],
      noteText: 'Ask for OPD and discharge summary copies',
    });
    expect(packet.localOnly).toBe(true);
    expect(packet.remoteUploadEnabled).toBe(false);
    expect(packet.publicExposureAllowed).toBe(false);
    expect(packet.plainTextSummary).toContain('ISSUE #3280');
    expect(packet.plainTextSummary).toContain('Local-Only Notes');
    expect(packet.plainTextSummary).toContain('Delhi (NCT)');
  });
});
