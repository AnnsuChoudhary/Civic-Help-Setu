import { describe, it, expect } from 'vitest';
import {
  AUTHORITY_MODELS,
  CHANNEL_LAYERS,
  CONSENT_STATUS,
  COUNTRY_MODELS,
  DEFAULT_REFERENCE_DATE,
  EVIDENCE_CHECKLIST_ITEMS,
  FRESHNESS_STATUS,
  INCIDENT_CATEGORIES,
  INCIDENT_CATEGORY_MODELS,
  JURISDICTION_CONFLICT_STATUS,
  JURISDICTION_MODELS,
  LINK_HEALTH_STATUS,
  REVIEW_QUEUE_STATUS,
  REVIEW_QUEUE_TYPES,
  SHARE_GRANT_STATUS,
  SHARE_SCOPES,
  SOURCE_REGISTRY,
  URGENCY_LEVELS,
  WORKFLOW_STATES,
} from '../data/crossBorderScamGuideData.js';
import {
  CrossBorderScamSourceReviewStore,
  buildPrintableSummary,
  buildPublicShareQueryString,
  buildSafeAnalyticsEvent,
  classifyCrossBorderIncident,
  createChronologyEntry,
  createDefaultConsentModel,
  createShareGrant,
  createUserControlledDataModel,
  detectSourceConflicts,
  evaluateConsentStatus,
  evaluateShareGrantAccess,
  evaluateSourceFreshness,
  routeCrossBorderScamGuidance,
  safeHttpUrl,
  safeRouteCrossBorderScamGuidance,
  sanitizePublicUrlParams,
  sortChronologyEntries,
  validateAuthorityModel,
  validateConsentModel,
  validateCountryModel,
  validateEvidenceModel,
  validateIncidentCategoryModel,
  validateJurisdictionModel,
  validateNoProhibitedSecretsOrPII,
  validateSourceModel,
  validateUserControlledDataModel,
  validateWorkflowStateModel,
} from './crossBorderScamGuideService.js';

