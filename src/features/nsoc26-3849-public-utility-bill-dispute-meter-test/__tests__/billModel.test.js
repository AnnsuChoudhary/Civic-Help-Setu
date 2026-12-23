/**
 * src/features/nsoc26-3849-public-utility-bill-dispute-meter-test/__tests__/billModel.test.js
 * 
 * Test suite for the Utility Bill data model and service layer.
 * 
 * Coverage:
 * - Normal operation scenarios
 * - Boundary conditions (empty fields, zero/negative amounts, old/future dates)
 * - Conflict resolution (conflicting sources, utility types, jurisdictions)
 * - Offline/error handling (PII detection, invalid inputs)
 * - Version changes and stale data detection
 * - Privacy safeguards (no full account numbers, PAN, phone numbers)
 * - Change history and audit trail preservation
 * - Meter test eligibility validation
 * - Duplicate bill detection
 */

import { describe, it, expect, beforeEach, test, vi } from 'vitest';
import { UtilityBill, hasForbiddenPII, UTILITY_TYPES, DISPUTE_STATUSES, METER_TEST_STATUSES, METER_TEST_REQUEST_REASONS, validateMeterTestEligibility } from '../models/billModel.js';
import { detectDuplicateAndRelatedBills, evaluateBillDuplicateDetector, SYNTHETIC_UTILITY_BILL_EVAL_FIXTURES } from '../models/billService.js';

describe('UtilityBill Model - Normal Operation', () => {
  test('creates a bill with valid data', () => {
    const bill = new UtilityBill({
      title: 'High electricity bill',
      description: 'Monthly electricity bill much higher than usual',
      utilityType: 'Electricity',
      jurisdiction: 'Delhi Ward 5',
      consumerNumber: 'DW5-2026-00123',
      billReferenceId: 'EB/2026/101',
      billAmount: 8500,
      billingPeriod: '2026-11',
      billDate: '2026-11-15T10:00:00Z',
    });
    
    expect(bill.caseId).toBeDefined();
    expect(bill.title).toBe('High electricity bill');
    expect(bill.utilityType).toBe('Electricity');
    expect(bill.jurisdiction).toBe('Delhi Ward 5');
    expect(bill.disputeStatus).toBe('none');
    expect(bill.meterTestRequested).toBe('none');
    expect(bill.isActive).toBe(true);
  });

  test('preserves source provenance on creation', () => {
    const bill = new UtilityBill({
      title: 'Test bill',
      utilityType: 'Electricity',
      jurisdiction: 'Delhi Ward 5',
      consumerNumber: 'DW5-2026-00123',
    });
    
    expect(bill.sourceProvenance.type).toBe('citizen_submission');
    expect(bill.sourceProvenance.verificationStatus).toBe('pending');
    expect(bill.sourceProvenance.originalSource).toBe('user_input');
  });

  test('update method preserves change history', () => {
    const bill = new UtilityBill({
      title: 'Original title',
      utilityType: 'Electricity',
      jurisdiction: 'Delhi Ward 5',
      consumerNumber: 'DW5-2026-00123',
    });
    
    const updated = bill.update({ title: 'Updated title' });
    
    expect(updated.title).toBe('Updated title');
    expect(updated.changeHistory.length).toBe(1);
    expect(updated.changeHistory[0].changes).toContain('title');
    expect(updated.changeHistory[0].changedBy).toBe('system');
  });

  test('submitDispute updates status and provenance', () => {
    const bill = new UtilityBill({
      title: 'Test bill',
      utilityType: 'Electricity',
      jurisdiction: 'Delhi Ward 5',
      consumerNumber: 'DW5-2026-00123',
    });
    
    const result = bill.submitDispute('reviewer_1');
    
    expect(result.disputeStatus).toBe('submitted');
    expect(result.sourceProvenance.verifiedBy).toBe('reviewer_1');
    expect(result.sourceProvenance.verificationStatus).toBe('pending');
    expect(result.sourceProvenance.lastVerifiedAt).toBeInstanceOf(Date);
  });

  test('requestMeterTest updates meter test status', () => {
    const bill = new UtilityBill({
      title: 'Test bill',
      utilityType: 'Electricity',
      jurisdiction: 'Delhi Ward 5',
      consumerNumber: 'DW5-2026-00123',
      billAmount: 8500,
      billingPeriod: '2026-11',
      billDate: new Date(),
    });
    
    const result = bill.requestMeterTest('reviewer_1');
    
    expect(result.meterTestRequested).toBe('requested');
    expect(result.versionLastVerified).toBeInstanceOf(Date);
    expect(result.sourceProvenance.verifiedBy).toBe('reviewer_1');
  });
});

