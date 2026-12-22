import { describe, expect, it } from 'vitest';
import journey from './issue-4013-foreign-credential-evaluation-planner.js';

describe('Issue #4013 foreign credential evaluation planner', () => {
  it('exports a complete evaluation router with official links and tool', () => {
    expect(journey.issue).toBe(4013);
    expect(journey.id).toBe('foreign-credential-evaluation-planner');
    expect(journey.tasks.length).toBeGreaterThanOrEqual(5);
    journey.resources.forEach((resource) => expect(resource.url).toMatch(/^https:\/\//));
    expect(typeof journey.tool).toBe('function');
  });
});
