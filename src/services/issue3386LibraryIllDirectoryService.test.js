import { describe, expect, it } from 'vitest';
import {
  RECORD_PROVENANCE,
  OFFICIAL_LIBRARY_RECORDS,
  MEMBERSHIP_CHECKLIST,
  ACCESSIBILITY_ENQUIRY_CHECKLIST,
  queryLibraryIllDirectory,
} from './issue3386LibraryIllDirectoryService';

describe('issue3386LibraryIllDirectoryService', () => {
  it('uses official library authority records with sourceUrl, lastVerified, and confirmed provenance', () => {
    expect(OFFICIAL_LIBRARY_RECORDS.length).toBeGreaterThanOrEqual(3);
    for (const record of OFFICIAL_LIBRARY_RECORDS) {
      expect(record.provenance).toBe(RECORD_PROVENANCE.CONFIRMED_OFFICIAL);
      expect(record.provenance).not.toBe(RECORD_PROVENANCE.CITIZEN_OBSERVATION);
      expect(record.sourceUrl).toMatch(/^https:\/\//);
      expect(record.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('filters by inter-library loan availability and jurisdiction', () => {
    const illLibraries = queryLibraryIllDirectory({ illOnly: true });
    expect(illLibraries).toHaveLength(2);
    expect(illLibraries.every((l) => l.interLibraryLoanAvailable)).toBe(true);

    const delhi = queryLibraryIllDirectory({ jurisdiction: 'Delhi' });
    expect(delhi).toHaveLength(1);
    expect(delhi[0].id).toBe('delhi-public-library');
  });

  it('provides membership and accessibility enquiry checklists', () => {
    expect(MEMBERSHIP_CHECKLIST.length).toBeGreaterThanOrEqual(4);
    expect(ACCESSIBILITY_ENQUIRY_CHECKLIST.length).toBeGreaterThanOrEqual(3);
  });
});
