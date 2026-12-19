import { describe, expect, it } from 'vitest';
import {
  ISSUE_3275_METADATA,
  DICGC_COVERAGE_CAP_INR,
  SECTION_18A_MAX_TIMELINE_DAYS,
  NON_GUARANTEE_DISCLAIMER,
  PRODUCT_LIMITATIONS_NOTICE,
  COOPERATIVE_ENTITY_TYPES,
  SCENARIO_TYPES,
  CAPACITY_TYPES,
  DEPOSIT_PRODUCT_TYPES,
  RULE_VERSIONS,
  OFFICIAL_DICGC_SOURCES,
  DEPOSIT_PRODUCT_COVERAGE_MATRIX,
  ESCALATION_CONTACTS,
  containsSensitivePII,
  redactSensitiveText,
  assertNoProhibitedPiiKeys,
  evaluateSourceFreshness,
  buildInsuredBankVerificationGuide,
  evaluateDicgcCoverage,
  classifyDepositorScenario,
  getEscalationContactsForScenario,
  getOfficialSourceChecklist,
  createLocalDepositorChecklist,
  readSavedDepositorChecklist,
  clearSavedDepositorChecklist,
  buildPrintableDicgcReadinessHtml,
  getDicgcExplainerOverview,
} from './issue3275CooperativeBankDicgcService.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
  };
}

