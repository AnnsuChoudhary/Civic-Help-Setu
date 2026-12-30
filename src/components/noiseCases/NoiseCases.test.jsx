// @vitest-environment jsdom
import { it, expect, vi, afterEach } from 'vitest';
import { cleanup, render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import NoiseCases from './NoiseCases';
import {
  add,
  districts,
  lookup,
  overlapsSpecialWindow,
  restore,
  revision,
  review,
  stale,
  summary,
} from './model';
import { resetConsultationStorageForTesting } from '../../services/environmentalConsultationStorage';

vi.mock('../../context/AuthContext', () => ({ useOptionalAuth: () => null }));
afterEach(cleanup);
const north = districts[0];
const event = {
  kind: 'speaker',
  start: '2026-09-15T21:55',
  end: '2026-09-15T22:05',
  note: 'private note',
};
const now = Date.parse('2026-09-15T16:35Z');

it('withholds ambiguous, incomplete and failed lookups', () => {
  expect(lookup('Goa', '')).toBe('incomplete');
  expect(lookup('Delhi', 'North Goa')).toBe('unknown');
  expect(lookup('Goa', 'North Goa', [north, north])).toBe('conflict');
  expect(lookup('Goa', 'North Goa', null)).toBe('failed');
  expect(lookup('Goa', 'South Goa').office).not.toBe(north.office);
});

it('bounds the special window by date, time, category and jurisdiction', () => {
  expect(overlapsSpecialWindow(north, event)).toBe(true);
  expect(overlapsSpecialWindow(north, { ...event, end: '2026-09-15T22:00' })).toBe(false);
  expect(
    overlapsSpecialWindow(north, { ...event, start: '2026-09-16T00:00', end: '2026-09-16T01:00' }),
  ).toBe(false);
  expect(overlapsSpecialWindow(north, { ...event, kind: 'equipment' })).toBe(false);
  expect(overlapsSpecialWindow(districts[2], event)).toBe(false);
});

it('checks calendar dates, ordering, IST, privacy and duplicates', () => {
  expect(add([], event, now)).toEqual([event]);
  expect(() => add([], event, now - 1)).toThrow();
  for (const start of ['2026-02-30T12:00', event.end, 'bad'])
    expect(() => add([], { ...event, start }, now)).toThrow();
  expect(() => add([], { ...event, note: '123456789012' }, now)).toThrow();
  expect(() => add([event], event, now)).toThrow('duplicate');
  expect(summary(north, [event], 'draft')).not.toContain(event.note);
  expect(summary(north, [event], 'draft')).toContain(north.notice);
});

it('rechecks changed sources and rejects mismatched or corrupt drafts', () => {
  vi.useFakeTimers();
  try {
    vi.setSystemTime(now);
    const raw = JSON.stringify({
      ...north,
      version: 1,
      events: [event],
      stage: 'closed',
      revision: revision(north),
    });
    expect(restore(raw, north).stage).toBe('closed');
    expect(restore(raw, { ...north, notice: 'changed' }).stage).toBe('checking');
    expect(() => restore(raw, districts[1])).toThrow();
    expect(() => restore('{', north)).toThrow();
    expect(stale('2026-09-15', now)).toBe(false);
    expect(stale('2026-08-16', now)).toBe(true);
    expect(stale(null, now)).toBe(true);
  } finally {
    vi.useRealTimers();
  }
});

it('queues human review once per pending issue', () => {
  resetConsultationStorageForTesting(null);
  expect(review(north, 'correction', null).ok).toBe(true);
  expect(review(north, 'correction', null).errorCode).toBe('DUPLICATE_REVIEW_ITEM');
  expect(review(north, 'source_conflict', null).ok).toBe(true);
});

it('shows official links, offline feedback, a removable entry and language controls', () => {
  render(
    <MemoryRouter>
      <NoiseCases />
    </MemoryRouter>,
  );
  const change = (label, value) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  change('State or territory', 'Goa');
  change('District', 'North Goa');
  expect(screen.getByText('Loudspeaker notice').href).toBe(north.notice);
  fireEvent(window, new Event('offline'));
  expect(screen.getByText(/Offline/)).toBeTruthy();
  change('Start (IST)', '2020-01-01T12:00');
  change('End (IST)', '2020-01-01T12:05');
  change('Private note', event.note);
  fireEvent.click(screen.getByText('Log incident'));
  expect(screen.getByText(event.note)).toBeTruthy();
  fireEvent.click(screen.getByText('Remove 1'));
  expect(screen.queryByText(event.note)).toBeNull();
  fireEvent.click(screen.getByText('हिन्दी'));
  expect(screen.getByLabelText('जिला')).toBeTruthy();
});

describe('noise case-log import guidance', () => {
  it('explains that the file picker restores a local JSON backup, not evidence media', () => {
    render(<MemoryRouter><NoiseCases /></MemoryRouter>);
    expect(screen.getByText(/previously exported JSON case-log backup/i)).toBeTruthy();
    expect(screen.getByText(/does not accept audio, video or photo evidence/i)).toBeTruthy();
    expect(screen.getByLabelText(/Replace log with local JSON draft/i).getAttribute('aria-describedby')).toBe('noise-cases-import-help');
  });
});
