// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import CoastalFisherSafetyHub from './CoastalFisherSafetyHub.jsx';
import { clearSavedLogs } from './storage.js';

function renderHub(props = {}) {
  return render(
    <MemoryRouter>
      <CoastalFisherSafetyHub {...props} />
    </MemoryRouter>
  );
}

describe('CoastalFisherSafetyHub UI', () => {
  beforeEach(() => {
    clearSavedLogs();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders single h1, non-advisory banner, filters, and empty state recovery', () => {
    renderHub();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByText(/does NOT generate independent weather/i)).toBeTruthy();

    const search = screen.getByLabelText(/Search harbour, district, or authority/i);
    fireEvent.change(search, { target: { value: 'zzzz-no-such-harbour' } });
    expect(screen.getByText(/No notices match these filters/i)).toBeTruthy();

    const clearButtons = screen.getAllByRole('button', { name: /Clear filters/i });
    fireEvent.click(clearButtons[0]);
    expect(screen.getByText(/High-Wave Alert Reference/i)).toBeTruthy();
  });

  it('supports keyboard arrow navigation across accessible tabs and Hindi toggle', () => {
    renderHub();
    const alertsTab = screen.getByRole('tab', { name: /Alerts & Closures/i });
    alertsTab.focus();
    fireEvent.keyDown(alertsTab, { key: 'ArrowRight' });
    const contactsTab = screen.getByRole('tab', { name: /Emergency Contacts/i });
    expect(contactsTab.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText(/Number hidden because recorded validity ended/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /हिन्दी/i }));
    expect(screen.getByText(/तटीय मछुआरा सुरक्षा चेतावनी/i)).toBeTruthy();
  });

  it('shows unavailable feed ErrorState and recovers on Retry', () => {
    renderHub();
    fireEvent.click(screen.getByRole('button', { name: /Simulate Unavailable Feed/i }));
    expect(screen.getByRole('alert').textContent).toContain('Official Alert Feed Currently Unavailable');
    expect(screen.getByText(/INCOIS Ocean State Forecasts/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Retry Loading Feed/i }));
    expect(screen.getByText(/High-Wave Alert Reference/i)).toBeTruthy();
  });

  it('routes authorities including unlisted state fallback and emergency banner', () => {
    renderHub();
    fireEvent.click(screen.getByRole('tab', { name: /Authority & Steps/i }));
    fireEvent.change(screen.getByLabelText(/Coastal State \/ Union Territory/i), {
      target: { value: 'Other Coastal State / UT (Fallback)' },
    });
    expect(screen.getByText(/Official State Portal Not Yet Verified Here/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/What do you need help with\?/i), {
      target: { value: 'sea_emergency_distress' },
    });
    expect(screen.getByText(/Immediate Danger at Sea\?/i)).toBeTruthy();
  });

  it('validates tracker form, masks reference codes, redacts personal data, and persists locally', () => {
    renderHub();
    fireEvent.click(screen.getByRole('tab', { name: /Reference Tracker/i }));

    fireEvent.change(screen.getByLabelText(/Official Bulletin \/ Acknowledgement Reference/i), {
      target: { value: '12' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Locally/i }));
    expect(screen.getByRole('alert').textContent).toContain('at least 4 characters');

    fireEvent.change(screen.getByLabelText(/Official Bulletin \/ Acknowledgement Reference/i), {
      target: { value: 'INCOIS-2026-4821' },
    });
    fireEvent.change(screen.getByLabelText(/Broad Personal Note/i), {
      target: { value: 'Skipper Mohan Rao call 9876543210 checked bulletin.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Locally/i }));

    expect(screen.getByText(/\*\*\*\*\*\*\*\*\*\*\*\*4821/)).toBeTruthy();
    expect(screen.queryByText(/9876543210/)).toBeNull();
    expect(screen.queryByText(/Mohan Rao/)).toBeNull();
    expect(localStorage.getItem('chs_coastal_fisher_safety_hub_v1')).not.toContain('INCOIS-2026-4821');
    expect(localStorage.getItem('chs_coastal_fisher_safety_hub_v1')).not.toContain('9876543210');

    fireEvent.click(screen.getByRole('button', { name: /Clear All Local Entries/i }));
    expect(screen.getByText(/No local check entries yet/i)).toBeTruthy();
  });

  it('renders low-bandwidth printable summary sheet cleanly', () => {
    renderHub();
    fireEvent.click(screen.getByRole('tab', { name: /Low-Bandwidth Sheet/i }));
    const pre = screen.getByLabelText(/Plain-text coastal safety summary/i);
    expect(pre.textContent).toContain('CIVIC HELP SETU');
    expect(pre.textContent).toContain('https://incois.gov.in/');
  });
});
