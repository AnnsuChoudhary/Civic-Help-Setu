import { describe, expect, it } from 'vitest';
import {
  ISSUE_3273_METADATA,
  MAX_LOCKER_NOMINEES_SUCCESSIVE,
  LOCKER_CLAIM_TAT_CALENDAR_DAYS,
  LOCKER_DELAY_COMPENSATION_PER_DAY_INR,
  LOCKER_BANK_LIABILITY_RENT_MULTIPLIER,
  MANDATORY_INDEPENDENT_WITNESSES,
  RBI_OMBUDSMAN_WAIT_DAYS,
  TITLE_DISPUTE_DISCLAIMER,
  NON_INSURANCE_AND_LIABILITY_NOTICE,
  LOCKER_HOLDING_MODES,
  SURVIVORSHIP_CLAUSE_TYPES,
  SCENARIO_TYPES,
  CHECKLIST_STAGES,
  RULE_VERSIONS,
  OFFICIAL_LOCKER_SOURCES,
  CONTENTS_VS_OWNERSHIP_PRINCIPLES,
  NOMINATION_SURVIVORSHIP_LIMITS,
  SURVIVORSHIP_CLAUSE_MATRIX,
  INVENTORY_AND_SAFE_ACCESS_STEPS,
  OFFICIAL_COMPLAINT_ROUTE,
  containsSensitivePII,
  redactSensitiveText,
  assertNoProhibitedPiiKeys,
  evaluateSourceFreshness,
  calculateLockerLiabilityAndDelayBounds,
  evaluateLockerAccessScenario,
  getEscalationContactsForScenario,
  getBankVisitChecklist,
  createLocalLockerChecklist,
  readSavedLockerChecklist,
  clearSavedLockerChecklist,
  buildPrintableLockerVisitChecklistHtml,
  getBankLockerAccessExplainerOverview,
} from './issue3273BankLockerAccessRightsService.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  };
}

