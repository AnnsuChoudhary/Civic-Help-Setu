// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import Planner from './Planner';
import { tasks, validPlan } from './tasks';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('validates task selections and keeps jurisdiction guidance separate', () => {
  expect(validPlan({ city: 'chennai', selected: ['registration'], done: [] })).toBe(true);
  expect(validPlan({ city: 'other', selected: ['registration'], done: [] })).toBe(false);
  expect(validPlan({ city: 'chennai', selected: ['registration'], done: ['pension'] })).toBe(false);
  expect(tasks('kolkata').registration.url).not.toBe(tasks('chennai').registration.url);
});

it('supports optional tasks, language selection and local completion', () => {
  render(<Planner />);
  fireEvent.change(screen.getByLabelText('Municipality where the death occurred'), { target: { value: 'chennai' } });
  fireEvent.click(screen.getByLabelText('Pension'));
  expect(screen.queryByRole('heading', { name: /Registration/ })).toBeNull();
  fireEvent.click(screen.getByLabelText('Pension', { selector: 'article input' }));
  expect(screen.getByText('1 / 1 completed')).toBeTruthy();
  fireEvent.click(screen.getByText('हिन्दी'));
  expect(screen.getByText('1 / 1 पूरे')).toBeTruthy();
});

it('requires consent before creating a shared copy', async () => {
  const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ read: 'a'.repeat(32), revoke: 'a'.repeat(32) + '.' + 'b'.repeat(32) }) });
  vi.stubGlobal('fetch', fetch);
  render(<Planner />);
  fireEvent.change(screen.getByLabelText('Municipality where the death occurred'), { target: { value: 'kolkata' } });
  fireEvent.click(screen.getByLabelText('Death registration'));
  const button = screen.getByText('Create read-only copy');
  expect(button.disabled).toBe(true);
  fireEvent.click(screen.getByLabelText(/I agree to store/));
  fireEvent.click(button);
  await screen.findByLabelText(/Revocation code/);
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({
    action: 'create', consent: true, plan: { city: 'kolkata', selected: ['registration'], done: [] },
  });
});
