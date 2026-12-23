// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import EducationBarriers from './EducationBarriers';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('links each WCAG task and keeps manual notes outside the report', async () => {
  const send = vi.fn().mockResolvedValue({ status: 202 });
  vi.stubGlobal('fetch', send);
  render(<EducationBarriers />);
  fireEvent.click(screen.getByText(/Manual review checklist/));
  for (const criterion of ['2.1.1', '4.1.2', '1.2.2', '3.1.1', '1.3.1']) {
    expect(screen.getByText(text => text.startsWith(criterion)).href).toContain('w3.org/TR/WCAG22/#');
  }
  fireEvent.change(screen.getByLabelText(/Manual review notes/), { target: { value: 'private' } });
  const select = (name, value) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
  select(/Education service/, 'ignou');
  expect(screen.getByText('Indira Gandhi National Open University').href).toBe('https://www.ignou.ac.in/');
  select(/What were/, 'find');
  select(/Which barrier/, 'keyboard');
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByText('Send barrier report'));
  await screen.findByText(/Received for moderation/);
  expect(JSON.parse(send.mock.calls[0][1].body)).toEqual({
    service: 'ignou', stage: 'find', barrier: 'keyboard', consent: true
  });
  expect(screen.getByRole('checkbox').checked).toBe(false);
});

it('announces empty and offline results', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce({ ok: true, json: () => ({ groups: [] }) })
    .mockRejectedValueOnce(Error('offline')));
  render(<EducationBarriers />);
  fireEvent.click(screen.getByText('Load reviewed reports'));
  await screen.findByText(/No reviewed groups/);
  fireEvent.click(screen.getByText('Load reviewed reports'));
  await screen.findByText(/Nothing is queued/);
});
