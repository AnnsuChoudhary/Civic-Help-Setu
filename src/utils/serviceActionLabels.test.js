import { describe, expect, it } from 'vitest';
import {
  SERVICE_ACTION_GUIDANCE,
  SERVICE_ACTION_LABELS,
  getServiceActionLabel,
  isKnownServiceAction,
} from './serviceActionLabels';

describe('service action labels', () => {
  it('provides one canonical, action-oriented label for each common service action', () => {
    expect(SERVICE_ACTION_LABELS).toEqual({
      openGuide: 'View service guide',
      checkEligibility: 'Check eligibility',
      viewDocuments: 'View required documents',
      visitOfficialPortal: 'Visit official portal',
    });
  });

  it('returns a label for a known action and an empty string for unknown actions', () => {
    expect(getServiceActionLabel('openGuide')).toBe('View service guide');
    expect(getServiceActionLabel('checkEligibility')).toBe('Check eligibility');
    expect(getServiceActionLabel('unknown')).toBe('');
    expect(getServiceActionLabel(null)).toBe('');
  });

  it('identifies known actions without accepting inherited object properties', () => {
    expect(isKnownServiceAction('visitOfficialPortal')).toBe(true);
    expect(isKnownServiceAction('toString')).toBe(false);
    expect(isKnownServiceAction('missing')).toBe(false);
  });

  it('documents the immediate effect of each action without implying official approval', () => {
    expect(Object.keys(SERVICE_ACTION_GUIDANCE)).toEqual(Object.keys(SERVICE_ACTION_LABELS));
    expect(SERVICE_ACTION_GUIDANCE.checkEligibility).toContain('not an official decision');
    expect(SERVICE_ACTION_GUIDANCE.visitOfficialPortal).toContain('external');
  });

  it('keeps labels concise for small screens', () => {
    Object.values(SERVICE_ACTION_LABELS).forEach((label) => {
      expect(label.length).toBeLessThanOrEqual(24);
      expect(label).not.toMatch(/click here/i);
    });
  });
});
