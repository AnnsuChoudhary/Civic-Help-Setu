import { describe, expect, it } from 'vitest';
import {
  USE_CATEGORIES,
  INSTITUTION_POLICIES,
  REPRODUCTION_USE_DISTINCTIONS,
  REPRODUCTION_DISCLAIMER,
  generateReproductionChecklist,
} from './issue3387MuseumArchiveReproductionService';

describe('issue3387MuseumArchiveReproductionService', () => {
  it('generates a permission request checklist with item identifier and intended use', () => {
    const result = generateReproductionChecklist({
      institutionId: 'national-archives-india',
      itemId: 'NAI/Home-Dept/1921/File-44',
      intendedUse: USE_CATEGORIES.PUBLICATION,
    });

    expect(result.isValid).toBe(true);
    expect(result.publicAccessGrantsReproductionRights).toBe(false);
    expect(result.itemId).toBe('NAI/Home-Dept/1921/File-44');
    expect(result.policyUrl).toBe('https://nationalarchives.nic.in');
    expect(result.checklist.length).toBeGreaterThanOrEqual(4);
    expect(result.disclaimer).toBe(REPRODUCTION_DISCLAIMER);
  });

  it('distinguishes personal research, publication, and commercial use', () => {
    expect(REPRODUCTION_USE_DISTINCTIONS.map((u) => u.useType)).toEqual([
      'personal_research',
      'publication',
      'commercial_use',
    ]);
    for (const inst of INSTITUTION_POLICIES) {
      expect(inst.policyUrl).toMatch(/^https:\/\//);
      expect(inst.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('returns invalid state when institution, itemId, or intendedUse is missing', () => {
    const missingItem = generateReproductionChecklist({
      institutionId: 'national-archives-india',
      itemId: '   ',
      intendedUse: USE_CATEGORIES.PERSONAL_RESEARCH,
    });
    expect(missingItem.isValid).toBe(false);
    expect(missingItem.publicAccessGrantsReproductionRights).toBe(false);
    expect(missingItem.checklist).toEqual([]);
  });
});
