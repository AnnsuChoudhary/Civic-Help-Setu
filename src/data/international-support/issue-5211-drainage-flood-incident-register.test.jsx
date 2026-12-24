import { describe, expect, it } from 'vitest';
import journey, {
  AUTHORITIES_5211,
  CHECKLIST_GROUPS_5211,
  FRESHNESS_STATUSES_5211,
  buildPreparationSummary_5211,
  validateWorkflowValues_5211,
} from './issue-5211-drainage-flood-incident-register.js';

describe('Issue #5211 drainage-flood-incident-register', () => {
  it('exports complete issue metadata and official https links', () => {
    expect(journey.issue).toBe(5211);
    expect(journey.id).toBe('drainage-flood-incident-register');
    expect(journey.tasks.length).toBeGreaterThanOrEqual(5);
    expect(journey.resources.length).toBeGreaterThanOrEqual(2);
    journey.resources.forEach((resource) => expect(resource.url).toMatch(/^https:\/\//));
    expect(typeof journey.tool).toBe('function');
  });

  it('defines authority matrix, checklist groups, and freshness statuses', () => {
    expect(AUTHORITIES_5211.length).toBeGreaterThanOrEqual(4);
    expect(CHECKLIST_GROUPS_5211.length).toBeGreaterThanOrEqual(3);
    expect(FRESHNESS_STATUSES_5211.length).toBeGreaterThan(0);
  });

  it('validates required workflow fields accurately', () => {
    const missing = validateWorkflowValues_5211({});
    expect(missing.length).toBeGreaterThan(0);

    const complete = {};
    journey.workflow.fields.forEach((field) => {
      if (field.required) {
        complete[field.id] = field.options ? field.options[0] : 'Sample Value';
      }
    });
    expect(validateWorkflowValues_5211(complete)).toEqual([]);
  });

  it('generates a structured, privacy-safe preparation summary', () => {
    const sampleValues = {};
    journey.workflow.fields.forEach((field) => {
      sampleValues[field.id] = field.options ? field.options[0] : 'Test entry';
    });
    const firstGroup = CHECKLIST_GROUPS_5211[0];
    const checked = { [firstGroup.heading + ':0']: true };
    const summary = buildPreparationSummary_5211(sampleValues, checked);

    expect(summary).toContain('Issue: #5211');
    expect(summary).toContain('AUTHORITY & ESCALATION PATHWAY');
    expect(summary).toContain('[x] ' + firstGroup.items[0]);
    expect(summary).toContain('DISCLAIMER');
  });
});
