import { describe, it, expect } from 'vitest';
import {
  LifeCertificateCase,
  STATE,
  DISTRICT,
  SERVICE_CATEGORY,
  RESPONSIBLE_AUTHORITY,
  WORKFLOW_STATE,
  EXCEPTION_TYPE,
  AUTHENTICATION_METHOD,
  PAYMENT_GAP_STATUS,
  CONFIDENCE_LEVEL,
  createSourceProvenanceModel,
  hasForbiddenPII,
  DEFAULT_STALENESS_THRESHOLD_DAYS,
} from './index.js';

describe('Social Pension Life-Certificate Model', () => {
  const validCaseData = {
    caseId: 'PENSION-LC-2026-DL-001',
    title: 'Test pension life-certificate case',
    description: 'Test description for life-certificate workflow',
    state: STATE.DELHI,
    district: DISTRICT.DELHI,
    responsibleAuthority: RESPONSIBLE_AUTHORITY.PORTAL,
    serviceCategory: SERVICE_CATEGORY.LIFE_CERTIFICATE,
    validityPeriodStart: new Date('2026-01-01'),
    validityPeriodEnd: new Date('2026-07-01'),
    sourceProvenance: {
      type: 'official',
      originalSource: 'government_portal',
      capturedAt: new Date().toISOString(),
      verifiedBy: 'system',
      verificationStatus: 'verified',
      lastVerifiedAt: new Date().toISOString(),
    },
    exception: {
      type: EXCEPTION_TYPE.NO_LIFE_CERTIFICATE,
    },
    authentication: {
      method: AUTHENTICATION_METHOD.AADHAAR_OTP,
      result: 'success',
    },
    paymentGap: {
      status: PAYMENT_GAP_STATUS.RESOLVED,
    },
    caseNotes: [],
    confidence: {
      overall: 'medium',
      sourceReliability: 'medium',
      locationAccuracy: 'medium',
      dataCurrency: 'medium',
      uncertaintyReasons: [],
    },
  };

  it('can construct a LifeCertificateCase with valid data', () => {
    const case_ = new LifeCertificateCase(validCaseData);
    expect(case_.caseId).toBe('PENSION-LC-2026-DL-001');
    expect(case_.state).toBe(STATE.DELHI);
    expect(case_.district).toBe(DISTRICT.DELHI);
    expect(case_.serviceCategory).toBe(SERVICE_CATEGORY.LIFE_CERTIFICATE);
    expect(case_.isActive).toBe(true);
  });

  it('defaults state to UNKNOWN when not provided', () => {
    const case_ = new LifeCertificateCase({
      caseId: 'PENSION-LC-TEST-002',
      title: 'Test case',
      description: 'No state provided',
    });
    expect(case_.state).toBe(STATE.UNKNOWN);
  });

  it('defaults district to UNKNOWN when not provided', () => {
    const case_ = new LifeCertificateCase({
      caseId: 'PENSION-LC-TEST-003',
      title: 'Test case',
      description: 'No district provided',
      state: STATE.DELHI,
    });
    expect(case_.district).toBe(DISTRICT.UNKNOWN);
  });

  it('defaults serviceCategory to LIFE_CERTIFICATE when not provided', () => {
    const case_ = new LifeCertificateCase({
      caseId: 'PENSION-LC-TEST-004',
      title: 'Test case',
      description: 'No service category',
    });
    expect(case_.serviceCategory).toBe(SERVICE_CATEGORY.LIFE_CERTIFICATE);
  });

  it('defaults responsibleAuthority to OTHER when not provided', () => {
    const case_ = new LifeCertificateCase({
      caseId: 'PENSION-LC-TEST-005',
      title: 'Test case',
      description: 'No authority provided',
    });
    expect(case_.responsibleAuthority).toBe(RESPONSIBLE_AUTHORITY.OTHER);
  });

  it('validity period calculation defaults to 6 months', () => {
    const startDate = new Date('2026-01-01');
    const case_ = new LifeCertificateCase({
      caseId: 'PENSION-LC-TEST-006',
      title: 'Test case',
      description: 'Validity period test',
      state: STATE.DELHI,
      validityPeriodStart: startDate,
    });
    // Should be approximately 6 months from start
    const expectedEnd = new Date(startDate);
    expectedEnd.setMonth(expectedEnd.getMonth() + 6);
    expect(case_.validityPeriodEnd.getMonth()).toBe(expectedEnd.getMonth());
  });

  it('source provenance staleness detection works', () => {
    const freshSource = createSourceProvenanceModel({
      title: 'Fresh Source',
      publisher: 'Test Authority',
      url: 'https://example.com',
      verifiedAt: new Date().toISOString(),
    });
    expect(freshSource.isStale()).toBe(false);
  });

  it('source provenance getStaleWarning returns warning for stale data', () => {
    const warning = createSourceProvenanceModel({
      title: 'Stale Source',
      publisher: 'Test Authority',
      url: 'https://example.com',
      verifiedAt: new Date(Date.now() - (DEFAULT_STALENESS_THRESHOLD_DAYS + 1) * 24 * 60 * 60 * 1000).toISOString(),
    }).getStaleWarning();
    expect(warning).toContain('stale');
    expect(warning).toContain('days');
  });

  it('source provenance getStaleWarning returns null for fresh data', () => {
    const warning = createSourceProvenanceModel({
      title: 'Fresh Source',
      publisher: 'Test Authority',
      url: 'https://example.com',
      verifiedAt: new Date().toISOString(),
    }).getStaleWarning();
    expect(warning).toBeNull();
  });

  it('hasForbiddenPII detects Aadhaar numbers', () => {
    expect(hasForbiddenPII('Aadhaar 1234 5678 9012 is the number')).toBe(true);
  });

  it('hasForbiddenPII detects PAN numbers', () => {
    expect(hasForbiddenPII('PAN ABCDE1234F is the number')).toBe(true);
  });

  it('hasForbiddenPII detects phone numbers', () => {
    expect(hasForbiddenPII('+91 98765 43210')).toBe(true);
    expect(hasForbiddenPII('98765 43210')).toBe(true);
  });

  it('hasForbiddenPII returns false for clean input', () => {
    expect(hasForbiddenPII('This is a clean description without PII')).toBe(false);
    expect(hasForbiddenPII('')).toBe(false);
  });

  it('can update case with new fields', () => {
    const case_ = new LifeCertificateCase(validCaseData);
    const updated = case_.update({
      title: 'Updated title',
      description: 'Updated description',
    });
    expect(updated.title).toBe('Updated title');
    expect(updated.description).toBe('Updated description');
    // Change history should have an entry
    expect(updated.changeHistory.length).toBe(1);
    expect(updated.changeHistory[0].changes).toContain('title');
    expect(updated.changeHistory[0].changes).toContain('description');
  });

  it('markVerified updates the case', () => {
    const case_ = new LifeCertificateCase(validCaseData);
    const updated = case_.markVerified('reviewer-1');
    expect(updated.versionLastVerified).toBeInstanceOf(Date);
    expect(updated.sourceProvenance.verificationStatus).toBe('verified');
    expect(updated.sourceProvenance.verifiedBy).toBe('reviewer-1');
    expect(updated.isActive).toBe(true);
  });

  it('updateException changes the exception type', () => {
    const case_ = new LifeCertificateCase(validCaseData);
    const updated = case_.updateException(EXCEPTION_TYPE.AUTHENTICATION_FAILED);
    expect(updated.exception.type).toBe(EXCEPTION_TYPE.AUTHENTICATION_FAILED);
    expect(updated.exception.label).toBe('Authentication Failed');
  });

  it('updateAuthentication updates auth result', () => {
    const case_ = new LifeCertificateCase(validCaseData);
    const updated = case_.updateAuthentication('failed', 'OTP timeout');
    expect(updated.authentication.result).toBe('failed');
    expect(updated.authentication.error).toBe('OTP timeout');
  });

  it('updatePaymentGap updates payment status', () => {
    const case_ = new LifeCertificateCase(validCaseData);
    const updated = case_.updatePaymentGap(PAYMENT_GAP_STATUS.WRITE_OFF, 'Written off per guidelines');
    expect(updated.paymentGap.status).toBe(PAYMENT_GAP_STATUS.WRITE_OFF);
    expect(updated.paymentGap.notes).toBe('Written off per guidelines');
    expect(updated.paymentGap.isWriteOff).toBe(true);
  });

  it('addCaseNote adds a private case note', () => {
    const case_ = new LifeCertificateCase(validCaseData);
    const updated = case_.addCaseNote('Applicant called to say they will submit soon', 'system');
    expect(updated.caseNotes.length).toBe(1);
    expect(updated.caseNotes[0].text).toBe('Applicant called to say they will submit soon');
    expect(updated.caseNotes[0].author).toBe('system');
    expect(updated.caseNotes[0].createdAt).toBeInstanceOf(Date);
  });

  it('updateConfidence updates confidence levels', () => {
    const case_ = new LifeCertificateCase(validCaseData);
    const updated = case_.updateConfidence({
      overall: 'low',
      uncertaintyReasons: ['source staleness', 'location mismatch'],
    });
    expect(updated.confidence.overall).toBe('low');
    expect(updated.confidence.uncertaintyReasons).toContain('source staleness');
    expect(updated.confidence.uncertaintyReasons).toContain('location mismatch');
  });

  it('fromJSON round-trips correctly', () => {
    const original = new LifeCertificateCase(validCaseData);
    const json = original.toJSON();
    const roundTripped = LifeCertificateCase.fromJSON(json);
    
    expect(roundTripped.caseId).toBe(original.caseId);
    expect(roundTripped.state).toBe(original.state);
    expect(roundTripped.serviceCategory).toBe(original.serviceCategory);
    expect(roundTripped.isActive).toBe(original.isActive);
    expect(roundTripped.exception.type).toBe(original.exception.type);
    expect(roundTripped.authentication.result).toBe(original.authentication.result);
    expect(roundTripped.paymentGap.status).toBe(original.paymentGap.status);
    expect(Array.isArray(roundTripped.caseNotes)).toBe(true);
    expect(roundTripped.confidence.overall).toBe(original.confidence.overall);
  });

  it('stale source flagging works with DEFAULT_STALENESS_THRESHOLD_DAYS', () => {
    expect(DEFAULT_STALENESS_THRESHOLD_DAYS).toBe(365);
  });

  it('case model never infers eligibility or financial outcomes', () => {
    // The model should not have fields for inferred eligibility, fees, etc.
    const case_ = new LifeCertificateCase(validCaseData);
    const json = case_.toJSON();
    
    // These should NOT be present or should be null/undefined
    expect(json.inferredEligibility).toBeUndefined();
    expect(json.inferredFee).toBeUndefined();
    expect(json.compensation).toBeUndefined();
    expect(json.legalOutcome).toBeUndefined();
  });

  it('labels unknown/stale information instead of displaying as current', () => {
    const case_ = new LifeCertificateCase({
      caseId: 'PENSION-LC-STALE-001',
      title: 'Stale info test',
      description: 'Testing stale info labeling',
      state: STATE.UNKNOWN,
    });
    // Unknown state should be explicitly labeled
    expect(case_.state).toBe(STATE.UNKNOWN);
    // Confidence should reflect uncertainty
    expect(case_.confidence.overall).toBe('low'); // UNKNOWN triggers low confidence
    expect(case_.confidence.uncertaintyReasons).toContain('state_unknown');
  });
});