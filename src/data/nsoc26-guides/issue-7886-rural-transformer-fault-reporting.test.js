import { describe, expect, it } from 'vitest';
import guide from './issue-7886-rural-transformer-fault-reporting.js';

describe('issue 7886 rural transformer fault guide', () => {
  it('provides a session-only report workflow with utility and location fields', () => {
    expect(guide.id).toBe('7886');
    expect(guide.workflow.fields.map((field) => field.name)).toEqual(expect.arrayContaining(['state', 'district', 'village', 'utility', 'faultType']));
  });
  it('includes safety-first instructions and escalation without invented DISCOM contacts', () => {
    expect(guide.focus).toMatch(/never touch|never approach/i);
    expect(guide.steps.map((step) => step.detail).join(' ')).toMatch(/Consumer Grievance|Ombudsman|SERC/i);
    expect(guide.sourceHints.join(' ')).toMatch(/cea.nic.in/);
    expect(guide.sourceHints.join(' ')).not.toMatch(/1800[- ]?\d{6,}/);
  });
  it('does not request credentials or full consumer identifiers', () => {
    const labels = guide.workflow.fields.map((field) => field.label).join(' ');
    expect(labels).not.toMatch(/password|OTP|Aadhaar|bank account/i);
  });
});