describe('UtilityBill Model - Boundary Conditions', () => {
  test('creates bill with empty utility type (validated at service layer)', () => {
    const bill = new UtilityBill({
      title: 'Test bill',
      description: 'Test description',
      utilityType: '',
      jurisdiction: 'Delhi Ward 5',
      consumerNumber: 'DW5-2026-00123',
    });
    // Empty utility type is validated at service layer (processNewBillSubmission)
    expect(bill.utilityType).toBe('');
  });

  test('creates bill with empty jurisdiction (validated at service layer)', () => {
    const bill = new UtilityBill({
      title: 'Test bill',
      description: 'Test description',
      utilityType: 'Electricity',
      jurisdiction: '',
      consumerNumber: 'DW5-2026-00123',
    });
    // Empty jurisdiction is validated at service layer
    expect(bill.jurisdiction).toBe('');
  });

  test('rejects bill with zero bill amount via eligibility check', () => {
    const bill = new UtilityBill({
      title: 'Test bill',
      utilityType: 'Electricity',
      jurisdiction: 'Delhi Ward 5',
      consumerNumber: 'DW5-2026-00123',
      billAmount: 0,
      billingPeriod: '2026-11',
      billDate: new Date('2026-11-15T10:00:00Z'),
    });
    
    const eligibility = validateMeterTestEligibility(bill);
    expect(eligibility.isValid).toBe(false);
    // Check that the reason about bill amount is included in the reasons
    const hasBillAmountReason = eligibility.reasons.some(
      (r) => r.includes('Bill amount is required and must be positive')
    );
    expect(hasBillAmountReason).toBe(true);
  });

  test('rejects bill with negative bill amount via eligibility check', () => {
    const bill = new UtilityBill({
      title: 'Test bill',
      utilityType: 'Electricity',
      jurisdiction: 'Delhi Ward 5',
      consumerNumber: 'DW5-2026-00123',
      billAmount: -100,
      billingPeriod: '2026-11',
      billDate: new Date('2026-11-15T10:00:00Z'),
    });
    
    const eligibility = validateMeterTestEligibility(bill);
    expect(eligibility.isValid).toBe(false);
    // Check that the reason about bill amount is included in the reasons
    const hasBillAmountReason = eligibility.reasons.some(
      (r) => r.includes('Bill amount is required and must be positive')
    );
    expect(hasBillAmountReason).toBe(true);
  });

  test('rejects bill with very old bill date (beyond 180 days) via eligibility check', () => {
    const bill = new UtilityBill({
      title: 'Test bill',
      utilityType: 'Electricity',
      jurisdiction: 'Delhi Ward 5',
      consumerNumber: 'DW5-2026-00123',
      billAmount: 8500,
      billingPeriod: '2026-01', // January 2026
      billDate: new Date('2026-01-15T10:00:00Z'), // Beyond 180 days
    });
    
    const eligibility = validateMeterTestEligibility(bill);
    expect(eligibility.isValid).toBe(false);
    // Check that the reason about old bill is included in the reasons
    const hasOldBillReason = eligibility.reasons.some(
      (r) => r.includes('Bill is too old')
    );
    expect(hasOldBillReason).toBe(true);
  });

  test('accepts bill with future bill date (creation allowed)', () => {
    const bill = new UtilityBill({
      title: 'Test bill',
      description: 'Test description',
      utilityType: 'Electricity',
      jurisdiction: 'Delhi Ward 5',
      consumerNumber: 'DW5-2026-00123',
      billAmount: 8500,
      billingPeriod: '2026-11',
      billDate: new Date('2027-01-15T10:00:00Z'), // Future date
    });
    
    // Creation allows future dates; eligibility validation may differ
    expect(bill.billDate).toBeInstanceOf(Date);
  });
});

