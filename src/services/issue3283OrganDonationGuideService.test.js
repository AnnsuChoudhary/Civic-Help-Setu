import { describe, expect, it } from 'vitest';
import {
  ISSUE_3283_METADATA,
  MEDICAL_ELIGIBILITY_BOUNDARY_NOTICE,
  SENSITIVE_HEALTH_PRIVACY_NOTICE,
  PLEDGE_VS_AUTHORIZATION_NOTICE,
  DONATION_STAGES,
  CONVERSATION_TOPICS,
  HOSPITAL_ROLES,
  OFFICIAL_DONATION_RESOURCES,
  STATE_AUTHORIZATION_CONTACTS,
  OFFICIAL_REGISTRATION_STEPS,
  DONOR_CARD_LIMITATIONS,
  PLEDGE_VS_AUTHORIZATION_COMPARISON,
  HOSPITAL_COORDINATION_STAGES,
  FAMILY_DISCUSSION_CHECKLIST_ITEMS,
  evaluateSourceFreshness,
  containsSensitivePII,
  containsSensitiveHealthDetails,
  redactSensitiveText,
  inspectPrivacyAndEligibilityBoundaries,
  explainPledgeVsAuthorization,
  locateNottoAndStateResources,
  buildAccessibleFamilyChecklist,
  exportAccessibleFamilyGuideSummary,
  buildOrganDonationGuidePacket,
  getOrganDonationGuideOverview,
} from './issue3283OrganDonationGuideService';

