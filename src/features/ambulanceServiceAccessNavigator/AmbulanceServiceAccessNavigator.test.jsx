// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AmbulanceServiceAccessNavigator from './AmbulanceServiceAccessNavigator.jsx';
import { clearNavigatorState } from './storage.js';

afterEach(() => {
  cleanup();
  clearNavigatorState();
});

function renderNavigator(props = {}) {
  return render(
    <MemoryRouter>
      <AmbulanceServiceAccessNavigator {...props} />
    </MemoryRouter>
  );
}

describe('AmbulanceServiceAccessNavigator UI & Accessibility', () => {
  it('renders emergency safety warning, non-affiliation scope, and point-of-use official links', () => {
    renderNavigator();
    expect(screen.getByText(/Not an emergency dispatch system/i)).toBeTruthy();
    expect(screen.getByText(/Scope & Non-Affiliation Notice/i)).toBeTruthy();
    expect(screen.getByText('https://112.gov.in/')).toBeTruthy();
    expect(screen.getByText(/Central, State, District & Local-Body Roles/i)).toBeTruthy();
  });

  it('supports keyboard navigation across ARIA tabs', () => {
    renderNavigator();
    const firstTab = screen.getByRole('tab', { name: /1\. Guided Route/i });
    firstTab.focus();
    fireEvent.keyDown(firstTab, { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: /2\. Status Stages/i }).getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(screen.getByRole('tab', { name: /2\. Status Stages/i }), { key: 'End' });
    expect(screen.getByRole('tab', { name: /8\. Glossary/i }).getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(screen.getByRole('tab', { name: /8\. Glossary/i }), { key: 'Home' });
    expect(screen.getByRole('tab', { name: /1\. Guided Route/i }).getAttribute('aria-selected')).toBe('true');
  });

  it('surfaces stale warning for Uttar Pradesh and supports Hindi language switch', () => {
    renderNavigator();
    fireEvent.change(screen.getByLabelText(/State \/ Union Territory/i), {
      target: { value: 'uttar_pradesh' },
    });
    expect(screen.getAllByText(/stale/i).length).toBeGreaterThan(0);

    fireEvent.change(screen.getByLabelText(/Language/i), { target: { value: 'hi' } });
    expect(screen.getByText(/यह आपातकालीन डिस्पैच प्रणाली नहीं है/i)).toBeTruthy();
  });

  it('warns and redacts sensitive identifiers inside draft builder', () => {
    renderNavigator({ initialTab: 'checklist' });
    const noteBox = screen.getByLabelText(/Brief factual note/i);
    fireEvent.change(noteBox, {
      target: { value: 'Phone 9876543210 vehicle MH12AB1234' },
    });
    expect(screen.getByText(/Privacy protection active/i)).toBeTruthy();
    const preview = screen.getByLabelText(/Sanitized complaint draft preview/i).textContent;
    expect(preview).not.toContain('9876543210');
    expect(preview).not.toContain('MH12AB1234');
  });

  it('validates local follow-up log and correction report inputs', () => {
    renderNavigator({ initialTab: 'followup' });
    fireEvent.click(screen.getByRole('button', { name: /Save local entry/i }));
    expect(screen.getByText(/Please fix the following/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /7\. Report Gap/i }));
    fireEvent.change(screen.getByLabelText(/Suggested Official HTTPS URL/i), {
      target: { value: 'http://insecure.example/' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Generate correction draft/i }));
    expect(screen.getByText(/must start with https:\/\//i)).toBeTruthy();
  });

  it('renders loading, empty, error states and offline detection banner', () => {
    const loading = renderNavigator({ initialViewState: 'loading' });
    expect(screen.getByText(/Loading ambulance & referral guidance/i)).toBeTruthy();
    loading.unmount();

    const empty = renderNavigator({ initialViewState: 'empty' });
    expect(screen.getByText(/No jurisdiction records available/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Load bundled guide/i }));
    expect(screen.getByText(/Not an emergency dispatch system/i)).toBeTruthy();
    empty.unmount();

    const error = renderNavigator({ initialViewState: 'error' });
    expect(screen.getByText(/Unable to initialize ambulance navigator/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    expect(screen.getByText(/Not an emergency dispatch system/i)).toBeTruthy();
    error.unmount();

    renderNavigator();
    fireEvent(window, new Event('offline'));
    expect(screen.getByText(/Offline mode detected/i)).toBeTruthy();
  });

  it('filters source directory cleanly and withholds unavailable HTTP links', () => {
    renderNavigator({ initialTab: 'sources' });
    fireEvent.change(screen.getByLabelText(/Freshness status/i), {
      target: { value: 'unavailable' },
    });
    expect(screen.getByText(/Link withheld: source is unavailable or does not use HTTPS/i)).toBeTruthy();
  });
});