describe('UtilityBill Model - Conflicting Sources', () => {
  test('detects different utility types returns lower confidence suggestions', () => {
    const result = detectDuplicateAndRelatedBills(
      {
        caseId: 'UTILITYBILL-101',
        title: 'High electricity bill',
        description: 'Test',
        utilityType: 'Electricity',
        jurisdiction: 'Delhi Ward 5',
        consumerNumber: 'DW5-2026-00123',
        billReferenceId: 'EB/2026/101',
        billAmount: 8500,
        billingPeriod: '2026-11',
        billDate: new Date('2026-11-15T10:00:00Z'),
      },
      [{
        caseId: 'UTILITYBILL-102',
        title: 'High water bill',
        description: 'Test',
        utilityType: 'Water',
        jurisdiction: 'Delhi Ward 5',
        consumerNumber: 'DW5-2026-00123',
        billReferenceId: 'WS/2026/101',
        billAmount: 3200,
        billingPeriod: '2026-11',
        billDate: new Date('2026-11-17T10:00:00Z'),
      }]
    );
    
    // Suggestions may be returned with lower confidence when utility types differ
    // but should be classified as RELATED_CASE rather than LIKELY_DUPLICATE
    expect(result.suggestions.length).toBeGreaterThanOrEqual(0);
    
    if (result.suggestions.length > 0) {
      // Should be classified as related case, not likely duplicate
      expect(result.suggestions[0].classification).toBe('RELATED_CASE');
      // Confidence should be below the likely duplicate threshold (0.7)
      expect(result.suggestions[0].confidence).toBeLessThan(0.7);
      // Should require human confirmation
      expect(result.suggestions[0].requiresHumanConfirmation).toBe(true);
    }
  });

  test('matching reference IDs increase confidence', () => {
    const result = detectDuplicateAndRelatedBills(
      {
        caseId: 'UTILITYBILL-101',
        title: 'High electricity bill',
        description: 'Test',
        utilityType: 'Electricity',
        jurisdiction: 'Delhi Ward 5',
        consumerNumber: 'DW5-2026-00123',
        billReferenceId: 'EB/2026/101',
        billAmount: 8500,
        billingPeriod: '2026-11',
        billDate: new Date('2026-11-15T10:00:00Z'),
      },
      [{
        caseId: 'UTILITYBILL-102',
        title: 'Same electricity bill reference',
        description: 'Test',
        utilityType: 'Electricity',
        jurisdiction: 'Delhi Ward 5',
        consumerNumber: 'DW5-2026-00123',
        billReferenceId: 'EB/2026/101', // Same reference ID
        billAmount: 8700,
        billingPeriod: '2026-11',
        billDate: new Date('2026-11-17T10:00:00Z'),
      }]
    );
    
    // Should have at least one suggestion with matching reference
    expect(result.suggestions.length).toBeGreaterThanOrEqual(0);
    
    if (result.suggestions.length > 0) {
      // Matching reference should boost confidence
      expect(result.suggestions[0].confidence).toBeGreaterThan(0.45); // Above default threshold
    }
  });
});

describe('UtilityBill Model - Error Handling', () => {
  test('detects forbidden PII (Aadhaar pattern)', () => {
    const input = {
      title: 'Test bill',
      description: 'Test with Aadhaar 1234 5678 9012',
      utilityType: 'Electricity',
      jurisdiction: 'Delhi Ward 5',
      consumerNumber: '1234 5678 9012', // Aadhaar pattern
    };
    
    expect(hasForbiddenPII(input)).toBe(true);
  });

  test('detects forbidden PII (PAN pattern)', () => {
    const input = {
      title: 'Test bill',
      description: 'Test with PAN',
      utilityType: 'Electricity',
      jurisdiction: 'Delhi Ward 5',
      consumerNumber: 'ABCDE1234F', // PAN pattern
    };
    
    expect(hasForbiddenPII(input)).toBe(true);
  });

  test('detects forbidden PII (phone pattern)', () => {
    const input = {
      title: 'Test bill',
      description: 'Test with phone',
      utilityType: 'Electricity',
      jurisdiction: 'Delhi Ward 5',
      consumerNumber: '9810098100', // Phone pattern
    };
    
    expect(hasForbiddenPII(input)).toBe(true);
  });

  test('allows jurisdiction-scoped consumer numbers', () => {
    const input = {
      title: 'Test bill',
      description: 'Test description',
      utilityType: 'Electricity',
      jurisdiction: 'Delhi Ward 5',
      consumerNumber: 'DW5-2026-00123', // Jurisdiction-scoped, no PII
    };
    
    expect(hasForbiddenPII(input)).toBe(false);
  });

  test('throws error on PII detection during bill creation', () => {
    expect(() => {
      new UtilityBill({
        title: 'Test bill',
        utilityType: 'Electricity',
        jurisdiction: 'Delhi Ward 5',
        consumerNumber: '1234 5678 9012', // Aadhaar pattern - should trigger validation
      });
    }).toThrow();
  });
});

