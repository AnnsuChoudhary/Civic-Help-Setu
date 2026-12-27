// @vitest-environment jsdom
import { afterEach, it, vi, expect } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '../../context/ToastContext';
let account = null;
vi.mock('../../context/AuthContext', () => ({
  useOptionalAuth: () => ({ user: { id: account } }),
}));
import Workspace from '../../pages/PublicNoticeArchiveWorkspace';
import CourtLists from './CourtLists';
import {
  checkSitting,
  paths,
  restore,
  review,
  selectRecords,
  timeline,
} from './model';
import rows from './sources';
afterEach(() => {
  account = null;
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});
const [row] = rows,
  [v] = row.versions;
const now = Date.parse(v.checked);
const change = (patch) => ({ ...row, versions: [{ ...v, ...patch }] });
it('separates court lists and revisions', () => {
  const records = review(rows, now);
  for (const [path, scopes] of Object.entries({
    supreme: ['supremeList', 'supremeUpdates', 'supremeRevision'],
    delhi: ['delhiList', 'delhiRevision'],
    district: ['districtList'],
  }))
    expect(selectRecords(records, path).map((x) => x.scope)).toEqual(scopes);
});
it('moves a correction into history at midnight in India', () => {
  const end = Date.parse('2026-12-24T18:30:00Z');
  const correction = rows[4];
  expect(review([correction], end - 1)[0].latest.historical).toBe(false);
  expect(review([correction], end)[0].latest.historical).toBe(true);
});
it('rejects duplicate records, invalid dates and wrong authority links', () => {
  for (const list of [
    [row, row],
    [{ ...row, scope: 'delhiList' }],
    [change({ url: 'javascript:void(0)' })],
    [change({ published: '2026-02-29' })],
    [change({ authority: '' })],
    [change({ version: 2 })],
  ])
    expect(() => review(list)).toThrow();
});
it('flags missing dates, conflicts and expiry at exactly 24 hours', () => {
  const expiry = now + 86400000;
  expect(review(rows, expiry - 1)[0].latest.flags).toEqual([
    'dates incomplete',
  ]);
  expect(review(rows, expiry)[0].latest.flags).toContain('stale');
  expect(
    review([change({ published: '2027-01-01' })], now)[0].latest.flags,
  ).toContain('conflicting');
});
it('rejects duplicate personal events and ignores injected public fields', () => {
  const event = {
    date: '2024-02-29',
    action: paths.delhi.actions[0],
    status: 'verified',
  };
  expect(() => timeline([event, event], paths.delhi.actions)).toThrow();
  const raw = JSON.stringify({
    key: 'a',
    checks: Array(5).fill(false),
    entries: [event],
    authority: 'override',
  });
  expect(restore(raw, 'a', paths.delhi)).toEqual({
    checks: Array(5).fill(false),
    entries: [{ date: event.date, action: event.action }],
  });
  expect(() => restore(raw, 'b', paths.delhi)).toThrow();
});
it('opens from the workspace, isolates drafts, restores and prints', async () => {
  vi.spyOn(Date, 'now').mockReturnValue(now);
  render(
    <MemoryRouter>
      <ToastProvider>
        <Workspace />
      </ToastProvider>
    </MemoryRouter>,
  );
  const ui = within(
    screen.getByRole('region', {
      name: /Court cause lists/,
    }),
  );
  const click = (s) => fireEvent.click(ui.getByText(s));
  click('Open court guide');
  const select = await ui.findByLabelText('Court jurisdiction');
  expect(document.activeElement).toBe(select);
  expect(ui.getByText(/Daily cause list and other lists/)).toBeTruthy();
  fireEvent.change(select, { target: { value: 'delhi' } });
  expect(ui.getByText(/Court 37 · correction/)).toBeTruthy();
  fireEvent.click(ui.getAllByRole('checkbox')[0]);
  fireEvent.change(ui.getByLabelText('Review or contact date'), {
    target: { value: '2026-09-01' },
  });
  click('Add event');
  click('Save on device');
  fireEvent.change(select, { target: { value: 'supreme' } });
  click('Resume draft');
  expect(ui.queryByText('Remove event 1')).toBeNull();
  expect(ui.getByText(/Daily cause list and other lists/)).toBeTruthy();
  fireEvent.change(select, { target: { value: 'delhi' } });
  click('Resume draft');
  expect(ui.getByText('Remove event 1')).toBeTruthy();
  expect(ui.getByText('1 of 3 checks complete')).toBeTruthy();
  const print = vi.spyOn(window, 'print').mockImplementation(() => {});
  click('Print guide');
  expect(print).toHaveBeenCalledOnce();
  click('Clear draft');
  fireEvent.change(select, { target: { value: 'district' } });
  expect(ui.getByText(/District and local court services/)).toBeTruthy();
  expect(ui.queryByText(/Court 37 · correction/)).toBeNull();
  expect(
    localStorage.getItem('court-lists:v1:' + JSON.stringify([null, 'delhi'])),
  ).toBeNull();
});
it('recovers from failed and empty loads, shows supersession and handles denied storage', async () => {
  const load = vi
    .fn()
    .mockRejectedValueOnce(Error())
    .mockResolvedValueOnce([])
    .mockResolvedValue([
      { ...row, versions: [v, { ...v, version: 2, status: 'unavailable' }] },
    ]);
  render(
    <MemoryRouter>
      <CourtLists load={load} />
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByText('Open court guide'));
  for (const message of [/Source list unavailable/, /No references indexed/]) {
    await screen.findByText(message);
    fireEvent.click(screen.getByText('Retry guide'));
  }
  await screen.findByText(/superseded/);
  expect(screen.getByText(/Review needed.*unavailable/)).toBeTruthy();
  expect(screen.queryByText(v.summary)).toBeNull();
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw Error();
  });
  fireEvent.click(screen.getByText('Save on device'));
  expect(screen.getByText(/Storage unavailable/)).toBeTruthy();
});
it('rejects a Delhi event in a Supreme Court draft', () => {
  const entries = [{ action: 'Supplement checked', date: '2026-01-02' }];
  expect(timeline(entries, paths.delhi.actions)).toEqual(entries);
  expect(() => timeline(entries, paths.supreme.actions)).toThrow();
});
it('resets the worksheet on account change and scopes recovery to the original account', async () => {
  account = 'fixture-a';
  const { rerender } = render(<CourtLists />);
  fireEvent.click(screen.getByText('Open court guide'));
  await screen.findByLabelText('Court jurisdiction');
  const first = () => screen.getAllByRole('checkbox')[0];
  fireEvent.click(first());
  fireEvent.click(screen.getByText('Save on device'));
  account = 'fixture-b';
  rerender(<CourtLists />);
  expect(first().checked).toBe(false);
  fireEvent.click(screen.getByText('Resume draft'));
  expect(first().checked).toBe(false);
  account = 'fixture-a';
  rerender(<CourtLists />);
  fireEvent.click(screen.getByText('Resume draft'));
  expect(first().checked).toBe(true);
});
it('limits date matches to the selected court and warns about missing or stale updates', () => {
  const records = review(rows, now);
  const date = '2026-12-24';
  expect(checkSitting(selectRecords(records, 'delhi'), date)).toContain(
    'Court 37',
  );
  expect(checkSitting(selectRecords(records, 'supreme'), date)).toContain(
    'may have other updates',
  );
  expect(checkSitting(review(rows, now + 86400000), date)).toContain(
    'needs review',
  );
  expect(checkSitting(records, '2026-02-29')).toContain('valid sitting date');
});
