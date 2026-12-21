import { describe, it, expect } from 'vitest';
import {
  AUTHORITY_MODELS,
  CONSENT_STATUS,
  COUNTRY_PAIR_MODELS,
  DEFAULT_REFERENCE_DATE,
  EVIDENCE_MODELS,
  FRESHNESS_STATUS,
  JURISDICTION_MODELS,
  PATHWAY_TYPES,
  REVIEWER_STATUSES,
  RULE_LAYERS,
  SOURCE_REGISTRY,
  TAX_CATEGORIES,
  TAX_CATEGORY_MODELS,
  WORKFLOW_STATES,
} from '../data/overseasTaxResidencyData.js';
import {
  OverseasTaxReviewStore,
  buildPublicShareUrlQueryString,
  buildSafeAuditMetadata,
  createDefaultConsentModel,
  createUserControlledDataModel,
  detectSourceConflicts,
  evaluateConsentStatus,
  evaluateSourceFreshness,
  getSourceVersionHistory,
  routeTaxResidencyNavigator,
  safeHttpUrl,
  validateAuthorityModel,
  validateConsentModel,
  validateCountryPairModel,
  validateEvidenceModel,
  validateJurisdictionModel,
  validateNoCredentialsOrSensitiveData,
  validateResidencyDayPrompts,
  validateSourceModel,
  validateTaxCategoryModel,
  validateUserControlledDataModel,
  validateWorkflowStateModel,
} from './overseasTaxResidencyService.js';