describe('crossBorderScamGuideService unit tests (#3960)', () => {
  it('validates all typed models (country, jurisdiction, category, authority, evidence, source, workflow, consent, userData)', () => {
    for (const country of Object.values(COUNTRY_MODELS)) {
      expect(validateCountryModel(country), country.code).toEqual({ valid: true, errors: [] });
    }
    for (const jurisdiction of Object.values(JURISDICTION_MODELS)) {
      expect(validateJurisdictionModel(jurisdiction), jurisdiction.id).toEqual({
        valid: true,
        errors: [],
      });
    }
    for (const category of Object.values(INCIDENT_CATEGORY_MODELS)) {
      expect(validateIncidentCategoryModel(category), category.id).toEqual({
        valid: true,
        errors: [],
      });
    }
    for (const authority of Object.values(AUTHORITY_MODELS)) {
      expect(validateAuthorityModel(authority), authority.id).toEqual({ valid: true, errors: [] });
    }
    for (const evidence of EVIDENCE_CHECKLIST_ITEMS) {
      expect(validateEvidenceModel(evidence), evidence.id).toEqual({ valid: true, errors: [] });
    }
    for (const source of Object.values(SOURCE_REGISTRY)) {
      expect(validateSourceModel(source), source.id).toEqual({ valid: true, errors: [] });
    }

    const defaultConsent = createDefaultConsentModel('citizen-1');
    expect(defaultConsent.storageConsentGranted).toBe(false);
    expect(defaultConsent.shareOptIn).toBe(false);
    expect(validateConsentModel(defaultConsent)).toEqual({ valid: true, errors: [] });

    const userData = createUserControlledDataModel({
      incidentCategory: INCIDENT_CATEGORIES.DIGITAL_ARREST_IMPERSONATION,
      claimedOriginCountry: 'GB',
      paymentDestinationCountry: 'AE',
      hasMoneyMoved: true,
      prepNotes: 'Reported transfer at branch and noted SRN hint ending 8821.',
    });
    expect(validateUserControlledDataModel(userData)).toEqual({ valid: true, errors: [] });

    expect(
      validateWorkflowStateModel({
        state: WORKFLOW_STATES.READY,
        urgencyLevel: URGENCY_LEVELS.FINANCIAL_GOLDEN_HOUR,
        isOnline: true,
        jurisdictionConflictStatus: JURISDICTION_CONFLICT_STATUS.CLEAR_INDIA_PRIMARY,
      })
    ).toEqual({ valid: true, errors: [] });

    expect(safeHttpUrl('javascript:alert(1)')).toBeNull();
    expect(safeHttpUrl('https://user:pass@cybercrime.gov.in')).toBeNull();
    expect(safeHttpUrl('https://cybercrime.gov.in/')).toBe('https://cybercrime.gov.in/');
  });

  it('classifies incidents and separates urgent physical safety & financial actions from routine filing', () => {
    const routineOnly = classifyCrossBorderIncident({
      incidentCategory: INCIDENT_CATEGORIES.CROSS_BORDER_ECOMMERCE_FRAUD,
      hasMoneyMoved: false,
      hasPhysicalThreat: false,
    });
    expect(routineOnly.urgencyLevel).toBe(URGENCY_LEVELS.ROUTINE_REPORTING);
    expect(routineOnly.isUrgent).toBe(false);
    expect(routineOnly.urgentActionsSeparatedFromRoutine).toBe(true);
    expect(routineOnly.urgentSafetyActions).toHaveLength(0);
    expect(routineOnly.urgentFinancialActions).toHaveLength(0);
    expect(routineOnly.routineFilingSteps.length).toBeGreaterThanOrEqual(3);

    const financialUrgent = classifyCrossBorderIncident({
      incidentCategory: INCIDENT_CATEGORIES.INVESTMENT_JOB_TRADING_SCAM,
      hasMoneyMoved: true,
      hasRemoteAccessInstalled: true,
    });
    expect(financialUrgent.urgencyLevel).toBe(URGENCY_LEVELS.FINANCIAL_GOLDEN_HOUR);
    expect(financialUrgent.isUrgent).toBe(true);
    expect(financialUrgent.urgentFinancialActions.map((a) => a.id)).toContain('act-1930-golden-hour');
    expect(financialUrgent.urgentFinancialActions.map((a) => a.id)).toContain('act-bank-block');
    expect(financialUrgent.urgentFinancialActions.map((a) => a.id)).toContain('act-isolate-device');

    const physicalEmergency = classifyCrossBorderIncident({
      incidentCategory: INCIDENT_CATEGORIES.EXTORTION_BLACKMAIL_COERCION,
      hasPhysicalThreat: true,
      hasMoneyMoved: false,
    });
    expect(physicalEmergency.urgencyLevel).toBe(URGENCY_LEVELS.PHYSICAL_SAFETY_EMERGENCY);
    expect(physicalEmergency.urgentSafetyActions.map((a) => a.id)).toContain('act-112-safety');
  });

  it('enforces strict 3-layer channel separation and country-aware routing with unknown, unsupported & conflicting jurisdictions', () => {
    const usAligned = routeCrossBorderScamGuidance({
      incidentCategory: INCIDENT_CATEGORIES.FINANCIAL_PAYMENT_FRAUD,
      claimedOriginCountry: 'US',
      paymentDestinationCountry: 'US',
      hasMoneyMoved: true,
    });
    expect(usAligned.jurisdictionConflictStatus).toBe(
      JURISDICTION_CONFLICT_STATUS.DUAL_NEXUS_ALIGNED
    );
    expect(usAligned.workflowState).toBe(WORKFLOW_STATES.URGENT_FINANCIAL_OR_SAFETY);
    expect(
      usAligned.layers.indianGovernmentChannels.every(
        (c) => c.layer === CHANNEL_LAYERS.INDIAN_GOVERNMENT
      )
    ).toBe(true);
    expect(
      usAligned.layers.destinationCountryAuthorities.every(
        (c) => c.layer === CHANNEL_LAYERS.DESTINATION_COUNTRY_AUTHORITY
      )
    ).toBe(true);
    expect(
      usAligned.layers.privateProviderProcesses.every(
        (c) => c.layer === CHANNEL_LAYERS.PRIVATE_PROVIDER
      )
    ).toBe(true);
    expect(usAligned.layers.destinationCountryAuthorities.map((c) => c.id)).toContain('auth-us-ic3');

    // Split cross-border nexus: UK caller vs UAE payment destination
    const splitConflict = routeCrossBorderScamGuidance({
      incidentCategory: INCIDENT_CATEGORIES.DIGITAL_ARREST_IMPERSONATION,
      claimedOriginCountry: 'GB',
      paymentDestinationCountry: 'AE',
      hasMoneyMoved: true,
    });
    expect(splitConflict.jurisdictionConflictStatus).toBe(
      JURISDICTION_CONFLICT_STATUS.CONFLICTING_JURISDICTION
    );
    expect(splitConflict.workflowState).toBe(WORKFLOW_STATES.CONFLICTING_JURISDICTION);
    expect(splitConflict.jurisdictionExplanation.splitNexusActive).toBe(true);
    expect(splitConflict.layers.destinationCountryAuthorities.map((c) => c.id)).toEqual(
      expect.arrayContaining(['auth-gb-reportfraud', 'auth-ae-ecrime'])
    );

    // Unknown spoofed origin
    const unknownRoute = routeCrossBorderScamGuidance({
      incidentCategory: INCIDENT_CATEGORIES.DIGITAL_ARREST_IMPERSONATION,
      claimedOriginCountry: 'UNKNOWN',
      paymentDestinationCountry: 'UNKNOWN',
    });
    expect(unknownRoute.jurisdictionConflictStatus).toBe(
      JURISDICTION_CONFLICT_STATUS.UNKNOWN_ORIGIN
    );
    expect(unknownRoute.workflowState).toBe(WORKFLOW_STATES.UNKNOWN_ORIGIN);
    expect(unknownRoute.layers.destinationCountryAuthorities).toHaveLength(0);
    expect(unknownRoute.layers.indianGovernmentChannels.map((c) => c.id)).toContain(
      'auth-in-1930-i4c'
    );

    // Unsupported country (XX) - never fabricates destination portal
    const unsupported = routeCrossBorderScamGuidance({
      incidentCategory: INCIDENT_CATEGORIES.FINANCIAL_PAYMENT_FRAUD,
      claimedOriginCountry: 'XX',
      paymentDestinationCountry: 'XX',
    });
    expect(unsupported.jurisdictionConflictStatus).toBe(
      JURISDICTION_CONFLICT_STATUS.UNSUPPORTED_DESTINATION
    );
    expect(unsupported.workflowState).toBe(WORKFLOW_STATES.UNSUPPORTED_COUNTRY);
    expect(unsupported.layers.destinationCountryAuthorities).toHaveLength(0);
  });

  it('evaluates source freshness, detects conflicts, and withholds unverified procedural claims on stale/conflicting fixtures', () => {
    const freshIn = evaluateSourceFreshness(SOURCE_REGISTRY['src-in-i4c-portal'], DEFAULT_REFERENCE_DATE);
    expect(freshIn.freshnessStatus).toBe(FRESHNESS_STATUS.FRESH);
    expect(freshIn.suppressed).toBe(false);

    const staleCa = evaluateSourceFreshness(SOURCE_REGISTRY['src-ca-cafc-stale'], DEFAULT_REFERENCE_DATE);
    expect(staleCa.freshnessStatus).toBe(FRESHNESS_STATUS.EXPIRED);
    expect(staleCa.isStale).toBe(true);
    expect(staleCa.isBrokenLink).toBe(true);
    expect(staleCa.suppressed).toBe(true);

    const conflicts = detectSourceConflicts(SOURCE_REGISTRY);
    expect(conflicts.length).toBeGreaterThanOrEqual(1);
    expect(conflicts[0].pairKey).toContain('src-au-reportcyber');

    const auRoute = routeCrossBorderScamGuidance({
      claimedOriginCountry: 'AU',
      paymentDestinationCountry: 'AU',
    });
    expect(auRoute.workflowState).toBe(WORKFLOW_STATES.CONFLICTING_SOURCES);
    const auCard = auRoute.layers.destinationCountryAuthorities.find(
      (c) => c.id === 'auth-au-reportcyber'
    );
    expect(auCard.proceduralDetailsWithheld).toBe(true);
    expect(auCard.canonicalUrl).toBe('https://www.cyber.gov.au/report');

    const caRoute = routeCrossBorderScamGuidance({
      claimedOriginCountry: 'CA',
      paymentDestinationCountry: 'CA',
    });
    expect(caRoute.workflowState).toBe(WORKFLOW_STATES.STALE_CONTENT);
  });

  it('handles offline, empty search, and safe error workflow states', () => {
    const offline = routeCrossBorderScamGuidance({
      claimedOriginCountry: 'SG',
      paymentDestinationCountry: 'SG',
      isOnline: false,
    });
    expect(offline.workflowState).toBe(WORKFLOW_STATES.OFFLINE_CACHED);

    const emptySearch = routeCrossBorderScamGuidance({
      claimedOriginCountry: 'US',
      paymentDestinationCountry: 'US',
      searchQuery: 'zzzz-no-such-channel-xyz',
    });
    expect(emptySearch.workflowState).toBe(WORKFLOW_STATES.EMPTY);

    const errResult = safeRouteCrossBorderScamGuidance({
      store: {
        getSourcesMap: () => {
          throw new Error('simulated failure');
        },
      },
    });
    expect(errResult.workflowState).toBe(WORKFLOW_STATES.ERROR);
    expect(errResult.statusBanners[0].message).toContain('1930');
  });

  it('blocks OTPs, passwords, PINs, CVVs, full card numbers, remote-access codes, and PII locally while allowing safe notes', () => {
    const safeCheck = validateNoProhibitedSecretsOrPII({
      prepNotes: 'Called bank branch at 10:15 AM; masked UTR ending 4412; caller requested remote access.',
    });
    expect(safeCheck.safe).toBe(true);

    const unsafeSamples = [
      { label: 'otp', data: { prepNotes: 'My OTP is 492817' } },
      { label: 'pin', data: { prepNotes: 'UPI PIN: 2468' } },
      { label: 'cvv', data: { prepNotes: 'CVV is 841' } },
      { label: 'card', data: { prepNotes: 'Card 4532 1234 5678 9012 charged' } },
      { label: 'password', data: { prepNotes: 'password is Hunter2!' } },
      { label: 'anydesk', data: { prepNotes: 'Shared AnyDesk 482 910 331 code' } },
      { label: 'teamviewer', data: { prepNotes: 'TeamViewer ID 991234567' } },
      { label: 'aadhaar', data: { prepNotes: 'Aadhaar 4455 6677 8899' } },
      { label: 'pan', data: { prepNotes: 'PAN ABCDE1234F' } },
      { label: 'phone', data: { prepNotes: 'Call 9876543210' } },
      { label: 'email', data: { prepNotes: 'victim@example.com' } },
      { label: 'ifsc', data: { prepNotes: 'IFSC SBIN0001234' } },
      { label: 'prohibitedKey', data: { cvv: '123' } },
      { label: 'base64Scan', data: { scan: 'data:image/png;base64,' + 'A'.repeat(40) } },
    ];

    for (const sample of unsafeSamples) {
      const result = validateNoProhibitedSecretsOrPII(sample.data);
      expect(result.safe, sample.label).toBe(false);
      expect(result.violations.length, sample.label).toBeGreaterThan(0);
    }
  });

  it('builds and sorts chronology entries safely and strips sensitive data from public URLs and analytics', () => {
    const e2 = createChronologyEntry({
      id: 'chr-2',
      timestamp: '2026-12-20T11:30:00Z',
      layer: CHANNEL_LAYERS.INDIAN_GOVERNMENT,
      channelOrActor: 'Helpline 1930',
      summary: 'Reported transfer and received acknowledgement reference.',
    });
    const e1 = createChronologyEntry({
      id: 'chr-1',
      timestamp: '2026-12-20T10:00:00Z',
      layer: CHANNEL_LAYERS.PRIVATE_PROVIDER,
      channelOrActor: 'Issuing Bank',
      summary: 'Requested card block and logged bank fraud ticket.',
    });

    const sorted = sortChronologyEntries([e2, e1]);
    expect(sorted.map((x) => x.id)).toEqual(['chr-1', 'chr-2']);

    expect(() =>
      createChronologyEntry({
        timestamp: '2026-12-20',
        layer: CHANNEL_LAYERS.PRIVATE_PROVIDER,
        channelOrActor: 'Bank',
        summary: 'Shared OTP 123456 with caller',
      })
    ).toThrow(/Blocked chronology entry/);

    const sanitizedParams = sanitizePublicUrlParams({
      cat: INCIDENT_CATEGORIES.FINANCIAL_PAYMENT_FRAUD,
      origin: 'US',
      payCountry: 'AE',
      prepNotes: 'secret private note',
      otp: '999999',
      email: 'user@example.com',
    });
    expect(sanitizedParams).toEqual({
      cat: INCIDENT_CATEGORIES.FINANCIAL_PAYMENT_FRAUD,
      origin: 'US',
      payCountry: 'AE',
    });

    const query = buildPublicShareQueryString({
      cat: INCIDENT_CATEGORIES.FINANCIAL_PAYMENT_FRAUD,
      origin: 'US',
      prepNotes: 'never-in-url',
    });
    expect(query).not.toContain('never-in-url');
    expect(query).toContain('origin=US');

    const analytics = buildSafeAnalyticsEvent({
      action: 'export_md',
      incidentCategory: INCIDENT_CATEGORIES.FINANCIAL_PAYMENT_FRAUD,
      chronologyCount: 2,
    });
    expect(analytics.containsPII).toBe(false);
    expect(analytics.containsSensitiveEvidence).toBe(false);
  });

  it('evaluates consent expiry, share grant TTL/revocation, and role-gated human review queue updates', () => {
    const activeConsent = {
      ...createDefaultConsentModel('c1'),
      storageConsentGranted: true,
      grantedAt: '2026-12-01T00:00:00.000Z',
      expiresAt: '2026-12-08T00:00:00.000Z',
      status: CONSENT_STATUS.ACTIVE,
    };
    expect(evaluateConsentStatus(activeConsent, '2026-12-07T23:59:00.000Z').isActive).toBe(true);
    expect(evaluateConsentStatus(activeConsent, '2026-12-08T00:00:00.000Z').status).toBe(
      CONSENT_STATUS.EXPIRED
    );

    const grant = createShareGrant({
      scope: SHARE_SCOPES.CHRONOLOGY_SUMMARY_ONLY,
      ttlHours: 6,
      now: '2026-12-20T00:00:00.000Z',
      grantId: 'shr-1',
    });
    expect(evaluateShareGrantAccess(grant, '2026-12-20T05:59:00.000Z').status).toBe(
      SHARE_GRANT_STATUS.ACTIVE
    );
    expect(evaluateShareGrantAccess(grant, '2026-12-20T06:00:00.000Z').status).toBe(
      SHARE_GRANT_STATUS.EXPIRED
    );

    const store = new CrossBorderScamSourceReviewStore();
    expect(() =>
      store.reviewQueueDecision({
        reviewId: 'rev-ca-stale-2026',
        decision: REVIEW_QUEUE_STATUS.APPROVED,
        reviewerRole: 'citizen',
        rationale: 'Attempt unauthorized approval',
      })
    ).toThrow(/Unauthorized reviewer role/);

    const dup = store.submitSourceIssueReport({
      sourceId: 'src-ca-cafc-stale',
      type: REVIEW_QUEUE_TYPES.STALE_SOURCE,
      summary: 'Duplicate check',
    });
    expect(dup.duplicate).toBe(true);

    const approved = store.reviewQueueDecision({
      reviewId: 'rev-ca-stale-2026',
      decision: REVIEW_QUEUE_STATUS.APPROVED,
      reviewerRole: 'cyber_reviewer',
      rationale: 'Re-verified Canadian Anti-Fraud Centre portal and intake URL on 2026-12-20.',
      reviewedAt: '2026-12-20',
    });
    expect(approved.source.linkHealth).toBe(LINK_HEALTH_STATUS.LIVE);
    expect(approved.source.versionHistory.length).toBeGreaterThanOrEqual(2);

    const freshCa = evaluateSourceFreshness(store.getSource('src-ca-cafc-stale'), '2026-12-20');
    expect(freshCa.suppressed).toBe(false);

    const summary = buildPrintableSummary({
      routedResult: routeCrossBorderScamGuidance({ store }),
      checklistProgress: { 'ev-utr-masked': true },
      chronologyEntries: [],
      prepNotes: 'Safe note',
    });
    expect(summary.generatedNotice).toContain('NOT a submitted complaint');
  });
});
