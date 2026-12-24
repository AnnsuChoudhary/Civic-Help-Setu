import { describe, expect, it } from 'vitest';
import journey, {
  AUTHORITIES_5156,
  CHECKLIST_GROUPS_5156,
  FRESHNESS_STATUSES_5156,
  buildPreparationSummary_5156,
  validateWorkflowValues_5156,
} from './issue-5156-disaster-relief-entitlement-claim-hub.js';

describe('Issue #5156 disaster-relief-entitlement-claim-hub', () => {
  it('exports complete issue metadata and official https links', () => {
    expect(journey.issue).toBe(5156);
    expect(journey.id).toBe('disaster-relief-entitlement-claim-hub');
    expect(journey.tasks.length).toBeGreaterThanOrEqual(5);
    expect(journey.resources.length).toBeGreaterThanOrEqual(2);
    journey.resources.forEach((resource) => expect(resource.url).toMatch(/^https:\/\//));
    expect(typeof journey.tool).toBe('function');
  });

  it('defines authority matrix, checklist groups, and freshness statuses', () => {
    expect(AUTHORITIES_5156.length).toBeGreaterThanOrEqual(4);
    expect(CHECKLIST_GROUPS_5156.length).toBeGreaterThanOrEqual(3);
    expect(FRESHNESS_STATUSES_5156.length).toBeGreaterThan(0);
  });

  it('validates required workflow fields accurately', () => {
    const missing = validateWorkflowValues_5156({});
    expect(missing.length).toBeGreaterThan(0);

    const complete = {};
    journey.workflow.fields.forEach((field) => {
      if (field.required) {
        complete[field.id] = field.options ? field.options[0] : 'Sample Value';
      }
    });
    expect(validateWorkflowValues_5156(complete)).toEqual([]);
  });

  it('generates a structured, privacy-safe preparation summary', () => {
    const sampleValues = {};
    journey.workflow.fields.forEach((field) => {
      sampleValues[field.id] = field.options ? field.options[0] : 'Test entry';
    });
    const firstGroup = CHECKLIST_GROUPS_5156[0];
    const checked = { [firstGroup.heading + ':0']: true };
    const summary = buildPreparationSummary_5156(sampleValues, checked);

    expect(summary).toContain('Issue: #5156');
    expect(summary).toContain('AUTHORITY & ESCALATION PATHWAY');
    expect(summary).toContain('[x] ' + firstGroup.items[0]);
    expect(summary).toContain('DISCLAIMER');
  });
});
