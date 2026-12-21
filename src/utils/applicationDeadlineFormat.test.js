import { describe, expect, it } from 'vitest';
import {
  formatApplicationDeadline,
  getDeadlinePrecision,
  getDeadlineAccessibleLabel,
} from './applicationDeadlineFormat';

describe('application deadline formatting', () => {
  it('formats ISO date-only values as day, abbreviated month and year', () => {
    expect(formatApplicationDeadline('2026-03-17')).toMatch(/17.*Mar.*2026/);
  });

  it('does not shift date-only values through the local timezone', () => {
    expect(formatApplicationDeadline('2026-01-01')).toMatch(/01.*Jan.*2026/);
  });

  it('retains a supplied datetime instant and does not invent a time', () => {
    expect(getDeadlinePrecision('2026-03-17T10:30:00+05:30')).toBe('date-and-time');
    expect(getDeadlineAccessibleLabel('2026-03-17T10:30:00+05:30')).toContain('including supplied time');
  });

  it('returns an empty string for missing or invalid values', () => {
    expect(formatApplicationDeadline(null)).toBe('');
    expect(formatApplicationDeadline('')).toBe('');
    expect(formatApplicationDeadline('not-a-date')).toBe('');
  });

  it('rejects impossible calendar dates instead of normalizing them', () => {
    expect(formatApplicationDeadline('2026-02-31')).toBe('');
  });

  it('identifies date-only values', () => {
    expect(getDeadlinePrecision('2026-04-02')).toBe('date-only');
    expect(getDeadlineAccessibleLabel('2026-04-02')).toContain('Deadline:');
  });

  it('supports optional Intl display overrides', () => {
    expect(formatApplicationDeadline('2026-03-17', { month: 'long' })).toMatch(/March/);
  });
});
