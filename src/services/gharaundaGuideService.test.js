import { describe, expect, it } from 'vitest';
import {
  GHARAUNDA_ADMISSION_STEPS,
  GHARAUNDA_COST_SCHEDULE,
  GHARAUNDA_DIRECTORY_RECORDS,
  GHARAUNDA_DOCUMENT_CHECKLIST,
  GHARAUNDA_REGISTRATION_TIERS,
  GHARAUNDA_REPORT_REASONS,
  GHARAUNDA_RULE_CATEGORIES,
  GHARAUNDA_SCHEME_RULES,
  GHARAUNDA_STATUSES,
  INDIA_STATES_AND_UTS,
  MAX_VERIFICATION_AGE_DAYS,
  NO_VACANCY_GUARANTEE_DISCLAIMER,
  buildSafeGharaundaAnalyticsEvent,
  buildShareableGharaundaPath,
  evaluateGharaundaAdmissionReadiness,
  evaluateGharaundaListing,
  evaluateGharaundaRule,
  filterGharaundaListings,
  filterGharaundaRules,
  getLocalizedGharaundaContent,
  hasForbiddenPersonalData,
  validateListingReportSubmission,
} from './gharaundaGuideService.js';

const FRESH_NOW = new Date('2026-12-23T12:00:00Z');
const STALE_NOW = new Date('2027-06-01T12:00:00Z');