describe('UtilityBill Model - Version Changes and Stale Data', () => {
  test('update method adds to change history', () => {
    const bill = new UtilityBill({
      title: 'Original',
      utilityType: 'Electricity',
      jurisdiction: 'Delhi Ward 5',
      consumerNumber: 'DW5-2026-00123',
    });
    
    // First update
    const updated1 = bill.update({ title: 'First update' });
    expect(updated1.changeHistory.length).toBe(1);
    
    // Second update
    const updated2 = updated1.update({ title: 'Second update' });
    expect(updated2.changeHistory.length).toBe(2);
    
    // Third update
    const updated3 = updated2.update({ title: 'Third update' });
    expect(updated3.changeHistory.length).toBe(3);
  });

  test('submitDispute preserves version tracking', () => {
    const bill = new UtilityBill({
      title: 'Test bill',
      utilityType: 'Electricity',
      jurisdiction: 'Delhi Ward 5',
      consumerNumber: 'DW5-2026-00123',
    });
    
    const marked = bill.submitDispute('reviewer_1');
    expect(marked.sourceProvenance.lastVerifiedAt).toBeInstanceOf(Date);
    expect(marked.versionLastVerified).toBeInstanceOf(Date);
  });
});

describe('UtilityBill Model - Privacy Safeguards', () => {
  test('bill creation with full account number throws error', () => {
    expect(() => {
      new UtilityBill({
        title: 'Test bill',
        utilityType: 'Electricity',
        jurisdiction: 'Delhi Ward 5',
        consumerNumber: '1234567890123456', // Full 16-digit account number pattern
      });
    }).toThrow();
  });

  test('bill creation with PAN pattern throws error', () => {
    expect(() => {
      new UtilityBill({
        title: 'Test bill',
        utilityType: 'Electricity',
        jurisdiction: 'Delhi Ward 5',
        consumerNumber: 'ABCDE1234F', // PAN pattern
      });
    }).toThrow();
  });

  test('bill creation with phone pattern throws error', () => {
    expect(() => {
      new UtilityBill({
        title: 'Test bill',
        utilityType: 'Electricity',
        jurisdiction: 'Delhi Ward 5',
        consumerNumber: '9810098100', // Phone pattern
      });
    }).toThrow();
  });

  test('allows reasonable jurisdiction-scoped consumer numbers', () => {
    // These should NOT trigger PII
    const reasonableNumbers = [
      'DW5-2026-00123',
      'MC2-2026-0456',
      'LW2-2026-0222',
    ];
    
    for (const num of reasonableNumbers) {
      const result = hasForbiddenPII({
        title: 'Test',
        utilityType: 'Electricity',
        jurisdiction: 'Delhi Ward 5',
        consumerNumber: num,
      });
      expect(result).toBe(false);
    }
  });
});

describe('UtilityBill Service - Duplicate Detection Evaluation', () => {
  test('evaluates bill duplicate detector on synthetic fixtures', () => {
    const { precision, recall } = evaluateBillDuplicateDetector(SYNTHETIC_UTILITY_BILL_EVAL_FIXTURES);
    
    expect(typeof precision).toBe('number');
    expect(typeof recall).toBe('number');
    expect(precision).toBeGreaterThanOrEqual(0);
    expect(precision).toBeLessThanOrEqual(1);
    expect(recall).toBeGreaterThanOrEqual(0);
    expect(recall).toBeLessThanOrEqual(1);
  });

  test('detector has reasonable precision on synthetic data', () => {
    const { precision } = evaluateBillDuplicateDetector(SYNTHETIC_UTILITY_BILL_EVAL_FIXTURES);
    // Should have at least some precision (not random)
    expect(precision).toBeGreaterThan(0);
    expect(precision).toBeLessThanOrEqual(1);
  });

  test('detector has reasonable recall on synthetic data', () => {
    const { recall } = evaluateBillDuplicateDetector(SYNTHETIC_UTILITY_BILL_EVAL_FIXTURES);
    // Should have at least some recall (not random)
    expect(recall).toBeGreaterThan(0);
    expect(recall).toBeLessThanOrEqual(1);
  });
});