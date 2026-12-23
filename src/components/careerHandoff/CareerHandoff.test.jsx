// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import CareerHandoff from './CareerHandoff';
import { empty, initialRoute, services, summary } from './plan';

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

const choose = (field, value) => fireEvent.change(field, { target: { value } });
const toggle = name => fireEvent.click(screen.getByRole('checkbox', { name }));

it('requires a complete certificate and resets verification when details change', () => {
  render(<CareerHandoff />);
  toggle('Find work');
  const status = screen.getByLabelText(/Completion certificate/);
  const check = screen.getByLabelText(/Certificate verification/);
  expect(check.disabled).toBe(true);
  choose(status, 'issued');
  choose(check, 'mismatch');
  expect(screen.getByText(/Resolve the mismatch/, { selector: 'p[aria-live]' })).toBeTruthy();
  choose(check, 'confirmed');
  expect(screen.getByText(/confirmed role and dates/, { selector: 'li' })).toBeTruthy();
  choose(status, 'incomplete');
  expect(check.value).toBe('unchecked');
  expect(check.disabled).toBe(true);
  expect(screen.queryByText(/confirmed role and dates/)).toBeNull();
  expect(screen.getByText(/correct missing/, { selector: 'p[aria-live]' })).toBeTruthy();
});

it('keeps contact recovery, downtime and referrals scoped to each goal', () => {
  render(<CareerHandoff />);
  toggle('Find work');
  toggle('Explore skill certification');
  const jobs = within(screen.getByRole('group', { name: 'Find work' }));
  const skills = within(screen.getByRole('group', { name: 'Explore skill certification' }));
  choose(jobs.getByLabelText(/Profile access/), 'changed');
  choose(jobs.getByLabelText(/Referral progress/), 'referred');
  fireEvent.click(jobs.getByRole('checkbox'));
  expect(jobs.getByText(/Pause registration/)).toBeTruthy();
  expect(jobs.getByText(/Retry the official link/)).toBeTruthy();
  expect(jobs.getByLabelText(/Referral progress/).value).toBe('referred');
  expect(skills.getByLabelText(/Referral progress/).value).toBe('planned');
  choose(skills.getByLabelText(/Profile access/), 'existing');
  expect(skills.getByText(/Avoid creating a second/)).toBeTruthy();
  toggle('Find work');
  expect(screen.queryByText(/Pause registration/)).toBeNull();
});

it('links all selected official routes and clears the preview on deletion', () => {
  render(<CareerHandoff />);
  for (const { goal, name, url } of Object.values(services)) {
    toggle(goal);
    expect(screen.getByText(name + ' (opens in new tab)').href).toBe(url);
  }
  fireEvent.click(screen.getByText('Delete handoff plan'));
  expect(screen.queryAllByRole('link')).toHaveLength(0);
  expect(screen.queryByText(/https:/)).toBeNull();
});

it('builds a portable summary from selected categories only', () => {
  const text = summary({ ...empty, notes: 'private', routes: { study: { ...initialRoute, contact: 'private' } } });
  expect(text).toContain('https://swayam.gov.in/courses');
  expect(text).not.toContain('private');
  expect(text).not.toContain(services.jobs.url);
});

it('downloads only on request and supports a copy fallback', () => {
  const createObjectURL = vi.fn().mockReturnValueOnce('blob:plan').mockImplementationOnce(() => { throw Error(); });
  vi.stubGlobal('URL', { createObjectURL, revokeObjectURL: vi.fn() });
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  render(<CareerHandoff />);
  toggle('Continue training');
  expect(createObjectURL).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Export handoff (.txt)'));
  expect(click).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByText('Export handoff (.txt)'));
  expect(screen.getByText(/Download unavailable/)).toBeTruthy();
});
