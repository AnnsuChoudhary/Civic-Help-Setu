// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import DecisionGuide from './DecisionGuide';
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('pauses conflicting guidance and sends only source references for review', async () => {
  const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ status: 'queued' }) });
  vi.stubGlobal('fetch', fetch);
  render(<DecisionGuide />);
  const choose = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
  choose('State of event', 'Delhi');
  choose('State holding original registration', 'Delhi');
  choose('Current residence', 'Delhi');
  choose('Applicant relationship', 'Self');
  choose('Correction category', 'parent');
  fireEvent.click(screen.getByLabelText(/Official instructions appear to conflict/));
  expect(screen.getByText(/Guidance needs editorial review/)).toBeTruthy();
  fireEvent.click(screen.getByText('Send source references for editorial review'));
  await screen.findByText('Source references queued for editorial review.');
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toMatchObject({ category: 'parent', jurisdiction: 'Delhi' });
});
