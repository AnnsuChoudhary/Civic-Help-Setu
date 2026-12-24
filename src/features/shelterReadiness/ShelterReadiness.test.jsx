// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import ShelterReadiness from './ShelterReadiness';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('filters unknown features and supports local language and authority checks', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ reports: [] }) })));
  render(<ShelterReadiness />);
  expect(screen.getByRole('heading', { name: /Accessible shelter readiness/ })).toBeTruthy();
  fireEvent.click(screen.getByRole('checkbox', { name: 'Step-free access' }));
  fireEvent.click(screen.getByLabelText(/Show listings with unknown/));
  expect(screen.getByText(/No confirmed matches/)).toBeTruthy();
  fireEvent.click(screen.getByLabelText(/Show listings with unknown/));
  expect(screen.getAllByRole('article')).toHaveLength(5);
  const first = screen.getAllByText('Record an authority check locally')[0];
  fireEvent.click(first);
  const form = first.parentElement;
  const step = form.querySelector('select');
  fireEvent.change(step, { target: { value: 'yes' } });
  fireEvent.change(form.querySelector('input[type="datetime-local"]'), { target: { value: '2020-01-01T10:00' } });
  fireEvent.click(form.querySelector('input[type="checkbox"]'));
  fireEvent.submit(form.querySelector('form'));
  expect(screen.getByText(/Time of authority check:/)).toBeTruthy();
  fireEvent.change(screen.getByRole('combobox', { name: 'Language' }), { target: { value: 'hi' } });
  expect(screen.getByRole('heading', { name: 'सुलभ आश्रय की तैयारी' })).toBeTruthy();
  await waitFor(() => expect(fetch).toHaveBeenCalled());
});
