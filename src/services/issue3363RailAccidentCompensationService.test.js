import { describe, expect, it } from 'vitest';
import {
  BROAD_ELIGIBILITY_FRAMEWORK,
  COMPENSATION_MECHANISM_DISTINCTIONS,
  COMPENSATION_MECHANISM_TYPES,
  EMERGENCY_AND_RAIL_HELPLINE_NOTICE,
  FAMILY_DOCUMENT_CHECKLIST_ITEMS,
  ISSUE_3363_METADATA,
  LIMITATION_PERIOD_GUIDANCE,
  NO_GUARANTEE_DISCLAIMER,
  OFFICIAL_CLAIM_ROUTE_STEPS,
  OFFICIAL_RAIL_AND_RCT_SOURCES,
  PRIVACY_AND_LOCAL_PREPARATION_NOTICE,
  QUALIFYING_INCIDENT_CATEGORIES,
  VERIFIED_HELPLINES,
  assessClaimRouteAndBroadEligibility,
  buildPrintableFamilyClaimSummaryHtml,
  compareCompensationMechanisms,
  containsSensitivePII,
  escapeHtml,
  evaluateFamilyDocumentChecklist,
  evaluateLimitationTimeline,
  evaluateSourceFreshness,
  getRailAccidentCompensationOverview,
  redactSensitiveText,
  sanitizeLocalClaimPrepInput,
} from './issue3363RailAccidentCompensationService.js';

