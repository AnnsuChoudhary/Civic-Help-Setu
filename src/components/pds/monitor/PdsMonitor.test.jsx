// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, fireEvent } from '@testing-library/react';
import { VERIFIED_PDS_SHOPS as shops } from '../../../data/pdsShops';
import { blank, locate, stale, revision, readDraft, personal } from './model';
import PdsMonitor from './PdsMonitor';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('never guesses a shop from a district, duplicate id or failed lookup', () => {
  expect(locate(shops.filter(s => s.state === 'Karnataka'), '').error).toBe('choose');
  expect(locate([shops[0], shops[0]], shops[0].id).error).toBe('choose');
  expect(locate([], 'missing').error).toBe('missing');
  expect(locate(shops, shops[4].id).route.stock).toContain('mahaepos.gov.in');
});

it('invalidates earlier checks when the dealer or source changes', () => {
  const shop = shops[0];
  const text = JSON.stringify({ ...blank, shopId: shop.id, schema: 1, revision: revision(shop),
    done: [0], notes: 'Receipt retained', lookup: 'found' });
  expect(readDraft(text, shop).draft.done).toEqual([0]);
  for (const change of [{ dealerName: 'Replacement' }, { auditMetadata: { ...shop.auditMetadata, lastVerified: '2025-01-01' } }]) {
    expect(readDraft(text, { ...shop, ...change }).draft).toMatchObject({ done: [], lookup: 'unknown', notes: 'Receipt retained' });
  }
  expect(() => readDraft(text, shops[1])).toThrow();
  expect(() => readDraft('bad json', shop)).toThrow();
  expect(personal('1234 5678 9012')).toBe(true);
  expect(stale('2024-02-30')).toBe(true);
  expect(stale('2025-01-01', Date.parse('2025-01-31'))).toBe(true);
});

it('warns about failed lookup and period mismatch and keeps notes out of review', async () => {
  const send = vi.fn().mockResolvedValueOnce({ status: 204 }).mockRejectedValueOnce(Error());
  vi.stubGlobal('fetch', send);
  render(<PdsMonitor shops={shops} />);
  const change = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
  change(/Shop list/, shops[4].id);
  change(/^Service$/, 'stock');
  change(/Month under review/, '2025-02');
  change(/Month on published/, '2025-01');
  change(/Official lookup/, 'failed');
  expect(screen.getByText(/Different periods/)).toBeTruthy();
  expect(screen.getByText(/Unresolved/)).toBeTruthy();
  change(/Private notes/, 'private observation');
  const submit = screen.getByText('Send for review');
  expect(submit.disabled).toBe(true);
  fireEvent.click(screen.getByLabelText(/Share only/));
  fireEvent.click(submit);
  await screen.findByText(/Queued for human/);
  expect(JSON.parse(send.mock.calls[0][1].body)).toEqual({
    shopId: shops[4].id, month: '2025-02', category: 'stock', reason: 'location', consent: true
  });
  fireEvent.click(screen.getByLabelText(/Share only/));
  fireEvent.click(submit);
  await screen.findByText(/Receipt unavailable/);
  expect(screen.getByLabelText(/Private notes/).value).toBe('private observation');
  fireEvent.click(screen.getByText('हिन्दी'));
  expect(screen.getByText('सार डाउनलोड करें')).toBeTruthy();
});

it('clears a case when a lookup fails', () => {
  const { rerender } = render(<PdsMonitor shops={shops} />);
  fireEvent.change(screen.getByLabelText(/Shop list/), { target: { value: shops[0].id } });
  rerender(<PdsMonitor shops={[]} failed />);
  expect(screen.getByRole('status').textContent).toContain('No confirmed match');
  expect(screen.queryByLabelText(/Private notes/)).toBeNull();
});
