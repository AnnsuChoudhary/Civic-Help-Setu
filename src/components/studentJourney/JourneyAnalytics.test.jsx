// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import JourneyAnalytics from './JourneyAnalytics';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('clears an opted-out draft and sends only one selected experience', async () => {
  const send = vi.fn().mockResolvedValue({ ok: true });
  vi.stubGlobal('fetch', send);
  render(<JourneyAnalytics />);
  const toggle = screen.getByRole('checkbox');
  const choose = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
  fireEvent.click(toggle);
  choose('Benefit service', 'waiver');
  fireEvent.click(toggle);
  expect(send).not.toHaveBeenCalled();
  fireEvent.click(toggle);
  expect(screen.getByLabelText('Benefit service').value).toBe('');
  choose('Benefit service', 'scholarship');
  choose('Journey stage', 'follow');
  choose('Experience', 'waiting');
  fireEvent.click(screen.getByText('Send report'));
  await screen.findByText(/Report counted/);
  expect(toggle.checked).toBe(false);
  expect(send).toHaveBeenCalledTimes(1);
  expect(send.mock.calls[0][1]).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer' });
  expect(JSON.parse(send.mock.calls[0][1].body)).toEqual({ service: 'scholarship',
    stage: 'follow', event: 'waiting', region: 'unspecified', consent: true });
});

it('allows reading without consent and handles offline failure', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(Error('offline')));
  render(<JourneyAnalytics />);
  fireEvent.click(screen.getByText('Load weekly counts'));
  await screen.findByText(/Nothing is queued/);
  expect(screen.getByRole('checkbox').checked).toBe(false);
});
