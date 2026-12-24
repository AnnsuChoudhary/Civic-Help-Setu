import { describe, expect, it } from 'vitest';
import journey, {
  AUTHORITIES_5209,
  CHECKLIST_GROUPS_5209,
  FRESHNESS_STATUSES_5209,
  buildPreparationSummary_5209,
  validateWorkflowValues_5209,
} from './issue-5209-eviction-notice-shelter-referral-tool.js';

describe('Issue #5209 eviction-notice-shelter-referral-tool', () => {
  it('exports complete issue metadata and official https links', () => {
    expect(journey.issue).toBe(5209);
    expect(journey.id).toBe('eviction-notice-shelter-referral-tool');
    expect(journey.tasks.length).toBeGreaterThanOrEqual(5);
    expect(journey.resources.length).toBeGreaterThanOrEqual(2);
    journey.resources.forEach((resource) => expect(resource.url).toMatch(/^https:\/\//));
    expect(typeof journey.tool).toBe('function');
  });

  it('defines authority matrix, checklist groups, and freshness statuses', () => {
    expect(AUTHORITIES_5209.length).toBeGreaterThanOrEqual(4);
    expect(CHECKLIST_GROUPS_5209.length).toBeGreaterThanOrEqual(3);
    expect(FRESHNESS_STATUSES_5209.length).toBeGreaterThan(0);
  });

  it('validates required workflow fields accurately', () => {
    const missing = validateWorkflowValues_5209({});
    expect(missing.length).toBeGreaterThan(0);

    const complete = {};
    journey.workflow.fields.forEach((field) => {
      if (field.required) {
        complete[field.id] = field.options ? field.options[0] : 'Sample Value';
      }
    });
    expect(validateWorkflowValues_5209(complete)).toEqual([]);
  });

  it('generates a structured, privacy-safe preparation summary', () => {
    const sampleValues = {};
    journey.workflow.fields.forEach((field) => {
      sampleValues[field.id] = field.options ? field.options[0] : 'Test entry';
    });
    const firstGroup = CHECKLIST_GROUPS_5209[0];
    const checked = { [firstGroup.heading + ':0']: true };
    const summary = buildPreparationSummary_5209(sampleValues, checked);

    expect(summary).toContain('Issue: #5209');
    expect(summary).toContain('AUTHORITY & ESCALATION PATHWAY');
    expect(summary).toContain('[x] ' + firstGroup.items[0]);
    expect(summary).toContain('DISCLAIMER');
  });
});
