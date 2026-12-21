import { describe, expect, it } from 'vitest';
import journey from './issue-4041-utility-setup.js';

describe('Issue #4041 international support journey', () => {
  it('exports a complete, issue-specific checklist and official starting points', () => {
    expect(journey.issue).toBe(4041);
    expect(journey.title).toBe('Overseas utility connection and disconnection');
    expect(journey.tasks.length).toBeGreaterThanOrEqual(5);
    expect(journey.resources.length).toBeGreaterThan(0);
    journey.resources.forEach((resource) => expect(resource.url).toMatch(/^https:\/\//));
  });
});