describe('overseasTaxResidencyService unit tests (#3948)', () => {
  it('validates all typed domain models cleanly', () => {
    for (const cp of Object.values(COUNTRY_PAIR_MODELS)) {
      expect(validateCountryPairModel(cp), cp.id).toEqual({ valid: true, errors: [] });
    }
    for (const jur of Object.values(JURISDICTION_MODELS)) {
      expect(validateJurisdictionModel(jur), jur.id).toEqual({ valid: true, errors: [] });
    }
    for (const cat of Object.values(TAX_CATEGORY_MODELS)) {
      expect(validateTaxCategoryModel(cat), cat.id).toEqual({ valid: true, errors: [] });
    }
    for (const auth of Object.values(AUTHORITY_MODELS)) {
      expect(validateAuthorityModel(auth), auth.id).toEqual({ valid: true, errors: [] });
    }
    for (const ev of Object.values(EVIDENCE_MODELS)) {
      expect(validateEvidenceModel(ev), ev.id).toEqual({ valid: true, errors: [] });
    }
    for (const src of Object.values(SOURCE_REGISTRY)) {
      expect(validateSourceModel(src), src.id).toEqual({ valid: true, errors: [] });
    }

    const consent = createDefaultConsentModel('actor-1');
    expect(consent.storageConsentGranted).toBe(false);
    expect(consent.shareOptIn).toBe(false);
    expect(validateConsentModel(consent)).toEqual({ valid: true, errors: [] });

    const userData = createUserControlledDataModel({
      pairId: 'IN-GB',
      stateCode: 'MH',
      prepNotes: 'Verify HMRC Certificate of Residence dates with CA.',
    });
    expect(validateUserControlledDataModel(userData)).toEqual({ valid: true, errors: [] });

    expect(
      validateWorkflowStateModel({
        state: WORKFLOW_STATES.READY,
        isOnline: true,
        statusBanner: 'Ready',
      })
    ).toEqual({ valid: true, errors: [] });
  });

  it('rejects private-provider models masquerading as statutory authority and validates safe URLs', () => {
    const badPrivateAuth = {
      ...AUTHORITY_MODELS['ad-bank-private'],
      isStatutoryAuthority: true,
    };
    expect(validateAuthorityModel(badPrivateAuth).valid).toBe(false);

    expect(safeHttpUrl('javascript:alert(1)')).toBeNull();
    expect(safeHttpUrl('https://user:secret@incometax.gov.in')).toBeNull();
    expect(safeHttpUrl('https://www.incometax.gov.in/iec/foportal/')).toBe(
      'https://www.incometax.gov.in/iec/foportal/'
    );
  });

  it('validates residency-day inputs locally without calculating tax liability or declaring residency status', () => {
    expect(validateResidencyDayPrompts({ indiaDays: '125', destinationDays: '240' })).toEqual({
      valid: true,
      errors: [],
      indiaDays: 125,
      destinationDays: 240,
    });

    const invalid = validateResidencyDayPrompts({ indiaDays: '400', destinationDays: '-3' });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.length).toBe(2);

    const routed = routeTaxResidencyNavigator({
      pairId: 'IN-US',
      indiaPresenceBand: '120_TO_181',
      destinationPresenceBand: '183_OR_MORE',
      indiaDaysInput: '125',
      destinationDaysInput: '240',
      tieBreakerUncertain: true,
    });
    expect(routed.liabilityCalculation).toBeNull();
    expect(routed.residencyConclusion).toBeNull();
    expect(routed.eligibilityGuarantee).toBe(false);
    expect(routed.claimsToFileReturns).toBe(false);
    expect(routed.uncertaintyFlags).toContain('INDIA_DAY_BAND_REQUIRES_STATUTORY_CHECK');
    expect(routed.uncertaintyFlags).toContain('ARTICLE_4_TIE_BREAKER_ESCALATION');
  });

  it('separates all 4 rule layers and distinguishes authentication, filing, and professional advice', () => {
    const routed = routeTaxResidencyNavigator({
      pairId: 'IN-US',
      stateCode: 'MH',
      taxCategory: TAX_CATEGORIES.ALL_CATEGORIES,
    });

    expect(routed.workflowState).toBe(WORKFLOW_STATES.READY);
    expect(routed.layers.indianCentralRules.length).toBeGreaterThan(0);
    expect(routed.layers.indianStateProcedures.length).toBeGreaterThan(0);
    expect(routed.layers.destinationCountryLaw.length).toBeGreaterThan(0);
    expect(routed.layers.privateProviderPolicies.length).toBeGreaterThan(0);

    expect(routed.layers.indianStateProcedures.every((r) => r.layer === RULE_LAYERS.INDIAN_STATE_PROCEDURES)).toBe(
      true
    );
    expect(
      routed.layers.privateProviderPolicies.every((r) => r.authority?.isStatutoryAuthority === false)
    ).toBe(true);

    expect(routed.pathwayBreakdown.authenticationPathways.length).toBeGreaterThan(0);
    expect(routed.pathwayBreakdown.filingRequirements.length).toBeGreaterThan(0);
    expect(routed.pathwayBreakdown.professionalAdvice.length).toBeGreaterThan(0);
    expect(
      routed.pathwayBreakdown.authenticationPathways.every(
        (r) => r.pathwayType === PATHWAY_TYPES.AUTHENTICATION_PATHWAY
      )
    ).toBe(true);
  });

  it('routes unsupported countries, unsupported states, conflicting corridors, stale corridors, offline, empty, and error states safely', () => {
    const unsupported = routeTaxResidencyNavigator({ destinationCountry: 'BR' });
    expect(unsupported.workflowState).toBe(WORKFLOW_STATES.UNSUPPORTED_COUNTRY);
    expect(unsupported.layers.destinationCountryLaw).toHaveLength(0);
    expect(unsupported.uncertaintyFlags).toContain('UNSUPPORTED_DESTINATION_CORRIDOR');

    const unsupportedState = routeTaxResidencyNavigator({ pairId: 'IN-SG', stateCode: 'XX_STATE' });
    expect(unsupportedState.layers.indianStateProcedures).toHaveLength(0);
    expect(unsupportedState.uncertaintyFlags).toContain('UNSUPPORTED_INDIAN_STATE_PORTAL');

    const staleDe = routeTaxResidencyNavigator({
      pairId: 'IN-DE',
      referenceDate: DEFAULT_REFERENCE_DATE,
    });
    expect(staleDe.workflowState).toBe(WORKFLOW_STATES.STALE_CONTENT);
    expect(staleDe.layers.destinationCountryLaw[0].suppressed).toBe(true);

    const conflictCa = routeTaxResidencyNavigator({
      pairId: 'IN-CA',
      referenceDate: DEFAULT_REFERENCE_DATE,
    });
    expect(conflictCa.workflowState).toBe(WORKFLOW_STATES.CONFLICTING_SOURCES);
    expect(conflictCa.conflicts.length).toBeGreaterThan(0);
    expect(conflictCa.layers.destinationCountryLaw[0].suppressed).toBe(true);

    const empty = routeTaxResidencyNavigator({
      pairId: 'IN-US',
      searchQuery: 'nonexistent-query-xyz-999',
    });
    expect(empty.workflowState).toBe(WORKFLOW_STATES.EMPTY);

    const offline = routeTaxResidencyNavigator({ pairId: 'IN-GB', isOnline: false });
    expect(offline.workflowState).toBe(WORKFLOW_STATES.OFFLINE_CACHED);

    const errorState = routeTaxResidencyNavigator({ errorMessage: 'Simulated routing failure.' });
    expect(errorState.workflowState).toBe(WORKFLOW_STATES.ERROR);
    expect(errorState.statusBanner).toBe('Simulated routing failure.');
  });

  it('evaluates date/freshness thresholds, version history, and human review transitions', () => {
    const staleEval = evaluateSourceFreshness(SOURCE_REGISTRY['src-de-bzst-stale'], {
      referenceDate: '2026-12-21',
    });
    expect(staleEval.suppressed).toBe(true);
    expect(staleEval.status).toBe(FRESHNESS_STATUS.UNREACHABLE);

    const expiringEval = evaluateSourceFreshness(
      {
        ...SOURCE_REGISTRY['src-in-it-portal-nri'],
        lastVerifiedAt: '2026-10-30',
      },
      { referenceDate: '2026-12-21' }
    );
    expect(expiringEval.status).toBe(FRESHNESS_STATUS.EXPIRING_SOON);
    expect(expiringEval.suppressed).toBe(false);

    const conflicts = detectSourceConflicts(Object.values(SOURCE_REGISTRY));
    expect(conflicts).toHaveLength(1);

    const store = new OverseasTaxReviewStore();
    expect(() =>
      store.appendReviewerNote({
        sourceId: 'src-de-bzst-stale',
        reviewerRole: 'guest',
        note: 'Not allowed',
      })
    ).toThrow();

    expect(() =>
      store.appendReviewerNote({
        sourceId: 'src-de-bzst-stale',
        reviewerRole: 'tax_reviewer',
        note: 'PAN ABCDE1234F checked',
      })
    ).toThrow();

    const updated = store.markSourceReverified({
      sourceId: 'src-de-bzst-stale',
      reviewerRole: 'tax_reviewer',
      verifiedAt: '2026-12-21',
      version: '2.0.0',
      summary: 'Verified BZSt guidance on bzst.de.',
    });
    expect(updated.reviewerStatus).toBe(REVIEWER_STATUSES.REVIEWED_APPROVED);
    const history = getSourceVersionHistory(updated);
    expect(history.versions[0].version).toBe('2.0.0');
  });

  it('enforces zero-credential/PII checks, consent status transitions, and sanitized public URLs/logs', () => {
    const pii = validateNoCredentialsOrSensitiveData({
      note: 'PAN ABCDE1234F, Aadhaar 1234 5678 9012, OTP is 123456, user@example.com',
    });
    expect(pii.valid).toBe(false);
    expect(pii.violations).toEqual(
      expect.arrayContaining(['PAN', 'AADHAAR', 'OTP_OR_PIN', 'EMAIL_ADDRESS'])
    );

    const query = buildPublicShareUrlQueryString({
      pair: 'IN-GB',
      state: 'MH',
      cat: TAX_CATEGORIES.CAPITAL_GAINS_PROPERTY,
      fy: 'FY_2026_27',
      prepNotes: 'SECRET_NOTE',
      token: 'abc',
      indiaDays: '120',
    });
    expect(query).toBe('?pair=IN-GB&state=MH&cat=CAPITAL_GAINS_PROPERTY&fy=FY_2026_27');
    expect(query).not.toContain('SECRET_NOTE');
    expect(query).not.toContain('token');

    const audit = buildSafeAuditMetadata({
      action: 'EXPORT',
      pairId: 'IN-US',
      prepNotes: 'Private note',
    });
    expect(audit.pairId).toBe('IN-US');
    expect(audit.prepNotes).toBeUndefined();

    const expConsent = evaluateConsentStatus(
      {
        storageConsentGranted: true,
        shareOptIn: false,
        retentionDays: 7,
        status: CONSENT_STATUS.ACTIVE,
        expiresAt: '2026-12-10T00:00:00.000Z',
      },
      '2026-12-11T00:00:00.000Z'
    );
    expect(expConsent.isExpired).toBe(true);
    expect(expConsent.status).toBe(CONSENT_STATUS.EXPIRED);
  });
});
