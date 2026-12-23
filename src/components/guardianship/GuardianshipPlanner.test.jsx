// @vitest-environment jsdom
import { afterEach, beforeEach, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import GuardianshipPlanner from './GuardianshipPlanner';
import * as rules from './rules';

const now = Date.parse('2026-12-24');
beforeEach(() => vi.spyOn(Date, 'now').mockReturnValue(now));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('routes applicants by area without deciding eligibility', () => {
  for (const role of ['parent', 'relative', 'organisation']) {
    const steps = rules.plan('MH', 'same', role);
    expect(steps.find((step) => step.id === 'area').text).toContain('Maharashtra');
    expect(steps.find((step) => step.id === 'apply')).toBeTruthy();
    expect(steps.every((step) => rules.status(rules.sources[step.source]) === 'active')).toBe(true);
  }
  expect(rules.plan('DL', 'same', 'organisation').find((s) => s.id === 'role').text).toContain(
    'consent',
  );
  expect(rules.plan('DL', 'same', 'parent').find((s) => s.id === 'area').text).toContain('Delhi');
});

it('does not direct uncertain, moved or existing cases to file a new application', () => {
  for (const fields of [
    ['unsure', 'same', 'parent'],
    ['MH', 'different', 'relative'],
    ['DL', 'unsure', 'parent'],
    ['MH', 'same', 'other'],
    ['DL', 'same', 'review'],
  ]) {
    const steps = rules.plan(...fields);
    expect(steps.some((s) => s.id === 'apply')).toBe(false);
    expect(steps.some((s) => s.id === 'removal')).toBe(true);
  }
  expect(rules.plan('XX', 'same', 'parent')).toBeNull();
  expect(rules.plan('MH', 'same', 'constructor')).toBeNull();
});

it('withholds unsafe and out-of-date references', () => {
  const s = rules.sources.act;
  expect(rules.status({ ...s, url: 'https://nationaltrust.nic.in.example.org/' })).toBe(
    'unavailable',
  );
  expect(rules.status({ ...s, checked: '2026-02-30' })).toBe('unverified');
  expect(rules.status({ ...s, checked: '2027-01-01' })).toBe('unverified');
  expect(rules.status(s, Date.parse(s.checked) + 90 * 86400000)).toBe('unverified');
  for (const status of ['expired', 'paused', 'unavailable'])
    expect(rules.status({ ...s, status })).toBe(status);
});

async function choose() {
  const fields = await screen.findAllByRole('combobox');
  ['MH', 'same', 'parent'].forEach((value, i) =>
    fireEvent.change(fields[i], { target: { value } }),
  );
  return fields;
}

it('uses labelled controls, cites each step, clears progress and avoids persistence', async () => {
  const write = vi.spyOn(Storage.prototype, 'setItem');
  const url = location.href;
  render(<GuardianshipPlanner language="hi" />);
  expect(screen.getByText(/English fallback/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button'));
  const fields = await choose();
  expect(fields.every((field) => field.labels.length)).toBe(true);
  expect(screen.getByText('National Trust application portal').rel).toContain('noreferrer');
  for (const step of screen.getAllByRole('listitem'))
    expect(step.textContent).toContain('Last verified 2026-12-23');
  fireEvent.click(screen.getAllByRole('checkbox')[0]);
  expect(screen.getByText(/1 of 10/)).toBeTruthy();
  fireEvent.change(fields[1], { target: { value: 'different' } });
  expect(screen.queryByText('National Trust application portal')).toBeNull();
  expect(screen.getByText(/0 of 7/)).toBeTruthy();
  expect(document.querySelector('textarea,input:not([type=checkbox])')).toBeNull();
  fireEvent.click(screen.getByText('Clear plan'));
  expect(document.activeElement).toBe(fields[0]);
  expect(screen.queryByRole('listitem')).toBeNull();
  expect(write).not.toHaveBeenCalled();
  expect(location.href).toBe(url);
});

it('handles offline recovery and missing sources', async () => {
  const load = vi
    .fn()
    .mockRejectedValueOnce(Error())
    .mockResolvedValueOnce({ ...rules, sources: { ...rules.sources, guide: null } });
  render(<GuardianshipPlanner load={load} offline />);
  fireEvent.click(screen.getByRole('button'));
  expect(screen.getByText(/Loading guidance/)).toBeTruthy();
  expect(await screen.findByRole('alert')).toBeTruthy();
  fireEvent.click(screen.getByText('Retry planner'));
  await choose();
  expect(screen.getByText(/Offline/)).toBeTruthy();
  expect(screen.getByRole('alert').textContent).toContain('stale');
  expect(screen.queryByText('National Trust application portal')).toBeNull();
});