describe('issue3275CooperativeBankDicgcService', () => {
  it('enforces metadata guardrails: no recovery guarantee and no blanket product coverage', () => {
    expect(ISSUE_3275_METADATA.issueNumber).toBe(3275);
    expect(ISSUE_3275_METADATA.guaranteesRecovery).toBe(false);
    expect(ISSUE_3275_METADATA.coversAllDepositProducts).toBe(false);
    expect(ISSUE_3275_METADATA.collectsSensitivePII).toBe(false);
    expect(ISSUE_3275_METADATA.localOnlyStorage).toBe(true);
    expect(ISSUE_3275_METADATA.remoteUploadEnabled).toBe(false);
    expect(DICGC_COVERAGE_CAP_INR).toBe(500000);
    expect(SECTION_18A_MAX_TIMELINE_DAYS).toBe(90);
    expect(NON_GUARANTEE_DISCLAIMER).toMatch(/does not guarantee/i);
    expect(PRODUCT_LIMITATIONS_NOTICE).toMatch(/NOT insured by DICGC/i);
  });

  it('includes current official DICGC/RBI/CRCS sources, rule versions, and freshness checks', () => {
    expect(OFFICIAL_DICGC_SOURCES.length).toBeGreaterThanOrEqual(4);
    for (const src of OFFICIAL_DICGC_SOURCES) {
      expect(src.officialUrl).toMatch(/^https:\/\//);
      expect(src.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    expect(RULE_VERSIONS.DICGC_LIMIT_ENHANCEMENT_2020.effectiveDate).toBe('2020-02-04');
    expect(RULE_VERSIONS.DICGC_AMENDMENT_ACT_2021.effectiveDate).toBe('2021-09-01');
    expect(RULE_VERSIONS.RBI_IOS_2021.effectiveDate).toBe('2021-11-12');

    const fresh = evaluateSourceFreshness('2026-12-16', new Date('2026-12-20'));
    expect(fresh.valid).toBe(true);
    expect(fresh.stale).toBe(false);

    const stale = evaluateSourceFreshness('2026-01-01', new Date('2026-12-16'));
    expect(stale.valid).toBe(true);
    expect(stale.stale).toBe(true);

    const invalid = evaluateSourceFreshness('not-a-date');
    expect(invalid.valid).toBe(false);
    expect(invalid.stale).toBe(true);
  });

  it('guides insured-bank verification and distinguishes cooperative banks from PACS/credit societies', () => {
    const pacsGuide = buildInsuredBankVerificationGuide({
      bankName: 'Sample Village PACS',
      entityType: COOPERATIVE_ENTITY_TYPES.PRIMARY_CREDIT_SOCIETY_PACS,
    });
    expect(pacsGuide.verificationStatus).toBe('NOT_ELIGIBLE_FOR_DICGC');
    expect(pacsGuide.eligibilityProfile.dicgcEligible).toBe(false);

    const aidBankGuide = buildInsuredBankVerificationGuide({
      bankName: 'Sample Urban Co-op Bank',
      entityType: COOPERATIVE_ENTITY_TYPES.URBAN_COOPERATIVE_BANK,
      listedOnDicgc: true,
      underRbiAid: true,
    });
    expect(aidBankGuide.verificationStatus).toBe('INSURED_BANK_UNDER_RBI_AID');
    expect(aidBankGuide.verificationSteps.length).toBe(4);
    expect(aidBankGuide.officialLookupUrls.dicgcInsuredBanks).toBe('https://www.dicgc.org.in');

    const unverifiedGuide = buildInsuredBankVerificationGuide({
      bankName: 'Test Bank 9876543210',
    });
    expect(unverifiedGuide.verificationStatus).toBe('OFFICIAL_VERIFICATION_REQUIRED');
    expect(unverifiedGuide.bankName).toContain('[REDACTED-PHONE]');
  });

  it('evaluates INR 5L cap across same-capacity accounts, separate capacities, loan set-offs, and excluded products', () => {
    const result = evaluateDicgcCoverage({
      isInsuredCooperativeBank: true,
      outstandingLoansInSameCapacityInr: 100000,
      deposits: [
        {
          productType: DEPOSIT_PRODUCT_TYPES.SAVINGS,
          capacity: CAPACITY_TYPES.SOLE_INDIVIDUAL,
          principalInr: 200000,
          accruedInterestInr: 10000,
        },
        {
          productType: DEPOSIT_PRODUCT_TYPES.FIXED_DEPOSIT,
          capacity: CAPACITY_TYPES.SOLE_INDIVIDUAL,
          principalInr: 450000,
          accruedInterestInr: 40000,
        },
        {
          productType: DEPOSIT_PRODUCT_TYPES.FIXED_DEPOSIT,
          capacity: CAPACITY_TYPES.JOINT_DISTINCT_ORDER,
          capacityGroupId: 'joint-spouse-first',
          principalInr: 300000,
          accruedInterestInr: 20000,
        },
        {
          productType: DEPOSIT_PRODUCT_TYPES.COOPERATIVE_SHARE_CAPITAL,
          principalInr: 50000,
        },
        {
          productType: DEPOSIT_PRODUCT_TYPES.SAFE_DEPOSIT_LOCKER,
          principalInr: 100000,
        },
      ],
    });

    // Sole individual: 2,10,000 + 4,90,000 = 7,00,000 gross - 1,00,000 loan set-off = 6,00,000 net -> 5,00,000 insured, 1,00,000 uninsured excess
    const sole = result.capacityEvaluations.find((c) => c.capacity === CAPACITY_TYPES.SOLE_INDIVIDUAL);
    expect(sole.grossEligibleDepositInr).toBe(700000);
    expect(sole.loanSetOffAppliedInr).toBe(100000);
    expect(sole.netEligibleDepositInr).toBe(600000);
    expect(sole.indicativeInsuredCapInr).toBe(500000);
    expect(sole.uninsuredExcessInr).toBe(100000);

    // Joint distinct capacity: 3,20,000 -> 3,20,000 insured, 0 excess
    const joint = result.capacityEvaluations.find((c) => c.capacity === CAPACITY_TYPES.JOINT_DISTINCT_ORDER);
    expect(joint.indicativeInsuredCapInr).toBe(320000);
    expect(joint.uninsuredExcessInr).toBe(0);

    // Excluded items: share capital (50,000) + locker (1,00,000)
    expect(result.excludedItems).toHaveLength(2);
    expect(result.totalExcludedAmountInr).toBe(150000);
    expect(result.totalIndicativeInsuredCapInr).toBe(820000);
    expect(result.totalUninsuredExcessInr).toBe(100000);
    expect(result.nonGuaranteeDisclaimer).toBe(NON_GUARANTEE_DISCLAIMER);
  });

  it('marks all holdings excluded when entity is not a DICGC-insured bank and rejects invalid inputs', () => {
    const uninsured = evaluateDicgcCoverage({
      isInsuredCooperativeBank: false,
      deposits: [
        { productType: DEPOSIT_PRODUCT_TYPES.FIXED_DEPOSIT, principalInr: 250000 },
      ],
    });
    expect(uninsured.totalIndicativeInsuredCapInr).toBe(0);
    expect(uninsured.totalExcludedAmountInr).toBe(250000);
    expect(uninsured.excludedItems).toHaveLength(1);

    const excludedTypes = DEPOSIT_PRODUCT_COVERAGE_MATRIX.filter((p) => !p.insured).map((p) => p.productType);
    expect(excludedTypes).toContain(DEPOSIT_PRODUCT_TYPES.COOPERATIVE_SHARE_CAPITAL);
    expect(excludedTypes).toContain(DEPOSIT_PRODUCT_TYPES.INTER_BANK_DEPOSIT);
    expect(excludedTypes).toContain(DEPOSIT_PRODUCT_TYPES.GOVERNMENT_DEPOSIT);
    expect(excludedTypes).toContain(DEPOSIT_PRODUCT_TYPES.SAFE_DEPOSIT_LOCKER);

    expect(() => evaluateDicgcCoverage({ deposits: 'bad' })).toThrow();
    expect(() =>
      evaluateDicgcCoverage({ deposits: [{ productType: 'crypto_token', principalInr: 100 }] })
    ).toThrow();
    expect(() =>
      evaluateDicgcCoverage({ deposits: [{ productType: DEPOSIT_PRODUCT_TYPES.SAVINGS, principalInr: -50 }] })
    ).toThrow();
  });

  it('distinguishes bank closure/AID/liquidation scenarios from ordinary banking service complaints', () => {
    const aidScenario = classifyDepositorScenario({
      queryText: 'Bank placed under RBI All-Inclusive Directions withdrawal cap, how to file Section 18A willingness form?',
    });
    expect(aidScenario.scenario).toBe(SCENARIO_TYPES.AID_MORATORIUM_INTERIM_CLAIM);
    expect(aidScenario.isBankClosureOrDistressScenario).toBe(true);
    expect(aidScenario.dicgcClaimApplicable).toBe(true);
    expect(aidScenario.claimTimelinePhases).toHaveLength(4);
    expect(aidScenario.escalationContacts.some((c) => c.id === 'dicgc-claims-dept')).toBe(true);

    const liquidationScenario = classifyDepositorScenario({
      licenceCancelledOrLiquidating: true,
    });
    expect(liquidationScenario.scenario).toBe(SCENARIO_TYPES.LIQUIDATION_OR_LICENCE_CANCELLATION);
    expect(liquidationScenario.dicgcClaimApplicable).toBe(true);
    expect(liquidationScenario.escalationContacts.some((c) => c.id === 'rcs-crcs-registrar')).toBe(true);

    const serviceComplaint = classifyDepositorScenario({
      queryText: 'My UPI/ATM debit failed and bank charged wrong minimum balance penalty',
      entityType: COOPERATIVE_ENTITY_TYPES.STATE_COOPERATIVE_BANK,
    });
    expect(serviceComplaint.scenario).toBe(SCENARIO_TYPES.ORDINARY_SERVICE_COMPLAINT);
    expect(serviceComplaint.isBankClosureOrDistressScenario).toBe(false);
    expect(serviceComplaint.dicgcClaimApplicable).toBe(false);
    expect(serviceComplaint.escalationContacts.some((c) => c.id === 'rbi-integrated-ombudsman')).toBe(true);
    expect(serviceComplaint.escalationContacts.some((c) => c.id === 'dicgc-claims-dept')).toBe(false);

    // Non-scheduled UCB with deposits below INR 50 crore should route to CEPD rather than RB-IOS Ombudsman
    const smallUcbContacts = getEscalationContactsForScenario(SCENARIO_TYPES.ORDINARY_SERVICE_COMPLAINT, {
      entityType: COOPERATIVE_ENTITY_TYPES.URBAN_COOPERATIVE_BANK,
      nonScheduledUcbDepositSizeInr: 300000000,
    });
    expect(smallUcbContacts.some((c) => c.id === 'rbi-integrated-ombudsman')).toBe(false);
    expect(smallUcbContacts.some((c) => c.id === 'rbi-regional-cepd')).toBe(true);

    const pacsScenario = classifyDepositorScenario({
      entityType: COOPERATIVE_ENTITY_TYPES.PRIMARY_CREDIT_SOCIETY_PACS,
    });
    expect(pacsScenario.scenario).toBe(SCENARIO_TYPES.UNINSURED_SOCIETY_OR_NBFC);
    expect(pacsScenario.dicgcClaimApplicable).toBe(false);
  });

  it('provides official-source checklist, rejects/redacts PII, and builds XSS-safe printable HTML', () => {
    const verificationItems = getOfficialSourceChecklist('verification');
    expect(verificationItems.length).toBeGreaterThanOrEqual(3);

    expect(containsSensitivePII('Call 9876543210 or IFSC HDFC0001234')).toBe(true);
    expect(containsSensitivePII('Checked DICGC Insured Banks list for UCB')).toBe(false);
    expect(redactSensitiveText('PAN ABCDE1234F email user@example.com')).toBe(
      'PAN [REDACTED-PAN] email [REDACTED-EMAIL]'
    );

    expect(() => assertNoProhibitedPiiKeys({ aadhaar: '123412341234' })).toThrow();

    const memoryStorage = createMemoryStorage();
    expect(() =>
      createLocalDepositorChecklist({ scenario: SCENARIO_TYPES.AID_MORATORIUM_INTERIM_CLAIM, accountNumber: '1234567890' }, memoryStorage)
    ).toThrow();

    expect(() =>
      createLocalDepositorChecklist(
        { scenario: SCENARIO_TYPES.AID_MORATORIUM_INTERIM_CLAIM, notes: 'My mobile is 9876543210' },
        memoryStorage
      )
    ).toThrow();

    const saved = createLocalDepositorChecklist(
      {
        scenario: SCENARIO_TYPES.AID_MORATORIUM_INTERIM_CLAIM,
        notes: 'Checked RBI AID press release <script>alert(1)</script>',
      },
      memoryStorage
    );
    expect(saved.localOnly).toBe(true);

    const loaded = readSavedDepositorChecklist(memoryStorage);
    expect(loaded.scenario).toBe(SCENARIO_TYPES.AID_MORATORIUM_INTERIM_CLAIM);

    const html = buildPrintableDicgcReadinessHtml(loaded);
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('dicgc.complaints@rbi.org.in');
    expect(html).toContain('https://cms.rbi.org.in');

    expect(clearSavedDepositorChecklist(memoryStorage)).toBe(true);
    expect(readSavedDepositorChecklist(memoryStorage)).toBeNull();
  });

  it('returns complete overview payload for Issue #3275', () => {
    const overview = getDicgcExplainerOverview({ referenceDate: new Date('2026-12-20') });
    expect(overview.metadata.issueNumber).toBe(3275);
    expect(overview.statutoryCoverageCapInr).toBe(500000);
    expect(overview.escalationContacts).toEqual(ESCALATION_CONTACTS);
    expect(overview.sourceFreshness.every((s) => s.freshness.valid && !s.freshness.stale)).toBe(true);
  });
});
