import { describe, expect, it } from 'vitest';
import journey from './issue-4008-conference-travel-grant.js';

describe('Issue #4008 international conference travel grant finder', () => {
  it('exports a complete journey with checklist, official links, and interactive workflow', () => {
    expect(journey.issue).toBe(4008);
    expect(journey.id).toBe('conference-travel-grant');
    expect(journey.tasks.length).toBeGreaterThanOrEqual(5);
    expect(journey.resources.length).toBeGreaterThanOrEqual(3);
    journey.resources.forEach((resource) => expect(resource.url).toMatch(/^https:\/\//));
    expect(journey.workflow.fields.length).toBeGreaterThan(0);
    expect(journey.workflow.documents.length).toBeGreaterThan(0);
    expect(typeof journey.tool).toBe('function');
  });
});
