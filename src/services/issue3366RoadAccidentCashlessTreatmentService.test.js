import { describe, expect, it } from 'vitest';
import {
  CLAIM_PROCESS_STEPS,
  EMERGENCY_CARE_FIRST_NOTICE,
  FAMILY_CHECKLIST_ITEMS,
  HOSPITAL_CATEGORIES,
  HOSPITAL_CATEGORY_DISTINCTIONS,
  ISSUE_3366_METADATA,
  MORTH_SCHEME_NOTIFICATIONS,
  OFFICIAL_SCHEME_SOURCES,
  PRIVACY_AND_LOCAL_PREPARATION_NOTICE,
  SCHEME_JURISDICTION_AND_VALIDITY,
  SCHEME_LIMITATIONS,
  STAKEHOLDER_ROLES,
  VERIFIED_HELPLINES,
  assessEmergencyFirst,
  buildPrintableFamilySummaryHtml,
  containsSensitivePII,
  escapeHtml,
  evaluateFamilyChecklist,
  evaluateSourceFreshness,
  explainSchemeEligibility,
  getRoadAccidentCashlessSchemeOverview,
  getStakeholderProcessGuide,
  redactSensitiveText,
  sanitizeLocalPreparationInput,
} from './issue3366RoadAccidentCashlessTreatmentService.js';

