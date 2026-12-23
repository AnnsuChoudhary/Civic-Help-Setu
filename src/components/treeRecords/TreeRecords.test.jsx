// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import TreeRecords from './TreeRecords';
import { records, lookup } from './catalog';
import { blank, freshness, restoreDraft, saveDraft, summary, validCase } from './case';
import PublicTreePermissionGuidePage from '../../pages/PublicTreePermissionGuidePage';

const [depot, metro, centre] = records;
const draft = { ...blank, observation: 'Visible planting markers', notes: 'Private reminder',
  result: 'found', stage: 'contacted', done: [0, 1] };

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('requires an exact record and rejects ambiguous districts and unavailable sources', () => {
  const { state, district, id } = depot;
  expect(lookup(state, district, '').error).toBe('ambiguous');
  expect(lookup(state, district, id, [depot, depot]).error).toBe('ambiguous');
  expect(lookup('Delhi', district, id).error).toBe('missing');
  expect(lookup(state, district, id, [{ ...depot, url: 'https://site.bbmp.gov.in.example.org/' }]).error).toBe('missing');
  for (const r of records) expect(lookup(r.state, r.district, r.id).record).toBe(r);
});

it('keeps missing counts unknown and flags stale or invalid source checks', () => {
  expect(metro.trees).toBeNull();
  expect(metro.plants).toBeNull();
  expect(freshness(depot, Date.parse('2027-06-01'))).toBe('stale');
  expect(freshness({ checked: '2025-02-30' })).toBe('unknown');
  expect(freshness(centre, Date.parse('2026-12-24'))).toBe('recent');
});

it('restores offline work and resets checks for amended sources', () => {
  const file = saveDraft(depot, draft);
  expect(restoreDraft(depot, file).data).toEqual(draft);
  expect(restoreDraft({ ...depot, revision: 2 }, file).data).toMatchObject({
    stage: 'checking', done: [], result: 'unknown', notes: draft.notes
  });
  expect(() => restoreDraft(metro, file)).toThrow();
  expect(() => restoreDraft(depot, 'broken')).toThrow();
  expect(validCase({ ...draft, notes: '1234 5678 9012' })).toBe(false);
  expect(validCase({ ...draft, date: '2025-02-30' })).toBe(false);
});

it('exports source-linked observations without private notes or survival claims', () => {
  const text = summary(depot, draft, ['Check order']);
  for (const value of [depot.url, depot.checked, depot.conflict, draft.observation, '330']) expect(text).toContain(value);
  expect(text).not.toContain(draft.notes);
});

it('integrates with the guide and keeps source conflicts separate from observations', () => {
  render(<PublicTreePermissionGuidePage />);
  fireEvent.change(screen.getByLabelText('Record state'), { target: { value: depot.state } });
  fireEvent.change(screen.getByLabelText('Record district'), { target: { value: depot.district } });
  fireEvent.click(screen.getByRole('button', { name: depot.name }));
  expect(screen.getByText('Source discrepancy.')).toBeTruthy();
  expect(screen.getByText('Inspection · unconfirmed')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('My lookup result'), { target: { value: 'failed' } });
  expect(screen.getByText(/Unresolved/)).toBeTruthy();
  fireEvent.click(screen.getByText('हिन्दी'));
  expect(screen.getByText('सार डाउनलोड करें')).toBeTruthy();
});

it('requires consent, never sends private text and handles failed requests honestly', async () => {
  const send = vi.fn().mockRejectedValue(Error());
  vi.stubGlobal('fetch', send);
  render(<TreeRecords />);
  fireEvent.change(screen.getByLabelText('Record state'), { target: { value: centre.state } });
  fireEvent.change(screen.getByLabelText('Record district'), { target: { value: centre.district } });
  fireEvent.click(screen.getByRole('button', { name: centre.name }));
  fireEvent.change(screen.getByLabelText('Private notes'), { target: { value: draft.notes } });
  const submit = screen.getByText('Send for review');
  expect(submit.disabled).toBe(true);
  fireEvent.click(screen.getByLabelText(/Share only/));
  fireEvent.click(submit);
  await screen.findByText(/Request unconfirmed/);
  expect(JSON.parse(send.mock.calls[0][1].body)).toEqual({
    project: centre.id, revision: 1, topic: 'permission', reason: 'location', consent: true
  });
  expect(screen.getByDisplayValue(draft.notes)).toBeTruthy();
});
