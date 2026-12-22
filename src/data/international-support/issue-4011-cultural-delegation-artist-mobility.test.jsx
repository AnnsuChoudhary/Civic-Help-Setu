import { describe, expect, it } from 'vitest';
import journey from './issue-4011-cultural-delegation-artist-mobility.js';

describe('Issue #4011 cultural delegation and artist mobility directory', () => {
  it('exports a complete artist mobility directory with official links and tool', () => {
    expect(journey.issue).toBe(4011);
    expect(journey.id).toBe('cultural-delegation-artist-mobility');
    expect(journey.tasks.length).toBeGreaterThanOrEqual(5);
    journey.resources.forEach((resource) => expect(resource.url).toMatch(/^https:\/\//));
    expect(typeof journey.tool).toBe('function');
  });
});
