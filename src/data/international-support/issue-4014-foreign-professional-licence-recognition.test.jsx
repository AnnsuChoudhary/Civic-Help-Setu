import { describe, expect, it } from 'vitest';
import journey from './issue-4014-foreign-professional-licence-recognition.js';

describe('Issue #4014 foreign professional licence recognition guide', () => {
  it('exports a complete regulator mapper with official links and tool', () => {
    expect(journey.issue).toBe(4014);
    expect(journey.id).toBe('foreign-professional-licence-recognition');
    expect(journey.tasks.length).toBeGreaterThanOrEqual(5);
    journey.resources.forEach((resource) => expect(resource.url).toMatch(/^https:\/\//));
    expect(typeof journey.tool).toBe('function');
  });
});
