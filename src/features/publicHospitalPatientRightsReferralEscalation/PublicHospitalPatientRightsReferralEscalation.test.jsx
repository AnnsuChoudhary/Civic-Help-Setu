// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import PublicHospitalPatientRightsReferralEscalation from './PublicHospitalPatientRightsReferralEscalation.jsx';
import { clearWorkspaceState } from './storage.js';

function renderWorkspace(props = {}) {
  return render(
    <MemoryRouter>
      <PublicHospitalPatientRightsReferralEscalation {...props} />
    </MemoryRouter>,
  );
}

describe('PublicHospitalPatientRightsReferralEscalation UI', () => {
  beforeEach(() => {
    clearWorkspaceState();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders scope, emergency, live-unavailable notices, and switches language', () => {
    renderWorkspace();
    expect(screen.getByText(/Information & Navigation Aid Only/i)).toBeTruthy();
    expect(screen.getByText(/NOT an emergency dispatch system/i)).toBeTruthy();
    expect(screen.getByText(/Live Hospital Records, Bed Availability & Grievance Tracking: UNAVAILABLE/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'हिन्दी' }));
    expect(screen.getByText(/सरकारी अस्पताल रोगी अधिकार/i)).toBeTruthy();
  });

  it('supports keyboard tablist navigation and updates authority route dynamically', () => {
    renderWorkspace();
    const stateSelect = screen.getByLabelText(/State \/ Union Territory/i);
    fireEvent.change(stateSelect, { target: { value: 'other_india' } });
    expect(screen.getByText(/State Profile Unavailable/i)).toBeTruthy();

    const tierSelect = screen.getByLabelText(/Public Hospital \/ Facility Ownership/i);
    fireEvent.change(tierSelect, { target: { value: 'central_autonomous' } });
    expect(screen.getByText(/Parent Central Ministry/i)).toBeTruthy();

    const routeTab = screen.getByRole('tab', { name: 'Authority & Route' });
    routeTab.focus();
    fireEvent.keyDown(routeTab, { key: 'ArrowRight' });
    expect(document.activeElement.textContent).toBe('Process & Statuses');
    expect(screen.getByText(/Process Stages \(Care First, Escalation Second\)/i)).toBeTruthy();
  });

  it('redacts sensitive notes in request draft and triggers scope warnings', () => {
    renderWorkspace();
    fireEvent.click(screen.getByRole('tab', { name: 'Records & Draft' }));

    const checkbox = screen.getAllByRole('checkbox')[0];
    fireEvent.click(checkbox);
    expect(screen.getByText(/1\/\d+ ready/i)).toBeTruthy();

    const summary = screen.getByLabelText(/Non-sensitive factual summary/i);
    fireEvent.change(summary, {
      target: { value: 'Severe bleeding right now, UHID-998877, phone 9876543210' },
    });
    expect(screen.getByText(/Sensitive data detected & redacted/i)).toBeTruthy();
    expect(screen.getByText(/Emergency & Clinical Safety Notice/i)).toBeTruthy();

    const output = screen.getByLabelText(/Generated Redacted Draft/i);
    expect(output.value).not.toContain('9876543210');
    expect(output.value).not.toContain('UHID-998877');
  });

  it('handles empty, validation, sample-load, and clear states in Local Case Log', () => {
    renderWorkspace();
    fireEvent.click(screen.getByRole('tab', { name: 'Local Case Log' }));
    expect(screen.getByText('No local entries yet')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Save Local Entry' }));
    expect(screen.getByText(/Short label must be at least 3 characters/i)).toBeTruthy();

    fireEvent.click(screen.getAllByRole('button', { name: 'Load Illustrative Examples' })[0]);
    expect(screen.getByText(/Delayed IPD discharge summary/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Clear All Local Data' }));
    expect(screen.getByText('No local entries yet')).toBeTruthy();
  });

  it('filters source directory with empty state and pauses links in offline mode', () => {
    renderWorkspace({ initialOnline: false });
    expect(screen.getByText(/Offline Mode:/i)).toBeTruthy();
    expect(screen.getAllByText(/Offline — external link paused/i).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('tab', { name: 'Sources & Freshness' }));
    const search = screen.getByLabelText(/Search Authority \/ Geography/i);
    fireEvent.change(search, { target: { value: 'zzznomatch999' } });
    expect(screen.getByText('No sources match your filters')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Reset Filters' }));
    expect(screen.getByText(/MoHFW Charter/i)).toBeTruthy();
  });

  it('supports loading and error states with retry recovery', () => {
    const { unmount } = renderWorkspace({ initialViewState: 'loading' });
    expect(screen.getByText('Loading Patient Rights Workflow')).toBeTruthy();
    unmount();

    renderWorkspace({ initialViewState: 'error' });
    expect(screen.getByText(/Unable to initialize workflow/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reload Workflow' }));
    expect(screen.getByText(/Decision Points — Find the Right Authority/i)).toBeTruthy();
  });

  it('prepares redacted correction report payloads without auto-submitting', () => {
    renderWorkspace();
    fireEvent.click(screen.getByRole('tab', { name: 'Report Gap' }));

    fireEvent.click(screen.getByRole('button', { name: 'Prepare Correction Payload' }));
    expect(screen.getByText(/Provide at least 10 characters/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Factual Description of Gap/i), {
      target: { value: 'Official portal link redirected — contact 9876543210 omitted.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Prepare Correction Payload' }));
    expect(screen.getByText(/"submitted": false/i)).toBeTruthy();
    expect(screen.queryByText(/"summary":.*9876543210/)).toBeNull();
  });
});
