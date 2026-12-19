import { describe, it, expect } from 'vitest';
import {
  CREMATION_BURIAL_AUTHORITIES,
  CREMATION_BURIAL_FACILITY_SERVICES,
  FACILITY_SERVICE_STATUSES,
  LINK_HEALTH_STATUSES,
  RECORD_ORIGINS,
  createFacilityServiceRecord,
  createSourceProvenance,
  validateBookingFeeAuditDataset,
} from '../data/cremationBookingFeeAuditData.js';
import { getCremationAuditCopy } from '../data/cremationBookingFeeAuditI18n.js';
import {
  VALID_REPORT_DECISIONS,
  auditFeeReceiptObservation,
  buildPrintableAuditSummary,
  computeChecklistCompletion,
  createUserTransparencyReport,
  detectDuplicateRecords,
  detectSensitiveSubmissionData,
  evaluateLinkHealth,
  evaluateRecordAnomalies,
  evaluateSourceFreshness,
  filterFacilityServices,
  moderateUserReport,
  summarizePublishedFees,
} from './cremationBookingFeeAuditService.js';

describe('Cremation & Burial Booking Transparency & Fee Receipt Audit Service (#3830)', () => {
  const refDate = new Date('2026-12-19T00:00:00Z');

  it('validates all seed authorities and facilities with zero duplicates or forbidden fields', () => {
    const validation = validateBookingFeeAuditDataset({
      authorities: CREMATION_BURIAL_AUTHORITIES,
      facilities: CREMATION_BURIAL_FACILITY_SERVICES,
    });
    expect(validation.valid).toBe(true);
    expect(validation.errors).toEqual([]);

    const dupCheck = detectDuplicateRecords(CREMATION_BURIAL_FACILITY_SERVICES);
    expect(dupCheck.hasDuplicates).toBe(false);
  });

  it('catches duplicate facility IDs and duplicate (authorityId, facilityName, pincode) signatures', () => {
    const base = CREMATION_BURIAL_FACILITY_SERVICES[0];
    const dupById = { ...base, facilityName: 'Different Name', pincode: '110007' };
    const dupBySignature = { ...base, id: 'different-slug-id' };

    const result = detectDuplicateRecords([base, dupById, dupBySignature]);
    expect(result.hasDuplicates).toBe(true);
    expect(result.duplicates.some((d) => d.type === 'duplicate_id')).toBe(true);
    expect(result.duplicates.some((d) => d.type === 'duplicate_signature')).toBe(true);

    const datasetCheck = validateBookingFeeAuditDataset({
      authorities: CREMATION_BURIAL_AUTHORITIES,
      facilities: [base, dupBySignature],
    });
    expect(datasetCheck.valid).toBe(false);
  });

  it('evaluates source freshness across boundary cases: exact 90d, 91d, 180d, 181d, expired validUntil, future-dated, and missing', () => {
    expect(
      evaluateSourceFreshness(
        createSourceProvenance({ lastVerified: '2026-09-20', validUntil: '2027-03-31' }),
        refDate
      ).state
    ).toBe('fresh'); // exactly 90 days

    expect(
      evaluateSourceFreshness(
        createSourceProvenance({ lastVerified: '2026-09-19', validUntil: '2027-03-31' }),
        refDate
      ).state
    ).toBe('aging'); // 91 days

    expect(
      evaluateSourceFreshness(
        createSourceProvenance({ lastVerified: '2026-06-22', validUntil: '2027-03-31' }),
        refDate
      ).state
    ).toBe('aging'); // exactly 180 days

    const over180 = evaluateSourceFreshness(
      createSourceProvenance({ lastVerified: '2026-06-21', validUntil: '2027-03-31' }),
      refDate
    );
    expect(over180.state).toBe('expired');
    expect(over180.isExpired).toBe(true);

    const pastValidUntil = evaluateSourceFreshness(
      createSourceProvenance({ lastVerified: '2026-12-01', validUntil: '2026-03-31' }),
      refDate
    );
    expect(pastValidUntil.state).toBe('expired');
    expect(pastValidUntil.isExpired).toBe(true);

    expect(
      evaluateSourceFreshness(
        createSourceProvenance({ lastVerified: '2027-01-10', validUntil: '2027-03-31' }),
        refDate
      ).state
    ).toBe('future-dated');

    expect(evaluateSourceFreshness(null, refDate).state).toBe('unknown');
  });

  it('explicitly flags changed notices, conflicting rules, missing data, stale links, expired sources, and unavailable services', () => {
    const bbmp = CREMATION_BURIAL_FACILITY_SERVICES.find((f) => f.id === 'bengaluru-bbmp-wilson-garden');
    expect(evaluateRecordAnomalies(bbmp, refDate).hasChangedNotice).toBe(true);

    const lucknow = CREMATION_BURIAL_FACILITY_SERVICES.find((f) => f.id === 'lucknow-lmc-baikunth-dham-cng');
    expect(evaluateRecordAnomalies(lucknow, refDate).hasConflictingRules).toBe(true);

    const mumbai = CREMATION_BURIAL_FACILITY_SERVICES.find((f) => f.id === 'mumbai-bmc-chandanwadi-burial');
    const mumbaiAnomalies = evaluateRecordAnomalies(mumbai, refDate);
    expect(mumbaiAnomalies.isExpiredSource).toBe(true);
    expect(mumbaiAnomalies.hasStaleOrBrokenLink).toBe(true);

    const chennai = CREMATION_BURIAL_FACILITY_SERVICES.find((f) => f.id === 'chennai-gcc-kannammapet-furnace');
    expect(evaluateRecordAnomalies(chennai, refDate).isServiceUnavailable).toBe(true);

    const jaipur = CREMATION_BURIAL_FACILITY_SERVICES.find((f) => f.id === 'jaipur-jmc-missing-fee-ground');
    const jaipurAnomalies = evaluateRecordAnomalies(jaipur, refDate);
    expect(jaipurAnomalies.hasMissingData).toBe(true);
    expect(summarizePublishedFees(jaipur).status).toBe('missing');
    expect(summarizePublishedFees(jaipur).outcomeGuaranteed).toBe(false);

    const brokenLink = evaluateLinkHealth({ sourceUrl: 'javascript:alert(1)', linkStatus: LINK_HEALTH_STATUSES.ACTIVE });
    expect(brokenLink.status).toBe(LINK_HEALTH_STATUSES.BROKEN);
    expect(brokenLink.isStaleOrBroken).toBe(true);
  });

  it('handles unavailable custom service records without fabricating fees or slots', () => {
    const unavailable = createFacilityServiceRecord({
      id: 'test-unavailable-ground',
      authorityId: 'auth-delhi-mcd',
      facilityName: 'Test Maintenance Ground',
      facilityType: 'electric_crematorium',
      jurisdiction: { level: 'local', states: ['Delhi'], districts: ['South Delhi'], localBody: 'MCD' },
      address: 'Sector 2',
      pincode: '110017',
      serviceStatus: FACILITY_SERVICE_STATUSES.TEMPORARILY_UNAVAILABLE,
      serviceStatusReason: 'Furnace shut for annual refractory repair.',
      feeComponents: null,
    });

    const filtered = filterFacilityServices([unavailable], { anomalyFilter: 'unavailable' }, refDate);
    expect(filtered).toHaveLength(1);
    expect(summarizePublishedFees(unavailable).mandatoryTotalInr).toBeNull();
  });

  it('audits fee receipt observations and flags overcharges, missing receipts, missing serials, and unofficial channels', () => {
    const bbmp = CREMATION_BURIAL_FACILITY_SERVICES.find((f) => f.id === 'bengaluru-bbmp-wilson-garden');
    const audit = auditFeeReceiptObservation({
      facility: bbmp,
      paidAmountInr: 1200,
      hasPrintedReceipt: false,
      hasRegisterSerial: false,
      paymentChannel: 'personal UPI to agent',
    });

    expect(audit.valid).toBe(true);
    expect(audit.overchargeDetected).toBe(true);
    expect(audit.needsEscalation).toBe(true);
    expect(audit.warnings.length).toBe(4);
    expect(audit.outcomeGuaranteed).toBe(false);

    const invalidNegative = auditFeeReceiptObservation({ facility: bbmp, paidAmountInr: -50 });
    expect(invalidNegative.valid).toBe(false);
  });

  it('blocks OTPs, passwords, Aadhaar, PAN, phones, emails, UPI handles, and deceased PII in reports', () => {
    const samples = [
      'My OTP: 482910 and password=secret',
      'Aadhaar 1234 5678 9012',
      'PAN ABCDE1234F',
      'Call +91 9876543210 or email citizen@example.com',
      'Pay to helper@okicici',
      'Deceased Name: Ramesh Kumar',
    ];

    for (const sample of samples) {
      expect(detectSensitiveSubmissionData(sample).hasSensitiveData).toBe(true);
      const res = createUserTransparencyReport({
        facilityId: 'delhi-mcd-nigambodh-electric-cng',
        category: 'overcharge_or_tout_demand',
        summary: `Observed issue: ${sample}`,
      });
      expect(res.ok).toBe(false);
      expect(res.errors.some((e) => e.includes('Privacy guard blocked submission'))).toBe(true);
    }
  });

  it('separates user reports from official records and enforces RBAC + source URL on human verification queue', () => {
    const created = createUserTransparencyReport(
      {
        facilityId: 'delhi-mcd-nigambodh-electric-cng',
        category: 'overcharge_or_tout_demand',
        claimedAmountInr: 1500,
        paymentChannelObserved: 'Gate cash demand',
        summary: 'Caretaker demanded extra cash without printed MCD receipt.',
      },
      { now: refDate }
    );
    expect(created.ok).toBe(true);
    expect(created.report.recordOrigin).toBe(RECORD_ORIGINS.USER_REPORT);
    expect(created.report.verificationStatus).toBe('pending_review');

    const citizenAttempt = moderateUserReport({
      report: created.report,
      decision: VALID_REPORT_DECISIONS.APPROVE_VERIFIED,
      actor: { role: 'citizen' },
      verificationNote: 'Trying to self-approve',
      sourceUrl: 'https://mcdonline.nic.in/crematorium-guidelines',
      now: refDate,
    });
    expect(citizenAttempt.ok).toBe(false);
    expect(citizenAttempt.status).toBe(403);

    const wrongStateVerifier = moderateUserReport({
      report: created.report,
      decision: VALID_REPORT_DECISIONS.APPROVE_VERIFIED,
      actor: { role: 'verifier', state: 'Karnataka' },
      verificationNote: 'Cross-state check',
      sourceUrl: 'https://mcdonline.nic.in/crematorium-guidelines',
      now: refDate,
    });
    expect(wrongStateVerifier.ok).toBe(false);
    expect(wrongStateVerifier.status).toBe(403);

    const missingSourceApprove = moderateUserReport({
      report: created.report,
      decision: VALID_REPORT_DECISIONS.APPROVE_VERIFIED,
      actor: { role: 'municipal_auditor', state: 'Delhi' },
      verificationNote: 'Verified fee rule mismatch',
      sourceUrl: '',
      now: refDate,
    });
    expect(missingSourceApprove.ok).toBe(false);

    const validApproval = moderateUserReport({
      report: created.report,
      decision: VALID_REPORT_DECISIONS.APPROVE_VERIFIED,
      actor: { role: 'municipal_auditor', state: 'Delhi' },
      verificationNote: 'Confirmed ₹500 statutory cap in MCD circular.',
      sourceUrl: 'https://mcdonline.nic.in/crematorium-guidelines',
      now: refDate,
    });
    expect(validApproval.ok).toBe(true);
    expect(validApproval.updatedReport.verificationStatus).toBe('verified_issue');
    expect(validApproval.historyEntry.previousStatus).toBe('pending_review');
    expect(validApproval.historyEntry.newStatus).toBe('verified_issue');
    expect(validApproval.historyEntry.verificationSeal).toMatch(/^CB-FEE-/);
  });

  it('builds a zero-PII printable audit summary and supports multilingual copy fallback', () => {
    const mcd = CREMATION_BURIAL_FACILITY_SERVICES[0];
    const mcdAuth = CREMATION_BURIAL_AUTHORITIES[0];
    const summary = buildPrintableAuditSummary({
      facility: mcd,
      authority: mcdAuth,
      checkedDocIds: ['doc-chk-mccd'],
      checkedReceiptIds: ['rec-chk-serial'],
      referenceDate: refDate,
    });

    expect(summary).toContain('Nigambodh Ghat Composite Crematorium');
    expect(summary).toContain('Scheme / Fee-Schedule Year: 2026-27');
    expect(summary).toContain('Zero PII');
    expect(summary).toContain('No fee waiver, eligibility, legal, or complaint outcome is guaranteed');

    const checklistStats = computeChecklistCompletion(['doc-chk-mccd']);
    expect(checklistStats.completed).toBe(1);

    const hiCopy = getCremationAuditCopy('hi');
    expect(hiCopy.pageTitle).toContain('श्मशान');
    const fallbackCopy = getCremationAuditCopy('xx');
    expect(fallbackCopy.pageTitle).toContain('Cremation & Burial Ground');
  });
});
