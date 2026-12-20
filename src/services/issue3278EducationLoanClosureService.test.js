import { describe, expect, it } from 'vitest';
import {
  ISSUE_3278_METADATA,
  RBI_COLLATERAL_RELEASE_TAT_DAYS,
  RBI_PROPERTY_DOC_DELAY_PENALTY_INR_PER_DAY,
  TOPIC_CATEGORIES,
  SECURITY_TYPES,
  REQUEST_DOCUMENT_TYPES,
  LETTER_TEMPLATE_TYPES,
  OFFICIAL_CLOSURE_REGULATORY_SOURCES,
  OUT_OF_SCOPE_PORTAL_BOUNDARIES,
  CLOSURE_VS_ELIGIBILITY_SUBSIDY_DISTINCTIONS,
  containsSensitivePII,
  redactSensitiveText,
  evaluateSourceFreshness,
  classifyLoanWorkflowTopic,
  createBankSourceLinkSlot,
  buildLenderNeutralClosureChecklist,
  getDocumentRequestGuides,
  buildClosureReminderMilestones,
  generateClosureFollowUpLetter,
  buildEducationLoanClosurePlan,
} from './issue3278EducationLoanClosureService';

describe('issue3278EducationLoanClosureService', () => {
  it('provides a lender-neutral closure checklist tailored by security type and paired with a bank-specific source-link slot', () => {
    const emptySlot = createBankSourceLinkSlot({ bankName: 'Sample Public Sector Bank' });
    expect(emptySlot.slotId).toBe('bank-specific-source-slot');
    expect(emptySlot.isConfigured).toBe(false);
    expect(emptySlot.isValid).toBe(true);
    expect(emptySlot.linkStatus).toBe('awaiting_bank_link');
    expect(emptySlot.sourceUrl).toBeNull();

    const unsecuredChecklist = buildLenderNeutralClosureChecklist({
      securityType: SECURITY_TYPES.UNSECURED,
      completedIds: ['chk-payoff-quote-and-interest', 'chk-no-dues-certificate'],
      bankSourceSlot: emptySlot,
    });
    expect(unsecuredChecklist.lenderNeutral).toBe(true);
    expect(unsecuredChecklist.items.some((i) => i.id === 'chk-original-property-title-deeds')).toBe(false);
    expect(unsecuredChecklist.items.some((i) => i.id === 'chk-guarantor-and-academic-doc-check')).toBe(true);
    expect(unsecuredChecklist.summary.completedCount).toBe(2);
    expect(unsecuredChecklist.summary.allMandatoryComplete).toBe(false);

    const propertyChecklist = buildLenderNeutralClosureChecklist({
      securityType: SECURITY_TYPES.IMMOVABLE_PROPERTY,
      bankSourceSlot: {
        bankName: 'State Bank of India',
        branchOrZoneLabel: 'RACPC Pune',
        sourceUrl: 'https://sbi.co.in/web/personal-banking/loans/education-loans',
        portalType: 'loan_closure_portal',
        lastVerified: '2026-12-10',
      },
    });
    expect(propertyChecklist.bankSourceSlot.isConfigured).toBe(true);
    expect(propertyChecklist.bankSourceSlot.linkStatus).toBe('configured_valid');
    expect(propertyChecklist.bankSourceSlot.hostname).toBe('sbi.co.in');
    expect(propertyChecklist.items.some((i) => i.id === 'chk-original-property-title-deeds')).toBe(true);
    expect(propertyChecklist.items.some((i) => i.id === 'chk-mortgage-and-cersai-release')).toBe(true);

    const movableChecklist = buildLenderNeutralClosureChecklist({
      securityType: SECURITY_TYPES.MOVABLE_FINANCIAL_SECURITY,
    });
    expect(movableChecklist.items.some((i) => i.id === 'chk-movable-security-lien-removal')).toBe(true);
  });

  it('rejects insecure, local, credentialed, or PII-contaminated bank source-link slots', () => {
    const refDate = new Date('2026-12-16T00:00:00Z');
    const httpSlot = createBankSourceLinkSlot(
      { sourceUrl: 'http://example-bank.co.in/closure' },
      refDate
    );
    expect(httpSlot.isValid).toBe(false);
    expect(httpSlot.isConfigured).toBe(false);
    expect(httpSlot.linkStatus).toBe('invalid_url');

    const localSlot = createBankSourceLinkSlot(
      { sourceUrl: 'https://localhost:8443/internal-closure' },
      refDate
    );
    expect(localSlot.isValid).toBe(false);

    const credentialedSlot = createBankSourceLinkSlot(
      { sourceUrl: 'https://user:pass@bank.example.in/noc' },
      refDate
    );
    expect(credentialedSlot.isValid).toBe(false);

    const piiFieldSlot = createBankSourceLinkSlot(
      { bankName: 'My Bank', aadhaar: '1234 5678 9012', sourceUrl: 'https://bank.in/closure' },
      refDate
    );
    expect(piiFieldSlot.isValid).toBe(false);
    expect(piiFieldSlot.validationErrors.some((e) => /Prohibited PII/i.test(e))).toBe(true);
  });

  it('explains how to request final statement, NOC/NDC, and return of pledged original documents', () => {
    const allGuides = getDocumentRequestGuides();
    expect(allGuides.map((g) => g.documentType)).toEqual([
      REQUEST_DOCUMENT_TYPES.FINAL_ACCOUNT_STATEMENT,
      REQUEST_DOCUMENT_TYPES.NO_DUES_CERTIFICATE,
      REQUEST_DOCUMENT_TYPES.PLEDGED_DOCUMENTS_AND_COLLATERAL,
    ]);

    const statementGuide = getDocumentRequestGuides(REQUEST_DOCUMENT_TYPES.FINAL_ACCOUNT_STATEMENT)[0];
    expect(statementGuide.criticalRule).toMatch(/payment receipt/i);
    expect(statementGuide.whatToAskFor.join(' ')).toMatch(/CLOSED/i);

    const nocGuide = getDocumentRequestGuides(REQUEST_DOCUMENT_TYPES.NO_DUES_CERTIFICATE)[0];
    expect(nocGuide.whatToAskFor.join(' ')).toMatch(/NACH \/ ECS/i);

    const collateralGuide = getDocumentRequestGuides(
      REQUEST_DOCUMENT_TYPES.PLEDGED_DOCUMENTS_AND_COLLATERAL
    )[0];
    expect(collateralGuide.criticalRule).toMatch(/30 days/i);
    expect(collateralGuide.preparationSteps.join(' ')).toMatch(/5,000\/day/);
    expect(collateralGuide.whatToAskFor.join(' ')).toMatch(/CERSAI/i);
  });

  it('computes deterministic reminder milestones and detects RBI 30-day property-document breach', () => {
    const onDay15 = buildClosureReminderMilestones({
      repaymentDate: '2026-12-01',
      securityType: SECURITY_TYPES.IMMOVABLE_PROPERTY,
      completedMilestoneIds: ['milestone-t0-payoff', 'milestone-t7-statement-nach'],
      referenceDate: new Date('2026-12-16T12:00:00Z'),
    });

    expect(onDay15.daysSinceRepayment).toBe(15);
    expect(onDay15.rbi30DayDeadlineBreached).toBe(false);
    expect(onDay15.potentialPropertyDocCompensationInr).toBe(0);

    const t15 = onDay15.milestones.find((m) => m.id === 'milestone-t15-noc-collateral-followup');
    expect(t15.dueDate).toBe('2026-12-16');
    expect(t15.status).toBe('due_today');

    const t30 = onDay15.milestones.find((m) => m.id === 'milestone-t30-rbi-statutory-deadline');
    expect(t30.dueDate).toBe('2026-12-31');
    expect(t30.status).toBe('upcoming');
    expect(t30.daysRemaining).toBe(15);

    const afterDay35 = buildClosureReminderMilestones({
      repaymentDate: '2026-11-10',
      securityType: SECURITY_TYPES.IMMOVABLE_PROPERTY,
      referenceDate: new Date('2026-12-16T00:00:00Z'),
    });

    expect(afterDay35.daysSinceRepayment).toBe(36);
    expect(afterDay35.rbi30DayDeadlineBreached).toBe(true);
    expect(afterDay35.estimatedDelayDaysBeyond30).toBe(6);
    expect(afterDay35.potentialPropertyDocCompensationInr).toBe(
      6 * RBI_PROPERTY_DOC_DELAY_PENALTY_INR_PER_DAY
    );
    expect(RBI_COLLATERAL_RELEASE_TAT_DAYS).toBe(30);

    expect(() => buildClosureReminderMilestones({ repaymentDate: '2026-02-30' })).toThrow(
      /YYYY-MM-DD/
    );
  });

  it('generates local-only follow-up letter templates with offline placeholders and PII redaction', () => {
    const initialLetter = generateClosureFollowUpLetter({
      templateType: LETTER_TEMPLATE_TYPES.INITIAL_CLOSURE_NOC_AND_DOCS,
      bankName: 'Canara Bank',
      branchName: 'MG Road Branch',
      securityType: SECURITY_TYPES.IMMOVABLE_PROPERTY,
      repaymentDate: '2026-12-10',
      additionalNotes: 'Paid via NEFT; contact me at 9876543210 or borrower@example.com for PAN ABCDE1234F',
    });

    expect(initialLetter.localOnly).toBe(true);
    expect(initialLetter.containsOfflinePlaceholders).toBe(true);
    expect(initialLetter.redactedNotesApplied).toBe(true);
    expect(initialLetter.body).toContain('[BORROWER_FULL_NAME - FILL OFFLINE]');
    expect(initialLetter.body).toContain('[LOAN_ACCOUNT_NUMBER - FILL OFFLINE]');
    expect(initialLetter.body).toContain('CERSAI charge satisfaction');
    expect(initialLetter.body).not.toContain('9876543210');
    expect(initialLetter.body).not.toContain('borrower@example.com');
    expect(initialLetter.body).not.toContain('ABCDE1234F');
    expect(initialLetter.body).toContain('[REDACTED-PHONE]');
    expect(initialLetter.body).toContain('[REDACTED-EMAIL]');
    expect(initialLetter.body).toContain('[REDACTED-PAN]');

    const statutoryLetter = generateClosureFollowUpLetter({
      templateType: LETTER_TEMPLATE_TYPES.DAY_30_STATUTORY_NOTICE,
      bankName: 'Bank of Baroda',
      securityType: SECURITY_TYPES.MOVABLE_FINANCIAL_SECURITY,
      repaymentDate: '2026-11-01',
      acknowledgementRef: 'SR-2026-8841',
    });
    expect(statutoryLetter.subject).toContain('RBI/2023-24/60');
    expect(statutoryLetter.body).toContain('5,000/day');
    expect(statutoryLetter.body).toContain('FD / LIC POLICY / NSC / KVP');

    const pnoLetter = generateClosureFollowUpLetter({
      templateType: LETTER_TEMPLATE_TYPES.PNO_OMBUDSMAN_ESCALATION,
      bankName: 'Punjab National Bank',
      repaymentDate: '2026-10-15',
      acknowledgementRef: 'ACK-991',
    });
    expect(pnoLetter.body).toContain('Principal Nodal Officer');
    expect(pnoLetter.body).toContain('https://cms.rbi.org.in');
  });

  it('distinguishes education-loan closure from loan eligibility and subsidy discovery', () => {
    expect(CLOSURE_VS_ELIGIBILITY_SUBSIDY_DISTINCTIONS.map((d) => d.topic)).toEqual([
      TOPIC_CATEGORIES.EDUCATION_LOAN_CLOSURE,
      TOPIC_CATEGORIES.LOAN_ELIGIBILITY_DISCOVERY,
      TOPIC_CATEGORIES.SUBSIDY_DISCOVERY,
    ]);
    expect(OUT_OF_SCOPE_PORTAL_BOUNDARIES.every((p) => p.validForClosure === false)).toBe(true);

    const closureTopic = classifyLoanWorkflowTopic(
      'I repaid my education loan; how do I get my NOC and original property documents back?'
    );
    expect(closureTopic.topic).toBe(TOPIC_CATEGORIES.EDUCATION_LOAN_CLOSURE);
    expect(closureTopic.inScope).toBe(true);

    const eligibilityTopic = classifyLoanWorkflowTopic(
      'Am I eligible to apply for a new education loan without collateral and what is the margin money?'
    );
    expect(eligibilityTopic.topic).toBe(TOPIC_CATEGORIES.LOAN_ELIGIBILITY_DISCOVERY);
    expect(eligibilityTopic.inScope).toBe(false);
    expect(eligibilityTopic.outOfScopeRedirects).toContain('pm-vidyalaxmi-loan-eligibility-explainer');

    const subsidyTopic = classifyLoanWorkflowTopic(
      'How do I discover CSIS interest subsidy scheme eligibility and EWS income ceiling?'
    );
    expect(subsidyTopic.topic).toBe(TOPIC_CATEGORIES.SUBSIDY_DISCOVERY);
    expect(subsidyTopic.inScope).toBe(false);
    expect(subsidyTopic.outOfScopeRedirects).toContain('csis-interest-subsidy-guide');

    const mixedTopic = classifyLoanWorkflowTopic(
      'I want to close my loan and get NOC, should I check pending CSIS subsidy credit first?'
    );
    expect(mixedTopic.topic).toBe(TOPIC_CATEGORIES.MIXED_CLOSURE_AND_SUBSIDY);
    expect(mixedTopic.inScope).toBe(true);
    expect(mixedTopic.boundaryMessage).toMatch(/already-sanctioned subsidy tranche/i);
  });

  it('orchestrates the full closure planner with verified official sources and PII redaction helpers', () => {
    expect(containsSensitivePII('Aadhaar 2345 6789 0123')).toBe(true);
    expect(redactSensitiveText('IFSC SBIN0001234 OTP: 482910')).toBe(
      'IFSC [REDACTED-IFSC] [REDACTED-SECRET]'
    );

    const refDate = new Date('2026-12-16T00:00:00Z');
    expect(evaluateSourceFreshness('2026-12-16', refDate).status).toBe('fresh');
    expect(evaluateSourceFreshness('2026-10-01', refDate).status).toBe('aging');
    expect(evaluateSourceFreshness('2026-01-01', refDate).status).toBe('stale');
    expect(evaluateSourceFreshness('2027-01-01', refDate).status).toBe('future_dated');

    const plan = buildEducationLoanClosurePlan({
      query: 'Close education loan and collect NOC and title deeds',
      securityType: SECURITY_TYPES.IMMOVABLE_PROPERTY,
      repaymentDate: '2026-11-25',
      bankSourceInput: {
        bankName: 'Union Bank of India',
        sourceUrl: 'https://www.unionbankofindia.co.in',
        lastVerified: '2026-12-15',
      },
      referenceDate: refDate,
    });

    expect(plan.metadata).toEqual(ISSUE_3278_METADATA);
    expect(plan.metadata.coversLoanEligibilityDiscovery).toBe(false);
    expect(plan.metadata.coversSubsidyDiscovery).toBe(false);
    expect(plan.topicClassification.inScope).toBe(true);
    expect(plan.bankSourceSlot.isConfigured).toBe(true);
    expect(plan.milestones.daysSinceRepayment).toBe(21);
    expect(plan.officialSources.length).toBe(OFFICIAL_CLOSURE_REGULATORY_SOURCES.length);
    expect(plan.officialSources.every((s) => s.freshness.status === 'fresh')).toBe(true);
  });
});
