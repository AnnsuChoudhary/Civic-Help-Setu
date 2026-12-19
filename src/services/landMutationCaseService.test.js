import { describe, it, expect } from 'vitest';
import {
  EFFECTIVE_LIFECYCLE_STATUS,
  LINK_HEALTH_STATUS,
  REVIEW_QUEUE_STATUS,
  REVIEW_QUEUE_TYPE,
  RULE_FIXTURES,
  RULE_SCOPE_TIER,
  VERIFICATION_STATUS,
} from '../data/landMutationCaseData';
import {
  LandMutationCaseStore,
  buildLayeredCasePlan,
  buildPrintableCaseSummary,
  classifyLandCase,
  evaluateRuleAuthoritativeStatus,
  exportCaseSummaryJson,
  exportCaseSummaryMarkdown,
  projectSafeRuleView,
  safeHttpUrl,
  validateNoCredentialsOrSensitivePII,
} from './landMutationCaseService';

describe('landMutationCaseService (#3808)', () => {
  it('distinguishes uncontested mutation, contested mutation, map correction, and title dispute', () => {
    const undisputed = classifyLandCase({ pathwayHint: 'SALE_TRANSFER' });
    expect(undisputed.classificationId).toBe('UNDISPUTED_MUTATION');
    expect(undisputed.isRevenueMutationAppropriate).toBe(true);

    const contested = classifyLandCase({
      hasObjectionOrRivalClaim: true,
      pathwayHint: 'INHERITANCE_SUCCESSION',
    });
    expect(contested.classificationId).toBe('CONTESTED_MUTATION');

    const mapFix = classifyLandCase({ hasBoundaryOrAreaMismatch: true });
    expect(mapFix.classificationId).toBe('MAP_CORRECTION');
    expect(mapFix.recommendedPathway).toBe('MAP_BOUNDARY_CORRECTION');

    const titleDispute = classifyLandCase({
      hasOwnershipOrDeedDispute: true,
      hasBoundaryOrAreaMismatch: true,
    });
    expect(titleDispute.classificationId).toBe('TITLE_DISPUTE');
    expect(titleDispute.isRevenueMutationAppropriate).toBe(false);
  });

  it('separates central rules, state rules, and local procedures with dated official sources', () => {
    const plan = buildLayeredCasePlan({
      state: 'Uttar Pradesh',
      district: 'Lucknow',
      pathway: 'SALE_TRANSFER',
      referenceDate: '2026-12-19',
    });

    expect(plan.layeredRules.centralRules.length).toBeGreaterThan(0);
    expect(plan.layeredRules.centralRules.every((r) => r.scopeTier === RULE_SCOPE_TIER.CENTRAL)).toBe(true);
    expect(plan.layeredRules.stateRules.every((r) => r.scopeTier === RULE_SCOPE_TIER.STATE && r.geography.state === 'Uttar Pradesh')).toBe(true);
    expect(plan.layeredRules.localProcedures.every((r) => r.scopeTier === RULE_SCOPE_TIER.LOCAL && r.geography.district === 'Lucknow')).toBe(true);

    expect(plan.officeRouting.routingStatus).toBe('VERIFIED_FROM_SOURCE');
    expect(plan.officeRouting.appealWindowDays).toBe(30);
    expect(plan.noticeHearingAppealTimeline.proclamationNoticeDays).toBe(35);
    expect(plan.guardrails.informationalOnlyNotice).toContain('does NOT submit applications');
    expect(plan.guardrails.informationalOnlyNotice).toContain('does NOT provide legal advice');
  });

  it('handles state variations across Uttar Pradesh, Maharashtra, Bihar, Tamil Nadu, and West Bengal', () => {
    const mh = buildLayeredCasePlan({ state: 'Maharashtra', pathway: 'SALE_TRANSFER' });
    expect(mh.noticeHearingAppealTimeline.proclamationNoticeDays).toBe(15);
    expect(mh.officeRouting.appealWindowDays).toBe(60);

    const br = buildLayeredCasePlan({ state: 'Bihar', pathway: 'INHERITANCE_SUCCESSION' });
    expect(br.noticeHearingAppealTimeline.proclamationNoticeDays).toBe(14);
    expect(br.officeRouting.firstAppellateForum).toContain('DCLR');

    const tn = buildLayeredCasePlan({ state: 'Tamil Nadu', pathway: 'SALE_TRANSFER' });
    expect(tn.officeRouting.firstAppellateForum).toContain('RDO');
    expect(tn.warnings.changedRuleAlerts.some((r) => r.id === 'state-tn-patta-legacy-1984')).toBe(true);

    // West Bengal fixture is intentionally INCOMPLETE: must suppress fee/deadline inference
    const wb = buildLayeredCasePlan({ state: 'West Bengal', pathway: 'SALE_TRANSFER' });
    expect(wb.warnings.humanVerificationRequired).toBe(true);
    expect(wb.noticeHearingAppealTimeline.proclamationNoticeDays).toBeNull();
    expect(wb.noticeHearingAppealTimeline.feeGuidance).toContain('UNAVAILABLE');
  });

  it('blocks deadlines, fees, and appeal windows when data is missing for an unmapped state', () => {
    const plan = buildLayeredCasePlan({
      state: 'Assam',
      district: 'Kamrup',
      pathway: 'INHERITANCE_SUCCESSION',
    });

    expect(plan.layeredRules.stateRules).toHaveLength(0);
    expect(plan.officeRouting.routingStatus).toBe('HUMAN_VERIFICATION_REQUIRED');
    expect(plan.officeRouting.appealWindowDays).toBeNull();
    expect(plan.noticeHearingAppealTimeline.proclamationNoticeDays).toBeNull();
    expect(plan.noticeHearingAppealTimeline.feeGuidance).toContain('UNAVAILABLE');
    expect(plan.warnings.humanVerificationRequired).toBe(true);
    expect(plan.warnings.missingDataFlags.some((f) => f.code === 'MISSING_STATE_RULE')).toBe(true);
  });

  it('detects stale verification, stale/broken links, changed/superseded rules, and conflicting rules', () => {
    // Stale verification & broken link in Varanasi
    const upVns = buildLayeredCasePlan({
      state: 'Uttar Pradesh',
      district: 'Varanasi',
      pathway: 'SALE_TRANSFER',
      referenceDate: '2026-12-19',
    });
    expect(upVns.warnings.staleLinkAlerts.some((r) => r.id === 'local-up-varanasi-stale-link')).toBe(true);
    const vnsRule = upVns.layeredRules.localProcedures.find((r) => r.id === 'local-up-varanasi-stale-link');
    expect(vnsRule.evaluation.canExposeMetrics).toBe(false);
    expect(vnsRule.displayedTimelineDays).toBeNull();
    expect(vnsRule.displayedFeeInfo).toContain('UNAVAILABLE');

    // Changed / superseded central rule
    const mapPlan = buildLayeredCasePlan({
      state: 'Uttar Pradesh',
      pathway: 'MAP_BOUNDARY_CORRECTION',
      includeSuperseded: true,
    });
    const legacy = mapPlan.layeredRules.centralRules.find((r) => r.id === 'central-dilrmp-legacy-guideline');
    expect(legacy.evaluation.sourceExpiryWarning).toBe('CHANGED_RULE');
    expect(legacy.evaluation.supersededByRule?.id).toBe('central-dilrmp-bhunaksha');

    // Conflicting rules in Nagpur
    const ngpPlan = buildLayeredCasePlan({
      state: 'Maharashtra',
      district: 'Nagpur',
      pathway: 'MAP_BOUNDARY_CORRECTION',
    });
    expect(ngpPlan.warnings.conflicts).toHaveLength(2);
    expect(ngpPlan.warnings.conflicts.every((r) => !r.evaluation.canExposeMetrics)).toBe(true);
    expect(ngpPlan.warnings.conflicts.every((r) => r.displayedTimelineDays === null)).toBe(true);
  });

  it('never exposes metrics on rules without a valid safe http(s) URL or effective/verified dates', () => {
    expect(safeHttpUrl('javascript:alert(1)')).toBeNull();
    expect(safeHttpUrl('https://user:pass@example.gov.in/rule')).toBeNull();
    expect(safeHttpUrl('https://vaad.up.nic.in/')).toBe('https://vaad.up.nic.in/');

    const undatedRule = {
      ...RULE_FIXTURES.find((r) => r.id === 'state-up-mutation-rc2006'),
      id: 'test-undated',
      effectivePeriod: { effectiveDate: null, lastVerifiedAt: null },
    };
    const projected = projectSafeRuleView(undatedRule);
    expect(projected.evaluation.canExposeMetrics).toBe(false);
    expect(projected.displayedTimelineDays).toBeNull();
    expect(projected.displayedAppealWindowDays).toBeNull();
    expect(projected.displayedFeeInfo).toContain('UNAVAILABLE');

    const expiringSoonRule = {
      ...RULE_FIXTURES.find((r) => r.id === 'state-up-mutation-rc2006'),
      id: 'test-expiring-soon',
      effectivePeriod: {
        effectiveDate: '2020-01-01',
        lastVerifiedAt: '2026-10-01',
        expiresAt: '2027-01-01',
      },
      officialSource: {
        title: 'UP Test',
        citation: 'Test',
        publisher: 'UP',
        url: 'https://vaad.up.nic.in/',
        linkHealth: LINK_HEALTH_STATUS.ACTIVE,
      },
      verificationStatus: VERIFICATION_STATUS.VERIFIED,
      lifecycleStatus: EFFECTIVE_LIFECYCLE_STATUS.CURRENT,
    };
    const soonEval = evaluateRuleAuthoritativeStatus(expiringSoonRule, { referenceDate: '2026-12-19' });
    expect(soonEval.sourceExpiryWarning).toBe('EXPIRING_SOON');
    expect(soonEval.humanVerificationRequired).toBe(true);
  });

  it('rejects OTPs, passwords, Aadhaar, PAN, phones, emails, and bearer tokens across tracker and review inputs', () => {
    expect(validateNoCredentialsOrSensitivePII({ note: 'OTP: 482910' }).safe).toBe(false);
    expect(validateNoCredentialsOrSensitivePII({ note: 'password=mysecret' }).safe).toBe(false);
    expect(validateNoCredentialsOrSensitivePII({ note: 'Aadhaar 4567 8912 3456' }).safe).toBe(false);
    expect(validateNoCredentialsOrSensitivePII({ note: 'PAN ABCDE1234F' }).safe).toBe(false);
    expect(validateNoCredentialsOrSensitivePII({ note: 'Call +91 9876543210' }).safe).toBe(false);
    expect(validateNoCredentialsOrSensitivePII({ note: 'user@example.com' }).safe).toBe(false);

    const store = new LandMutationCaseStore();
    expect(() => store.addPrivateNote('My portal password: secret123')).toThrow(/Sensitive data/);
    expect(() =>
      store.addApplicationRef({
        refNumber: 'RCCMS-123',
        officeOrPortal: 'Tehsil',
        status: 'OTP 123456',
      })
    ).toThrow(/Sensitive data/);
    expect(() =>
      store.addMilestone({
        type: 'NOTICE_RECEIVED',
        title: 'Notice',
        summary: 'Aadhaar 1234 5678 9012',
      })
    ).toThrow(/Sensitive data/);
    expect(() =>
      store.submitReviewItem({
        type: REVIEW_QUEUE_TYPE.CORRECTION,
        summary: 'Contact clerk@nic.in',
      })
    ).toThrow(/Sensitive data/);
  });

  it('builds printable summaries, markdown/JSON exports, and enforces role-gated review resolution', () => {
    const store = new LandMutationCaseStore();
    store.toggleChecklistItem('sale-1', true);
    store.addApplicationRef({
      refNumber: 'RCCMS-2026-88',
      officeOrPortal: 'Tehsildar Lucknow Sadar',
      filedDate: '2026-12-01',
    });
    store.addMilestone({
      type: 'NOTICE_RECEIVED',
      title: '35-Day Istihar Notice Issued',
      date: '2026-12-05',
      dueDate: '2027-01-09',
      summary: 'Posted on village notice board',
    });
    store.addPrivateNote('Keep certified copy receipt in folder A');

    const plan = buildLayeredCasePlan({
      state: 'Uttar Pradesh',
      district: 'Lucknow',
      pathway: 'SALE_TRANSFER',
    });
    const summaryWithoutNotes = buildPrintableCaseSummary({
      casePlan: plan,
      trackerState: store.exportWorkspaceState(),
      includePrivateNotes: false,
    });
    expect(summaryWithoutNotes.privateNotes).toHaveLength(0);

    const summaryWithNotes = buildPrintableCaseSummary({
      casePlan: plan,
      trackerState: store.exportWorkspaceState(),
      includePrivateNotes: true,
    });
    expect(summaryWithNotes.privateNotes).toHaveLength(1);
    const md = exportCaseSummaryMarkdown(summaryWithNotes);
    expect(md).toContain('Informational Guidance Only');
    expect(md).toContain('RCCMS-2026-88');
    expect(md).toContain('Keep certified copy receipt in folder A');
    expect(JSON.parse(exportCaseSummaryJson(summaryWithNotes)).jurisdiction.state).toBe('Uttar Pradesh');

    // Duplicate detection & role-gated resolution
    const dup = store.submitReviewItem({
      type: REVIEW_QUEUE_TYPE.BROKEN_LINK,
      targetRuleId: 'local-up-varanasi-stale-link',
      state: 'Uttar Pradesh',
      summary: 'Varanasi legacy mutation camp URL returned 404 and last-verified date exceeded 90 days.',
    });
    expect(dup.created).toBe(false);

    expect(() =>
      store.resolveReviewItem({
        itemId: 'rev-3808-2',
        decision: REVIEW_QUEUE_STATUS.RESOLVED_ACCEPTED,
        rationale: 'Verified',
        actorRole: 'citizen',
      })
    ).toThrow(/not authorized/);

    const resolved = store.resolveReviewItem({
      itemId: 'rev-3808-2',
      decision: REVIEW_QUEUE_STATUS.RESOLVED_ACCEPTED,
      rationale: 'Updated verified circular date',
      actorRole: 'reviewer',
      markTargetVerified: true,
      verifiedDate: '2026-12-19',
    });
    expect(resolved.status).toBe(REVIEW_QUEUE_STATUS.RESOLVED_ACCEPTED);
    expect(resolved.auditHistory).toHaveLength(2);
    const updatedVns = store.rules.find((r) => r.id === 'local-up-varanasi-stale-link');
    expect(updatedVns.verificationStatus).toBe(VERIFICATION_STATUS.VERIFIED);
    expect(updatedVns.officialSource.linkHealth).toBe(LINK_HEALTH_STATUS.ACTIVE);
  });
});
