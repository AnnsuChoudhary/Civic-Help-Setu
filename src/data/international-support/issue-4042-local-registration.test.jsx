import { describe, expect, it } from 'vitest';
import journey from './issue-4042-local-registration.js';

describe('Issue #4042 international support journey', () => {
  it('exports a complete, issue-specific checklist and official starting points', () => {
    expect(journey.issue).toBe(4042);
    expect(journey.title).toBe('Foreign local registration and new-arrival formalities');
    expect(journey.tasks.length).toBeGreaterThanOrEqual(5);
    expect(journey.resources.length).toBeGreaterThan(0);
    journey.resources.forEach((resource) => expect(resource.url).toMatch(/^https:\/\//));
  });
});
