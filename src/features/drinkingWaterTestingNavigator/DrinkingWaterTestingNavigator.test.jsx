// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import DrinkingWaterTestingNavigator from './DrinkingWaterTestingNavigator.jsx';
import { clearNavigatorState } from './storage.js';

function renderNavigator(props = {}) {
  return render(
    <MemoryRouter>
      <DrinkingWaterTestingNavigator {...props} />
    </MemoryRouter>,
  );
}

describe('DrinkingWaterTestingNavigator UI', () => {
  beforeEach(() => {
    clearNavigatorState();
  });

  afterEach(() => {
    cleanup();
    clearNavigatorState();
  });

  it('renders safeguard banner, switches jurisdiction, and shows rural/urban branching', () => {
    renderNavigator();
    expect(
      screen.getByText(/Independent Informational Guide — Not a Government Portal/i),
    ).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/State \/ Union Territory/i), {
      target: { value: 'delhi' },
    });
    expect(screen.getByText(/Delhi Jal Board \(DJB\) — Quality Control Lab/i)).toBeTruthy();
    expect(screen.getByText(/1916 \(verified for DJB Delhi/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Water supply setting/i), {
      target: { value: 'rural_jjm_handpump' },
    });
    expect(screen.getByText(/DJB Rural \/ Block Water Supply/i)).toBeTruthy();
  });

  it('displays 112/108 health emergency banner when acute symptoms or cluster is checked', () => {
    renderNavigator();
    expect(screen.queryByText(/Health Emergency Signposting — Call 112 \/ 108/i)).toBeNull();

    fireEvent.click(
      screen.getByLabelText(/Someone drinking this water has acute symptoms/i),
    );
    expect(screen.getByText(/Health Emergency Signposting — Call 112 \/ 108/i)).toBeTruthy();
  });

  it('supports keyboard tab navigation across sections (ArrowRight, ArrowLeft, End, Home)', () => {
    renderNavigator();
    const firstTab = screen.getByRole('tab', { name: /1\. Route & Safety/i });
    firstTab.focus();
    fireEvent.keyDown(firstTab, { key: 'ArrowRight' });
    expect(
      screen.getByRole('heading', { name: /Laboratory Selection & Fee Transparency/i }),
    ).toBeTruthy();

    const secondTab = screen.getByRole('tab', { name: /2\. Labs & Fees/i });
    fireEvent.keyDown(secondTab, { key: 'End' });
    expect(
      screen.getByRole('heading', { name: /Report a Data Gap \/ Broken Link/i }),
    ).toBeTruthy();

    const lastTab = screen.getByRole('tab', { name: /8\. Report Gap & Glossary/i });
    fireEvent.keyDown(lastTab, { key: 'ArrowLeft' });
    expect(
      screen.getByRole('heading', { name: /Official Source Provenance & Freshness Directory/i }),
    ).toBeTruthy();

    const seventhTab = screen.getByRole('tab', { name: /7\. Sources & Freshness/i });
    fireEvent.keyDown(seventhTab, { key: 'Home' });
    expect(
      screen.getByRole('heading', { name: /Authority Finder, Health-Emergency Triage/i }),
    ).toBeTruthy();
  });

  it('ranks NABL lab first when disputed/legal option is checked and shows sample cautions', () => {
    renderNavigator({ initialTab: 'labs' });
    fireEvent.click(screen.getByLabelText(/Results are disputed, conflicting/i));
    expect(
      screen.getByText(/1\. NABL-Accredited Private \/ Third-Party Testing Lab/i),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /3\. Sample Handling/i }));
    expect(screen.getAllByText(/sodium thiosulfate/i).length).toBeGreaterThanOrEqual(1);
  });

  it('warns against boiling for chemical risk and displays IS 10500 amendment conflict note', () => {
    renderNavigator({ initialTab: 'route' });
    fireEvent.change(screen.getByLabelText(/Suspected issue \/ reason for testing/i), {
      target: { value: 'odour_taste_chemical' },
    });
    expect(screen.getByText(/CANNOT be removed by boiling/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /4\. Limits & Advisories/i }));
    fireEvent.change(screen.getByLabelText(/Official notice type seen/i), {
      target: { value: 'boil_water' },
    });
    fireEvent.change(screen.getByLabelText(/Area & date coverage/i), {
      target: { value: 'current_same_supply' },
    });
    expect(screen.getByText(/Boil-Water Notice vs Suspected Chemical Risk/i)).toBeTruthy();
    expect(screen.getAllByText(/Amendment No\. 1 \(June 2015\)/i).length).toBeGreaterThanOrEqual(1);
  });

  it('validates, redacts, saves, updates stage, removes, and shows empty state in report log', () => {
    renderNavigator({ initialTab: 'log' });
    expect(screen.getByText(/No local report records yet/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Save Local Report Record/i }));
    expect(screen.getByRole('alert')).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Water-point short label/i), {
      target: { value: 'Market tap near school' },
    });
    fireEvent.change(screen.getByLabelText(/General ward \/ locality/i), {
      target: { value: 'Ward 7 east lane' },
    });
    fireEvent.change(screen.getByLabelText(/Authority response note/i), {
      target: { value: 'Inspector visited call 9876543210' },
    });
    fireEvent.click(screen.getByLabelText(/I confirm no names, phone numbers/i));
    fireEvent.click(screen.getByRole('button', { name: /Save Local Report Record/i }));

    expect(screen.getByText(/Saved locally on this device/i)).toBeTruthy();
    expect(screen.queryByText(/9876543210/)).toBeNull();
    expect(screen.getByText(/\[REDACTED_PHONE\]/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Update stage/i), {
      target: { value: 'retest_pending' },
    });
    expect(screen.getAllByText(/Post-Remediation Retest Pending/i).length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('button', { name: /^Remove$/i }));
    expect(screen.getByText(/No local report records yet/i)).toBeTruthy();
  });

  it('filters sources, handles empty state reset, and generates gap correction draft', () => {
    renderNavigator({ initialTab: 'sources' });
    fireEvent.change(screen.getByLabelText(/Search authority, state, or standard/i), {
      target: { value: 'zzzz-no-source-match' },
    });
    expect(screen.getByText(/No matching source records/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Reset filters/i }));
    expect(
      screen.getAllByText(/Bureau of Indian Standards \(BIS\)/i).length,
    ).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('tab', { name: /8\. Report Gap & Glossary/i }));
    fireEvent.click(screen.getByRole('button', { name: /Generate Correction Draft/i }));
    expect(screen.getByRole('alert')).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Describe what needs correction/i), {
      target: { value: 'Updated portal URL published by the water board this month.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Generate Correction Draft/i }));
    expect(screen.getByLabelText(/Sanitized draft/i).value).toMatch(/\[Data Review #7281\]/);
  });

  it('renders loading, error/retry, offline banner, and Hindi language toggle', () => {
    const { unmount } = renderNavigator({ initialViewState: 'loading' });
    expect(screen.getByText(/Loading drinking-water guidance/i)).toBeTruthy();
    unmount();

    renderNavigator({ initialViewState: 'error', simulateOffline: true });
    expect(screen.getByText(/Offline Mode Active/i)).toBeTruthy();
    expect(screen.getByText(/Unable to load live updates/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    expect(screen.getByRole('tab', { name: /1\. Route & Safety/i })).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Language/i), { target: { value: 'hi' } });
    expect(screen.getByText(/स्वतंत्र सूचनात्मक मार्गदर्शिका — सरकारी पोर्टल नहीं/i)).toBeTruthy();
  });
});
