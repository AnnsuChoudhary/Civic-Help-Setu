import { describe, expect, it } from 'vitest';
import journey from './issue-4044-vehicle-accident.js';

describe('Issue #4044 international support journey', () => {
  it('exports a complete, issue-specific checklist and official starting points', () => {
    expect(journey.issue).toBe(4044);
    expect(journey.title).toBe('Overseas vehicle accident evidence and insurance');
    expect(journey.tasks.length).toBeGreaterThanOrEqual(5);
    expect(journey.resources.length).toBeGreaterThan(0);
    journey.resources.forEach((resource) => expect(resource.url).toMatch(/^https:\/\//));
  });
});
