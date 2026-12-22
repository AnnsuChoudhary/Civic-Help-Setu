import { describe, expect, it } from 'vitest';
import journey from './issue-4009-foreign-internship-verification.js';

describe('Issue #4009 foreign internship verification guide', () => {
  it('exports a complete verification journey with workflow and official links', () => {
    expect(journey.issue).toBe(4009);
    expect(journey.id).toBe('foreign-internship-verification');
    expect(journey.tasks.length).toBeGreaterThanOrEqual(5);
    expect(journey.resources.length).toBeGreaterThan(0);
    journey.resources.forEach((resource) => expect(resource.url).toMatch(/^https:\/\//));
    expect(typeof journey.tool).toBe('function');
  });
});
