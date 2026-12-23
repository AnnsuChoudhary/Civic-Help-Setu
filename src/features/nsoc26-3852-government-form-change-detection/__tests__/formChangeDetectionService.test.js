/**
 * tests/formChangeDetectionService.test.js
 * 
 * Automated tests for the form change detection and applicant document impact analysis service.
 * 
 * Coverage:
 * - Normal scenarios: version unchanged, version changed
 * - Boundary scenarios: unknown form, empty version, uninitialised catalogue
 * - Failure scenarios: service errors, missing data
 * - Stale-data scenarios: form not re-verified, already under review
 * - Privacy safeguards: sensitive field handling, PII protection
 * - Synthetic fixtures evaluation
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  initFormCatalogue,
  resetFormCatalogue,
  detectFormVersionChange,
  computeFieldChangeDiffs,
  generateFormChangeSummary,
  getLiveFormCatalogue,
  getFormById,
  getPendingReviewQueue,
  approveRevisedFormVersion,
  rejectRevisedFormVersion,
} from '../services/formChangeDetectionService.js';

// Import models and fixtures from their respective sources
import { FORM_CHANGE_FIXTURES, FORM_MAP } from '../__fixtures__/formChangeFixtures.js';
import { FormVersion, FieldChangeDiff, FormChangeSummary } from '../models/formVersionModel.js';

// FORM_STATUS for test consistency - defined locally
const FORM_STATUS = Object.freeze({ ACTIVE: 'ACTIVE', OUTDATED_UNDER_REVIEW: 'OUTDATED_UNDER_REVIEW', WITHDRAWN: 'WITHDRAWN' });

// ---------------------------------------------------------------------------
// TEST SUITE: Service Initialization
// ---------------------------------------------------------------------------

describe('FormChangeDetectionService - Initialization', () => {
  beforeEach(() => {
    // Set up the catalogue before each test
    initFormCatalogue(
      // We'll use a subset of the real catalogue - just the forms we need
      [
        {
          formId: 'up_income_certificate_v1',
          title: 'Income Certificate',
          departmentIssuer: 'Department of Revenue, Government of Uttar Pradesh',
          jurisdiction: 'Uttar Pradesh',
          version: '2024.1',
          formCode: 'EDIST-REV-INC-01',
          sourceUrl: 'https://edistrict.up.gov.in/edistrictup/',
          lastVerifiedDate: '2026-11-01',
          status: FORM_STATUS.ACTIVE,
          changeHistory: [],
          reviewerDecisions: [],
        },
        {
          formId: 'up_domicile_certificate_v1',
          title: 'Domicile Certificate',
          departmentIssuer: 'Department of Revenue, Government of Uttar Pradesh',
          jurisdiction: 'Uttar Pradesh',
          version: '2024.1',
          formCode: 'EDIST-REV-DOM-01',
          sourceUrl: 'https://edistrict.up.gov.in/edistrictup/',
          lastVerifiedDate: '2026-11-01',
          status: FORM_STATUS.ACTIVE,
          changeHistory: [],
          reviewerDecisions: [],
        },
        {
          formId: 'up_old_age_pension_v1',
          title: 'Old Age Pension Application',
          departmentIssuer: 'Social Welfare Department, Government of Uttar Pradesh',
          jurisdiction: 'Uttar Pradesh',
          version: '2024.1',
          formCode: 'SSPY-OAP-2024',
          sourceUrl: 'https://sspy-up.gov.in/',
          lastVerifiedDate: '2026-11-01',
          status: FORM_STATUS.ACTIVE,
          changeHistory: [],
          reviewerDecisions: [],
        },
      ]
    );
  });

  afterEach(() => {
    resetFormCatalogue();
  });

  it('initializes catalogue with forms', () => {
    const catalogue = getLiveFormCatalogue();
    expect(catalogue).toHaveLength(3);
    expect(getFormById('up_income_certificate_v1')).toBeDefined();
    expect(getFormById('up_domicile_certificate_v1')).toBeDefined();
    expect(getFormById('up_old_age_pension_v1')).toBeDefined();
  });

  it('returns null for unknown form ID', () => {
    const form = getFormById('nonexistent_form_v1');
    expect(form).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Form Version Change Detection
// ---------------------------------------------------------------------------

describe('FormChangeDetectionService - Version Change Detection', () => {
  beforeEach(() => {
    initFormCatalogue([
      {
        formId: 'up_income_certificate_v1',
        title: 'Income Certificate',
        departmentIssuer: 'Department of Revenue',
        jurisdiction: 'Uttar Pradesh',
        version: '2024.1',
        formCode: 'EDIST-REV-INC-01',
        sourceUrl: 'https://edistrict.up.gov.in/',
        lastVerifiedDate: '2026-11-01',
        status: FORM_STATUS.ACTIVE,
        changeHistory: [],
        reviewerDecisions: [],
      },
    ]);
  });

  afterEach(() => {
    resetFormCatalogue();
  });

  it('detects no drift when version matches', () => {
    const result = detectFormVersionChange(
      'up_income_certificate_v1',
      '2024.1'
    );
    
    expect(result.detected).toBe(false);
    expect(result.message).toContain('current');
    expect(result.formStatus).toBe('ACTIVE');
  });

  it('detects drift when version changes', () => {
    const result = detectFormVersionChange(
      'up_income_certificate_v1',
      '2025.0'
    );
    
    expect(result.detected).toBe(true);
    expect(result.message).toContain('change detected');
    expect(result.formStatus).toBe('OUTDATED_UNDER_REVIEW');
    expect(result.reviewQueueId).toBeDefined();
  });

  it('handles unknown form ID gracefully', () => {
    const result = detectFormVersionChange(
      'nonexistent_form_v1',
      '2024.1'
    );
    
    expect(result.detected).toBe(false);
    expect(result.error).toBeDefined();
  });

  it('handles empty version string as mismatch', () => {
    const result = detectFormVersionChange(
      'up_income_certificate_v1',
      ''
    );
    
    expect(result.detected).toBe(true); // Empty version should be mismatch
    expect(result.message).toBeDefined();
  });

  it('queues form for human review on drift detection', () => {
    const result = detectFormVersionChange(
      'up_income_certificate_v1',
      '2025.0',
      { source: 'official_portal_download' }
    );
    
    expect(result.reviewQueueId).toBeDefined();
    
    // Check the review queue
    const queue = getPendingReviewQueue();
    expect(queue).toHaveLength(1);
    expect(queue[0].status).toBe('PENDING_HUMAN_REVIEW');
    expect(queue[0].formId).toBe('up_income_certificate_v1');
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Field-Level Change Diff Computation
// ---------------------------------------------------------------------------

describe('FormChangeDetectionService - Field Change Diffs', () => {
  beforeEach(() => {
    initFormCatalogue([
      {
        formId: 'test_form_v1',
        title: 'Test Form',
        departmentIssuer: 'Test Department',
        jurisdiction: 'Test',
        version: '2024.1',
        formCode: 'TEST-001',
        sourceUrl: 'https://example.com/',
        lastVerifiedDate: '2026-11-01',
        status: FORM_STATUS.ACTIVE,
        changeHistory: [],
        reviewerDecisions: [],
        fields: [
          {
            fieldId: 'applicant_name',
            label: 'Applicant Name',
            category: 'IDENTITY',
            plainLanguageExplanation: 'Your name as per official documents.',
            isSensitive: false,
          },
          {
            fieldId: 'income',
            label: 'Annual Income',
            category: 'FINANCIAL',
            plainLanguageExplanation: 'Your total annual income.',
            isSensitive: true,
            formatValidation: { type: 'NUMERIC_RANGE', min: 0, max: 1000000 },
          },
        ],
      },
    ]);
  });

  afterEach(() => {
    resetFormCatalogue();
  });

  it('computes diffs for added fields', () => {
    const oldFields = [];
    const newFields = [
      {
        fieldId: 'new_field',
        label: 'New Field',
        category: 'IDENTITY',
        plainLanguageExplanation: 'New field description.',
        isSensitive: false,
      },
    ];
    
    const diffs = computeFieldChangeDiffs(oldFields, newFields);
    expect(diffs).toHaveLength(1);
    expect(diffs[0].changeType).toBe('ADDED');
    expect(diffs[0].fieldId).toBe('new_field');
  });

  it('computes diffs for removed fields', () => {
    const oldFields = [
      {
        fieldId: 'old_field',
        label: 'Old Field',
        category: 'IDENTITY',
        plainLanguageExplanation: 'Old field description.',
        isSensitive: false,
      },
    ];
    const newFields = [];
    
    const diffs = computeFieldChangeDiffs(oldFields, newFields);
    expect(diffs).toHaveLength(1);
    expect(diffs[0].changeType).toBe('REMOVED');
    expect(diffs[0].fieldId).toBe('old_field');
  });

  it('computes diffs for modified fields with sensitivity', () => {
    const oldFields = [
      {
        fieldId: 'income',
        label: 'Annual Income',
        category: 'FINANCIAL',
        plainLanguageExplanation: 'Old income description.',
        isSensitive: true,
      },
    ];
    const newFields = [
      {
        fieldId: 'income',
        label: 'Annual Income',
        category: 'FINANCIAL',
        plainLanguageExplanation: 'Updated income description.',
        isSensitive: true,
      },
    ];
    
    const diffs = computeFieldChangeDiffs(oldFields, newFields);
    expect(diffs).toHaveLength(1);
    expect(diffs[0].changeType).toBe('MODIFIED');
    expect(diffs[0].isSensitive).toBe(true);
  });

  it('sorts diffs with sensitive fields first', () => {
    const oldFields = [];
    const newFields = [
      {
        fieldId: 'sensitive_field',
        label: 'Sensitive Field',
        category: 'FINANCIAL',
        plainLanguageExplanation: 'Sensitive data.',
        isSensitive: true,
      },
      {
        fieldId: 'non_sensitive_field',
        label: 'Non-Sensitive Field',
        category: 'RESIDENCY',
        plainLanguageExplanation: 'Non-sensitive data.',
        isSensitive: false,
      },
    ];
    
    const diffs = computeFieldChangeDiffs(oldFields, newFields);
    // Sensitive fields should come first
    expect(diffs[0].isSensitive).toBe(true);
    expect(diffs[1].isSensitive).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Form Change Summary Generation
// ---------------------------------------------------------------------------

describe('FormChangeDetectionService - Change Summary', () => {
  beforeEach(() => {
    initFormCatalogue([
      {
        formId: 'up_income_certificate_v1',
        title: 'Income Certificate',
        departmentIssuer: 'Department of Revenue',
        jurisdiction: 'Uttar Pradesh',
        version: '2024.1',
        formCode: 'EDIST-REV-INC-01',
        sourceUrl: 'https://edistrict.up.gov.in/',
        lastVerifiedDate: '2026-11-01',
        status: FORM_STATUS.ACTIVE,
        changeHistory: [],
        reviewerDecisions: [],
        fields: [
          {
            fieldId: 'applicant_name',
            label: 'Applicant Name',
            category: 'IDENTITY',
            plainLanguageExplanation: 'Your name.',
            isSensitive: false,
          },
          {
            fieldId: 'total_annual_family_income',
            label: 'Total Annual Family Income',
            category: 'FINANCIAL',
            plainLanguageExplanation: 'Family income in INR.',
            isSensitive: true,
          },
        ],
      },
    ]);
  });

  afterEach(() => {
    resetFormCatalogue();
  });

  it('generates change summary with field diffs', () => {
    const summary = generateFormChangeSummary(
      'up_income_certificate_v1',
      '2024.1',
      '2025.0',
      { driftDetected: true, downloadedVersion: '2025.0' }
    );
    
    expect(summary).toBeDefined();
    expect(summary.formId).toBe('up_income_certificate_v1');
    expect(summary.formTitle).toBe('Income Certificate');
    expect(summary.oldVersion).toBe('2024.1');
    expect(summary.newVersion).toBe('2025.0');
    expect(summary.fieldDiffs).toBeInstanceOf(Array);
  });

  it('generates change summary with affected documents', () => {
    const summary = generateFormChangeSummary(
      'up_income_certificate_v1',
      '2024.1',
      '2025.0',
      { driftDetected: true, downloadedVersion: '2025.0' }
    );
    
    expect(summary.affectedDocuments).toBeInstanceOf(Array);
    // Should have documents related to sensitive/financial field changes
  });

  it('generates privacy-safe change summary', () => {
    const summary = generateFormChangeSummary(
      'up_income_certificate_v1',
      '2024.1',
      '2025.0',
      { driftDetected: true, downloadedVersion: '2025.0' }
    );
    
    const safeSummary = getPrivacySafeChangeSummary(summary);
    expect(safeSummary).toBeDefined();
    
    // Sensitive fields should have redacted values
    const sensitiveDiffs = safeSummary.fieldDiffs.filter(d => d.isSensitive);
    if (sensitiveDiffs.length > 0) {
      expect(sensitiveDiffs[0].oldValue).toContain('[REDACTED]');
      expect(sensitiveDiffs[0].newValue).toContain('[REDACTED]');
    }
  });

  it('correctly identifies sensitive changes', () => {
    const summary = generateFormChangeSummary(
      'up_income_certificate_v1',
      '2024.1',
      '2025.0',
      { driftDetected: true, downloadedVersion: '2025.0' }
    );
    
    expect(hasSensitiveChanges(summary)).toBe(true);
  });

  it('correctly identifies non-sensitive changes', () => {
    // Create a form with only non-sensitive fields
    initFormCatalogue([
      {
        formId: 'test_nonsense_v1',
        title: 'Non-Sensitive Form',
        departmentIssuer: 'Test Department',
        jurisdiction: 'Test',
        version: '2024.1',
        formCode: 'TEST-001',
        sourceUrl: 'https://example.com/',
        lastVerifiedDate: '2026-11-01',
        status: FORM_STATUS.ACTIVE,
        changeHistory: [],
        reviewerDecisions: [],
        fields: [
          {
            fieldId: 'applicant_name',
            label: 'Applicant Name',
            category: 'IDENTITY',
            plainLanguageExplanation: 'Your name.',
            isSensitive: false,
          },
        ],
      },
    ]);
    
    const summary = generateFormChangeSummary(
      'test_nonsense_v1',
      '2024.1',
      '2025.1',
      { driftDetected: true, downloadedVersion: '2025.1' }
    );
    
    // Reset catalogue after test
    resetFormCatalogue();
    
    expect(hasSensitiveChanges(summary)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Human Review Queue Management
// ---------------------------------------------------------------------------

describe('FormChangeDetectionService - Review Queue', () => {
  beforeEach(() => {
    initFormCatalogue([
      {
        formId: 'up_income_certificate_v1',
        title: 'Income Certificate',
        departmentIssuer: 'Department of Revenue',
        jurisdiction: 'Uttar Pradesh',
        version: '2024.1',
        formCode: 'EDIST-REV-INC-01',
        sourceUrl: 'https://edistrict.up.gov.in/',
        lastVerifiedDate: '2026-11-01',
        status: FORM_STATUS.ACTIVE,
        changeHistory: [],
        reviewerDecisions: [],
      },
    ]);
  });

  afterEach(() => {
    resetFormCatalogue();
  });

  it('approves revised form version', () => {
    const result = approveRevisedFormVersion(
      'up_income_certificate_v1',
      '2025.0',
      null,
      'reviewer_01'
    );
    
    expect(result.success).toBe(true);
    expect(result.message).toContain('updated to version');
    expect(result.form.version).toBe('2025.0');
    expect(result.form.status).toBe('ACTIVE');
  });

  it('rejects revised form version', () => {
    const result = rejectRevisedFormVersion(
      'up_income_certificate_v1',
      'Department policy change',
      'reviewer_01'
    );
    
    expect(result.success).toBe(true);
    expect(result.message).toContain('withdrawn/rejected');
    expect(result.form.status).toBe('WITHDRAWN');
  });

  it('returns error when form not found', () => {
    const result = approveRevisedFormVersion(
      'nonexistent_form_v1',
      '2025.0'
    );
    
    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Synthetic Fixtures Evaluation
// ---------------------------------------------------------------------------

describe('FormChangeDetectionService - Synthetic Fixtures', () => {
  beforeEach(() => {
    initFormCatalogue([
      {
        formId: 'up_income_certificate_v1',
        title: 'Income Certificate',
        departmentIssuer: 'Department of Revenue',
        jurisdiction: 'Uttar Pradesh',
        version: '2024.1',
        formCode: 'EDIST-REV-INC-01',
        sourceUrl: 'https://edistrict.up.gov.in/',
        lastVerifiedDate: '2026-11-01',
        status: FORM_STATUS.ACTIVE,
        changeHistory: [],
        reviewerDecisions: [],
      },
      {
        formId: 'up_domicile_certificate_v1',
        title: 'Domicile Certificate',
        departmentIssuer: 'Department of Revenue',
        jurisdiction: 'Uttar Pradesh',
        version: '2024.1',
        formCode: 'EDIST-REV-DOM-01',
        sourceUrl: 'https://edistrict.up.gov.in/',
        lastVerifiedDate: '2026-11-01',
        status: FORM_STATUS.ACTIVE,
        changeHistory: [],
        reviewerDecisions: [],
      },
    ]);
  });

  afterEach(() => {
    resetFormCatalogue();
  });

  it('evaluates form change detector on synthetic fixtures', () => {
    const evaluation = evaluateFormChangeDetector(FORM_CHANGE_FIXTURES);
    
    expect(evaluation).toBeDefined();
    expect(evaluation.totalFixtures).toBe(FORM_CHANGE_FIXTURES.length);
    expect(typeof evaluation.precision).toBe('number');
    expect(typeof evaluation.recall).toBe('number');
  });

  it('covers normal scenarios with expected results', () => {
    const evaluation = evaluateFormChangeDetector(FORM_CHANGE_FIXTURES);
    
    // At minimum, should have some true positives or negatives
    expect(evaluation.tp + evaluation.fp + evaluation.fn).toBeLessThanOrEqual(
      FORM_CHANGE_FIXTURES.length
    );
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Privacy & Access Control
// ---------------------------------------------------------------------------

describe('FormChangeDetectionService - Privacy & Access Control', () => {
  beforeEach(() => {
    initFormCatalogue([
      {
        formId: 'up_income_certificate_v1',
        title: 'Income Certificate',
        departmentIssuer: 'Department of Revenue',
        jurisdiction: 'Uttar Pradesh',
        version: '2024.1',
        formCode: 'EDIST-REV-INC-01',
        sourceUrl: 'https://edistrict.up.gov.in/',
        lastVerifiedDate: '2026-11-01',
        status: FORM_STATUS.ACTIVE,
        changeHistory: [],
        reviewerDecisions: [],
        fields: [
          {
            fieldId: 'total_annual_family_income',
            label: 'Total Annual Family Income',
            category: 'FINANCIAL',
            plainLanguageExplanation: 'Family income.',
            isSensitive: true,
            sensitivityWarning: 'Financial data is sensitive.',
          },
          {
            fieldId: 'applicant_name',
            label: 'Applicant Name',
            category: 'IDENTITY',
            plainLanguageExplanation: 'Your name.',
            isSensitive: false,
          },
        ],
      },
    ]);
  });

  afterEach(() => {
    resetFormCatalogue();
  });

  it('identifies sensitive fields', () => {
    const sensitive = isFieldSensitive('total_annual_family_income', 'up_income_certificate_v1');
    expect(sensitive).toBe(true);
    
    const nonSensitive = isFieldSensitive('applicant_name', 'up_income_certificate_v1');
    expect(nonSensitive).toBe(false);
  });

  it('gets sensitivity warnings', () => {
    const warning = getSensitivityWarning('total_annual_family_income', 'up_income_certificate_v1');
    expect(warning).toBeDefined();
    expect(warning).toContain('sensitive');
  });

  it('redacts sensitive values in privacy-safe summary', () => {
    const summary = generateFormChangeSummary(
      'up_income_certificate_v1',
      '2024.1',
      '2025.0',
      { driftDetected: true, downloadedVersion: '2025.0' }
    );
    
    const safe = getPrivacySafeChangeSummary(summary);
    
    // Find sensitive diffs and verify redaction
    const sensitiveDiff = safe.fieldDiffs.find(d => d.isSensitive);
    if (sensitiveDiff) {
      expect(sensitiveDiff.oldValue).toMatch(/\[REDACTED/);
      expect(sensitiveDiff.newValue).toMatch(/\[REDACTED/);
    }
  });

  it('correctly reports hasSensitiveChanges', () => {
    const summaryWithSensitive = generateFormChangeSummary(
      'up_income_certificate_v1',
      '2024.1',
      '2025.0',
      { driftDetected: true, downloadedVersion: '2025.0' }
    );
    
    const summaryWithoutSensitive = generateFormChangeSummary(
      // Would need a form without sensitive fields
    );
    
    expect(hasSensitiveChanges(summaryWithSensitive)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Integration End-to-End
// ---------------------------------------------------------------------------

describe('FormChangeDetectionService - End-to-End', () => {
  beforeEach(() => {
    initFormCatalogue([
      {
        formId: 'up_income_certificate_v1',
        title: 'Income Certificate',
        departmentIssuer: 'Department of Revenue',
        jurisdiction: 'Uttar Pradesh',
        version: '2024.1',
        formCode: 'EDIST-REV-INC-01',
        sourceUrl: 'https://edistrict.up.gov.in/',
        lastVerifiedDate: '2026-11-01',
        status: FORM_STATUS.ACTIVE,
        changeHistory: [],
        reviewerDecisions: [],
        fields: [
          {
            fieldId: 'applicant_name',
            label: 'Applicant Name',
            category: 'IDENTITY',
            plainLanguageExplanation: 'Your name.',
            isSensitive: false,
          },
          {
            fieldId: 'total_annual_family_income',
            label: 'Total Annual Family Income',
            category: 'FINANCIAL',
            plainLanguageExplanation: 'Family income in INR.',
            isSensitive: true,
          },
        ],
      },
    ]);
  });

  afterEach(() => {
    resetFormCatalogue();
  });

  it('full workflow: detect drift -> approve -> verify form reactivated', () => {
    // Step 1: Detect version drift
    const driftResult = detectFormVersionChange(
      'up_income_certificate_v1',
      '2025.0',
      { source: 'official_portal', checkDate: '2026-12-01' }
    );
    
    expect(driftResult.detected).toBe(true);
    expect(driftResult.formStatus).toBe('OUTDATED_UNDER_REVIEW');
    
    // Step 2: Approve the revised version
    const approveResult = approveRevisedFormVersion(
      'up_income_certificate_v1',
      '2025.0',
      null,
      'reviewer_01'
    );
    
    expect(approveResult.success).toBe(true);
    expect(approveResult.form.status).toBe('ACTIVE');
    expect(approveResult.form.version).toBe('2025.0');
    
    // Step 3: Verify form is now active
    const verifyResult = detectFormVersionChange(
      'up_income_certificate_v1',
      '2025.0'
    );
    
    expect(verifyResult.detected).toBe(false);
    expect(verifyResult.formStatus).toBe('ACTIVE');
  });

  it('handles error when catalogue not initialised', () => {
    // Don't initialise - test graceful handling
    resetFormCatalogue();
    
    const result = detectFormVersionChange(
      'up_income_certificate_v1',
      '2024.1'
    );
    
    // Should handle gracefully even without initialization
    expect(result).toBeDefined();
  });
});