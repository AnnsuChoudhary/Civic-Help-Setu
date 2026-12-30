import { describe, expect, it } from 'vitest';
import guide from './issue-7883-farm-machinery-subsidy-checklist.js';

describe('issue 7883 farm machinery subsidy checklist', () => {
  it('captures state, applicant, scheme year, equipment and official portal', () => {
    expect(guide.id).toBe('7883');
    expect(guide.workflow.fields.map((field) => field.name)).toEqual(expect.arrayContaining(['state', 'district', 'applicantType', 'schemeYear', 'equipment', 'officialPortal', 'windowStatus']));
  });
  it('does not hard-code subsidy rates or guarantee eligibility', () => {
    expect(guide.focus).toMatch(/state circular|scheme year/i);
    expect(guide.summary).toMatch(/never assumes a subsidy amount or approval/i);
    expect(JSON.stringify(guide)).not.toMatch(/\b\d{1,2}%\b|₹\s?\d+/);
  });
  it('uses the official mechanisation portal and protects personal data', () => {
    expect(guide.sourceHints.join(' ')).toMatch(/agrimachinery\.nic\.in/);
    expect(guide.workflow.fields.map((field) => field.label).join(' ')).not.toMatch(/Aadhaar number|bank account number|OTP/i);
  });
});