describe('issue3363RailAccidentCompensationService', () => {
  it('links to Railway Claims Tribunal, Indian Railways guidance, and statutory sources', () => {
    expect(ISSUE_3363_METADATA.issueNumber).toBe(3363);
    expect(ISSUE_3363_METADATA.guaranteesEligibility).toBe(false);
    expect(ISSUE_3363_METADATA.guaranteesCompensationAmount).toBe(false);
    expect(ISSUE_3363_METADATA.collectsSensitivePII).toBe(false);

    const urls = OFFICIAL_RAIL_AND_RCT_SOURCES.map((source) => source.url);
    expect(urls).toContain('https://erct.gov.in');
    expect(urls).toContain('https://indianrailways.gov.in');
    expect(urls).toContain('https://indiacode.nic.in');
    expect(urls).toContain('https://egazette.gov.in');
    expect(urls).toContain('https://railmadad.indianrailways.gov.in');
    expect(urls).toContain('https://nalsa.gov.in');

    for (const source of OFFICIAL_RAIL_AND_RCT_SOURCES) {
      expect(source.isOfficial).toBe(true);
      expect(source.url).toMatch(/^https:\/\/[a-z0-9.-]+\.(gov|nic)\.in/i);
      expect(source.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }

    expect(VERIFIED_HELPLINES.map((h) => h.number)).toEqual(['139', '112', '108', '15100']);
    for (const helpline of VERIFIED_HELPLINES) {
      expect(helpline.isOfficial).toBe(true);
      expect(helpline.officialUrl).toMatch(/^https:\/\/[a-z0-9.-]+\.(gov|nic)\.in/i);
    }
  });

  it('distinguishes statutory compensation from contractual travel insurance and ex-gratia assistance', () => {
    const comparison = compareCompensationMechanisms();
    expect(comparison.mechanisms).toHaveLength(3);
    expect(comparison.mechanisms.map((m) => m.type)).toEqual([
      COMPENSATION_MECHANISM_TYPES.STATUTORY_RCT,
      COMPENSATION_MECHANISM_TYPES.TRAVEL_INSURANCE,
      COMPENSATION_MECHANISM_TYPES.EX_GRATIA,
    ]);
    expect(comparison.guaranteesEligibility).toBe(false);
    expect(comparison.guaranteesCompensationAmount).toBe(false);
    expect(comparison.disclaimer).toBe(NO_GUARANTEE_DISCLAIMER);

    const statutory = comparison.mechanisms.find(
      (m) => m.type === COMPENSATION_MECHANISM_TYPES.STATUTORY_RCT
    );
    const insurance = comparison.mechanisms.find(
      (m) => m.type === COMPENSATION_MECHANISM_TYPES.TRAVEL_INSURANCE
    );
    const exGratia = comparison.mechanisms.find(
      (m) => m.type === COMPENSATION_MECHANISM_TYPES.EX_GRATIA
    );

    expect(statutory.adjudicatingForum).toContain('Railway Claims Tribunal');
    expect(statutory.legalBasis).toContain('Sections 124 and 124A');
    expect(insurance.adjudicatingForum).toContain('NOT the Railway Claims Tribunal');
    expect(exGratia.relationshipToOtherRoutes).toContain('does NOT waive or bar');

    const filtered = compareCompensationMechanisms(COMPENSATION_MECHANISM_TYPES.EX_GRATIA);
    expect(filtered.mechanisms).toHaveLength(1);
    expect(filtered.mechanisms[0].type).toBe(COMPENSATION_MECHANISM_TYPES.EX_GRATIA);
  });

  it('evaluates the 1-year limitation period and condonation rule under Section 17 RCT Act', () => {
    expect(LIMITATION_PERIOD_GUIDANCE.statute).toBe('Railway Claims Tribunal Act, 1987');
    expect(LIMITATION_PERIOD_GUIDANCE.primaryProvision).toContain('Section 17(1)(b)');
    expect(LIMITATION_PERIOD_GUIDANCE.condonationProvision).toContain('Section 17(2)');
    expect(LIMITATION_PERIOD_GUIDANCE.officialSources.map((s) => s.url)).toContain(
      'https://indiacode.nic.in'
    );

    const withinYear = evaluateLimitationTimeline('2026-03-01', '2026-12-17');
    expect(withinYear.status).toBe('within_statutory_one_year');
    expect(withinYear.withinOneYearLimit).toBe(true);
    expect(withinYear.limitationDeadlineDate).toBe('2027-03-01');
    expect(withinYear.requiresCondonationApplication).toBe(false);

    const exactBoundary = evaluateLimitationTimeline('2025-12-17', '2026-12-17');
    expect(exactBoundary.withinOneYearLimit).toBe(true);
    expect(exactBoundary.requiresCondonationApplication).toBe(false);

    const beyondYear = evaluateLimitationTimeline('2025-06-01', '2026-12-17');
    expect(beyondYear.status).toBe('beyond_one_year_condonation_needed');
    expect(beyondYear.withinOneYearLimit).toBe(false);
    expect(beyondYear.requiresCondonationApplication).toBe(true);
    expect(beyondYear.guidance).toContain('not guaranteed');

    const missingDate = evaluateLimitationTimeline('');
    expect(missingDate.status).toBe('date_not_provided');
    expect(missingDate.withinOneYearLimit).toBeNull();

    const futureDate = evaluateLimitationTimeline('2027-01-10', '2026-12-17');
    expect(futureDate.status).toBe('future_date_invalid');
  });

  it('never guarantees eligibility or compensation amounts across all assessment paths', () => {
    const emergency = assessClaimRouteAndBroadEligibility({ activeEmergency: true });
    expect(emergency.frameworkFit).toBe('emergency_first_halt');
    expect(emergency.guaranteesEligibility).toBe(false);
    expect(emergency.guaranteesCompensationAmount).toBe(false);
    expect(emergency.guaranteedAmountInr).toBeNull();
    expect(emergency.emergencyNotice).toBe(EMERGENCY_AND_RAIL_HELPLINE_NOTICE);

    const trainAccident = assessClaimRouteAndBroadEligibility({
      incidentCategory: QUALIFYING_INCIDENT_CATEGORIES.TRAIN_ACCIDENT_SEC_124,
      incidentDate: '2026-10-10',
      referenceDate: '2026-12-17',
      hasValidTicketOrPass: true,
      hasTravelInsurance: true,
      exGratiaAnnouncedOrReceived: true,
    });
    expect(trainAccident.frameworkFit).toBe('appears_within_broad_framework');
    expect(trainAccident.guaranteesEligibility).toBe(false);
    expect(trainAccident.guaranteesCompensationAmount).toBe(false);
    expect(trainAccident.guaranteedAmountInr).toBeNull();
    expect(trainAccident.disclaimer).toBe(NO_GUARANTEE_DISCLAIMER);
    expect(trainAccident.applicableTracks).toEqual([
      COMPENSATION_MECHANISM_TYPES.STATUTORY_RCT,
      COMPENSATION_MECHANISM_TYPES.TRAVEL_INSURANCE,
      COMPENSATION_MECHANISM_TYPES.EX_GRATIA,
    ]);
    expect(trainAccident.claimRouteSteps).toHaveLength(OFFICIAL_CLAIM_ROUTE_STEPS.length);

    const untowardWithoutTicket = assessClaimRouteAndBroadEligibility({
      incidentCategory: QUALIFYING_INCIDENT_CATEGORIES.UNTOWARD_INCIDENT_SEC_123C,
      incidentDate: '2026-08-01',
      referenceDate: '2026-12-17',
      hasValidTicketOrPass: false,
    });
    expect(untowardWithoutTicket.frameworkFit).toBe('appears_within_broad_framework');
    expect(untowardWithoutTicket.guaranteesEligibility).toBe(false);
    expect(untowardWithoutTicket.considerations.some((c) => c.includes('corroboration'))).toBe(true);

    const exclusionFlagged = assessClaimRouteAndBroadEligibility({
      incidentCategory: QUALIFYING_INCIDENT_CATEGORIES.UNTOWARD_INCIDENT_SEC_123C,
      incidentDate: '2026-09-01',
      referenceDate: '2026-12-17',
      statutoryExclusionFlags: ['self_inflicted_injury'],
    });
    expect(exclusionFlagged.frameworkFit).toBe('statutory_exclusion_flag_present');
    expect(exclusionFlagged.exclusionFlags).toEqual(['self_inflicted_injury']);
    expect(exclusionFlagged.guaranteesEligibility).toBe(false);

    const delayedClaim = assessClaimRouteAndBroadEligibility({
      incidentCategory: QUALIFYING_INCIDENT_CATEGORIES.TRAIN_ACCIDENT_SEC_124,
      incidentDate: '2024-05-01',
      referenceDate: '2026-12-17',
    });
    expect(delayedClaim.frameworkFit).toBe('requires_limitation_condonation_review');
    expect(delayedClaim.guaranteesEligibility).toBe(false);

    const unclearIncident = assessClaimRouteAndBroadEligibility({});
    expect(unclearIncident.frameworkFit).toBe('insufficient_details_for_screening');
    expect(unclearIncident.guaranteesEligibility).toBe(false);
  });

  it('evaluates the family document checklist locally and blocks/redacts sensitive PII', () => {
    const rawNote =
      'Aadhaar 1234 5678 9012 PAN ABCDE1234F phone 9876543210 email family@example.com OTP: 123456';
    expect(containsSensitivePII(rawNote)).toBe(true);

    const redacted = redactSensitiveText(rawNote);
    expect(redacted).not.toContain('1234 5678 9012');
    expect(redacted).not.toContain('ABCDE1234F');
    expect(redacted).not.toContain('9876543210');
    expect(redacted).not.toContain('family@example.com');
    expect(redacted).not.toContain('123456');

    expect(() => sanitizeLocalClaimPrepInput(['invalid'])).toThrow();

    const mandatoryIds = FAMILY_DOCUMENT_CHECKLIST_ITEMS.filter((item) => item.mandatory).map(
      (item) => item.id
    );
    const result = evaluateFamilyDocumentChecklist({
      checkedItemIds: mandatoryIds,
      note: rawNote,
      blockedInputs: {
        aadhaar: '123456789012',
        pnr: '2451234567',
        deathCertificateFile: 'dc.pdf',
      },
    });

    expect(result.localOnly).toBe(true);
    expect(result.remoteUploadEnabled).toBe(false);
    expect(result.guaranteesEligibility).toBe(false);
    expect(result.guaranteesCompensationAmount).toBe(false);
    expect(result.privacyNotice).toBe(PRIVACY_AND_LOCAL_PREPARATION_NOTICE);
    expect(result.allMandatoryCompleted).toBe(true);
    expect(result.completedMandatoryCount).toBe(result.mandatoryCount);
    expect(result.blockedPiiFields).toEqual(['aadhaar', 'pnr', 'deathCertificateFile']);
    expect(result.piiDetectedInNotes).toBe(true);
    expect(result.safeLocalNote).not.toContain('9876543210');
    expect(result.limitationSource.primaryProvision).toContain('Section 17(1)(b)');
  });

  it('escapes HTML and generates an XSS-safe printable offline family reference sheet', () => {
    expect(escapeHtml('<script>alert("x")</script>')).toBe(
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;'
    );

    const html = buildPrintableFamilyClaimSummaryHtml({
      checkedItemIds: ['doc-travel-authority'],
      note: '<img src=x onerror=alert(1)> Ask GRP for memo copy',
      scenario: {
        incidentCategory: QUALIFYING_INCIDENT_CATEGORIES.UNTOWARD_INCIDENT_SEC_123C,
        incidentDate: '2026-11-01',
        referenceDate: '2026-12-17',
      },
    });

    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).toContain('[FILL OFFLINE]');
    expect(html).toContain('https://erct.gov.in');
    expect(html).toContain('https://indianrailways.gov.in');
    expect(html).toContain('1 year from the date of occurrence');
    expect(html).toContain('does NOT guarantee claim eligibility');
  });

  it('provides freshness-checked overview metadata and statutory framework details', () => {
    const fresh = evaluateSourceFreshness('2026-12-17', '2026-12-20');
    expect(fresh.isFresh).toBe(true);
    expect(fresh.needsReview).toBe(false);

    const stale = evaluateSourceFreshness('2025-01-01', '2026-12-17');
    expect(stale.isFresh).toBe(false);
    expect(stale.needsReview).toBe(true);

    const overview = getRailAccidentCompensationOverview({ referenceDate: '2026-12-17' });
    expect(overview.metadata.issueNumber).toBe(3363);
    expect(overview.broadEligibilityFramework.qualifyingEvents).toHaveLength(2);
    expect(overview.broadEligibilityFramework.statutoryExceptionsSec124A).toHaveLength(5);
    expect(overview.broadEligibilityFramework.eligibleClaimantsSec125).toHaveLength(4);
    expect(overview.mechanismDistinctions).toHaveLength(COMPENSATION_MECHANISM_DISTINCTIONS.length);
    expect(overview.claimRouteSteps).toHaveLength(6);
    expect(overview.familyDocumentChecklist).toHaveLength(FAMILY_DOCUMENT_CHECKLIST_ITEMS.length);
    expect(overview.officialSources.every((s) => s.freshness.isFresh)).toBe(true);
    expect(overview.verifiedHelplines.every((h) => h.freshness.isFresh)).toBe(true);
    expect(BROAD_ELIGIBILITY_FRAMEWORK.nonGuaranteeNote).toBe(NO_GUARANTEE_DISCLAIMER);
  });
});
