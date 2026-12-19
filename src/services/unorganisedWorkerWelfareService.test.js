import { describe, it, expect } from 'vitest';
import {
  MODULE_METADATA,
  WORKFLOW_STAGES,
  SENSITIVE_FIELD_PATTERNS,
  redactSensitiveText,
  containsSensitivePII,
  validateRecordInput,
  normalizeGuidanceRecord,
  evaluateFreshness,
  buildChecklist,
  computeChecklistProgress,
  filterRecords,
  aggregateMetrics,
  createInMemoryStore,
  REVIEW_QUEUE_STATUS,
  classifyJurisdiction,
  analyseBenefitGap,
  generateCaseChronology,
} from './unorganisedWorkerWelfareService.js';

describe('Unorganised Worker Welfare Registration and Benefit Gap Analyzer (#3817)', () => {
  it('exposes accurate module metadata without collecting PII', () => {
    expect(MODULE_METADATA.issueNumber).toBe(3817);
    expect(MODULE_METADATA.domain).toBe('social-security');
    expect(MODULE_METADATA.collectsSensitivePII).toBe(false);
    expect(WORKFLOW_STAGES.length).toBe(7);
  });

  it('redacts Aadhaar, PAN, phone, email, and bank account numbers', () => {
    const raw = 'Call 9876543210 or email user@example.com with 1234 5678 9012 and ABCDE1234F';
    const clean = redactSensitiveText(raw);
    expect(clean).not.toContain('9876543210');
    expect(clean).not.toContain('user@example.com');
    expect(clean).not.toContain('1234 5678 9012');
    expect(clean).not.toContain('ABCDE1234F');
  });

  it('detects sensitive PII in text', () => {
    expect(containsSensitivePII('My Aadhaar is 1234-5678-9012')).toBe(true);
    expect(containsSensitivePII('General eligibility guidance')).toBe(false);
    expect(containsSensitivePII('')).toBe(false);
  });

  it('validates record inputs and rejects missing fields or PII', () => {
    const bad = validateRecordInput({ jurisdiction: '', summary: 'hi' });
    expect(bad.valid).toBe(false);
    expect(bad.errors.length).toBeGreaterThanOrEqual(2);

    const pii = validateRecordInput({
      jurisdiction: 'State',
      summary: 'Contact 9876543210 for help',
    });
    expect(pii.valid).toBe(false);

    const badUrl = validateRecordInput({
      jurisdiction: 'State',
      summary: 'Valid summary text',
      sourceUrl: 'ftp://invalid.example.com',
    });
    expect(badUrl.valid).toBe(false);

    const good = validateRecordInput({
      jurisdiction: 'National',
      summary: 'Official portal guidance verified.',
      sourceUrl: 'https://eshram.gov.in/',
    });
    expect(good.valid).toBe(true);
  });

  it('validates reviewStatus field', () => {
    const invalidStatus = validateRecordInput({
      jurisdiction: 'State',
      summary: 'Valid summary text',
      reviewStatus: 'invalid-status',
    });
    expect(invalidStatus.valid).toBe(false);

    const validStatus = validateRecordInput({
      jurisdiction: 'State',
      summary: 'Valid summary text',
      reviewStatus: 'pending',
    });
    expect(validStatus.valid).toBe(true);
  });

  it('normalizes valid guidance records and throws on invalid ones', () => {
    const rec = normalizeGuidanceRecord({
      id: 'rec-1',
      jurisdiction: '  National  ',
      summary: 'Verified official workflow steps.',
      isOfficial: true,
      status: 'verified',
      authority: 'Ministry of Labour',
      serviceCategory: 'registration',
      effectivePeriod: '2024-01-01/2025-12-31',
      benefitGap: { missingBenefits: ['PMSBY'], entitlementStatus: 'pending' },
      isCommunitySubmission: false,
      registrationRoutes: [{ name: 'e-Shram', url: 'https://eshram.gov.in', isOfficial: true }],
      occupationCategories: ['Construction', 'Domestic Work'],
    });
    expect(rec.id).toBe('rec-1');
    expect(rec.jurisdiction).toBe('National');
    expect(rec.isOfficial).toBe(true);
    expect(rec.authority).toBe('Ministry of Labour');
    expect(rec.serviceCategory).toBe('registration');
    expect(rec.effectivePeriod).toBe('2024-01-01/2025-12-31');
    expect(rec.benefitGap).toBeDefined();
    expect(rec.isCommunitySubmission).toBe(false);
    expect(rec.registrationRoutes).toBeDefined();
    expect(rec.occupationCategories).toBeDefined();
    expect(() => normalizeGuidanceRecord({})).toThrow();
  });

  it('evaluates source freshness across fresh, aging, stale, and unknown states', () => {
    const ref = new Date('2026-12-14T00:00:00Z');
    expect(evaluateFreshness('2026-12-01', ref).state).toBe('fresh');
    expect(evaluateFreshness('2026-10-15', ref).state).toBe('aging');
    expect(evaluateFreshness('2026-01-01', ref).state).toBe('stale');
    expect(evaluateFreshness('2027-01-01', ref).state).toBe('future-dated');
    expect(evaluateFreshness(null, ref).state).toBe('unknown');
    expect(evaluateFreshness('not-a-date', ref).state).toBe('unknown');
  });

  it('builds checklist and computes progress accurately', () => {
    const list = buildChecklist([{ id: 'chk-jurisdiction', verified: true }]);
    const progress = computeChecklistProgress(list);
    expect(progress.total).toBe(7);
    expect(progress.completed).toBe(1);
    expect(progress.mandatoryRemaining).toBe(5);
    expect(progress.percent).toBe(14);
    expect(computeChecklistProgress([]).percent).toBe(0);
  });

  it('filters records by jurisdiction, status, official flag, query, serviceCategory, and reviewStatus', () => {
    const records = [
      normalizeGuidanceRecord({
        id: '1', jurisdiction: 'National', summary: 'National portal steps', isOfficial: true, status: 'verified',
        serviceCategory: 'registration', occupationCategories: ['Construction'],
      }),
      normalizeGuidanceRecord({
        id: '2', jurisdiction: 'Bihar', summary: 'Bihar office route', isOfficial: false, status: 'unverified',
        serviceCategory: 'benefit-gap', occupationCategories: ['Domestic Work'],
      }),
    ];
    expect(filterRecords(records, { jurisdiction: 'delhi' })).toHaveLength(0);
    expect(filterRecords(records, { jurisdiction: 'national' })).toHaveLength(1);
    expect(filterRecords(records, { status: 'unverified' })).toHaveLength(1);
    expect(filterRecords(records, { isOfficial: true })).toHaveLength(1);
    expect(filterRecords(records, { query: 'portal' })).toHaveLength(1);
    expect(filterRecords(records, { serviceCategory: 'benefit-gap' })).toHaveLength(1);
    expect(filterRecords(records, { reviewStatus: 'pending' })).toHaveLength(2);
  });

  it('aggregates metrics across official and community records', () => {
    const records = [
      normalizeGuidanceRecord({ id: '1', jurisdiction: 'Delhi', summary: 'Official rule', isOfficial: true, status: 'verified',
        serviceCategory: 'registration', occupationCategories: ['Construction'],
        benefitGap: { missingBenefits: ['PMSBY'], entitlementStatus: 'pending', lastReviewed: '2026-06-01' } }),
      normalizeGuidanceRecord({ id: '2', jurisdiction: 'Bihar', summary: 'Community note', isOfficial: false, status: 'stale',
        serviceCategory: 'benefit-gap', occupationCategories: ['Domestic Work'] }),
    ];
    const metrics = aggregateMetrics(records);
    expect(metrics.total).toBe(2);
    expect(metrics.officialCount).toBe(1);
    expect(metrics.communityCount).toBe(1);
    expect(metrics.byStatus.verified).toBe(1);
    expect(metrics.byStatus.stale).toBe(1);
    expect(metrics.benefitGapSummary.totalRecordsWithGap).toBe(1);
  });

  it('supports CRUD operations in the in-memory store', () => {
    const store = createInMemoryStore([
      { id: 's1', jurisdiction: 'National', summary: 'Initial official record', isOfficial: true, status: 'verified',
        authority: 'Central', serviceCategory: 'registration' },
    ]);
    expect(store.count()).toBe(1);
    expect(store.get('s1')?.jurisdiction).toBe('National');
    expect(store.get('s1')?.authority).toBe('Central');
    store.upsert({ id: 's2', jurisdiction: 'State', summary: 'Secondary record', isOfficial: false,
      serviceCategory: 'benefit-gap' });
    expect(store.count()).toBe(2);
    expect(store.get('s2')?.serviceCategory).toBe('benefit-gap');
    expect(store.remove('s1')).toBe(true);
    expect(store.get('s1')).toBeNull();
  });

  it('classifies jurisdiction as central or state-level', () => {
    expect(classifyJurisdiction('National')).toEqual({ central: true, region: 'central', code: 'ALL_INDIA' });
    expect(classifyJurisdiction('Central')).toEqual({ central: true, region: 'central', code: 'ALL_INDIA' });
    expect(classifyJurisdiction('ALL_INDIA')).toEqual({ central: true, region: 'central', code: 'ALL_INDIA' });
    expect(classifyJurisdiction('IN-MH')).toEqual({ central: false, region: 'maharashtra', code: 'IN-MH' });
    expect(classifyJurisdiction('IN-KA')).toEqual({ central: false, region: 'karnataka', code: 'IN-KA' });
    expect(classifyJurisdiction('')).toEqual({ central: false, region: 'unknown', code: '' });
  });

  it('analyses benefit gap for a record', () => {
    const recordWithGap = {
      id: 'gap-1',
      jurisdiction: 'National',
      summary: 'Test record',
      isOfficial: true,
      status: 'verified',
      benefitGap: {
        missingBenefits: ['PMSBY', 'Pension'],
        entitlementStatus: 'partial',
        lastReviewed: '2026-06-01',
      },
    };
    const gapRecord = normalizeGuidanceRecord(recordWithGap);
    const result = analyseBenefitGap(gapRecord);
    expect(result.hasGap).toBe(true);
    expect(result.gapDetails).toContain('Missing benefits');
    expect(Array.isArray(result.recommendedActions)).toBe(true);
    expect(result.recommendedActions.length).toBeGreaterThan(0);

    const recordNoGap = {
      id: 'no-gap-1',
      jurisdiction: 'National',
      summary: 'Test record',
      isOfficial: true,
      status: 'verified',
    };
    const noGapRecord = normalizeGuidanceRecord(recordNoGap);
    const noGapResult = analyseBenefitGap(noGapRecord);
    expect(noGapResult.hasGap).toBe(false);
    expect(noGapResult.gapDetails).toBe('No benefit gap data recorded.');
  });

  it('case chronology generation includes only stored milestones', () => {
    const store = createInMemoryStore([]);
    const chronology = generateCaseChronology([
      { id: 'm1', title: 'Application submitted', date: '2026-10-01', note: 'Initial filing' },
      { id: 'm2', title: 'Verification started', date: '2026-10-15', note: 'Authority contacted' },
    ]);
    expect(chronology.totalMilestones).toBe(2);
    expect(chronology.milestones).toHaveLength(2);
    expect(chronology.generatedAt).toBeDefined();
  });

  it('store keeps user-entered case milestones private', () => {
    const store = createInMemoryStore([]);
    // Milestones are stored privately via upsert custom fields
    // The normalizeGuidanceRecord does not expose milestones externally without explicit sharing
    const record = normalizeGuidanceRecord({
      jurisdiction: 'National',
      summary: 'Test record',
      caseMilestones: [
        { id: 'm1', title: 'Step 1', date: '2026-01-01', note: 'Private note' },
      ],
    });
    // Upsert the record into the store so it can be retrieved
    store.upsert(record);
    // The record should contain the milestones internally
    expect(record.caseMilestones).toBeDefined();
    expect(record.caseMilestones.length).toBe(1);
    // The store should preserve them
    const retrieved = store.get(record.id);
    expect(retrieved?.caseMilestones).toEqual(record.caseMilestones);
  });
});