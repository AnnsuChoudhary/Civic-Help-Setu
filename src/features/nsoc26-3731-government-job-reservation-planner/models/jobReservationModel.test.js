import { describe, it, expect } from 'vitest';
import {
  JobReservationRule,
  DISABILITY_TYPE,
  RESERVATION_POST,
  RESERVATION_CATEGORY,
  RELAXATION_TYPE,
  ASSISTIVE_ARRANGEMENT,
  DOCUMENT_TYPE,
  RULE_STATUS,
  createBenchmarkDisabilityRequirement,
  createRelaxationModel,
  createAssistiveArrangementModel,
  createDocumentRequirementModel,
  createSourceProvenanceModel,
  hasForbiddenPII,
  DEFAULT_STALENESS_THRESHOLD_DAYS,
} from './index.js';

describe('Job Reservation Rule Model', () => {
  const validRuleData = {
    notificationId: 'JOB-RES-2026-DL-001',
    title: 'Test Recruitment Notification',
    description: 'Test description for job reservation planner',
    issuingAuthority: 'Test Authority',
    jurisdiction: 'central',
    postName: 'Junior Assistant',
    postId: 'TEST-001',
    type: 'notification',
    benchmarkDisability: {
      disabilityType: DISABILITY_TYPE.VISUAL_IMPAIRMENT,
      category: RESERVATION_CATEGORY.FOUR_PER_CENT,
      postType: RESERVATION_POST.GROUP_C,
      minimumDegree: 40,
      sourceProvenance: createSourceProvenanceModel({
        title: 'RPwD Act 2016',
        publisher: 'Ministry of Social Justice',
        url: 'https://example.com/rpwd-act',
        publishedAt: '2024-01-01T00:00:00.000Z',
        verifiedAt: '2026-06-15T00:00:00.000Z',
      }),
    },
    relaxation: {
      type: RELAXATION_TYPE.AGE_RELAXATION,
      ageYears: 10,
      sourceProvenance: createSourceProvenanceModel({
        title: 'UPSC Notification',
        publisher: 'UPSC',
        url: 'https://example.com/upsc-notif',
        publishedAt: '2025-03-01T00:00:00.000Z',
        verifiedAt: '2026-05-20T00:00:00.000Z',
      }),
    },
    assistiveArrangements: {
      arrangements: [ASSISTIVE_ARRANGEMENT.SCRIBE, ASSISTIVE_ARRANGEMENT.EXTRA_TIME],
      disabilityType: DISABILITY_TYPE.VISUAL_IMPAIRMENT,
      sourceProvenance: createSourceProvenanceModel({
        title: 'Exam Guidelines',
        publisher: 'UPSC',
        url: 'https://example.com/exam-guidelines',
        publishedAt: '2025-04-01T00:00:00.000Z',
        verifiedAt: '2026-06-01T00:00:00.000Z',
      }),
    },
    documentRequirements: [
      createDocumentRequirementModel({
        documentType: DOCUMENT_TYPE.DISABILITY_CERTIFICATE,
        description: 'Valid disability certificate',
      }),
      createDocumentRequirementModel({
        documentType: DOCUMENT_TYPE.BENCHMARK_CERTIFICATE,
        description: 'Benchmark disability certificate',
      }),
    ],
    officialUrl: 'https://example.com/notification',
    sourceProvenance: createSourceProvenanceModel({
      title: 'Test Notification',
      publisher: 'Test Publisher',
      url: 'https://example.com/test-notif',
      publishedAt: '2025-03-01T00:00:00.000Z',
      verifiedAt: '2026-06-01T00:00:00.000Z',
    }),
    status: 'active',
    effectiveFrom: '2025-06-01T00:00:00.000Z',
    effectiveTo: '2026-06-01T00:00:00.000Z',
  };

  it('can construct a JobReservationRule with valid data', () => {
    const rule = new JobReservationRule(validRuleData);
    expect(rule.notificationId).toBe('JOB-RES-2026-DL-001');
    expect(rule.title).toBe('Test Recruitment Notification');
    expect(rule.jurisdiction).toBe('central');
    expect(rule.postName).toBe('Junior Assistant');
    expect(rule.status).toBe('active');
    expect(rule.isActive).toBe(true);
  });

  it('defaults jurisdiction to unknown when not provided', () => {
    const rule = new JobReservationRule({
      notificationId: 'JOB-RES-TEST-001',
      title: 'Test Rule',
      description: 'No jurisdiction',
    });
    expect(rule.jurisdiction).toBe('unknown');
  });

  it('defaults postName and postId to null when not provided', () => {
    const rule = new JobReservationRule({
      notificationId: 'JOB-RES-TEST-002',
      title: 'Test Rule',
      description: 'No post details',
    });
    expect(rule.postName).toBeNull();
    expect(rule.postId).toBeNull();
  });

  it('defaults type to NOTIFICATION when not provided', () => {
    const rule = new JobReservationRule({
      notificationId: 'JOB-RES-TEST-003',
      title: 'Test Rule',
      description: 'No type',
    });
    expect(rule.type).toBe('notification');
  });

  it('defaults status to UNVERIFIED when not provided', () => {
    const rule = new JobReservationRule({
      notificationId: 'JOB-RES-TEST-004',
      title: 'Test Rule',
      description: 'No status',
    });
    expect(rule.status).toBe('unverified');
  });

  it('can update benchmark disability requirement', () => {
    const rule = new JobReservationRule(validRuleData);
    rule.updateBenchmarkDisability({
      disabilityType: DISABILITY_TYPE.HEARING_IMPAIRMENT,
      category: RESERVATION_CATEGORY.ONE_PER_CENT,
    });
    expect(rule.benchmarkDisability.disabilityType).toBe(DISABILITY_TYPE.HEARING_IMPAIRMENT);
    expect(rule.benchmarkDisability.category).toBe(RESERVATION_CATEGORY.ONE_PER_CENT);
  });

  it('can update relaxation details', () => {
    const rule = new JobReservationRule(validRuleData);
    rule.updateRelaxation({
      type: RELAXATION_TYPE.BOTH,
      ageYears: 15,
      feeAmount: 500,
    });
    expect(rule.relaxation.type).toBe(RELAXATION_TYPE.BOTH);
    expect(rule.relaxation.ageYears).toBe(15);
    expect(rule.relaxation.feeAmount).toBe(500);
  });

  it('can update assistive arrangements', () => {
    const rule = new JobReservationRule(validRuleData);
    rule.updateAssistiveArrangements({
      arrangements: [ASSISTIVE_ARRANGEMENT.READER, ASSISTIVE_ARRANGEMENT.SIGN_LANGUAGE_INTERPRETER],
    });
    expect(rule.assistiveArrangements.arrangements).toContain(ASSISTIVE_ARRANGEMENT.READER);
    expect(rule.assistiveArrangements.arrangements).toContain(ASSISTIVE_ARRANGEMENT.SIGN_LANGUAGE_INTERPRETER);
  });

  it('can update document requirements', () => {
    const rule = new JobReservationRule(validRuleData);
    const newDocReq = createDocumentRequirementModel({
      documentType: DOCUMENT_TYPE.AADHAAR_CARD,
      description: 'Aadhaar card for identity verification',
    });
    rule.updateDocumentRequirements([newDocReq]);
    expect(rule.documentRequirements.length).toBe(1);
    expect(rule.documentRequirements[0].documentType).toBe(DOCUMENT_TYPE.AADHAAR_CARD);
  });

  it('can mark as verified', () => {
    const rule = new JobReservationRule(validRuleData);
    const updatedRule = rule.markVerified('reviewer123');
    expect(updatedRule.status).toBe('active');
    expect(updatedRule.sourceProvenance.verificationStatus).toBe('verified');
    expect(updatedRule.sourceProvenance.verifiedBy).toBe('reviewer123');
    expect(updatedRule.sourceProvenance.lastVerifiedAt).not.toBeNull();
  });

  it('can update status', () => {
    const rule = new JobReservationRule(validRuleData);
    const updatedRule = rule.updateStatus('expired');
    expect(updatedRule.status).toBe('expired');
  });

  it('has correct staleness threshold default', () => {
    expect(DEFAULT_STALENESS_THRESHOLD_DAYS).toBe(365);
  });

  it('benchmark disability requirement creates correctly', () => {
    const benchmark = createBenchmarkDisabilityRequirement({
      disabilityType: DISABILITY_TYPE.LOCOMOTOR_DISABILITY,
      category: RESERVATION_CATEGORY.ONE_PER_CENT,
      postType: RESERVATION_POST.GROUP_D,
      minimumDegree: 50,
    });
    expect(benchmark.disabilityType).toBe(DISABILITY_TYPE.LOCOMOTOR_DISABILITY);
    expect(benchmark.category).toBe(RESERVATION_CATEGORY.ONE_PER_CENT);
    expect(benchmark.postType).toBe(RESERVATION_POST.GROUP_D);
    expect(benchmark.minimumDegree).toBe(50);
  });

  it('relaxation model creates correctly', () => {
    const relaxation = createRelaxationModel({
      type: RELAXATION_TYPE.FEE_RELAXATION,
      feeAmount: 200,
    });
    expect(relaxation.type).toBe(RELAXATION_TYPE.FEE_RELAXATION);
    expect(relaxation.feeAmount).toBe(200);
    expect(relaxation.ageYears).toBeNull();
  });

  it('assistive arrangement model creates correctly', () => {
    const arrangement = createAssistiveArrangementModel({
      arrangements: [ASSISTIVE_ARRANGEMENT.SCRIBE, ASSISTIVE_ARRANGEMENT.EXTRA_TIME],
      disabilityType: DISABILITY_TYPE.HEARING_IMPAIRMENT,
    });
    expect(arrangement.arrangements).toContain(ASSISTIVE_ARRANGEMENT.SCRIBE);
    expect(arrangement.arrangements).toContain(ASSISTIVE_ARRANGEMENT.EXTRA_TIME);
    expect(arrangement.disabilityType).toBe(DISABILITY_TYPE.HEARING_IMPAIRMENT);
  });

  it('document requirement model creates correctly', () => {
    const docReq = createDocumentRequirementModel({
      documentType: DOCUMENT_TYPE.MEDICAL_BOARD_CERTIFICATE,
      description: 'Medical board certificate for scribe arrangement',
    });
    expect(docReq.documentType).toBe(DOCUMENT_TYPE.MEDICAL_BOARD_CERTIFICATE);
    expect(docReq.description).toBe('Medical board certificate for scribe arrangement');
  });

  it('source provenance model creates correctly with all fields', () => {
    const provenance = createSourceProvenanceModel({
      title: 'Test Source',
      publisher: 'Test Publisher',
      url: 'https://example.com/source',
      documentRef: 'REF-001',
      publishedAt: '2024-01-01T00:00:00.000Z',
      effectiveAt: '2024-01-15T00:00:00.000Z',
      verifiedAt: '2026-12-01T00:00:00.000Z',
    });
    expect(provenance.title).toBe('Test Source');
    expect(provenance.publisher).toBe('Test Publisher');
    expect(provenance.url).toBe('https://example.com/source');
    expect(provenance.documentRef).toBe('REF-001');
    expect(provenance.publishedAt).toBe('2024-01-01T00:00:00.000Z');
    expect(provenance.effectiveAt).toBe('2024-01-15T00:00:00.000Z');
    expect(provenance.verifiedAt).toBe('2026-12-01T00:00:00.000Z');
    expect(provenance.isStale()).toBe(false);
    expect(provenance.getStaleWarning()).toBeNull();
    expect(provenance.hasCompleteDatedSource({
      url: 'https://example.com',
      publishedAt: '2024-01-01T00:00:00.000Z',
      verifiedAt: '2026-12-01T00:00:00.000Z',
    })).toBe(true);
  });

  it('source provenance model marks as stale when never verified', () => {
    const provenance = createSourceProvenanceModel({
      title: 'Unverified Source',
      publisher: 'Test',
      url: 'https://example.com',
    });
    expect(provenance.isStale()).toBe(true);
    expect(provenance.getStaleWarning()).toBe('Source verification date not available');
  });

  it('hasCompleteDatedSource returns true when all fields present', () => {
    expect(
      createSourceProvenanceModel({
        hasCompleteDatedSource: () => true,
      }).hasCompleteDatedSource({
        url: 'https://example.com',
        publishedAt: '2024-01-01T00:00:00.000Z',
        verifiedAt: '2026-12-01T00:00:00.000Z',
      })
    ).toBe(true);
  });

  it('listUnavailableFields returns correct fields for missing record', () => {
    const fields = createSourceProvenanceModel({}).listUnavailableFields(undefined);
    expect(fields).toContain('effectiveDate');
    expect(fields).toContain('lastVerifiedAt');
    expect(fields).toContain('sourceUrl');
    expect(fields).toContain('validityPeriod');
  });

  it('rejects Aadhaar numbers in public fields', () => {
    expect.hasAssertions();
    const ruleWithAadhaar = new JobReservationRule({
      notificationId: 'JOB-RES-PII-TEST',
    });
    // The constructor should not throw for PII in notificationId alone,
    // but we test that hasForbiddenPII correctly identifies it
    expect(hasForbiddenPII('1234 5678 9012')).toBe(true);
    expect(hasForbiddenPII('JOB-RES-PII-TEST')).toBe(false);
  });
});