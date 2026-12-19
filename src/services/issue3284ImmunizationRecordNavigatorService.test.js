import { describe, expect, it } from 'vitest';
import {
  ISSUE_3284_METADATA,
  CLINICAL_TIMING_BOUNDARY_NOTICE,
  CHILD_IDENTITY_PRIVACY_NOTICE,
  WORKFLOW_TRACKS,
  CLERICAL_ERROR_TYPES,
  FACILITY_TIERS,
  OFFICIAL_IMMUNIZATION_PORTALS,
  WORKFLOW_SEPARATION_GUIDES,
  CLERICAL_CORRECTION_GUIDES,
  AUTHORIZED_FACILITY_TIERS,
  STATE_FACILITY_CONTACTS,
  containsSensitivePII,
  redactSensitiveText,
  evaluateSourceFreshness,
  inspectPrivacyAndClinicalBoundaries,
  classifyImmunizationNeed,
  buildPrivacySafeRecordChecklist,
  locateAuthorizedFacilities,
  buildImmunizationNavigationPacket,
  getImmunizationNavigatorOverview,
} from './issue3284ImmunizationRecordNavigatorService';

describe('issue3284ImmunizationRecordNavigatorService', () => {
  it('links to official government health portals with verified HTTPS URLs and freshness metadata', () => {
    expect(ISSUE_3284_METADATA.issueNumber).toBe(3284);
    expect(ISSUE_3284_METADATA.collectsChildFullIdentity).toBe(false);
    expect(ISSUE_3284_METADATA.generatesCatchUpSchedule).toBe(false);
    expect(ISSUE_3284_METADATA.makesVaccineTimingDecisions).toBe(false);

    const uwin = OFFICIAL_IMMUNIZATION_PORTALS.find((p) => p.id === 'uwin-mohfw-portal');
    const mohfw = OFFICIAL_IMMUNIZATION_PORTALS.find((p) => p.id === 'mohfw-uip-portal');
    const nhm = OFFICIAL_IMMUNIZATION_PORTALS.find((p) => p.id === 'nhm-child-health-mcp');

    expect(uwin?.url).toBe('https://uwin.mohfw.gov.in');
    expect(mohfw?.url).toBe('https://mohfw.gov.in');
    expect(nhm?.url).toBe('https://nhm.gov.in');

    for (const portal of OFFICIAL_IMMUNIZATION_PORTALS) {
      expect(portal.url).toMatch(/^https:\/\//);
      expect(portal.isOfficial).toBe(true);
      expect(portal.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }

    expect(evaluateSourceFreshness('2026-12-16', new Date('2026-12-20')).state).toBe('fresh');
    expect(evaluateSourceFreshness('2026-08-01', new Date('2026-12-20')).state).toBe('aging');
    expect(evaluateSourceFreshness('2026-01-01', new Date('2026-12-20')).state).toBe('stale');
    expect(evaluateSourceFreshness('2027-01-01', new Date('2026-12-20')).state).toBe('future-dated');
    expect(evaluateSourceFreshness('', new Date('2026-12-20')).state).toBe('unknown');
  });

  it('strictly separates clerical record correction from clinical catch-up schedules', () => {
    expect(WORKFLOW_SEPARATION_GUIDES.map((g) => g.track)).toEqual([
      WORKFLOW_TRACKS.RECORD_CORRECTION,
      WORKFLOW_TRACKS.MISSED_DOSE_CLINICAL_REFERRAL,
    ]);

    const correctionOnly = classifyImmunizationNeed({
      hasClericalError: true,
      clericalErrorType: CLERICAL_ERROR_TYPES.DOB_OR_AGE_MISMATCH,
    });
    expect(correctionOnly.workflowTrack).toBe(WORKFLOW_TRACKS.RECORD_CORRECTION);
    expect(correctionOnly.tracksSeparated).toBe(true);
    expect(correctionOnly.recordCorrectionTrack.active).toBe(true);
    expect(correctionOnly.recordCorrectionTrack.isClinicalDecision).toBe(false);
    expect(correctionOnly.recordCorrectionTrack.clericalGuide?.errorType).toBe(
      CLERICAL_ERROR_TYPES.DOB_OR_AGE_MISMATCH,
    );
    expect(correctionOnly.clinicalReferralTrack.active).toBe(false);
    expect(correctionOnly.clinicalReferralTrack.generatesCatchUpSchedule).toBe(false);

    const missedDoseOnly = classifyImmunizationNeed({
      hasMissedDose: true,
      needsMissedDoseAdvice: true,
    });
    expect(missedDoseOnly.workflowTrack).toBe(WORKFLOW_TRACKS.MISSED_DOSE_CLINICAL_REFERRAL);
    expect(missedDoseOnly.tracksSeparated).toBe(true);
    expect(missedDoseOnly.clinicalReferralTrack.active).toBe(true);
    expect(missedDoseOnly.clinicalReferralTrack.generatesCatchUpSchedule).toBe(false);
    expect(missedDoseOnly.clinicalReferralTrack.makesVaccineTimingDecisions).toBe(false);
    expect(missedDoseOnly.clinicalReferralTrack.directedToQualifiedHealthWorker).toBe(true);

    const bothNeeded = classifyImmunizationNeed({
      hasClericalError: true,
      clericalErrorType: CLERICAL_ERROR_TYPES.MISSING_HISTORICAL_DOSE,
      hasMissedDose: true,
    });
    expect(bothNeeded.workflowTrack).toBe(WORKFLOW_TRACKS.BOTH_TRACKS_SEPARATED);
    expect(bothNeeded.tracksSeparated).toBe(true);
    expect(bothNeeded.recordCorrectionTrack.active).toBe(true);
    expect(bothNeeded.clinicalReferralTrack.active).toBe(true);
    expect(bothNeeded.clinicalReferralTrack.generatesCatchUpSchedule).toBe(false);
  });

  it('covers all clerical error types and never computes vaccine timing or catch-up schedules', () => {
    expect(CLERICAL_ERROR_TYPES).toEqual({
      NAME_SPELLING_OR_TRANSLITERATION: 'name_spelling_or_transliteration',
      DOB_OR_AGE_MISMATCH: 'dob_or_age_mismatch',
      DOSE_DATE_OR_BATCH_ERROR: 'dose_date_or_batch_error',
      MISSING_HISTORICAL_DOSE: 'missing_historical_dose',
      DUPLICATE_OR_UNLINKED_PROFILE: 'duplicate_or_unlinked_profile',
      GUARDIAN_MOBILE_OR_FACILITY_TAG: 'guardian_mobile_or_facility_tag',
    });
    expect(CLERICAL_CORRECTION_GUIDES).toHaveLength(6);

    const timingPrompt = inspectPrivacyAndClinicalBoundaries({
      query: 'Please generate a catch-up schedule and minimum interval between doses for my child',
      asksForCatchUpSchedule: true,
    });
    expect(timingPrompt.clinicalTimingRefused).toBe(true);
    expect(timingPrompt.clinicalReasons.length).toBeGreaterThanOrEqual(2);
    expect(timingPrompt.generatesCatchUpSchedule).toBe(false);
    expect(timingPrompt.makesVaccineTimingDecisions).toBe(false);

    const classifiedTiming = classifyImmunizationNeed({
      query: 'When should I give the delayed pentavalent dose and what is the booster gap?',
    });
    expect(classifiedTiming.workflowTrack).toBe(WORKFLOW_TRACKS.MISSED_DOSE_CLINICAL_REFERRAL);
    expect(classifiedTiming.clinicalReferralTrack.clinicalTimingRefused).toBe(true);
    expect(classifiedTiming.clinicalReferralTrack.boundaryNotice).toBe(
      CLINICAL_TIMING_BOUNDARY_NOTICE,
    );
    expect(classifiedTiming.clinicalReferralTrack.qualifiedHealthWorkers.length).toBeGreaterThanOrEqual(3);
  });

  it('provides a privacy-safe record checklist without asking for or storing a child full identity', () => {
    const checklist = buildPrivacySafeRecordChecklist({
      hasClericalError: true,
      hasMissedDose: true,
      childName: 'Aarav Sharma',
      dateOfBirth: '2025-05-14',
      aadhaar: '1234 5678 9012',
      phone: '9876543210',
      beneficiaryId: 'UWIN-998877',
      notes: 'Missed dose after moving; call 9876543210 or email parent@example.com, Aadhaar 1234-5678-9012, OTP 4321',
    });

    expect(checklist.localOnly).toBe(true);
    expect(checklist.remoteUploadEnabled).toBe(false);
    expect(checklist.collectsChildFullIdentity).toBe(false);
    expect(checklist.requiresFullIdentity).toBe(false);
    expect(checklist.childIdentityStored).toBe(false);
    expect(checklist.identityFieldsBlocked).toBe(true);
    expect(checklist.blockedIdentityFields).toEqual(
      expect.arrayContaining(['childName', 'dateOfBirth', 'aadhaar', 'phone', 'beneficiaryId']),
    );
    expect(checklist.notesContainedPII).toBe(true);
    expect(checklist.sanitizedNotes).not.toContain('9876543210');
    expect(checklist.sanitizedNotes).not.toContain('parent@example.com');
    expect(checklist.sanitizedNotes).not.toContain('1234-5678-9012');
    expect(checklist.sanitizedNotes).not.toContain('4321');
    expect(checklist.sanitizedNotes).toContain('[REDACTED-PHONE]');
    expect(checklist.sanitizedNotes).toContain('[REDACTED-EMAIL]');
    expect(checklist.sanitizedNotes).toContain('[REDACTED-ID]');
    expect(checklist.sanitizedNotes).toContain('[REDACTED-CREDENTIAL]');
    expect(checklist.privacyNotice).toBe(CHILD_IDENTITY_PRIVACY_NOTICE);

    for (const item of checklist.items) {
      expect(item.disclosesIdentityHere).toBe(false);
    }
    expect(checklist.items.some((item) => item.id === 'physical-mcp-card')).toBe(true);
    expect(checklist.items.some((item) => item.id === 'qualified-health-worker-timing-consult')).toBe(true);

    expect(containsSensitivePII('No PII here, just MCP card check')).toBe(false);
    expect(redactSensitiveText('PAN ABCDE1234F')).toBe('PAN [REDACTED-PAN]');
  });

  it('locates authorized health facilities and state/local contacts with national fallback', () => {
    expect(AUTHORIZED_FACILITY_TIERS).toHaveLength(4);
    expect(Object.keys(STATE_FACILITY_CONTACTS)).toContain('NATIONAL');

    const maharashtra = locateAuthorizedFacilities({
      stateCode: 'mh',
      facilityTier: FACILITY_TIERS.PHC_UPHC,
      hasMissedDose: true,
    });
    expect(maharashtra.requestedStateCode).toBe('MH');
    expect(maharashtra.resolvedStateCode).toBe('MH');
    expect(maharashtra.usedNationalFallback).toBe(false);
    expect(maharashtra.stateContacts.stateHealthPortal).toBe('https://arogya.maharashtra.gov.in');
    expect(maharashtra.stateContacts.healthHelpline).toContain('104');
    expect(maharashtra.authorizedFacilityTiers).toHaveLength(1);
    expect(maharashtra.authorizedFacilityTiers[0].tier).toBe(FACILITY_TIERS.PHC_UPHC);
    expect(maharashtra.directedToQualifiedHealthWorker).toBe(true);

    const fallback = locateAuthorizedFacilities({ stateCode: 'ZZ' });
    expect(fallback.resolvedStateCode).toBe('NATIONAL');
    expect(fallback.usedNationalFallback).toBe(true);
    expect(fallback.authorizedFacilityTiers).toHaveLength(4);
    expect(fallback.stateContacts.uwinPortal).toBe('https://uwin.mohfw.gov.in');
  });

  it('builds integrated navigation packets and overview with source freshness checks', () => {
    const packet = buildImmunizationNavigationPacket({
      stateCode: 'KL',
      hasClericalError: true,
      clericalErrorType: CLERICAL_ERROR_TYPES.DUPLICATE_OR_UNLINKED_PROFILE,
      hasMissedDose: true,
    });

    expect(packet.issueNumber).toBe(3284);
    expect(packet.tracksSeparated).toBe(true);
    expect(packet.collectsChildFullIdentity).toBe(false);
    expect(packet.generatesCatchUpSchedule).toBe(false);
    expect(packet.makesVaccineTimingDecisions).toBe(false);
    expect(packet.classification.workflowTrack).toBe(WORKFLOW_TRACKS.BOTH_TRACKS_SEPARATED);
    expect(packet.facilityReferral.stateContacts.stateName).toBe('Kerala');

    const overview = getImmunizationNavigatorOverview({
      referenceDate: new Date('2026-12-20'),
    });
    expect(overview.metadata.issueNumber).toBe(3284);
    expect(overview.officialPortals.every((p) => p.freshness.state === 'fresh')).toBe(true);
    expect(overview.supportedStates).toContain('NATIONAL');
    expect(overview.supportedStates).toContain('UP');
    expect(overview.defaultChecklist.length).toBeGreaterThanOrEqual(4);
  });
});
