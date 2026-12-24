import { describe, expect, it } from 'vitest';
import {
  INDIAN_STATES_AND_UTS,
  LEGAL_GUARDIANSHIP_RULES,
  LEGAL_GUARDIANSHIP_STATUSES,
  LLC_JURISDICTION_RECORDS,
  NON_LEGAL_ADVICE_DISCLAIMER,
  ROLE_BOUNDARY_AND_GRIEVANCE_ROUTES,
  RULE_CATEGORIES,
  STALE_SOURCE_MAX_AGE_DAYS,
  buildSafeGuardianshipAnalyticsEvent,
  buildSafeGuardianshipShareUrl,
  evaluateRecordProvenance,
  filterGuardianshipRules,
  filterLlcJurisdictions,
  generateGuardianshipApplicationPlan,
  getLocalizedRuleContent,
  hasSensitivePersonalData,
} from './legalGuardianshipService.js';

const FRESH_NOW = new Date('2026-12-23T12:00:00Z');
const STALE_NOW = new Date('2027-06-01T12:00:00Z');

describe('legalGuardianshipService (#3708)', () => {
  it('validates provenance on all rules, jurisdiction entries, and grievance routes', () => {
    expect(INDIAN_STATES_AND_UTS).toHaveLength(36);
    expect(LLC_JURISDICTION_RECORDS).toHaveLength(37);
    expect(RULE_CATEGORIES).toHaveLength(7);

    for (const rule of LEGAL_GUARDIANSHIP_RULES) {
      const evaluation = evaluateRecordProvenance(rule, FRESH_NOW);
      expect(evaluation.provenanceValid, rule.id).toBe(true);
      expect(evaluation.displayStatus, rule.id).toBe('active');
      expect(evaluation.detailsVisible, rule.id).toBe(true);
    }

    const central = LLC_JURISDICTION_RECORDS.find((r) => r.jurisdictionCode === 'IN-CENTRAL');
    expect(central).toBeDefined();
    expect(evaluateRecordProvenance(central, FRESH_NOW).displayStatus).toBe('active');

    const states = LLC_JURISDICTION_RECORDS.filter((r) => r.jurisdictionCode !== 'IN-CENTRAL');
    for (const stateRecord of states) {
      const evaluation = evaluateRecordProvenance(stateRecord, FRESH_NOW);
      expect(evaluation.provenanceValid, stateRecord.id).toBe(true);
      expect(evaluation.displayStatus, stateRecord.id).toBe('awaiting_verification');
      expect(evaluation.detailsVisible, stateRecord.id).toBe(false);
    }

    for (const route of ROLE_BOUNDARY_AND_GRIEVANCE_ROUTES) {
      const evaluation = evaluateRecordProvenance(
        {
          ...route,
          jurisdiction: { level: 'national', states: [], districts: [], localBody: '' },
        },
        FRESH_NOW
      );
      expect(evaluation.provenanceValid, route.id).toBe(true);
      expect(evaluation.displayStatus, route.id).toBe('active');
    }
  });

  it('demotes stale sources after STALE_SOURCE_MAX_AGE_DAYS and handles expired/paused/unavailable statuses', () => {
    expect(STALE_SOURCE_MAX_AGE_DAYS).toBe(90);
    const sampleRule = LEGAL_GUARDIANSHIP_RULES[0];

    const staleEval = evaluateRecordProvenance(sampleRule, STALE_NOW);
    expect(staleEval.isStale).toBe(true);
    expect(staleEval.displayStatus).toBe('awaiting_verification');
    expect(staleEval.effectiveLabel).toBe('awaiting_reverification');
    expect(staleEval.detailsVisible).toBe(false);
    expect(staleEval.reasons).toContain('stale_source');

    const badUrlEval = evaluateRecordProvenance(
      { ...sampleRule, officialSourceUrl: 'https://unofficial-blog.example.com/llc' },
      FRESH_NOW
    );
    expect(badUrlEval.provenanceValid).toBe(false);
    expect(badUrlEval.displayStatus).toBe('awaiting_verification');
    expect(badUrlEval.detailsVisible).toBe(false);

    const futureEval = evaluateRecordProvenance(
      { ...sampleRule, lastVerifiedAt: '2028-01-01' },
      FRESH_NOW
    );
    expect(futureEval.provenanceValid).toBe(false);
    expect(futureEval.reasons).toContain('verified_in_future');

    for (const status of ['expired', 'paused', 'unavailable', 'awaiting_verification']) {
      expect(LEGAL_GUARDIANSHIP_STATUSES).toContain(status);
      const res = evaluateRecordProvenance({ ...sampleRule, status }, FRESH_NOW);
      expect(res.displayStatus).toBe(status);
      expect(res.detailsVisible).toBe(false);
      expect(res.transparencyNotice.length).toBeGreaterThan(10);
    }
  });

  it('filters rules and LLC jurisdictions by state, type, status, category, and non-PII query', () => {
    const formARules = filterGuardianshipRules({
      category: 'application_prep',
      query: 'Form A',
      referenceDate: FRESH_NOW,
    });
    expect(formARules.validationError).toBeNull();
    expect(formARules.items.length).toBeGreaterThanOrEqual(1);

    const keralaLlc = filterLlcJurisdictions({
      state: 'Kerala',
      jurisdictionType: 'state_or_ut',
      referenceDate: FRESH_NOW,
    });
    expect(keralaLlc.validationError).toBeNull();
    expect(keralaLlc.items).toHaveLength(1);
    expect(keralaLlc.items[0].record.jurisdictionName).toBe('Kerala');
    expect(keralaLlc.items[0].evaluation.displayStatus).toBe('awaiting_verification');

    const centralLlc = filterLlcJurisdictions({
      state: 'IN-CENTRAL',
      referenceDate: FRESH_NOW,
    });
    expect(centralLlc.items).toHaveLength(1);
    expect(centralLlc.items[0].evaluation.displayStatus).toBe('active');
  });

  it('builds step-by-step LLC planner output for eligible, minor, RPwD, and review/removal scenarios', () => {
    const incomplete = generateGuardianshipApplicationPlan({ condition: 'autism' });
    expect(incomplete.status).toBe('incomplete');
    expect(incomplete.validationError).toContain('age stage');

    const adultPlan = generateGuardianshipApplicationPlan({
      condition: 'cerebral_palsy',
      ageStage: 'adult_18_plus',
      applicantRole: 'sibling_or_relative',
      scope: 'person_and_property',
      wardFemaleWithMarriedMaleApplicant: 'yes',
      residenceStatus: 'different_or_moved',
      state: 'Maharashtra',
    });
    expect(adultPlan.status).toBe('llc_application_plan_ready');
    expect(adultPlan.steps).toHaveLength(6);
    expect(adultPlan.disclaimer).toBe(NON_LEGAL_ADVICE_DISCLAIMER);
    expect(adultPlan.documents.join(' ')).toContain('Form A (Part B)');
    expect(adultPlan.documents.join(' ')).toContain('Spouse co-guardian');
    expect(adultPlan.warnings.join(' ')).toContain('LLC territorial jurisdiction');

    const minorPlan = generateGuardianshipApplicationPlan({
      condition: 'autism',
      ageStage: 'minor_under_18',
      applicantRole: 'parent_joint_or_single',
    });
    expect(minorPlan.status).toBe('minor_natural_guardian_context');

    const rpwdPlan = generateGuardianshipApplicationPlan({
      condition: 'other_rpwd',
      ageStage: 'adult_18_plus',
      applicantRole: 'parent_joint_or_single',
    });
    expect(rpwdPlan.status).toBe('outside_national_trust_act');
    expect(rpwdPlan.steps.map((s) => s.detail).join(' ')).toContain('RPwD Act Section 14');

    const reviewPlan = generateGuardianshipApplicationPlan({
      condition: 'intellectual_disability',
      ageStage: 'adult_18_plus',
      applicantRole: 'existing_review_or_removal',
    });
    expect(reviewPlan.status).toBe('review_or_removal_pathway');
    expect(reviewPlan.steps.map((s) => s.detail).join(' ')).toContain('Section 17');
    expect(reviewPlan.steps.map((s) => s.detail).join(' ')).toContain('Form C');
  });

  it('provides reviewed Hindi translations and clean English fallback for unsupported locales', () => {
    const rule = LEGAL_GUARDIANSHIP_RULES[0];
    const en = getLocalizedRuleContent(rule, 'en');
    expect(en.isFallback).toBe(false);

    const hi = getLocalizedRuleContent(rule, 'hi');
    expect(hi.isFallback).toBe(false);
    expect(hi.title).not.toBe(rule.title);

    const ta = getLocalizedRuleContent(rule, 'ta');
    expect(ta.isFallback).toBe(true);
    expect(ta.title).toBe(rule.title);
    expect(ta.fallbackNotice).toContain('English');
  });

  it('enforces privacy boundaries across PII detection, search, share URLs, and analytics', () => {
    expect(hasSensitivePersonalData('1234 5678 9012')).toBe(true); // Aadhaar
    expect(hasSensitivePersonalData('MH1234567890123456')).toBe(true); // UDID
    expect(hasSensitivePersonalData('ABCDE1234F')).toBe(true); // PAN
    expect(hasSensitivePersonalData('9876543210')).toBe(true); // Phone
    expect(hasSensitivePersonalData('guardian@example.com')).toBe(true); // Email
    expect(hasSensitivePersonalData('SBIN0001234')).toBe(true); // IFSC
    expect(hasSensitivePersonalData('Check Tehsildar Form A Part B process')).toBe(false);

    const blockedSearch = filterLlcJurisdictions({ query: '9876543210', referenceDate: FRESH_NOW });
    expect(blockedSearch.items).toHaveLength(0);
    expect(blockedSearch.validationError).toContain('Search blocked');

    const { path, omitted } = buildSafeGuardianshipShareUrl('/legal-guardianship-planner', {
      category: 'documents',
      state: 'Karnataka',
      status: 'active',
      q: '9876543210',
      note: 'Private ward note',
      condition: 'autism',
      applicantRole: 'parent_joint_or_single',
    });
    expect(path).toBe('/legal-guardianship-planner?category=documents&state=Karnataka&status=active');
    expect(omitted).toContain('q');
    expect(omitted).toContain('note');
    expect(omitted).toContain('condition');
    expect(omitted).toContain('applicantRole');

    const safeEvent = buildSafeGuardianshipAnalyticsEvent('lgp_plan_generated', {
      pathway: 'llc_application_plan_ready',
      state: 'Karnataka',
      stepCount: 6,
      note: 'Private note must drop',
      condition: 'autism',
      aadhaar: '123456789012',
    });
    expect(safeEvent).toEqual({
      event: 'lgp_plan_generated',
      pathway: 'llc_application_plan_ready',
      state: 'Karnataka',
      stepCount: 6,
    });
  });
});
