import { describe, expect, it } from 'vitest';
import journey from './issue-4012-sports-tournament-athlete-navigator.js';

describe('Issue #4012 international sports tournament athlete navigator', () => {
  it('exports a complete athlete support navigator with official links and tool', () => {
    expect(journey.issue).toBe(4012);
    expect(journey.id).toBe('sports-tournament-athlete-navigator');
    expect(journey.tasks.length).toBeGreaterThanOrEqual(5);
    journey.resources.forEach((resource) => expect(resource.url).toMatch(/^https:\/\//));
    expect(typeof journey.tool).toBe('function');
  });
});
