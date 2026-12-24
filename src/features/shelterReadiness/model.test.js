import { describe, expect, it } from 'vitest';
import { capacityConfidence, facilities, filterFacilities, matchExplanation, matchStatus, printableSummary, validReport } from './model';
import { shelterText } from './messages';

describe('shelter readiness', () => {
  it('keeps unknown features out of confirmed matches and respects jurisdiction', () => {
    expect(filterFacilities({ state: 'Odisha', required: ['stepFree'] })).toEqual([]);
    expect(filterFacilities({ state: 'Odisha', required: ['stepFree'], includeUnknown: true })).toHaveLength(5);
    expect(filterFacilities({ state: 'Kerala' })).toEqual([]);
    expect(filterFacilities({ required: ['not-a-feature'] })).toEqual([]);
    expect(matchExplanation(facilities[0], ['stepFree']).unknown).toEqual(['stepFree']);
  });
  it('requires a recent human authority check and never infers availability', () => {
    const now = Date.parse('2026-12-24T10:00:00Z');
    const confirmation = { authorityChecked: true, attributes: { stepFree: true },
      capacity: { state: 'available', observedAt: '2026-12-24T09:45:00Z' } };
    expect(capacityConfidence(confirmation.capacity, now)).toBe('recentUnconfirmed');
    expect(matchStatus(facilities[0], ['stepFree'], confirmation, now).readyForFollowUp).toBe(true);
    expect(matchStatus(facilities[0], ['stepFree'], confirmation, now + 3600001).readyForFollowUp).toBe(false);
    expect(matchStatus(facilities[0], ['stepFree'], { ...confirmation, authorityChecked: false }, now).readyForFollowUp).toBe(false);
    expect(capacityConfidence({ state: 'available', observedAt: '2099-01-01' }, now)).toBe('unknown');
  });
  it('accepts only categorical consented reports and exports source references', () => {
    const report = { facilityId: facilities[0].id, kind: 'unverified', reason: 'capacityUnclear', consent: true };
    expect(validReport(report)).toBe(true);
    expect(validReport({ ...report, consent: false })).toBe(false);
    expect(validReport({ ...report, name: 'Private' })).toBe(false);
    expect(printableSummary([facilities[0]], ['stepFree'])).toContain('https://www.osdma.org/');
    for (const lang of ['en', 'hi', 'bn', 'ta']) expect(shelterText(lang)('warning')).not.toBe('warning');
  });
});