describe('issue3273BankLockerAccessRightsService', () => {
  it('enforces metadata guardrails: nomination does not resolve title disputes and DICGC excludes lockers', () => {
    expect(ISSUE_3273_METADATA.issueNumber).toBe(3273);
    expect(ISSUE_3273_METADATA.nominationResolvesTitleDisputes).toBe(false);
    expect(ISSUE_3273_METADATA.dicgcInsuresLockerContents).toBe(false);
    expect(ISSUE_3273_METADATA.collectsSensitivePII).toBe(false);
    expect(ISSUE_3273_METADATA.localOnlyStorage).toBe(true);
    expect(ISSUE_3273_METADATA.remoteUploadEnabled).toBe(false);

    expect(MAX_LOCKER_NOMINEES_SUCCESSIVE).toBe(4);
    expect(LOCKER_CLAIM_TAT_CALENDAR_DAYS).toBe(15);
    expect(LOCKER_DELAY_COMPENSATION_PER_DAY_INR).toBe(5000);
    expect(LOCKER_BANK_LIABILITY_RENT_MULTIPLIER).toBe(100);
    expect(MANDATORY_INDEPENDENT_WITNESSES).toBe(2);
    expect(RBI_OMBUDSMAN_WAIT_DAYS).toBe(30);

    expect(TITLE_DISPUTE_DISCLAIMER).toMatch(/neither.*resolves title disputes/i);
    expect(NON_INSURANCE_AND_LIABILITY_NOTICE).toMatch(/NOT covered by DICGC/i);
  });

  it('cites effective-dated RBI directions and statutory rules with freshness checks', () => {
    expect(RULE_VERSIONS.BANKING_REGULATION_ACT_NOMINATION_1985.effectiveDate).toBe('1985-03-29');
    expect(RULE_VERSIONS.RBI_LOCKER_REVISED_INSTRUCTIONS_2021.effectiveDate).toBe('2022-01-01');
    expect(RULE_VERSIONS.RBI_LOCKER_REVISED_INSTRUCTIONS_2021.circularRef).toContain('RBI/2021-22/86');
    expect(RULE_VERSIONS.RBI_INTEGRATED_OMBUDSMAN_2021.effectiveDate).toBe('2021-11-12');
    expect(RULE_VERSIONS.RBI_LOCKER_AGREEMENT_EXTENSION_2023.complianceDeadline).toBe('2023-12-31');
    expect(RULE_VERSIONS.RBI_DECEASED_CLAIMS_DIRECTIONS_2025.issuedDate).toBe('2025-09-26');
    expect(RULE_VERSIONS.RBI_DECEASED_CLAIMS_DIRECTIONS_2025.complianceDeadline).toBe('2026-03-31');
    expect(RULE_VERSIONS.RBI_DECEASED_CLAIMS_DIRECTIONS_2025.circularRef).toContain('RBI/2025-26/82');
    expect(RULE_VERSIONS.BANKING_LAWS_AMENDMENT_NOMINATION_2025.effectiveDate).toBe('2025-11-01');

    expect(OFFICIAL_LOCKER_SOURCES.length).toBeGreaterThanOrEqual(4);
    for (const source of OFFICIAL_LOCKER_SOURCES) {
      expect(source.officialUrl).toMatch(/^https:\/\//);
      expect(source.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }

    const fresh = evaluateSourceFreshness('2026-12-16', new Date('2026-12-20'));
    expect(fresh.valid).toBe(true);
    expect(fresh.stale).toBe(false);

    const stale = evaluateSourceFreshness('2026-01-01', new Date('2026-12-16'));
    expect(stale.valid).toBe(true);
    expect(stale.stale).toBe(true);

    const invalid = evaluateSourceFreshness('invalid-date');
    expect(invalid.valid).toBe(false);
    expect(invalid.stale).toBe(true);
  });

  it('distinguishes locker contents custody from beneficial ownership and explains nomination/survivorship limits', () => {
    expect(CONTENTS_VS_OWNERSHIP_PRINCIPLES.length).toBe(4);
    const dischargePrinciple = CONTENTS_VS_OWNERSHIP_PRINCIPLES.find((p) => p.id === 'discharge-vs-beneficial-title');
    expect(dischargePrinciple.plainLanguageRule).toMatch(/does NOT make the nominee the absolute legal owner/i);
    expect(dischargePrinciple.implication).toMatch(/trustee/i);

    const disputePrinciple = CONTENTS_VS_OWNERSHIP_PRINCIPLES.find(
      (p) => p.id === 'nomination-does-not-settle-disputes'
    );
    expect(disputePrinciple.plainLanguageRule).toMatch(/do NOT adjudicate or resolve rival ownership claims/i);

    expect(NOMINATION_SURVIVORSHIP_LIMITS.length).toBe(6);
    const successiveLimit = NOMINATION_SURVIVORSHIP_LIMITS.find((l) => l.id === 'successive-only-limit');
    expect(successiveLimit.plainLanguageLimit).toMatch(/up to 4 nominees strictly on a successive/i);

    expect(SURVIVORSHIP_CLAUSE_MATRIX[SURVIVORSHIP_CLAUSE_TYPES.EITHER_OR_SURVIVOR].survivorshipApplies).toBe(true);
    expect(
      SURVIVORSHIP_CLAUSE_MATRIX[SURVIVORSHIP_CLAUSE_TYPES.JOINTLY_WITHOUT_SURVIVORSHIP].survivorshipApplies
    ).toBe(false);
    expect(
      SURVIVORSHIP_CLAUSE_MATRIX[SURVIVORSHIP_CLAUSE_TYPES.JOINTLY_WITHOUT_SURVIVORSHIP].onOneDeathAccess
    ).toMatch(/CANNOT operate alone/i);
  });

  it('evaluates sole nominee, joint survivorship precedence, jointly without survivorship, and dispute scenarios', () => {
    const soleNominee = evaluateLockerAccessScenario({
      holdingMode: LOCKER_HOLDING_MODES.SOLE_WITH_NOMINEE,
      survivorshipClause: SURVIVORSHIP_CLAUSE_TYPES.NONE_SOLE,
      nomineeCount: 2,
      claimDaysElapsed: 20,
    });
    expect(soleNominee.scenarioType).toBe(SCENARIO_TYPES.DECEASED_CLAIM_WITH_NOMINEE);
    expect(soleNominee.nomineeCanActNow).toBe(true);
    expect(soleNominee.successionCertificateRequired).toBe(false);
    expect(soleNominee.nominationResolvesTitleDisputes).toBe(false);
    expect(soleNominee.inventoryRequirement.independentNonEmployeeWitnesses).toBe(2);
    expect(soleNominee.inventoryRequirement.sealedPacketsProtected).toBe(true);
    expect(soleNominee.liabilityAndDelay.overdueDays).toBe(5);
    expect(soleNominee.liabilityAndDelay.estimatedDelayCompensationInr).toBe(25000);

    const jointSurvivorLive = evaluateLockerAccessScenario({
      holdingMode: LOCKER_HOLDING_MODES.JOINT_WITH_SURVIVORSHIP,
      survivorshipClause: SURVIVORSHIP_CLAUSE_TYPES.EITHER_OR_SURVIVOR,
      nomineeCount: 2,
      allJointHirersDeceased: false,
    });
    expect(jointSurvivorLive.scenarioType).toBe(SCENARIO_TYPES.DECEASED_CLAIM_SURVIVORSHIP);
    expect(jointSurvivorLive.survivorCanActAlone).toBe(true);
    expect(jointSurvivorLive.nomineeCanActNow).toBe(false);
    expect(jointSurvivorLive.plainLanguageSummary).toMatch(/ONLY after all joint hirers have passed away/i);

    const allJointDead = evaluateLockerAccessScenario({
      holdingMode: LOCKER_HOLDING_MODES.JOINT_WITH_SURVIVORSHIP,
      survivorshipClause: SURVIVORSHIP_CLAUSE_TYPES.EITHER_OR_SURVIVOR,
      nomineeCount: 3,
      allJointHirersDeceased: true,
    });
    expect(allJointDead.scenarioType).toBe(SCENARIO_TYPES.DECEASED_CLAIM_WITH_NOMINEE);
    expect(allJointDead.nomineeCanActNow).toBe(true);

    const jointlyNoSurvivorship = evaluateLockerAccessScenario({
      holdingMode: LOCKER_HOLDING_MODES.JOINT_WITHOUT_SURVIVORSHIP,
      survivorshipClause: SURVIVORSHIP_CLAUSE_TYPES.JOINTLY_WITHOUT_SURVIVORSHIP,
      allJointHirersDeceased: false,
    });
    expect(jointlyNoSurvivorship.survivorCanActAlone).toBe(false);
    expect(jointlyNoSurvivorship.inventoryRequirement.sealedPacketsProtected).toBe(false);

    const disputed = evaluateLockerAccessScenario({
      holdingMode: LOCKER_HOLDING_MODES.SOLE_WITH_NOMINEE,
      hasCourtStayOrHeirDispute: true,
    });
    expect(disputed.scenarioType).toBe(SCENARIO_TYPES.TITLE_OR_HEIR_DISPUTE);
    expect(disputed.nomineeCanActNow).toBe(false);
    expect(disputed.successionCertificateRequired).toBe(true);
    expect(disputed.escalationContacts.some((c) => c.id === 'civil-court-succession')).toBe(true);
  });

  it('computes 100x annual rent liability cap and excludes natural calamities', () => {
    const coveredLoss = calculateLockerLiabilityAndDelayBounds({
      annualLockerRentInr: 4500,
      lossCause: 'fire',
      claimDaysElapsed: 25,
      bankCausedDelay: true,
    });
    expect(coveredLoss.bankLiabilityEligible).toBe(true);
    expect(coveredLoss.maxLossCompensationInr).toBe(450000);
    expect(coveredLoss.overdueDays).toBe(10);
    expect(coveredLoss.estimatedDelayCompensationInr).toBe(50000);
    expect(coveredLoss.dicgcCovered).toBe(false);

    const naturalCalamity = calculateLockerLiabilityAndDelayBounds({
      annualLockerRentInr: 4500,
      lossCause: 'earthquake',
    });
    expect(naturalCalamity.bankLiabilityEligible).toBe(false);
    expect(naturalCalamity.maxLossCompensationInr).toBe(0);
  });

  it('covers inventory procedures, bank-visit checklist, and 4-tier official complaint route', () => {
    expect(INVENTORY_AND_SAFE_ACCESS_STEPS.length).toBe(5);
    expect(INVENTORY_AND_SAFE_ACCESS_STEPS[1].action).toMatch(/two independent witnesses/i);
    expect(INVENTORY_AND_SAFE_ACCESS_STEPS[3].action).toMatch(/must NOT be opened/i);

    const allChecklist = getBankVisitChecklist();
    expect(allChecklist.length).toBe(8);
    expect(getBankVisitChecklist(CHECKLIST_STAGES.VAULT_INVENTORY_DAY).length).toBe(2);

    expect(OFFICIAL_COMPLAINT_ROUTE.length).toBe(4);
    expect(OFFICIAL_COMPLAINT_ROUTE[2].officialUrl).toBe('https://cms.rbi.org.in');
    expect(OFFICIAL_COMPLAINT_ROUTE[3].authority).toMatch(/Civil Court/i);

    const delayContacts = getEscalationContactsForScenario(SCENARIO_TYPES.DELAYED_CLAIM_OR_REFUSAL);
    expect(delayContacts.map((c) => c.id)).toEqual(['bank-branch-pno', 'rbi-integrated-ombudsman']);
  });

  it('enforces local-only PII guardrails and builds XSS-safe printable HTML', () => {
    expect(containsSensitivePII('Locker 1234567890')).toBe(true);
    expect(containsSensitivePII('PAN ABCDE1234F')).toBe(true);
    expect(containsSensitivePII('Call 9876543210')).toBe(true);
    expect(containsSensitivePII('Visit branch on Tuesday')).toBe(false);

    expect(redactSensitiveText('Aadhaar 1234 5678 9012 and mail user@example.com')).toBe(
      'Aadhaar [REDACTED-AADHAAR] and mail [REDACTED-EMAIL]'
    );

    expect(() => assertNoProhibitedPiiKeys({ lockerNumber: 'L-42' })).toThrow(/Prohibited PII field/);

    const storage = createMemoryStorage();
    expect(() =>
      createLocalLockerChecklist({ notes: 'Account 123456789012' }, storage)
    ).toThrow(/Keep personal identifiers offline/);

    const saved = createLocalLockerChecklist(
      {
        scenario: SCENARIO_TYPES.DECEASED_CLAIM_WITH_NOMINEE,
        notes: 'Bring two independent witnesses and original death certificate.',
      },
      storage
    );
    expect(saved.localOnly).toBe(true);
    expect(readSavedLockerChecklist(storage)?.scenario).toBe(SCENARIO_TYPES.DECEASED_CLAIM_WITH_NOMINEE);

    const html = buildPrintableLockerVisitChecklistHtml({
      scenario: '<script>alert(1)</script>',
      notes: 'Safe note <img src=x onerror=alert(1)>',
    });
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('[FILL OFFLINE]');

    expect(clearSavedLockerChecklist(storage)).toBe(true);
    expect(readSavedLockerChecklist(storage)).toBeNull();
  });

  it('exposes complete explainer overview with freshness metadata', () => {
    const overview = getBankLockerAccessExplainerOverview({ referenceDate: new Date('2026-12-16') });
    expect(overview.metadata.issueNumber).toBe(3273);
    expect(overview.sourceFreshness.every((s) => s.freshness.valid && !s.freshness.stale)).toBe(true);
    expect(overview.bankVisitChecklist.length).toBe(8);
    expect(overview.officialComplaintRoute.length).toBe(4);
    expect(overview.contentsVsOwnershipPrinciples.length).toBe(4);
    expect(overview.nominationSurvivorshipLimits.length).toBe(6);
  });

  it('throws on unsupported holdingMode, survivorshipClause, or scenario', () => {
    expect(() => evaluateLockerAccessScenario({ holdingMode: 'invalid' })).toThrow(/Unsupported holdingMode/);
    expect(() => evaluateLockerAccessScenario({ survivorshipClause: 'invalid' })).toThrow(
      /Unsupported survivorshipClause/
    );
    expect(() => createLocalLockerChecklist({ scenario: 'invalid' })).toThrow(/Unsupported scenario/);
  });
});
