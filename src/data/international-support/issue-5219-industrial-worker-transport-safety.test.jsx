import { describe, expect, it } from 'vitest';
import journey, {
  AUTHORITIES_5219,
  CHECKLIST_GROUPS_5219,
  FRESHNESS_STATUSES_5219,
  buildPreparationSummary_5219,
  validateWorkflowValues_5219,
} from './issue-5219-industrial-worker-transport-safety.js';

describe('Issue #5219 industrial-worker-transport-safety', () => {
  it('exports complete issue metadata and official https links', () => {
    expect(journey.issue).toBe(5219);
    expect(journey.id).toBe('industrial-worker-transport-safety');
    expect(journey.tasks.length).toBeGreaterThanOrEqual(5);
    expect(journey.resources.length).toBeGreaterThanOrEqual(2);
    journey.resources.forEach((resource) => expect(resource.url).toMatch(/^https:\/\//));
    expect(typeof journey.tool).toBe('function');
  });

  it('defines authority matrix, checklist groups, and freshness statuses', () => {
    expect(AUTHORITIES_5219.length).toBeGreaterThanOrEqual(4);
    expect(CHECKLIST_GROUPS_5219.length).toBeGreaterThanOrEqual(3);
    expect(FRESHNESS_STATUSES_5219.length).toBeGreaterThan(0);
  });

  it('validates required workflow fields accurately', () => {
    const missing = validateWorkflowValues_5219({});
    expect(missing.length).toBeGreaterThan(0);

    const complete = {};
    journey.workflow.fields.forEach((field) => {
      if (field.required) {
        complete[field.id] = field.options ? field.options[0] : 'Sample Value';
      }
    });
    expect(validateWorkflowValues_5219(complete)).toEqual([]);
  });

  it('generates a structured, privacy-safe preparation summary', () => {
    const sampleValues = {};
    journey.workflow.fields.forEach((field) => {
      sampleValues[field.id] = field.options ? field.options[0] : 'Test entry';
    });
    const firstGroup = CHECKLIST_GROUPS_5219[0];
    const checked = { [firstGroup.heading + ':0']: true };
    const summary = buildPreparationSummary_5219(sampleValues, checked);

    expect(summary).toContain('Issue: #5219');
    expect(summary).toContain('AUTHORITY & ESCALATION PATHWAY');
    expect(summary).toContain('[x] ' + firstGroup.items[0]);
    expect(summary).toContain('DISCLAIMER');
  });
});
