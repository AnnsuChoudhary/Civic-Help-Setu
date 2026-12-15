import { describe, expect, it } from 'vitest';
import {
  FRA_OFFICIAL_SOURCE,
  FRA_CLAIM_TYPES,
  APPEAL_AND_COMMITTEE_STAGES,
  getFraClaimGuides,
  createLocalEvidenceChecklist,
} from './issue3385FraClaimPreparationService';

describe('issue3385FraClaimPreparationService', () => {
  it('separates IFR, CR, and CFR claim types without inferring eligibility', () => {
    const all = getFraClaimGuides();
    expect(all.map((g) => g.claimType)).toEqual([
      FRA_CLAIM_TYPES.IFR,
      FRA_CLAIM_TYPES.CR,
      FRA_CLAIM_TYPES.CFR,
    ]);
    expect(all.every((g) => g.infersEligibility === false)).toBe(true);
    expect(FRA_OFFICIAL_SOURCE.officialGuidelinesUrl).toBe('https://tribal.nic.in');
    expect(APPEAL_AND_COMMITTEE_STAGES).toHaveLength(3);
  });

  it('creates a local-only evidence checklist for valid claim types', () => {
    const checklist = createLocalEvidenceChecklist(FRA_CLAIM_TYPES.CFR);
    expect(checklist.isValid).toBe(true);
    expect(checklist.formReference).toBe('Form C');
    expect(checklist.infersEligibility).toBe(false);
    expect(checklist.items.length).toBeGreaterThanOrEqual(3);
    expect(checklist.meetingNotes.length).toBeGreaterThanOrEqual(3);
  });

  it('handles unknown claim types safely', () => {
    const invalid = createLocalEvidenceChecklist('unknown');
    expect(invalid.isValid).toBe(false);
    expect(invalid.items).toEqual([]);
  });
});