describe('issue3366RoadAccidentCashlessTreatmentService', () => {
  it('exposes current MoRTH notifications, verified helplines, and official sources', () => {
    expect(ISSUE_3366_METADATA.issueNumber).toBe(3366);
    expect(ISSUE_3366_METADATA.effectiveDate).toBe('2025-05-05');
    expect(ISSUE_3366_METADATA.maxCoverageInr).toBe(150000);
    expect(ISSUE_3366_METADATA.maxCoverageDays).toBe(7);
    expect(ISSUE_3366_METADATA.neverReplacesEmergencyCare).toBe(true);
    expect(ISSUE_3366_METADATA.collectsSensitivePII).toBe(false);

    const notificationNumbers = MORTH_SCHEME_NOTIFICATIONS.map((n) => n.notificationNumber);
    expect(notificationNumbers).toContain('S.O. 2015(E)');
    expect(notificationNumbers).toContain('S.O. 2489(E)');
    expect(notificationNumbers).toContain('S.O. 952(E)');
    expect(notificationNumbers).toContain('Section 134A MV Act (Good Samaritan Rules)');

    for (const notification of MORTH_SCHEME_NOTIFICATIONS) {
      expect(notification.isOfficial).toBe(true);
      expect(notification.officialUrl).toMatch(/^https:\/\/[a-z0-9.-]+\.(gov|nic)\.in/i);
      expect(notification.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }

    expect(VERIFIED_HELPLINES.map((h) => h.number)).toEqual([
      '112',
      '108',
      '1033',
      '14555',
      '15100',
    ]);
    for (const helpline of VERIFIED_HELPLINES) {
      expect(helpline.isOfficial).toBe(true);
      expect(helpline.tollFree).toBe(true);
      expect(helpline.officialUrl).toMatch(/^https:\/\/[a-z0-9.-]+\.(gov|nic)\.in/i);
    }

    for (const source of OFFICIAL_SCHEME_SOURCES) {
      expect(source.isOfficial).toBe(true);
      expect(source.url).toMatch(/^https:\/\/[a-z0-9.-]+\.(gov|nic)\.in/i);
    }
  });

  it('never replaces emergency care and halts eligibility checks during active emergencies', () => {
    const active = assessEmergencyFirst({
      activeEmergency: true,
      lifeThreatening: true,
    });
    expect(active.urgentActionRequired).toBe(true);
    expect(active.stopReadingAndSeekCare).toBe(true);
    expect(active.neverReplacesEmergencyCare).toBe(true);
    expect(active.assuredStabilizationHours).toBe(48);
    expect(active.emergencyNotice).toBe(EMERGENCY_CARE_FIRST_NOTICE);
    expect(active.immediateHelplines.map((h) => h.number)).toEqual(['112', '108', '1033']);

    const nonLifeThreatening = assessEmergencyFirst({
      activeEmergency: false,
      lifeThreatening: false,
    });
    expect(nonLifeThreatening.urgentActionRequired).toBe(false);
    expect(nonLifeThreatening.assuredStabilizationHours).toBe(24);

    const haltedEligibility = explainSchemeEligibility({ waitingForAmbulanceNow: true });
    expect(haltedEligibility.eligibilityStatus).toBe('emergency_halt');
    expect(haltedEligibility.eligibleForScheme).toBeNull();
    expect(haltedEligibility.neverReplacesEmergencyCare).toBe(true);
    expect(haltedEligibility.summary).toContain('112 / 108 / 1033');
  });

  it('explains eligibility, coverage caps, hospital designation, and limitations accurately', () => {
    const eligible = explainSchemeEligibility({
      accidentInIndia: true,
      motorVehicleInvolved: true,
      accidentDate: '2026-03-10',
      hoursToFirstHospitalization: 2,
      daysSinceAccident: 3,
      estimatedBillInr: 95000,
      hospitalType: HOSPITAL_CATEGORIES.DESIGNATED,
      policeAuthenticated: true,
    });
    expect(eligible.eligibilityStatus).toBe('likely_eligible');
    expect(eligible.eligibleForScheme).toBe(true);
    expect(eligible.coverageSummary.coveredAmountInr).toBe(95000);
    expect(eligible.coverageSummary.uncoveredExcessInr).toBe(0);
    expect(eligible.coverageSummary.remainingDays).toBe(4);
    expect(eligible.triggeredLimitations).toEqual([]);

    const capped = explainSchemeEligibility({
      accidentDate: '2026-03-10',
      hoursToFirstHospitalization: 1,
      daysSinceAccident: 9,
      estimatedBillInr: 225000,
      hospitalType: HOSPITAL_CATEGORIES.DESIGNATED,
      policeAuthenticated: false,
    });
    expect(capped.eligibilityStatus).toBe('partially_capped');
    expect(capped.coverageSummary.coveredAmountInr).toBe(150000);
    expect(capped.coverageSummary.uncoveredExcessInr).toBe(75000);
    expect(capped.coverageSummary.remainingDays).toBe(0);
    expect(capped.triggeredLimitations.length).toBe(3);

    const nonDesignated = explainSchemeEligibility({
      accidentDate: '2026-03-10',
      hoursToFirstHospitalization: 1,
      hospitalType: HOSPITAL_CATEGORIES.NON_DESIGNATED,
    });
    expect(nonDesignated.eligibilityStatus).toBe('stabilization_and_transfer');
    expect(nonDesignated.hospitalProfile.dutyOnArrival).toContain('Must NOT refuse');

    const lateAdmission = explainSchemeEligibility({
      accidentDate: '2026-03-10',
      hoursToFirstHospitalization: 30,
    });
    expect(lateAdmission.eligibilityStatus).toBe('outside_scheme_window');
    expect(lateAdmission.eligibleForScheme).toBe(false);

    const preEffective = explainSchemeEligibility({
      accidentDate: '2025-04-01',
      hoursToFirstHospitalization: 1,
    });
    expect(preEffective.eligibilityStatus).toBe('not_eligible');
    expect(preEffective.eligibleForScheme).toBe(false);
    expect(preEffective.triggeredLimitations[0]).toContain('2025-05-05');

    const nonMotorVehicle = explainSchemeEligibility({
      motorVehicleInvolved: false,
    });
    expect(nonMotorVehicle.eligibilityStatus).toBe('not_eligible');
    expect(nonMotorVehicle.eligibleForScheme).toBe(false);
  });

  it('provides hospital, police, family, and SHA/MVAF claim-process guidance', () => {
    const fullGuide = getStakeholderProcessGuide();
    expect(fullGuide.neverReplacesEmergencyCare).toBe(true);
    expect(fullGuide.roles.map((r) => r.roleId)).toEqual([
      'hospital',
      'police',
      'family',
      'sha_mvaf',
    ]);
    expect(fullGuide.hospitalDistinctions).toHaveLength(HOSPITAL_CATEGORY_DISTINCTIONS.length);
    expect(fullGuide.claimProcessSteps).toHaveLength(CLAIM_PROCESS_STEPS.length);

    const policeGuide = getStakeholderProcessGuide({
      roleId: 'police',
      hospitalType: HOSPITAL_CATEGORIES.DESIGNATED,
    });
    expect(policeGuide.roles).toHaveLength(1);
    expect(policeGuide.roles[0].digitalPlatform).toContain('eDAR');
    expect(policeGuide.hospitalDistinctions).toHaveLength(1);
    expect(policeGuide.hospitalDistinctions[0].hospitalType).toBe(HOSPITAL_CATEGORIES.DESIGNATED);
  });

  it('evaluates the family checklist and redacts/blocks sensitive PII', () => {
    const rawNote =
      'Aadhaar 1234 5678 9012 phone 9876543210 email test@example.com OTP: 456789';
    expect(containsSensitivePII(rawNote)).toBe(true);

    const redacted = redactSensitiveText(rawNote);
    expect(redacted).not.toContain('1234 5678 9012');
    expect(redacted).not.toContain('9876543210');
    expect(redacted).not.toContain('test@example.com');
    expect(redacted).not.toContain('456789');

    const checklist = evaluateFamilyChecklist({
      checkedItemIds: FAMILY_CHECKLIST_ITEMS.filter((i) => i.mandatory).map((i) => i.id),
      note: rawNote,
      blockedInputs: { aadhaar: '123456789012', mlcFile: 'raw.pdf', caseHint: 'Ward Trauma Desk' },
    });

    expect(checklist.localOnly).toBe(true);
    expect(checklist.remoteUploadEnabled).toBe(false);
    expect(checklist.privacyNotice).toBe(PRIVACY_AND_LOCAL_PREPARATION_NOTICE);
    expect(checklist.allMandatoryCompleted).toBe(true);
    expect(checklist.completedMandatoryCount).toBe(checklist.mandatoryCount);
    expect(checklist.blockedPiiFields).toEqual(['aadhaar', 'mlcFile']);
    expect(checklist.piiDetectedInNotes).toBe(true);
    expect(checklist.safeLocalNote).toContain('[REDACTED-ID]');

    expect(() => sanitizeLocalPreparationInput(['invalid'])).toThrow();
  });

  it('generates an XSS-safe printable offline family reference sheet and full overview', () => {
    expect(escapeHtml('<script>alert("xss")</script>')).toBe(
      '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'
    );

    const html = buildPrintableFamilySummaryHtml({
      checkedItemIds: ['fam-emergency-care-first'],
      note: '<script>alert(1)</script> Contact helpline 14555',
      scenario: { accidentDate: '2026-04-01', policeAuthenticated: true },
    });
    expect(html).toContain('[FILL OFFLINE]');
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('S.O. 2015(E)');
    expect(html).toContain('14555');

    const fresh = evaluateSourceFreshness('2026-12-01', '2026-12-17');
    expect(fresh.isFresh).toBe(true);
    expect(fresh.needsReview).toBe(false);

    const stale = evaluateSourceFreshness('2025-01-01', '2026-12-17');
    expect(stale.isFresh).toBe(false);
    expect(stale.needsReview).toBe(true);

    const overview = getRoadAccidentCashlessSchemeOverview({ referenceDate: '2026-12-17' });
    expect(overview.jurisdictionAndValidity.jurisdiction).toBe(
      SCHEME_JURISDICTION_AND_VALIDITY.jurisdiction
    );
    expect(overview.jurisdictionAndValidity.effectiveDate).toBe('2025-05-05');
    expect(overview.limitations).toHaveLength(SCHEME_LIMITATIONS.length);
    expect(overview.limitations.length).toBeGreaterThanOrEqual(7);
    expect(overview.stakeholderRoles).toHaveLength(STAKEHOLDER_ROLES.length);
    expect(overview.notifications.every((n) => n.freshness.isFresh)).toBe(true);
    expect(overview.verifiedHelplines.every((h) => h.freshness.isFresh)).toBe(true);
  });
});
