import { describe, expect, it } from 'vitest';
import journey from './issue-4045-lost-property.js';

describe('Issue #4045 international support journey', () => {
  it('exports a complete, issue-specific checklist and official starting points', () => {
    expect(journey.issue).toBe(4045);
    expect(journey.title).toBe('International lost property and stolen belongings');
    expect(journey.tasks.length).toBeGreaterThanOrEqual(5);
    expect(journey.resources.length).toBeGreaterThan(0);
    journey.resources.forEach((resource) => expect(resource.url).toMatch(/^https:\/\//));
  });
});
