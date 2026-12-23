// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import WetlandReview from './WetlandReview';
import { lookup, sites } from './catalog';
import { blank, freshness, offlineFile, restore, summary, validate, validPoint } from './draft';

const [lake, other] = sites;
const observation = { ...blank, lat: '8.912345', lon: '76.512345', notes: 'Private field note',
  stage: 'contacted', check: 'compared', done: [0] };
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('requires explicit site selection and rejects ambiguous, cross-state and failed lookups', () => {
  expect(lookup('Kerala', 'Kollam', '').error).toBe('ambiguous');
  expect(lookup('Kerala', 'Kollam', lake.id, [lake, lake]).error).toBe('ambiguous');
  expect(lookup('Tamil Nadu', 'Chennai', lake.id).error).toBe('missing');
  expect(lookup('Kerala', 'Kollam', lake.id, [{ ...lake, map: 'https://example.org' }]).error).toBe('missing');
  for (const s of sites) expect(lookup(s.state, s.district, s.id).site).toBe(s);
});

it('validates coordinate pairs, calendar days and identifiers', () => {
  expect(validPoint('90', '-180')).toBe(true);
  expect(validPoint('', '')).toBe(true);
  for (const pair of [['-91', '70'], ['9', '181'], ['', '80'], ['NaN', '77'], ['9.0000001', '12']]) {
    expect(validPoint(...pair)).toBe(false);
  }
  expect(validate({ ...blank, date: '2025-02-29' })).toBe('date');
  expect(validate({ ...blank, notes: '1234 5678 9012' })).toBe('sensitive');
});

it('restores private drafts without leaking coordinates or notes into summaries', () => {
  const file = offlineFile(lake, observation);
  expect(restore(file, lake).draft).toEqual(observation);
  expect(() => restore(file, other)).toThrow();
  const text = summary(lake, observation, ['Check record']);
  expect(text).toContain(lake.map);
  expect(text).toContain(lake.checked);
  for (const value of [observation.lat, observation.lon, observation.notes]) expect(text).not.toContain(value);
});

it('resets prior checks when the source changes and marks stale, expired and missing dates', () => {
  expect(restore(offlineFile(lake, observation), { ...lake, revision: 2 }).draft)
    .toMatchObject({ done: [], stage: 'compare', check: 'unknown', notes: observation.notes });
  const now = new Date('2027-10-01');
  expect(freshness(lake, now)).toBe('stale');
  expect(freshness({ ...lake, checked: null }, now)).toBe('unknown');
  expect(freshness({ ...lake, validTo: '2027-09-30' }, now)).toBe('expired');
});

it('preserves offline edits across language changes and limits the moderation payload', async () => {
  const fetcher = vi.fn().mockResolvedValueOnce({ status: 204 }).mockRejectedValueOnce(Error());
  vi.stubGlobal('fetch', fetcher);
  const { rerender } = render(<WetlandReview offline />);
  const change = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
  change('Wetland state', 'Kerala');
  change('District', 'Kollam');
  expect(screen.getByRole('status').textContent).toContain('insufficient');
  fireEvent.click(screen.getByRole('button', { name: lake.name }));
  change('Latitude', observation.lat);
  change('Longitude', observation.lon);
  change(/Private notes/, observation.notes);
  change('Source comparison', 'failed');
  expect(screen.getByText(/A failed lookup/)).toBeTruthy();
  fireEvent.click(screen.getByText('हिन्दी'));
  expect(screen.getByDisplayValue(observation.notes)).toBeTruthy();
  fireEvent.click(screen.getByText('English'));
  const button = screen.getByText('Request review');
  const consent = screen.getByLabelText(/Share only/);
  fireEvent.click(consent);
  expect(button.disabled).toBe(true);
  expect(fetcher).not.toHaveBeenCalled();
  rerender(<WetlandReview offline={false} />);
  fireEvent.click(button);
  await screen.findByText(/Queued for human review/);
  const options = fetcher.mock.calls[0][1];
  expect(options.credentials).toBe('omit');
  expect(JSON.parse(options.body)).toEqual({
    site: lake.id, topic: 'boundary', reason: 'location', revision: 1, consent: true
  });
  fireEvent.click(consent);
  fireEvent.click(button);
  await screen.findByText(/unconfirmed. No automatic retry/);
  expect(screen.getByDisplayValue(observation.notes)).toBeTruthy();
});
