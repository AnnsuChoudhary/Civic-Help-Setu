// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import FoodRecallWorkspace from './FoodRecallWorkspace';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('keeps label data local and loads only the public feed on request', async () => {
  const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ results: [{
    recall_number: 'F-001', product_description: 'Oat milk', code_info: 'AB-12',
    recalling_firm: 'Example', status: 'Ongoing', report_date: '20260103',
  }] }) });
  vi.stubGlobal('fetch', fetch);
  render(<FoodRecallWorkspace />);
  fireEvent.change(screen.getByLabelText('Product or brand'), { target: { value: 'Oat milk' } });
  fireEvent.change(screen.getByLabelText('Batch or lot code'), { target: { value: 'AB-12' } });
  expect(fetch).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Load or refresh US reports'));
  await screen.findByText(/Possible match/);
  expect(fetch.mock.calls[0][0]).not.toContain('AB-12');
  expect(screen.getByText(/100\/100/)).toBeTruthy();
  fireEvent.click(screen.getByLabelText('I checked the label manually'));
  expect(screen.getByText(/Manual review noted locally/)).toBeTruthy();
  fireEvent.click(screen.getByText('Clear local inputs'));
  expect(screen.queryByText(/Manual review noted locally/)).toBeNull();
});

it('reports unavailable feeds and supports retry', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new Error()).mockResolvedValueOnce({
    ok: true, json: async () => ({ results: [] }),
  }));
  render(<FoodRecallWorkspace />);
  const load = screen.getByText('Load or refresh US reports');
  fireEvent.click(load);
  await screen.findByText(/Feed unavailable/);
  fireEvent.click(load);
  await screen.findByText(/No reports returned/);
});
