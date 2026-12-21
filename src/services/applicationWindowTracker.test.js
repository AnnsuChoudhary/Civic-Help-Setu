import { describe, expect, it } from 'vitest';
import { getApplicationWindow } from './applicationWindowTracker';

describe('getApplicationWindow', () => {
  const today = new Date('2026-12-21T12:00:00Z');

  it('marks a window ongoing only when explicit start and end dates include today', () => {
    const result = getApplicationWindow({ applicationWindow: { startDate: '2026-12-01', endDate: '2026-12-31' } }, today);
    expect(result.status).toBe('ongoing');
    expect(result.hasReliableDate).toBe(true);
  });

  it('marks future and past windows separately', () => {
    expect(getApplicationWindow({ applicationWindow: { startDate: '2027-01-01', endDate: '2027-01-31' } }, today).status).toBe('upcoming');
    expect(getApplicationWindow({ applicationDeadline: '2026-11-30' }, today).status).toBe('closed');
  });

  it('keeps missing and malformed dates unknown', () => {
    expect(getApplicationWindow({ name: 'No dates' }, today).status).toBe('unknown');
    expect(getApplicationWindow({ applicationDeadline: 'not-a-date' }, today).status).toBe('unknown');
  });

  it('does not infer a start date from a deadline alone', () => {
    const result = getApplicationWindow({ applicationDeadline: '2027-01-30' }, today);
    expect(result.status).toBe('unknown');
    expect(result.startDate).toBeNull();
  });

  it('accepts explicit ongoing status when the record supplies it', () => {
    expect(getApplicationWindow({ applicationWindow: { status: 'ongoing' } }, today).status).toBe('ongoing');
  });
});
