// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import Planner from './Planner';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const choose = area => fireEvent.change(screen.getByRole('combobox'), { target: { value: area } });
const click = text => fireEvent.click(screen.getByText(text));

it('separates selected tasks, preserves language progress and resets across jurisdictions', () => {
  render(<Planner />);
  choose('gcc');
  click('Certificate');
  click('Registration');
  expect(screen.getByText(/Form 2/)).toBeTruthy();
  expect(screen.getByText('First arrangements').compareDocumentPosition(screen.getByText('Later administration')) & 4).toBe(4);
  click('हिन्दी');
  expect(screen.getByText(/फ़ॉर्म 2/)).toBeTruthy();
  click('English');
  choose('ndmc');
  expect(screen.queryByText(/Form 2/)).toBeNull();
  expect(screen.getByText(/Call 1533/)).toBeTruthy();
  choose('other');
  expect(screen.getByText(/Local rules unverified/)).toBeTruthy();
  expect(screen.queryByRole('link')).toBeNull();
});

it('sends only consented checklist fields and no notes', async () => {
  const request = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ access: 'abc', revoke: 'xyz' }) });
  vi.stubGlobal('fetch', request);
  render(<Planner />);
  choose('gcc');
  click('Optional transport');
  fireEvent.change(screen.getByLabelText(/Private reminders/), { target: { value: 'private reminder' } });
  expect(screen.getByText('Create view code').disabled).toBe(true);
  click(/I agree/);
  click('Create view code');
  expect(await screen.findByDisplayValue('abc')).toBeTruthy();
  expect(JSON.parse(request.mock.calls[0][1].body)).toEqual({
    action: 'create', consent: true, plan: { area: 'gcc', tasks: ['transport'], done: [] },
  });
});

it('leaves the checklist available when sharing fails', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error()));
  render(<Planner />);
  choose('ndmc');
  click('Optional facility');
  click(/I agree/);
  click('Create view code');
  expect(await screen.findByText(/Could not confirm/)).toBeTruthy();
  expect(screen.getByText('Print checklist')).toBeTruthy();
});