describe('issue3283OrganDonationGuideService', () => {
  it('links to current NOTTO and state authorization resources with verified HTTPS URLs and freshness checks', () => {
    expect(ISSUE_3283_METADATA.issueNumber).toBe(3283);
    expect(ISSUE_3283_METADATA.makesMedicalEligibilityPromises).toBe(false);
    expect(ISSUE_3283_METADATA.collectsSensitiveHealthDetails).toBe(false);
    expect(ISSUE_3283_METADATA.collectsSensitivePII).toBe(false);
    expect(ISSUE_3283_METADATA.pledgeIsBindingMedicalConsent).toBe(false);

    const notto = OFFICIAL_DONATION_RESOURCES.find((r) => r.id === 'notto-apex-portal');
    const pledgePortal = OFFICIAL_DONATION_RESOURCES.find(
      (r) => r.id === 'notto-abdm-pledge-portal',
    );
    const thota = OFFICIAL_DONATION_RESOURCES.find((r) => r.id === 'mohfw-thota-framework');

    expect(notto?.url).toBe('https://notto.mohfw.gov.in');
    expect(notto?.helpline).toContain('1800-11-4770');
    expect(pledgePortal?.url).toBe('https://notto.abdm.gov.in');
    expect(thota?.url).toBe('https://mohfw.gov.in');

    for (const resource of OFFICIAL_DONATION_RESOURCES) {
      expect(resource.url).toMatch(/^https:\/\//);
      expect(resource.isOfficial).toBe(true);
      expect(resource.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }

    for (const stateContact of Object.values(STATE_AUTHORIZATION_CONTACTS)) {
      expect(stateContact.portalUrl).toMatch(/^https:\/\//);
      expect(stateContact.pledgePortalUrl).toBe('https://notto.abdm.gov.in');
      expect(stateContact.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }

    const tn = locateNottoAndStateResources({
      stateCode: 'tn',
      referenceDate: new Date('2026-12-20'),
    });
    expect(tn.resolvedStateCode).toBe('TN');
    expect(tn.usedNationalFallback).toBe(false);
    expect(tn.stateAuthorization.authorityName).toContain('TRANSTAN');
    expect(tn.stateAuthorization.portalUrl).toBe('https://transtan.tn.gov.in');
    expect(tn.stateAuthorization.freshness.state).toBe('fresh');

    const fallback = locateNottoAndStateResources({ stateCode: 'ZZ' });
    expect(fallback.resolvedStateCode).toBe('NATIONAL');
    expect(fallback.usedNationalFallback).toBe(true);
    expect(fallback.stateAuthorization.portalUrl).toBe('https://notto.mohfw.gov.in');

    expect(evaluateSourceFreshness('2026-12-16', new Date('2026-12-20')).state).toBe('fresh');
    expect(evaluateSourceFreshness('2026-08-01', new Date('2026-12-20')).state).toBe('aging');
    expect(evaluateSourceFreshness('2026-01-01', new Date('2026-12-20')).state).toBe('stale');
    expect(evaluateSourceFreshness('2027-01-01', new Date('2026-12-20')).state).toBe('future-dated');
    expect(evaluateSourceFreshness('', new Date('2026-12-20')).state).toBe('unknown');
  });

  it('distinguishes pledging and donor-card limits from medical authorization at the relevant time', () => {
    const distinction = explainPledgeVsAuthorization();
    expect(distinction.pledgeIsBindingMedicalConsent).toBe(false);
    expect(distinction.pledgeVsAuthorizationNotice).toBe(PLEDGE_VS_AUTHORIZATION_NOTICE);
    expect(distinction.pledgeVsAuthorizationNotice).toContain('NOT a standalone medical authorization');
    expect(distinction.pledgeVsAuthorizationNotice).toContain('near relative');

    expect(PLEDGE_VS_AUTHORIZATION_COMPARISON).toHaveLength(4);
    expect(DONOR_CARD_LIMITATIONS.map((d) => d.id)).toEqual([
      'intent-not-binding-order',
      'emergency-availability-gap',
      'does-not-bypass-clinical-certification',
      'separate-from-living-donation',
      'no-commercial-exchange-or-priority',
    ]);
    expect(OFFICIAL_REGISTRATION_STEPS).toHaveLength(4);

    expect(HOSPITAL_COORDINATION_STAGES.map((s) => s.role)).toEqual([
      HOSPITAL_ROLES.TREATING_ICU_PHYSICIAN,
      HOSPITAL_ROLES.BRAIN_STEM_DEATH_BOARD,
      HOSPITAL_ROLES.HOSPITAL_TRANSPLANT_COORDINATOR,
      HOSPITAL_ROLES.SOTTO_ROTTO_NOTTO_ALLOCATION,
    ]);
  });

  it('provides an accessible, plain-language, local-only family discussion checklist', () => {
    const checklist = buildAccessibleFamilyChecklist({
      completedItemIds: ['clarify-personal-wish-and-limits', 'save-official-notto-sotto-helpline'],
    });

    expect(checklist.localOnly).toBe(true);
    expect(checklist.remoteUploadEnabled).toBe(false);
    expect(checklist.collectsSensitiveHealthDetails).toBe(false);
    expect(checklist.collectsSensitivePII).toBe(false);
    expect(checklist.makesMedicalEligibilityPromises).toBe(false);
    expect(checklist.accessibility.readingLevel).toBe('plain-language');
    expect(checklist.accessibility.includesScreenReaderCues).toBe(true);
    expect(checklist.totalCount).toBe(FAMILY_DISCUSSION_CHECKLIST_ITEMS.length);
    expect(checklist.completedCount).toBe(2);

    for (const item of checklist.items) {
      expect(item.requiresMedicalDetails).toBe(false);
      expect(item.plainLanguageSummary.length).toBeGreaterThan(20);
      expect(item.screenReaderCue).toMatch(/^Step \d+ of 6:/);
    }

    const filtered = buildAccessibleFamilyChecklist({
      topic: CONVERSATION_TOPICS.HOSPITAL_COORDINATOR_EXPECTATIONS,
    });
    expect(filtered.items).toHaveLength(2);

    const exported = exportAccessibleFamilyGuideSummary({
      stateCode: 'KL',
      completedItemIds: ['clarify-personal-wish-and-limits'],
      notes: 'Spoke with parents on Sunday evening; saved NOTTO link.',
    });
    expect(exported.localOnly).toBe(true);
    expect(exported.text).toContain('ACCESSIBLE FAMILY DISCUSSION CHECKLIST');
    expect(exported.text).toContain('K-SOTTO');
    expect(exported.text).toContain('1800-11-4770');
    expect(exported.text).toContain('1. [x]');
    expect(exported.text).toContain('Spoke with parents on Sunday evening; saved NOTTO link.');
  });

  it('avoids medical eligibility promises and blocks/redacts sensitive health details and PII', () => {
    const eligibilityQuery = inspectPrivacyAndEligibilityBoundaries({
      query: 'Am I eligible to donate organs if I have diabetes and take daily insulin?',
      asksForMedicalEligibility: true,
    });
    expect(eligibilityQuery.medicalEligibilityRefused).toBe(true);
    expect(eligibilityQuery.makesMedicalEligibilityPromises).toBe(false);
    expect(eligibilityQuery.eligibilityReasons.length).toBeGreaterThanOrEqual(2);
    expect(eligibilityQuery.medicalEligibilityBoundaryNotice).toBe(
      MEDICAL_ELIGIBILITY_BOUNDARY_NOTICE,
    );

    const sensitiveInput = buildOrganDonationGuidePacket({
      stateCode: 'KA',
      fullName: 'Aarav Sharma',
      aadhaarNumber: '1234 5678 9012',
      bloodGroup: 'O+',
      medicalHistory: 'Type 2 diabetes',
      medications: 'Metformin',
      query: 'Can you guarantee I can donate at age 65?',
      notes:
        'Call 9876543210 or email test@example.com, Aadhaar 1234 5678 9012, blood group AB+, history of hypertension.',
    });

    expect(sensitiveInput.collectsSensitiveHealthDetails).toBe(false);
    expect(sensitiveInput.collectsSensitivePII).toBe(false);
    expect(sensitiveInput.makesMedicalEligibilityPromises).toBe(false);
    expect(sensitiveInput.boundaryCheck.sensitiveFieldsBlocked).toBe(true);
    expect(sensitiveInput.boundaryCheck.blockedSensitiveFields).toEqual(
      expect.arrayContaining([
        'fullName',
        'aadhaarNumber',
        'bloodGroup',
        'medicalHistory',
        'medications',
      ]),
    );
    expect(sensitiveInput.boundaryCheck.medicalEligibilityRefused).toBe(true);

    expect(sensitiveInput.familyChecklist.notesContainedSensitiveData).toBe(true);
    expect(sensitiveInput.familyChecklist.sanitizedNotes).not.toContain('9876543210');
    expect(sensitiveInput.familyChecklist.sanitizedNotes).not.toContain('test@example.com');
    expect(sensitiveInput.familyChecklist.sanitizedNotes).not.toContain('1234 5678 9012');
    expect(sensitiveInput.familyChecklist.sanitizedNotes).not.toContain('AB+');
    expect(sensitiveInput.familyChecklist.sanitizedNotes).not.toContain('hypertension');
    expect(sensitiveInput.familyChecklist.sanitizedNotes).toContain('[REDACTED-PHONE]');
    expect(sensitiveInput.familyChecklist.sanitizedNotes).toContain('[REDACTED-EMAIL]');
    expect(sensitiveInput.familyChecklist.sanitizedNotes).toContain('[REDACTED-AADHAAR]');
    expect(sensitiveInput.familyChecklist.sanitizedNotes).toContain('[REDACTED-HEALTH-DETAIL]');

    expect(containsSensitivePII('ABHA 12-3456-7890-1234')).toBe(true);
    expect(containsSensitiveHealthDetails('Blood group: O- and taking insulin')).toBe(true);
    expect(redactSensitiveText('PAN ABCDE1234F')).toBe('PAN [REDACTED-PAN]');
  });

  it('exposes complete overview and stage filtering without side effects', () => {
    const overview = getOrganDonationGuideOverview({ referenceDate: new Date('2026-12-20') });
    expect(overview.metadata.issueNumber).toBe(3283);
    expect(overview.privacyNotice).toBe(SENSITIVE_HEALTH_PRIVACY_NOTICE);
    expect(overview.officialResources).toHaveLength(OFFICIAL_DONATION_RESOURCES.length);
    expect(overview.supportedStates.length).toBeGreaterThanOrEqual(10);
    expect(overview.defaultFamilyChecklist).toHaveLength(FAMILY_DISCUSSION_CHECKLIST_ITEMS.length);

    const stageFiltered = locateNottoAndStateResources({
      stage: DONATION_STAGES.OFFICIAL_REGISTRATION_PLEDGE,
    });
    expect(stageFiltered.nationalResources.length).toBeGreaterThanOrEqual(2);
    for (const resource of stageFiltered.nationalResources) {
      expect(resource.stageSupport).toContain(DONATION_STAGES.OFFICIAL_REGISTRATION_PLEDGE);
    }
  });
});
