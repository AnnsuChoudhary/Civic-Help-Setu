// @vitest-environment jsdom
import { it, expect, vi, afterEach } from 'vitest';
import { cleanup, render, screen, fireEvent } from '@testing-library/react';
import { getHumanReviewQueue } from '../../services/environmentalConsultationService';
import { resetConsultationStorageForTesting } from '../../services/environmentalConsultationStorage';
import { lookup, sources, stale, add, draft, restore, summary, queue } from './model';
import AirGrievance from './AirGrievance';

vi.mock('../../context/AuthContext', () => ({ useOptionalAuth: () => null }));
afterEach(cleanup);
const delhi = lookup('Delhi', 'New Delhi', 'dust');
const entry = { when: '2020-06-14T10:00', note: 'Sample dust cloud' };
const log = [entry];

it('routes by district and category without assuming enforcement authority', () => {
  expect(delhi.referral).toContain('DPCC');
  expect(lookup('Delhi', 'South Delhi', 'burning').help).toBe(delhi.help);
  expect(lookup('Delhi', 'New Delhi', 'vehicle').authority).toContain('Transport');
  expect(lookup('Delhi', 'New Delhi', 'industry').authority).toContain('Green Delhi');
  expect(lookup('Tamil Nadu', 'Chennai', 'industry').indirect).toBe(true);
  expect(lookup('Tamil Nadu', 'Coimbatore', 'vehicle').authority).toContain('Tamil Nadu');
});

it('fails closed for unknown, ambiguous and broken records', () => {
  const args = ['Delhi', 'New Delhi', 'industry'];
  expect(lookup('Delhi', '', 'dust')).toBe('empty');
  expect(lookup('Delhi', 'Chennai', 'dust')).toBe('unknown');
  expect(lookup(...args, null)).toBe('failed');
  expect(lookup(...args, [...sources, sources[0]])).toBe('conflict');
  expect(lookup(...args, [{ ...sources[0], url: 'javascript:alert(1)' }])).toBe('failed');
});

it('flags missing verification, stale sources and expired periods', () => {
  const now = Date.parse('2026-12-23T00:00Z');
  expect(stale({ checked: '2026-12-23' }, now)).toBe(false);
  expect(stale({ checked: '2026-11-23' }, now)).toBe(true);
  expect(stale({}, now)).toBe(true);
  expect(stale({ checked: '2026-12-23', until: '2026-12-22' }, now)).toBe(true);
});

it('validates local time in IST, duplicates and sensitive inputs', () => {
  const now = Date.parse('2020-06-14T04:30Z');
  expect(add([], entry, now)).toEqual(log);
  expect(() => add([], entry, now - 1)).toThrow();
  expect(() => add(log, entry)).toThrow('duplicate');
  expect(() => add([], { ...entry, when: '2020-02-31T01:00' })).toThrow();
  expect(() => add([], { ...entry, note: '123456789012' })).toThrow();
});

it('restores private notes only in matching cases and resets status on revision', () => {
  const raw = draft(delhi, log, 'closed');
  expect(restore(delhi, raw)).toEqual({ log, stage: 'closed', changed: false });
  expect(restore({ ...delhi, checked: '2027-01-01' }, raw).stage).toBe('draft');
  expect(() => restore({ ...delhi, kind: 'industry' }, raw)).toThrow();
  expect(() => restore(delhi, '{}')).toThrow();
  const text = summary(delhi, log, 'checked');
  expect(text).not.toContain(entry.note);
  expect(text).toContain(delhi.help);
  expect(text).toContain(delhi.checked);
});

it('deduplicates local review requests without notes', () => {
  resetConsultationStorageForTesting(null);
  expect(queue({ ...delhi, note: entry.note }, 'source_conflict', null).ok).toBe(true);
  expect(queue(delhi, 'source_conflict', null).errorCode).toBe('DUPLICATE_REVIEW_ITEM');
  expect(queue(delhi, 'correction', null).ok).toBe(true);
  expect(queue(delhi, 'incomplete_record', null).ok).toBe(true);
  expect(JSON.stringify(getHumanReviewQueue({}, null))).not.toContain(entry.note);
});

it('exposes labelled offline controls, source and removable observations', () => {
  const { rerender } = render(<AirGrievance />);
  const change = (label, value) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  change('State or territory', 'Delhi');
  change('District', 'New Delhi');
  change('Concern', 'dust');
  expect(screen.getByText(delhi.authority).href).toBe(delhi.url);
  fireEvent(window, new Event('offline'));
  expect(screen.getByText(/Offline/)).toBeTruthy();
  change('Observed at (IST)', entry.when);
  change(/Private observation/, entry.note);
  fireEvent.click(screen.getByText('Add entry'));
  expect(screen.getByText(/Sample dust/)).toBeTruthy();
  fireEvent.click(screen.getByText('Remove 1'));
  expect(screen.queryByText(/Sample dust/)).toBeNull();
  rerender(<AirGrievance language="hi" />);
  expect(screen.getByLabelText('जिला')).toBeTruthy();
});
