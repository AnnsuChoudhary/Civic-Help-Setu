import { describe, expect, it } from 'vitest';
import journey from './issue-4040-foreign-rental-deposit-support.js';

describe('Issue #4040 foreign-rental-deposit-support', () => {
  it('exports a complete international support module with official links and interactive tool', () => {
    expect(journey.issue).toBe(4040);
    expect(journey.tasks.length).toBeGreaterThanOrEqual(5);
    expect(journey.resources.length).toBeGreaterThan(0);
    journey.resources.forEach((resource) => expect(resource.url).toMatch(/^https:\/\//));
    expect(typeof journey.tool).toBe('function');
  });
});
