import { describe, expect, it } from 'vitest';
import guide from './issue-7885-irrigation-canal-blockage-complaint.js';

describe('issue 7885 irrigation canal blockage guide', () => {
  it('collects the minimum jurisdiction and canal reach details', () => {
    expect(guide.id).toBe('7885');
    expect(guide.workflow.fields.map((field) => field.name)).toEqual(expect.arrayContaining(['state', 'district', 'block', 'village', 'canalName', 'issueType', 'landmark']));
  });
  it('distinguishes emergency breach risks from routine complaints', () => {
    expect(guide.focus).toMatch(/breach|flood/i);
    expect(guide.scenarios.map((scenario) => scenario.response).join(' ')).toMatch(/immediately/i);
    expect(guide.steps.map((step) => step.detail).join(' ')).toMatch(/acknowledgement|division/i);
  });
  it('does not ask users to enter private identity or financial data', () => {
    const labels = guide.workflow.fields.map((field) => field.label).join(' ');
    expect(labels).not.toMatch(/Aadhaar|OTP|password|bank account/i);
    expect(guide.sourceHints.join(' ')).toMatch(/jalshakti-dowr.gov.in/);
  });
});
