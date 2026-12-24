import { describe, expect, it } from 'vitest';
import { HOME_CATEGORY_GUIDANCE, getHomeCategoryById } from './homeCategoryGuidance';

describe('HOME_CATEGORY_GUIDANCE', () => {
  it('uses stable identifiers and valid directory destinations', () => {
    const ids = HOME_CATEGORY_GUIDANCE.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    HOME_CATEGORY_GUIDANCE.forEach(({ to }) => expect(to).toMatch(/^\/services\?cat=/));
  });

  it('returns null for an unknown category key', () => {
    expect(getHomeCategoryById('not-a-category')).toBeNull();
  });
});
