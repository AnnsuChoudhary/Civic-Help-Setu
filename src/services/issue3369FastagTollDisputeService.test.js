import { describe, expect, it } from 'vitest';
import {
  OFFICIAL_FASTAG_SOURCES,
  DISPUTE_CATEGORIES,
  POLICY_VS_DISCRETION_NOTE,
  PRIVACY_NOTICE,
  DISPUTE_CHECKLIST,
  getFastagDisputeGuidance,
} from './issue3369FastagTollDisputeService';

describe('issue3369FastagTollDisputeService', () => {
  it('separates exemption categories, technical tag issues, and disputed deductions', () => {
    const all = getFastagDisputeGuidance();
    expect(all.routes.map((r) => r.category)).toEqual([
      DISPUTE_CATEGORIES.EXEMPTION_CATEGORY,
      DISPUTE_CATEGORIES.TECHNICAL_TAG_ISSUE,
      DISPUTE_CATEGORIES.DISPUTED_DEDUCTION,
    ]);
    expect(all.policyVsDiscretionNote).toBe(POLICY_VS_DISCRETION_NOTE);
    expect(all.privacyNotice).toBe(PRIVACY_NOTICE);
  });

  it('links NHAI/IHMCL official sources and provides transaction/vehicle checklist', () => {
    expect(OFFICIAL_FASTAG_SOURCES.nhaiUrl).toBe('https://nhai.gov.in');
    expect(OFFICIAL_FASTAG_SOURCES.ihmclUrl).toBe('https://ihmcl.co.in');
    expect(OFFICIAL_FASTAG_SOURCES.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(DISPUTE_CHECKLIST.length).toBeGreaterThanOrEqual(4);

    const filtered = getFastagDisputeGuidance(DISPUTE_CATEGORIES.DISPUTED_DEDUCTION);
    expect(filtered.routes).toHaveLength(1);
    expect(filtered.routes[0].category).toBe(DISPUTE_CATEGORIES.DISPUTED_DEDUCTION);
  });
});
