import { describe, expect, it } from 'vitest';
import {
  ISSUE_3290_METADATA,
  OFFICIAL_ANTI_RAGGING_SOURCES,
  RESPONSE_PATHWAYS,
  RESPONSE_PATHWAY_GUIDES,
  REPORTING_CHANNELS,
  CONFIDENTIALITY_OPTIONS,
  INSTITUTIONAL_RESPONSIBILITIES,
  RETALIATION_AND_CONFIDENTIALITY_SAFEGUARDS,
  STUDENT_AND_FAMILY_FOLLOW_UP_STEPS,
  NO_PUBLISHING_AND_PRIVACY_NOTICE,
  containsSensitivePII,
  redactSensitiveText,
  evaluateSourceFreshness,
  classifySituationRoute,
  createPrivateIncidentPreparationChecklist,
  exportPrivateChecklistSummary,
  getAntiRaggingGuideOverview,
} from './issue3290AntiRaggingGuideService';

describe('issue3290AntiRaggingGuideService', () => {
  it('links to UGC anti-ragging portal, 24x7 helpline, e-Samadhaan, and current regulations with source dates', () => {
    expect(ISSUE_3290_METADATA.issueNumber).toBe(3290);
    expect(ISSUE_3290_METADATA.publishesAllegations).toBe(false);
    expect(ISSUE_3290_METADATA.collectsSensitivePII).toBe(false);

    const portal = OFFICIAL_ANTI_RAGGING_SOURCES.find((s) => s.id === 'ugc-antiragging-portal');
    expect(portal).toBeDefined();
    expect(portal.url).toBe('https://www.antiragging.in');
    expect(portal.helpline).toBe('1800-180-5522');
    expect(portal.email).toBe('helpline@antiragging.in');

    const regs2009 = OFFICIAL_ANTI_RAGGING_SOURCES.find((s) => s.id === 'ugc-regulations-2009');
    const regs2016 = OFFICIAL_ANTI_RAGGING_SOURCES.find((s) => s.id === 'ugc-regulations-third-amendment-2016');
    expect(regs2009.publishedDate).toBe('2009-07-04');
    expect(regs2016.publishedDate).toBe('2016-06-29');

    for (const src of OFFICIAL_ANTI_RAGGING_SOURCES) {
      expect(src.url).toMatch(/^https:\/\//);
      expect(src.publishedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(src.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(src.isOfficial).toBe(true);
    }
  });

  it('distinguishes immediate safety/emergency response from institutional complaint processing', () => {
    expect(RESPONSE_PATHWAY_GUIDES.map((g) => g.pathway)).toEqual([
      RESPONSE_PATHWAYS.IMMEDIATE_EMERGENCY,
      RESPONSE_PATHWAYS.INSTITUTIONAL_PROCESSING,
    ]);

    const emergency = classifySituationRoute({ immediateDanger: true, medicalEmergency: true });
    expect(emergency.primaryPathway).toBe(RESPONSE_PATHWAYS.IMMEDIATE_EMERGENCY);
    expect(emergency.requiresImmediateEmergency).toBe(true);
    expect(emergency.urgency).toBe('IMMEDIATE');
    expect(emergency.followWithInstitutionalComplaint).toBe(true);
    expect(emergency.publishesAllegations).toBe(false);

    const confinement = classifySituationRoute({ unlawfulConfinement: true });
    expect(confinement.primaryPathway).toBe(RESPONSE_PATHWAYS.IMMEDIATE_EMERGENCY);

    const institutional = classifySituationRoute({
      immediateDanger: false,
      medicalEmergency: false,
      unlawfulConfinement: false,
      activeThreat: false,
    });
    expect(institutional.primaryPathway).toBe(RESPONSE_PATHWAYS.INSTITUTIONAL_PROCESSING);
    expect(institutional.requiresImmediateEmergency).toBe(false);
    expect(institutional.urgency).toBe('FORMAL_WORKFLOW');
    expect(institutional.followWithInstitutionalComplaint).toBe(false);
  });

  it('explains official reporting channels, confidentiality options, institutional duties, and family follow-up steps', () => {
    expect(REPORTING_CHANNELS.length).toBeGreaterThanOrEqual(4);
    expect(REPORTING_CHANNELS.some((c) => c.supportsConfidentialFiling)).toBe(true);
    expect(REPORTING_CHANNELS.every((c) => c.sourceLastVerified === '2026-12-16')).toBe(true);

    expect(CONFIDENTIALITY_OPTIONS.map((o) => o.id)).toEqual([
      'confidential_identity_protected',
      'family_or_third_party_report',
      'anonymous_tip_for_inspection',
    ]);

    expect(INSTITUTIONAL_RESPONSIBILITIES.length).toBeGreaterThanOrEqual(3);
    const firStage = INSTITUTIONAL_RESPONSIBILITIES.find((r) => r.id === 'immediate-action-and-fir');
    expect(firStage.duties.some((d) => d.includes('24 hours'))).toBe(true);

    expect(STUDENT_AND_FAMILY_FOLLOW_UP_STEPS.map((s) => s.step)).toEqual([1, 2, 3, 4, 5]);
    expect(STUDENT_AND_FAMILY_FOLLOW_UP_STEPS[4].detail).toContain('samadhaan.ugc.ac.in');
  });

  it('includes retaliation and confidentiality safeguards with source dates', () => {
    expect(RETALIATION_AND_CONFIDENTIALITY_SAFEGUARDS.length).toBeGreaterThanOrEqual(4);
    for (const safeguard of RETALIATION_AND_CONFIDENTIALITY_SAFEGUARDS) {
      expect(safeguard.sourceDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(safeguard.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(safeguard.safeguard.length).toBeGreaterThan(20);
    }
    expect(
      RETALIATION_AND_CONFIDENTIALITY_SAFEGUARDS.some((s) => s.id === 'no-forced-compromise')
    ).toBe(true);
  });

  it('builds a private incident-preparation checklist without publishing allegations and strips/redacts PII', () => {
    const checklist = createPrivateIncidentPreparationChecklist({
      confidentialityOption: 'family_or_third_party_report',
      riskIndicators: { activeThreat: true },
      publishPublicly: true,
      namedAccused: 'Should not be published',
      victimName: 'Should not be stored',
      privateNotes: 'Incident near hostel block; avoid calling 9876543210 or Aadhaar 1234 5678 9012, otp: 4455',
    });

    expect(checklist.localOnly).toBe(true);
    expect(checklist.publishesAllegations).toBe(false);
    expect(checklist.sharedPublicly).toBe(false);
    expect(checklist.publicPostingBlocked).toBe(true);
    expect(checklist.blockedFields).toEqual(['namedAccused', 'victimName']);
    expect(checklist.notesContainedPII).toBe(true);
    expect(checklist.sanitizedPrivateNotes).toContain('[REDACTED-PHONE]');
    expect(checklist.sanitizedPrivateNotes).toContain('[REDACTED-ID]');
    expect(checklist.sanitizedPrivateNotes).toContain('[REDACTED-CREDENTIAL]');
    expect(checklist.sanitizedPrivateNotes).not.toContain('9876543210');
    expect(checklist.sanitizedPrivateNotes).not.toContain('1234 5678 9012');
    expect(checklist.requiresImmediateEmergency).toBe(true);
    expect(checklist.items.some((i) => i.id === 'prep-immediate-safety')).toBe(true);
    expect(checklist.confidentialityOption.id).toBe('family_or_third_party_report');
    expect(checklist.noPublicPostingNotice).toBe(NO_PUBLISHING_AND_PRIVACY_NOTICE);
  });

  it('exports a safe local checklist summary and guards against invalid input', () => {
    const checklist = createPrivateIncidentPreparationChecklist({
      confidentialityOption: 'unknown-option',
      riskIndicators: {},
      privateNotes: 'Hostel corridor incident around 10 PM.',
    });
    expect(checklist.confidentialityOption.id).toBe('confidential_identity_protected');
    expect(checklist.notesContainedPII).toBe(false);
    expect(checklist.publicPostingBlocked).toBe(false);

    checklist.items[0].completed = true;
    const summary = exportPrivateChecklistSummary(checklist);
    expect(summary.issueNumber).toBe(3290);
    expect(summary.localOnly).toBe(true);
    expect(summary.publishesAllegations).toBe(false);
    expect(summary.sharedPublicly).toBe(false);
    expect(summary.completedCount).toBe(1);
    expect(summary.totalItems).toBe(checklist.items.length);

    expect(() => exportPrivateChecklistSummary(null)).toThrow();
  });

  it('detects and redacts sensitive PII and evaluates source freshness accurately', () => {
    expect(containsSensitivePII('student@example.edu')).toBe(true);
    expect(containsSensitivePII('ABCDE1234F')).toBe(true);
    expect(containsSensitivePII('Hostel wing B at 21:30')).toBe(false);
    expect(redactSensitiveText(null)).toBe('');

    const refDate = new Date('2026-12-16T00:00:00Z');
    expect(evaluateSourceFreshness('2026-12-16', refDate)).toEqual({
      state: 'fresh',
      ageDays: 0,
      needsReview: false,
    });
    expect(evaluateSourceFreshness('2026-08-01', refDate).state).toBe('aging');
    expect(evaluateSourceFreshness('2025-01-01', refDate)).toMatchObject({
      state: 'stale',
      needsReview: true,
    });
    expect(evaluateSourceFreshness('2027-01-01', refDate).state).toBe('future-dated');
    expect(evaluateSourceFreshness('invalid-date', refDate).state).toBe('unknown');
    expect(evaluateSourceFreshness('', refDate).state).toBe('unknown');
  });

  it('returns complete guide overview and supports pathway filtering', () => {
    const full = getAntiRaggingGuideOverview({ referenceDate: new Date('2026-12-16T00:00:00Z') });
    expect(full.metadata.issueNumber).toBe(3290);
    expect(full.responsePathways).toHaveLength(2);
    expect(full.officialSources.every((s) => s.freshness.state === 'fresh')).toBe(true);

    const emergencyOnly = getAntiRaggingGuideOverview({
      pathway: RESPONSE_PATHWAYS.IMMEDIATE_EMERGENCY,
    });
    expect(emergencyOnly.responsePathways).toHaveLength(1);
    expect(emergencyOnly.responsePathways[0].pathway).toBe(RESPONSE_PATHWAYS.IMMEDIATE_EMERGENCY);
  });
});
