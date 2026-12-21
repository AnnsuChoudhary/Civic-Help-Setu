import { describe, expect, it } from 'vitest';
import journey from './issue-4020-foreign-rental-housing-deposit.js';

describe('Issue #4020 foreign-rental-housing-deposit', () => {
  it('exports a complete international support module with official links and interactive tool', () => {
    expect(journey.issue).toBe(4020);
    expect(journey.tasks.length).toBeGreaterThanOrEqual(5);
    expect(journey.resources.length).toBeGreaterThan(0);
    journey.resources.forEach((resource) => expect(resource.url).toMatch(/^https:\/\//));
    expect(typeof journey.tool).toBe('function');
  });
});
