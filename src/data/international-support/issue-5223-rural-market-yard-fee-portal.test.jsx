import { describe, expect, it } from 'vitest';
import journey, {
  AUTHORITIES_5223,
  CHECKLIST_GROUPS_5223,
  FRESHNESS_STATUSES_5223,
  buildPreparationSummary_5223,
  validateWorkflowValues_5223,
} from './issue-5223-rural-market-yard-fee-portal.js';

describe('Issue #5223 rural-market-yard-fee-portal', () => {
  it('exports complete issue metadata and official https links', () => {
    expect(journey.issue).toBe(5223);
    expect(journey.id).toBe('rural-market-yard-fee-portal');
    expect(journey.tasks.length).toBeGreaterThanOrEqual(5);
    expect(journey.resources.length).toBeGreaterThanOrEqual(2);
    journey.resources.forEach((resource) => expect(resource.url).toMatch(/^https:\/\//));
    expect(typeof journey.tool).toBe('function');
  });

  it('defines authority matrix, checklist groups, and freshness statuses', () => {
    expect(AUTHORITIES_5223.length).toBeGreaterThanOrEqual(4);
    expect(CHECKLIST_GROUPS_5223.length).toBeGreaterThanOrEqual(3);
    expect(FRESHNESS_STATUSES_5223.length).toBeGreaterThan(0);
  });

  it('validates required workflow fields accurately', () => {
    const missing = validateWorkflowValues_5223({});
    expect(missing.length).toBeGreaterThan(0);

    const complete = {};
    journey.workflow.fields.forEach((field) => {
      if (field.required) {
        complete[field.id] = field.options ? field.options[0] : 'Sample Value';
      }
    });
    expect(validateWorkflowValues_5223(complete)).toEqual([]);
  });

  it('generates a structured, privacy-safe preparation summary', () => {
    const sampleValues = {};
    journey.workflow.fields.forEach((field) => {
      sampleValues[field.id] = field.options ? field.options[0] : 'Test entry';
    });
    const firstGroup = CHECKLIST_GROUPS_5223[0];
    const checked = { [firstGroup.heading + ':0']: true };
    const summary = buildPreparationSummary_5223(sampleValues, checked);

    expect(summary).toContain('Issue: #5223');
    expect(summary).toContain('AUTHORITY & ESCALATION PATHWAY');
    expect(summary).toContain('[x] ' + firstGroup.items[0]);
    expect(summary).toContain('DISCLAIMER');
  });
});