describe('gharaundaGuideService (#3706)', () => {
  it('covers all 8 rule categories, cost schedule, documents, admission steps, and all 36 States/UTs', () => {
    const categories = new Set(GHARAUNDA_SCHEME_RULES.map((r) => r.category));
    expect(categories).toEqual(new Set(GHARAUNDA_RULE_CATEGORIES.map((c) => c.id)));
    expect(INDIA_STATES_AND_UTS).toHaveLength(36);
    expect(GHARAUNDA_DIRECTORY_RECORDS).toHaveLength(40);
    expect(GHARAUNDA_COST_SCHEDULE.length).toBeGreaterThanOrEqual(5);
    expect(GHARAUNDA_DOCUMENT_CHECKLIST.length).toBeGreaterThanOrEqual(6);
    expect(GHARAUNDA_ADMISSION_STEPS).toHaveLength(6);
    expect(GHARAUNDA_REPORT_REASONS.length).toBeGreaterThanOrEqual(5);
  });

  it('validates official provenance, transparent statuses, and demotes stale sources after MAX_VERIFICATION_AGE_DAYS', () => {
    const beneficiariesRule = GHARAUNDA_SCHEME_RULES.find(
      (r) => r.id === 'gharaunda-target-beneficiaries'
    );
    const freshEval = evaluateGharaundaRule(beneficiariesRule, FRESH_NOW);
    expect(freshEval.displayStatus).toBe(GHARAUNDA_STATUSES.ACTIVE);
    expect(freshEval.isStale).toBe(false);
    expect(freshEval.detailsVisible).toBe(true);

    const staleEval = evaluateGharaundaRule(beneficiariesRule, STALE_NOW);
    expect(staleEval.displayStatus).toBe(GHARAUNDA_STATUSES.AWAITING_VERIFICATION);
    expect(staleEval.isStale).toBe(true);
    expect(staleEval.detailsVisible).toBe(false);
    expect(staleEval.reasons).toContain('stale_source');
    expect(MAX_VERIFICATION_AGE_DAYS).toBe(90);

    const badUrlEval = evaluateGharaundaListing(
      {
        ...GHARAUNDA_DIRECTORY_RECORDS[0],
        officialSourceUrl: 'https://unofficial-blog.example.com/gharaunda',
      },
      FRESH_NOW
    );
    expect(badUrlEval.displayStatus).toBe(GHARAUNDA_STATUSES.AWAITING_VERIFICATION);
    expect(badUrlEval.provenanceValid).toBe(false);
    expect(badUrlEval.isOfficialRegisteredCentre).toBe(false);

    const pausedEval = evaluateGharaundaRule(
      { ...beneficiariesRule, status: GHARAUNDA_STATUSES.PAUSED },
      FRESH_NOW
    );
    expect(pausedEval.displayStatus).toBe(GHARAUNDA_STATUSES.PAUSED);
    expect(pausedEval.detailsVisible).toBe(false);
    expect(pausedEval.transparencyNotice).toContain('Paused');

    const expiredEval = evaluateGharaundaRule(
      { ...beneficiariesRule, status: GHARAUNDA_STATUSES.EXPIRED },
      FRESH_NOW
    );
    expect(expiredEval.displayStatus).toBe(GHARAUNDA_STATUSES.EXPIRED);
    expect(expiredEval.detailsVisible).toBe(false);
    expect(expiredEval.transparencyNotice).toContain('Expired');
  });

  it('strictly separates official registered centres from unverified organisations and supports jurisdiction filters', () => {
    const filteredAll = filterGharaundaListings(GHARAUNDA_DIRECTORY_RECORDS, {}, FRESH_NOW);
    expect(filteredAll.validationError).toBeNull();
    expect(filteredAll.officialCentres).toHaveLength(3);
    expect(filteredAll.unverifiedOrganisations).toHaveLength(37);

    // An unverified organisation marked 'active' must still remain out of officialCentres
    const trickyEval = evaluateGharaundaListing(
      {
        id: 'fake-ro',
        jurisdictionCode: 'MH',
        jurisdictionName: 'Maharashtra Private Home',
        registrationTier: GHARAUNDA_REGISTRATION_TIERS.UNVERIFIED_ORGANISATION,
        status: GHARAUNDA_STATUSES.ACTIVE,
        issuingAuthority: 'Unverified Trust',
        officialSourceUrl: 'https://thenationaltrust.gov.in/',
        lastVerifiedDate: '2026-12-23',
      },
      FRESH_NOW
    );
    expect(trickyEval.isOfficialRegisteredCentre).toBe(false);
    expect(trickyEval.registrationTier).toBe(
      GHARAUNDA_REGISTRATION_TIERS.UNVERIFIED_ORGANISATION
    );

    const keralaOnly = filterGharaundaListings(
      GHARAUNDA_DIRECTORY_RECORDS,
      { jurisdictionCode: 'KL' },
      FRESH_NOW
    );
    expect(keralaOnly.officialCentres).toHaveLength(0);
    expect(keralaOnly.unverifiedOrganisations).toHaveLength(1);
    expect(keralaOnly.unverifiedOrganisations[0].evaluation.displayStatus).toBe(
      GHARAUNDA_STATUSES.AWAITING_VERIFICATION
    );

    const rulesFiltered = filterGharaundaRules(
      GHARAUNDA_SCHEME_RULES,
      { category: 'support_model' },
      FRESH_NOW
    );
    expect(rulesFiltered.items).toHaveLength(1);
    expect(rulesFiltered.items[0].rule.details.join(' ')).toContain('20 PwDs');
    expect(rulesFiltered.items[0].rule.details.join(' ')).toContain('26 PwDs');
  });

  it('evaluates adult 18+ eligibility, under-18 Samarth redirect, non-NT disabilities, and non-guaranteeing readiness', () => {
    const under18 = evaluateGharaundaAdmissionReadiness({ ageBand: 'under_18' });
    expect(under18.status).toBe('under_18_redirect_samarth');
    expect(under18.summary).toContain('18 years and above');

    const outside = evaluateGharaundaAdmissionReadiness({
      ageBand: '18_plus',
      disabilityCategory: 'other_rpwd',
    });
    expect(outside.status).toBe('outside_national_trust_act');

    const ready = evaluateGharaundaAdmissionReadiness({
      jurisdictionCode: 'KL',
      ageBand: '18_plus',
      disabilityCategory: 'cerebral_palsy',
      incomeTier: 'orphan_crisis',
      hasUdidAndAadhaar: 'no',
      hasLegalGuardianship: 'no',
    });
    expect(ready.status).toBe('ready_for_assessment_enquiry');
    expect(ready.disclaimer).toBe(NO_VACANCY_GUARANTEE_DISCLAIMER);
    expect(ready.documents.join(' ')).toContain('Legal Guardianship Certificate');
    expect(ready.steps.join(' ')).toContain('Individual PwD Assessment Test');
  });

  it('validates outdated or inaccessible listing reports while enforcing official URL or confirmation and blocking PII', () => {
    const missingUrlAndConfirm = validateListingReportSubmission(
      {
        listingId: 'gharaunda-kl-awaiting',
        jurisdictionCode: 'KL',
        reasonCategory: 'inaccessible_premises_or_barrier',
        summary: 'Entrance ramp missing at listed office building.',
      },
      FRESH_NOW
    );
    expect(missingUrlAndConfirm.ok).toBe(false);

    const piiBlocked = validateListingReportSubmission(
      {
        listingId: 'gharaunda-kl-awaiting',
        jurisdictionCode: 'KL',
        reasonCategory: 'outdated_ro_status',
        summary: 'Call 9876543210 about old centre address.',
        sourceUnavailableConfirmed: true,
      },
      FRESH_NOW
    );
    expect(piiBlocked.ok).toBe(false);
    expect(piiBlocked.errors.join(' ')).toContain('Privacy block');

    const validBarrierReport = validateListingReportSubmission(
      {
        listingId: 'gharaunda-central-ro-directory',
        listingName: 'National Trust Central Directory',
        jurisdictionCode: 'IN-CENTRAL',
        reasonCategory: 'inaccessible_premises_or_barrier',
        summary: 'Reported centre entrance lacks step-free ramp and accessible toilet.',
        sourceUnavailableConfirmed: true,
        observedDate: '2026-12-22',
      },
      FRESH_NOW
    );
    expect(validBarrierReport.ok).toBe(true);
    expect(validBarrierReport.sanitizedReport.status).toBe(
      GHARAUNDA_STATUSES.AWAITING_VERIFICATION
    );
  });

  it('enforces privacy boundaries across search, shareable URLs, analytics, and localized content fallbacks', () => {
    expect(hasForbiddenPersonalData('9876543210')).toBe(true);
    expect(hasForbiddenPersonalData('1234 5678 9012')).toBe(true);
    expect(hasForbiddenPersonalData('1234-5678-9012')).toBe(true);
    expect(hasForbiddenPersonalData('KA1234567890123456')).toBe(true);
    expect(hasForbiddenPersonalData('family@example.com')).toBe(true);
    expect(hasForbiddenPersonalData('Ask about 10-year lease proof')).toBe(false);
    expect(hasForbiddenPersonalData('Checked circular dated 2026-12-23')).toBe(false);

    const blockedSearch = filterGharaundaListings(
      GHARAUNDA_DIRECTORY_RECORDS,
      { query: '9876543210' },
      FRESH_NOW
    );
    expect(blockedSearch.allItems).toHaveLength(0);
    expect(blockedSearch.validationError).toContain('Search blocked');

    const { urlPath, omitted } = buildShareableGharaundaPath('/gharaunda-guide', {
      state: 'KL',
      tier: GHARAUNDA_REGISTRATION_TIERS.UNVERIFIED_ORGANISATION,
      privateNotes: 'Sensitive family detail',
      ageBand: '18_plus',
      q: '9876543210',
    });
    expect(urlPath).toBe(
      '/gharaunda-guide?state=KL&tier=unverified_organisation'
    );
    expect(omitted).toContain('privateNotes');
    expect(omitted).toContain('ageBand');
    expect(omitted).toContain('q');

    const analytics = buildSafeGharaundaAnalyticsEvent('gharaunda_filter', {
      stateFilter: 'KL',
      privateNotes: 'Secret',
      guardianName: 'Private',
      familyEmail: 'a@b.com',
    });
    expect(analytics).toEqual({ event: 'gharaunda_filter', stateFilter: 'KL' });

    const hiContent = getLocalizedGharaundaContent(GHARAUNDA_SCHEME_RULES[0], 'hi');
    expect(hiContent.title).toContain('नेशनल ट्रस्ट');

    const taFallback = getLocalizedGharaundaContent(GHARAUNDA_SCHEME_RULES[0], 'ta');
    expect(taFallback.isFallback).toBe(true);
    expect(taFallback.fallbackNotice).toContain('Translation unavailable');
  });
});
