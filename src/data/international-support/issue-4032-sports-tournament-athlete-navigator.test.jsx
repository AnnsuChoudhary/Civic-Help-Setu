import { describe, expect, it } from 'vitest';
import journey from './issue-4032-sports-tournament-athlete-navigator.js';

describe('Issue #4032 sports-tournament-athlete-navigator', () => {
  it('exports a complete international support module with official links and interactive tool', () => {
    expect(journey.issue).toBe(4032);
    expect(journey.tasks.length).toBeGreaterThanOrEqual(5);
    expect(journey.resources.length).toBeGreaterThan(0);
    journey.resources.forEach((resource) => expect(resource.url).toMatch(/^https:\/\//));
    expect(typeof journey.tool).toBe('function');
  });
});
