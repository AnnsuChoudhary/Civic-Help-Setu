import { describe, expect, it } from 'vitest';
import journey from './issue-4043-driving-permit.js';

describe('Issue #4043 international support journey', () => {
  it('exports a complete, issue-specific checklist and official starting points', () => {
    expect(journey.issue).toBe(4043);
    expect(journey.title).toBe('International driving permit and foreign driving rules');
    expect(journey.tasks.length).toBeGreaterThanOrEqual(5);
    expect(journey.resources.length).toBeGreaterThan(0);
    journey.resources.forEach((resource) => expect(resource.url).toMatch(/^https:\/\//));
  });
});
