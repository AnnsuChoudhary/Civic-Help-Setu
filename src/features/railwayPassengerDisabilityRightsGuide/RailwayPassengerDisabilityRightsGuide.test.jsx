// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import RailwayPassengerDisabilityRightsGuide from './RailwayPassengerDisabilityRightsGuide.jsx';
import { withdrawConsentAndClearStorage } from './storage.js';

afterEach(() => {
  cleanup();
  withdrawConsentAndClearStorage();
});

function renderGuide(props = {}) {
  return render(
    <MemoryRouter>
      <RailwayPassengerDisabilityRightsGuide {...props} />
    </MemoryRouter>,
  );
}

describe('RailwayPassengerDisabilityRightsGuide UI', () => {
  it('renders disclaimer, policy-vs-station separation, and supports keyboard tab navigation', () => {
    renderGuide();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain(
      'Railway Passenger Disability Assistance and Refund Rights Guide',
    );
    expect(screen.getByText(/NOT a government portal/i)).toBeTruthy();
    expect(screen.getByText(/Policy vs\. Station-Level Availability Matrix/i)).toBeTruthy();

    const firstTab = screen.getByRole('tab', { name: /Assistance & Policy/i });
    firstTab.focus();
    fireEvent.keyDown(firstTab, { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: /Companion Concessions/i }).getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(screen.getByRole('tab', { name: /Companion Concessions/i }), { key: 'End' });
    expect(screen.getByRole('tab', { name: /Glossary/i }).getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(screen.getByRole('tab', { name: /Glossary/i }), { key: 'Home' });
    expect(screen.getByRole('tab', { name: /Assistance & Policy/i }).getAttribute('aria-selected')).toBe('true');
  });

  it('shows offline banner, loading state, and error retry recovery', () => {
    const { unmount } = renderGuide({ simulateOffline: true });
    expect(screen.getByText(/Offline mode detected/i)).toBeTruthy();
    unmount();

    const loadingView = renderGuide({ initialLoadState: 'loading' });
    expect(screen.getByText(/Loading railway rights guide/i)).toBeTruthy();
    loadingView.unmount();

    renderGuide({ simulateLoadError: true });
    expect(screen.getByRole('alert').textContent).toContain('Unable to display guide data');
    fireEvent.click(screen.getByRole('button', { name: /Reload guide/i }));
    expect(screen.getByRole('tablist')).toBeTruthy();
  });

  it('toggles Hindi labels and evaluates assistance planner for out-of-scope jurisdiction', () => {
    renderGuide();
    fireEvent.change(screen.getByLabelText(/Rail Jurisdiction/i), {
      target: { value: 'metro_or_state_rail' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Build Assistance Checklist Plan/i }));
    expect(screen.getByText('Outside Indian Railways Scope:')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'हिन्दी' }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('रेल यात्री दिव्यांग सहायता');
  });

  it('validates and runs the indicative Refund & TDR checker', () => {
    renderGuide({ initialTab: 'refunds' });
    fireEvent.change(screen.getByLabelText(/Hours Before Scheduled Departure/i), {
      target: { value: '' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Check Indicative Refund & TDR Rules/i }));
    expect(screen.getByText(/Enter approximate hours remaining/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Hours Before Scheduled Departure/i), {
      target: { value: '60' },
    });
    fireEvent.change(screen.getByLabelText(/Total Ticket Fare Paid/i), {
      target: { value: '1200' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Check Indicative Refund & TDR Rules/i }));
    expect(screen.getAllByText(/INDICATIVE ESTIMATE ONLY/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Indicative refund estimate: ₹1080/i)).toBeTruthy();
  });

  it('supports follow-up empty state, add/remove, source filtering empty reset, and gap draft', () => {
    renderGuide({ initialTab: 'followup' });
    expect(screen.getByText(/No follow-up entries yet/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Short Non-Sensitive Label/i), {
      target: { value: 'Called 139 for ramp confirmation' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Add Local Log Entry/i }));
    expect(screen.getByText(/Called 139 for ramp confirmation/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Remove entry Called 139/i }));
    expect(screen.getByText(/No follow-up entries yet/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Official Sources/i }));
    fireEvent.change(screen.getByLabelText(/Search Sources/i), {
      target: { value: 'zzzz-no-match' },
    });
    expect(screen.getByText(/No matching sources found/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Reset filters/i }));
    expect(screen.getByText(/Ministry of Railways \/ Indian Railways Official Portal/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Report Data Gap/i }));
    fireEvent.change(screen.getByLabelText(/Description/i), {
      target: { value: 'Need to re-verify updated zonal helpline link.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Generate Sanitized Gap Report Draft/i }));
    expect(screen.getByText(/Source \/ Data Gap Report — Issue #7287/i)).toBeTruthy();
  });
});
