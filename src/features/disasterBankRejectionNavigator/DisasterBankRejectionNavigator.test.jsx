// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import DisasterBankRejectionNavigator from './DisasterBankRejectionNavigator.jsx';

function renderNavigator(props = {}) {
  return render(
    <MemoryRouter>
      <DisasterBankRejectionNavigator {...props} />
    </MemoryRouter>
  );
}

describe('DisasterBankRejectionNavigator UI & accessibility (#6485)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders independent civic disclaimer, privacy notice, and single main heading', () => {
    renderNavigator();
    const h1s = screen.getAllByRole('heading', { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0].textContent).toMatch(/Disaster Compensation Bank Rejection/i);
    expect(screen.getByText(/Independent Civic Information — Not a Government Portal/i)).toBeTruthy();
    expect(screen.getByText(/Never enter full Aadhaar numbers, OTPs/i)).toBeTruthy();
  });

  it('updates guidance, districts, and stale/unavailable source alerts when state or scheme changes', () => {
    renderNavigator();

    fireEvent.change(screen.getByLabelText(/State \/ UT variation/i), {
      target: { value: 'MH' },
    });
    expect(screen.getByText(/Source freshness \/ availability alert/i)).toBeTruthy();
    expect(screen.getByLabelText(/District \/ local office context/i).textContent).toContain('Kolhapur');

    fireEvent.change(screen.getByLabelText(/Bank rejection or mismatch reason/i), {
      target: { value: 'ifsc_or_account_invalid' },
    });
    expect(screen.getByText(/merged\/retired branch/i)).toBeTruthy();
  });

  it('validates masked reference input and rejects raw Aadhaar-like numbers', () => {
    renderNavigator();
    const refInput = screen.getByLabelText(/Masked relief \/ sanction reference/i);
    fireEvent.change(refInput, { target: { value: '1234 5678 9012' } });

    expect(refInput.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText(/Remove sensitive details/i)).toBeTruthy();
  });

  it('supports keyboard tablist navigation across all 4 sections', () => {
    renderNavigator();
    const tab1 = screen.getByRole('tab', { name: /1\. Step-by-Step Guide/i });
    const tab2 = screen.getByRole('tab', { name: /2\. Official Sources/i });
    const tab4 = screen.getByRole('tab', { name: /4\. Grievance Ladder/i });

    tab1.focus();
    fireEvent.keyDown(tab1, { key: 'ArrowRight' });
    expect(tab2.getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(tab2, { key: 'End' });
    expect(tab4.getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(tab4, { key: 'Home' });
    expect(tab1.getAttribute('aria-selected')).toBe('true');
  });

  it('shows empty state on unmatched source filter and resets cleanly', () => {
    renderNavigator({ initialTab: 'sources' });
    fireEvent.change(screen.getByLabelText(/Search sources/i), {
      target: { value: 'nonexistent-xyz-999' },
    });
    expect(screen.getByText(/No matching source records found/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Reset filters/i }));
    expect(screen.getByText(/Public Financial Management System/i)).toBeTruthy();
  });

  it('loads fictional privacy-safe sample data, redacts PII on save, and marks user-entered origin', () => {
    renderNavigator({ initialTab: 'tracker' });

    fireEvent.change(screen.getByLabelText(/Office \/ bank branch/i), {
      target: { value: 'Tehsil Relief Cell' },
    });
    fireEvent.change(screen.getByLabelText(/Masked reference alias/i), {
      target: { value: 'GRV-****-22' },
    });
    fireEvent.change(screen.getByLabelText(/Notes/i), {
      target: { value: 'Typed 1234 5678 9012 accidentally' },
    });
    expect(screen.getByText(/Sensitive data detected/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Save local tracker entry/i }));
    expect(screen.getByText(/automatically redacted/i)).toBeTruthy();
    expect(screen.queryByText(/1234 5678 9012/)).toBeNull();
    expect(screen.getAllByText(/User-entered · Not officially confirmed/i).length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('button', { name: /Load fictional sample/i }));
    expect(screen.getByText(/EX-FL-\*\*\*\*-108/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Clear all local data/i }));
    expect(screen.getByText(/No entries yet/i)).toBeTruthy();
  });

  it('supports Hindi locale toggle and low-bandwidth mode', () => {
    renderNavigator();
    fireEvent.change(screen.getByLabelText(/Language/i), { target: { value: 'hi' } });
    expect(
      screen.getByRole('heading', { name: /आपदा मुआवज़ा बैंक अस्वीकृति/i })
    ).toBeTruthy();

    const lowBw = screen.getByLabelText(/कम-बैंडविड्थ दृश्य/i);
    fireEvent.click(lowBw);
    expect(lowBw.checked).toBe(true);
  });

  it('renders error state and recovers cleanly on retry', () => {
    renderNavigator({ simulateLoadError: true });
    expect(screen.getByText(/Could not load correction guidance/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Retry loading catalog/i }));
    expect(screen.getByRole('heading', { name: /Disaster Compensation Bank Rejection/i })).toBeTruthy();
  });

  it('tracks checklist progress and renders related Civic Help Setu cross-links', () => {
    renderNavigator();
    const firstCheck = within(screen.getByRole('tabpanel')).getAllByRole('checkbox')[0];
    fireEvent.click(firstCheck);
    expect(screen.getByText(/Documents to carry or upload \(1\//i)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /4\. Grievance Ladder/i }));
    expect(
      screen.getByRole('link', { name: /Disaster Relief Compensation Guide/i })
    ).toBeTruthy();
  });
});
