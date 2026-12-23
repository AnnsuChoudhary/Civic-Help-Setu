// @vitest-environment jsdom
import { it, expect, afterEach, vi } from 'vitest';
import { render, cleanup, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { getHumanReviewQueue } from '../../services/environmentalConsultationService';
import { resetConsultationStorageForTesting } from '../../services/environmentalConsultationStorage';
import Handover from './Handover';
import {
  areas,
  lookup,
  blank,
  receipt,
  validity,
  freshness,
  snapshot,
  restore,
  summary,
  requestReview,
  checklist,
} from './model';

vi.mock('../../context/AuthContext', () => ({ useOptionalAuth: () => null }));
afterEach(cleanup);
const route = lookup('Maharashtra', 'Pune', 'lg');
const sample = {
  ...blank(),
  note: 'Packaging retained',
  stage: 'contacted',
  checks: ['brand'],
  warning: true,
};

it('requires an exact location, channel and safe public source', () => {
  expect(lookup('Maharashtra', '', 'lg')).toBe('empty');
  expect(lookup('Tamil Nadu', 'Pune', 'lg')).toBe('unknown');
  expect(lookup('Tamil Nadu', 'Chennai', 'unknown')).toBe('failed');
  const args = ['Maharashtra', 'Pune', 'lg'];
  expect(lookup(...args, null)).toBe('failed');
  expect(lookup(...args, [...areas, route.area])).toBe('conflict');
  expect(lookup(...args, [{ ...route.area, url: 'javascript:alert(1)' }])).toBe('failed');
  expect(checklist('recycler')).toContain('facility');
  expect(checklist('lg')).toContain('brand');
});

it('keeps the last listed IST day inclusive without asserting authorisation', () => {
  const end = Date.parse('2026-02-28T18:30Z');
  expect(validity(areas[0], end - 1)).toBe('unconfirmed');
  expect(validity(areas[0], end)).toBe('expired');
  expect(validity(areas[2], end)).toBe('unknown');
  expect(validity({ ...areas[0], until: '2026-02-30' }, end)).toBe('unknown');
  expect(freshness({ checked: '2025-12-01' }, end)).toBe('stale');
  expect(freshness({}, end)).toBe('stale');
  expect(freshness({ checked: '2026-03-01' }, end)).toBe('dated');
});

it('resumes a matching case and requires fresh checks on source changes', () => {
  const text = snapshot(sample, route);
  expect(restore(text, route)).toEqual({ data: sample, changed: false });
  const updated = { ...route, channel: { ...route.channel, checked: '2027-01-01' } };
  expect(restore(text, updated)).toEqual({
    changed: true,
    data: { ...sample, stage: 'draft', checks: [] },
  });
  expect(() => restore(text, lookup('Maharashtra', 'Pune', 'samsung'))).toThrow();
  expect(() => restore('{', route)).toThrow();
});

it('rejects unknown stages, untrusted checklist values and identifiers', () => {
  for (const patch of [
    { stage: 'approved' },
    { checks: ['agent', 'agent'] },
    { checks: ['facility'] },
    { note: '123456789012' },
    { note: 'name@example.com' },
  ])
    expect(() => snapshot({ ...sample, ...patch }, route)).toThrow();
});

it('exports source references and excludes private notes', () => {
  const text = summary(sample, route, { pause: 'Pause' });
  expect(text).not.toContain(sample.note);
  expect(text).toContain('Pause');
  expect(text).toContain(route.channel.url);
  expect(text).toContain(route.area.checked);
});

it('deduplicates pending reports without copying notes', () => {
  resetConsultationStorageForTesting(null);
  expect(requestReview({ ...route, ...sample }, 'correction', null).ok).toBe(true);
  expect(requestReview(route, 'correction', null).errorCode).toBe('DUPLICATE_REVIEW_ITEM');
  expect(requestReview(route, 'source_conflict', null).ok).toBe(true);
  expect(requestReview(route, 'incomplete_record', null).ok).toBe(true);
  expect(JSON.stringify(getHumanReviewQueue({}, null))).not.toContain(sample.note);
});

it('warns offline and keeps manual receipt checks distinct from authentication', () => {
  render(
    <MemoryRouter>
      <Handover />
    </MemoryRouter>,
  );
  const change = (label, value) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  change('State', 'Maharashtra');
  change('District', 'Pune');
  change('Handover channel', 'lg');
  expect(screen.getByRole('link', { name: 'LG India' }).href).toBe(route.channel.url);
  fireEvent(window, new Event('offline'));
  expect(screen.getByText(/Offline/)).toBeTruthy();
  fireEvent.click(screen.getByLabelText(/Agent details/));
  expect(screen.getByRole('alert').textContent).toContain('Pause');
  screen
    .getAllByRole('checkbox')
    .slice(-receipt.length)
    .forEach((box) => fireEvent.click(box));
  expect(screen.getByText(/authenticity remains unverified/)).toBeTruthy();
  change(/Private note/, sample.note);
  fireEvent.click(screen.getByText('हिन्दी'));
  expect(screen.getByLabelText('जिला')).toBeTruthy();
  change('जिला', 'Nagpur');
  expect(screen.getByRole('textbox').value).toBe('');
});
