// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import VeterinaryGuide from './VeterinaryGuide';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('provides labelled filters, location-specific notices and an empty state', () => {
  render(<VeterinaryGuide />);
  fireEvent.change(screen.getByLabelText('Service area'), { target: { value: 'surguja' } });
  expect(screen.getByText(/No matching listing/)).toBeTruthy();
  expect(screen.queryByText(/Kollam · Chadayamangalam/)).toBeNull();
  expect(screen.getByText(/Official district notice/)).toBeTruthy();
  fireEvent.click(screen.getByText('Reset filters'));
  fireEvent.change(screen.getByLabelText('Service type'), { target: { value: 'Mobile unit' } });
  expect(screen.getByText('Kerala mobile veterinary units')).toBeTruthy();
  expect(screen.queryByText('Veterinary Dispensary, Ghitorni')).toBeNull();
});

it('keeps checklist ticks out of persistent storage and disables offline submission', () => {
  const save = vi.spyOn(Storage.prototype, 'setItem');
  const { unmount } = render(<VeterinaryGuide />);
  fireEvent.click(screen.getAllByRole('checkbox')[0]);
  expect(save).not.toHaveBeenCalled();
  save.mockRestore();
  vi.stubGlobal('navigator', { onLine: false });
  fireEvent(window, new Event('offline'));
  expect(screen.getByText('Send for private review').disabled).toBe(true);
  unmount();
  render(<VeterinaryGuide />);
  expect(screen.getAllByRole('checkbox')[0].checked).toBe(false);
});

it('only acknowledges confirmed private intake and sends no checklist or identity', async () => {
  const request = vi.fn().mockResolvedValueOnce({ status: 503 })
    .mockResolvedValueOnce({ status: 201, json: async () => ({ status: 'pending' }) });
  vi.stubGlobal('fetch', request);
  render(<VeterinaryGuide />);
  fireEvent.change(screen.getByLabelText('Observation area'), { target: { value: 'tis' } });
  fireEvent.change(screen.getByLabelText('Observation'), { target: { value: 'access' } });
  fireEvent.click(screen.getByText('Send for private review'));
  expect(await screen.findByText(/Receipt could not be confirmed/)).toBeTruthy();
  fireEvent.click(screen.getByText('Send for private review'));
  expect(await screen.findByText(/Queued for private/)).toBeTruthy();
  expect(request).toHaveBeenCalledWith('/api/veterinary-reports', expect.objectContaining({
    credentials: 'omit', body: JSON.stringify({ place: 'tis', kind: 'access' }),
  }));
});

it('distinguishes district orders, broadcast reports and archives across areas', () => {
  render(<VeterinaryGuide />);
  const source = screen.getByLabelText('Notice source');
  fireEvent.change(source, { target: { value: 'district' } });
  expect(screen.getByText(/Official district notice/)).toBeTruthy();
  expect(screen.queryByText(/Chadayamangalam/)).toBeNull();
  fireEvent.change(screen.getByLabelText('Service area'), { target: { value: 'kollam' } });
  expect(screen.getByText(/No matching reference/)).toBeTruthy();
  fireEvent.change(source, { target: { value: 'broadcast' } });
  expect(screen.getByText(/Chadayamangalam/)).toBeTruthy();
  expect(screen.getAllByText(/Link unavailable during/).length).toBeGreaterThan(0);
  fireEvent.click(screen.getByText('Reset filters'));
  expect(source.value).toBe('');
  fireEvent.change(source, { target: { value: 'archive' } });
  expect(screen.getByText(/archive cannot establish current conditions/)).toBeTruthy();
  expect(screen.queryByText(/Official district notice/)).toBeNull();
});
