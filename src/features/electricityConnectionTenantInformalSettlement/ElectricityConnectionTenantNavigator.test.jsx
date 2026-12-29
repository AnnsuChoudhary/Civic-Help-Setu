// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ElectricityConnectionTenantNavigator from './ElectricityConnectionTenantNavigator.jsx';
import { clearNavigatorState } from './storage.js';

function renderNavigator(props = {}) {
  return render(
    <MemoryRouter>
      <ElectricityConnectionTenantNavigator {...props} />
    </MemoryRouter>
  );
}

describe('ElectricityConnectionTenantNavigator UI', () => {
  beforeEach(() => {
    clearNavigatorState();
  });

  afterEach(() => {
    cleanup();
    clearNavigatorState();
  });

  it('renders independent-platform safeguard banner and non-eligibility guarantee', () => {
    renderNavigator();
    expect(
      screen.getByText(/Independent Informational Guide — Not a Government or DISCOM Portal/i)
    ).toBeTruthy();
    expect(screen.getByText(/eligibility is NOT promised/i)).toBeTruthy();
    expect(screen.getByText(/Jurisdiction Summary: Delhi \(NCT of Delhi\)/i)).toBeTruthy();
  });

  it('reflects jurisdiction differences across Delhi, Tamil Nadu, Karnataka, and fallback State', () => {
    renderNavigator();
    const stateSelect = screen.getByLabelText(/State \/ Union Territory/i);

    fireEvent.change(stateSelect, { target: { value: 'tamil_nadu' } });
    expect(screen.getByText(/Form-6 Indemnity Bond \+ 2× Security Deposit/i)).toBeTruthy();

    fireEvent.change(stateSelect, { target: { value: 'karnataka' } });
    expect(screen.getAllByText(/Partially verified/i).length).toBeGreaterThanOrEqual(1);

    fireEvent.change(stateSelect, { target: { value: 'other_state_fallback' } });
    expect(
      screen.getByText(/State-specific Supply Code clauses are not yet verified in this tool/i)
    ).toBeTruthy();
  });

  it('triggers emergency 112 / 1912 alert when immediate hazard checkbox is checked', () => {
    renderNavigator();
    fireEvent.click(screen.getByLabelText(/immediate safety hazard/i));
    expect(
      screen.getByText(/Immediate Electrical Hazard — Call 112 \/ DISCOM Helpline 1912 First/i)
    ).toBeTruthy();
  });

  it('supports keyboard tab navigation (ArrowRight, ArrowLeft, End, Home) and bilingual toggle', () => {
    renderNavigator();
    const firstTab = screen.getByRole('tab', { name: /1\. Guided Navigator/i });
    firstTab.focus();
    fireEvent.keyDown(firstTab, { key: 'ArrowRight' });
    expect(
      screen.getByRole('heading', { name: /Legal Requirements vs\. Utility-Specific Practices/i })
    ).toBeTruthy();

    const secondTab = screen.getByRole('tab', { name: /2\. Law vs Practice & Docs/i });
    fireEvent.keyDown(secondTab, { key: 'End' });
    expect(screen.getByRole('heading', { name: /Plain-Language Glossary/i })).toBeTruthy();

    const lastTab = screen.getByRole('tab', { name: /8\. Glossary/i });
    fireEvent.keyDown(lastTab, { key: 'ArrowLeft' });
    expect(
      screen.getByRole('heading', { name: /Official Source Provenance & Freshness Directory/i })
    ).toBeTruthy();

    fireEvent.keyDown(
      screen.getByRole('tab', { name: /7\. Sources & Gaps/i }),
      { key: 'Home' }
    );
    expect(screen.getByText(/Jurisdiction Summary:/i)).toBeTruthy();

    // Bilingual switch
    fireEvent.click(screen.getByRole('button', { name: 'हिन्दी' }));
    expect(
      screen.getByText(/किरायेदारों और अनौपचारिक बस्ती निवासियों के लिए बिजली कनेक्शन मार्गदर्शिका/i)
    ).toBeTruthy();
  });

  it('supports validation, redacted save, privacy shield alert, delete, and empty state in local log', () => {
    renderNavigator({ initialTab: 'grievance' });
    expect(screen.getByText(/No local follow-up notes yet/i)).toBeTruthy();

    // Invalid submit
    fireEvent.click(screen.getByRole('button', { name: /Save Local Follow-Up Note/i }));
    expect(screen.getByRole('alert')).toBeTruthy();

    // Valid submit with sensitive text that should be redacted
    fireEvent.change(screen.getByLabelText(/Short label/i), {
      target: { value: 'Sub-division counter visit' },
    });
    fireEvent.change(screen.getByLabelText(/Notes \(redacted automatically before saving\)/i), {
      target: { value: 'Called desk 9876543210 about indemnity bond' },
    });
    fireEvent.click(screen.getByLabelText(/I confirm this note contains no Aadhaar/i));
    fireEvent.click(screen.getByRole('button', { name: /Save Local Follow-Up Note/i }));

    expect(screen.getByText(/Privacy shield redacted:/i)).toBeTruthy();
    expect(screen.getByText(/Saved locally in your browser only/i)).toBeTruthy();
    expect(screen.getByText(/Sub-division counter visit/i)).toBeTruthy();
    expect(screen.queryByText(/9876543210/)).toBeNull();

    // Delete brings back empty state
    fireEvent.click(screen.getByRole('button', { name: /^Remove$/i }));
    expect(screen.getByText(/No local follow-up notes yet/i)).toBeTruthy();
  });

  it('renders loading and error states with retry recovery', () => {
    const { unmount } = renderNavigator({ initialViewState: 'loading' });
    expect(screen.getByText(/Loading electricity connection guide/i)).toBeTruthy();
    unmount();

    renderNavigator({ initialViewState: 'error' });
    expect(screen.getByText(/Unable to display the guide/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Reload Guide/i }));
    expect(screen.getByText(/Jurisdiction Summary:/i)).toBeTruthy();
  });

  it('shows transparent stale, superseded, conflicting, and unavailable sources and drafts correction report', () => {
    renderNavigator({ initialTab: 'sources' });
    expect(screen.getAllByText(/Stale — re-check/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Superseded/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Conflicting/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Unavailable/i).length).toBeGreaterThanOrEqual(1);

    // Filter to empty search result
    fireEvent.change(screen.getByLabelText(/Search sources/i), {
      target: { value: 'zzzz_no_match_999' },
    });
    expect(screen.getByText(/No sources match this filter/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Show all sources/i }));

    // Correction draft validation & generation
    fireEvent.click(screen.getByRole('button', { name: /Generate Sanitized Report Draft/i }));
    expect(screen.getByRole('alert')).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/What needs updating/i), {
      target: { value: 'Add Kerala KSERC Supply Code tenant occupancy clause link.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Generate Sanitized Report Draft/i }));
    expect(screen.getByText(/Source Gap \/ Update Report — Issue #7284 Guide/i)).toBeTruthy();
  });

  it('renders redacted preparation note in Prep Note tab', () => {
    renderNavigator({ initialTab: 'prepNote' });
    fireEvent.change(screen.getByLabelText(/Optional non-sensitive questions/i), {
      target: { value: 'Ask about Form-6, do not call 9876543210' },
    });
    expect(screen.getByText(/NOT AN OFFICIAL APPLICATION/i)).toBeTruthy();
    expect(screen.getByText(/Auto-redacted in preview:/i)).toBeTruthy();
  });

  it('supports jurisdiction comparison, safety checklist progress, and invalid reference-date warning', () => {
    renderNavigator({ initialTab: 'compare' });
    expect(
      screen.getByRole('heading', { name: /Compare Up to 3 Jurisdictions Side-by-Side/i })
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Karnataka/i }));
    expect(screen.getByText(/Karnataka Electricity Regulatory Commission/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Freshness check date/i), {
      target: { value: '2026-02-30' },
    });
    expect(screen.getByText(/Enter a valid YYYY-MM-DD date/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /4\. Safety Readiness/i }));
    expect(screen.getByText(/0\/6 checked/i)).toBeTruthy();
    fireEvent.click(screen.getByLabelText(/Never tap, hook, or bypass/i));
    expect(screen.getByText(/1\/6 checked/i)).toBeTruthy();
  });
});
