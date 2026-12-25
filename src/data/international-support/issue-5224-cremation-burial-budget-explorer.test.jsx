import { describe, expect, it } from 'vitest';
import journey, {
  AUTHORITIES_5224,
  CHECKLIST_GROUPS_5224,
  FRESHNESS_STATUSES_5224,
  buildPreparationSummary_5224,
  validateWorkflowValues_5224,
} from './issue-5224-cremation-burial-budget-explorer.js';

describe('Issue #5224 cremation-burial-budget-explorer', () => {
  it('exports complete issue metadata and official https links', () => {
    expect(journey.issue).toBe(5224);
    expect(journey.id).toBe('cremation-burial-budget-explorer');
    expect(journey.tasks.length).toBeGreaterThanOrEqual(5);
    expect(journey.resources.length).toBeGreaterThanOrEqual(2);
    journey.resources.forEach((resource) => expect(resource.url).toMatch(/^https:\/\//));
    expect(typeof journey.tool).toBe('function');
  });

  it('defines authority matrix, checklist groups, and freshness statuses', () => {
    expect(AUTHORITIES_5224.length).toBeGreaterThanOrEqual(4);
    expect(CHECKLIST_GROUPS_5224.length).toBeGreaterThanOrEqual(3);
    expect(FRESHNESS_STATUSES_5224.length).toBeGreaterThan(0);
  });

  it('validates required workflow fields accurately', () => {
    const missing = validateWorkflowValues_5224({});
    expect(missing.length).toBeGreaterThan(0);

    const complete = {};
    journey.workflow.fields.forEach((field) => {
      if (field.required) {
        complete[field.id] = field.options ? field.options[0] : 'Sample Value';
      }
    });
    expect(validateWorkflowValues_5224(complete)).toEqual([]);
  });

  it('generates a structured, privacy-safe preparation summary', () => {
    const sampleValues = {};
    journey.workflow.fields.forEach((field) => {
      sampleValues[field.id] = field.options ? field.options[0] : 'Test entry';
    });
    const firstGroup = CHECKLIST_GROUPS_5224[0];
    const checked = { [firstGroup.heading + ':0']: true };
    const summary = buildPreparationSummary_5224(sampleValues, checked);

    expect(summary).toContain('Issue: #5224');
    expect(summary).toContain('AUTHORITY & ESCALATION PATHWAY');
    expect(summary).toContain('[x] ' + firstGroup.items[0]);
    expect(summary).toContain('DISCLAIMER');
  });
});
