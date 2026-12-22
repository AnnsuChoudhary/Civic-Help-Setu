import { describe, expect, it } from 'vitest';
import journey from './issue-4010-volunteer-safety-checker.js';

describe('Issue #4010 international volunteer safety checker', () => {
  it('exports a complete safety journey with visa warning and official links', () => {
    expect(journey.issue).toBe(4010);
    expect(journey.id).toBe('volunteer-safety-checker');
    expect(journey.tasks.length).toBeGreaterThanOrEqual(5);
    expect(journey.caution.toLowerCase()).toContain('tourist');
    journey.resources.forEach((resource) => expect(resource.url).toMatch(/^https:\/\//));
    expect(typeof journey.tool).toBe('function');
  });
});
