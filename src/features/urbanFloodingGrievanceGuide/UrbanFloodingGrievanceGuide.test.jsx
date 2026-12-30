// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import UrbanFloodingGrievanceGuide from './UrbanFloodingGrievanceGuide.jsx';
import { STORAGE_KEY, withdrawConsentAndClearStorage } from './storage.js';

function renderGuide(props = {}) {
  return render(
    <MemoryRouter>
      <UrbanFloodingGrievanceGuide {...props} />
    </MemoryRouter>,
  );
}

describe('UrbanFloodingGrievanceGuide UI', () => {
  beforeEach(() => {
    window.localStorage.clear();
    withdrawConsentAndClearStorage();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders single h1, independence disclosure, jurisdiction flags, and emergency alert triage', () => {
    renderGuide();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByText(/NOT a government portal/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/State \/ Union Territory \/ City Profile/i), {
      target: { value: 'DL' },
    });
    expect(screen.getAllByText(/\[CONFLICT\]/).length).toBeGreaterThanOrEqual(1);

    fireEvent.change(screen.getByLabelText(/State \/ Union Territory \/ City Profile/i), {
      target: { value: 'WB' },
    });
    expect(screen.getAllByText(/\[OUTDATED\]/).length).toBeGreaterThanOrEqual(1);

    fireEvent.change(screen.getByLabelText(/Primary issue type/i), {
      target: { value: 'electrical_hazard' },
    });
    expect(screen.getAllByRole('alert')[0].textContent).toContain('112');
    expect(screen.getAllByText(/\[EMERGENCY\]/).length).toBeGreaterThanOrEqual(1);
  });

  it('supports keyboard ArrowRight, ArrowLeft, Home, and End navigation on tabs', () => {
    renderGuide();
    const firstTab = screen.getByRole('tab', { name: /1\. Triage & Routing/i });
    firstTab.focus();

    fireEvent.keyDown(firstTab, { key: 'ArrowRight' });
    const secondTab = screen.getByRole('tab', { name: /2\. Safe Checklist/i });
    expect(secondTab.getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(secondTab, { key: 'End' });
    const lastTab = screen.getByRole('tab', { name: /7\. Glossary/i });
    expect(lastTab.getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(lastTab, { key: 'Home' });
    expect(firstTab.getAttribute('aria-selected')).toBe('true');
  });

  it('validates evidence log entries, redacts PII, loads illustrative sample, and detects repeats', () => {
    renderGuide({ initialTab: 'log' });
    const panel = screen.getByRole('tabpanel', { name: /3\. Evidence Log/i });

    fireEvent.click(within(panel).getByRole('button', { name: /Add to local evidence log/i }));
    expect(within(panel).getByRole('alert').textContent).toContain('valid incident date');

    fireEvent.change(within(panel).getByLabelText(/Incident date/i), {
      target: { value: '2026-07-20' },
    });
    fireEvent.change(within(panel).getByLabelText(/General locality/i), {
      target: { value: 'North Bridge Underpass' },
    });
    fireEvent.change(within(panel).getByLabelText(/Plain-language observation summary/i), {
      target: { value: 'Flooded drain; contact 9876543210 for details on blockage.' },
    });
    fireEvent.click(within(panel).getByRole('button', { name: /Add to local evidence log/i }));

    expect(within(panel).getByText(/\[REDACTED\]/)).toBeTruthy();
    expect(within(panel).getByText(/\[SAVED LOCALLY\]/)).toBeTruthy();
    expect(within(panel).queryByText(/9876543210/)).toBeNull();

    fireEvent.click(within(panel).getAllByRole('button', { name: /Load illustrative sample/i })[0]);
    expect(within(panel).getByText(/Logged Incidents \(3\)/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /4\. Repeat & Escalate/i }));
    const repeatPanel = screen.getByRole('tabpanel', { name: /4\. Repeat & Escalate/i });
    expect(within(repeatPanel).getByText(/\[MULTI-AGENCY\]/)).toBeTruthy();
    expect(within(repeatPanel).getByText(/\[INCLUDES SAMPLE\]/)).toBeTruthy();
  });

  it('handles loading, error retry, offline banner, and empty source filter states', () => {
    const { unmount } = renderGuide({ initialLoadState: 'loading' });
    expect(screen.getByText(/Loading flooding grievance guide/i)).toBeTruthy();
    unmount();

    const errView = renderGuide({ simulateLoadError: true });
    expect(screen.getByText(/Could not load guide view/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    expect(screen.getByRole('tab', { name: /1\. Triage & Routing/i })).toBeTruthy();
    errView.unmount();

    const srcView = renderGuide({ initialTab: 'sources', simulateOffline: true });
    expect(screen.getByText(/\[OFFLINE\]/)).toBeTruthy();
    const sourcesPanel = screen.getByRole('tabpanel', { name: /5\. Sources/i });
    fireEvent.change(within(sourcesPanel).getByLabelText(/Search sources/i), {
      target: { value: 'zzz-no-such-source' },
    });
    expect(within(sourcesPanel).getByText(/No matching sources found/i)).toBeTruthy();
    fireEvent.click(within(sourcesPanel).getByRole('button', { name: /Clear filters/i }));
    expect(within(sourcesPanel).getAllByText(/NDMA/i).length).toBeGreaterThanOrEqual(1);
    srcView.unmount();
  });

  it('supports Hindi toggle, consent-gated save/withdraw, and correction draft PII blocking', () => {
    renderGuide();
    fireEvent.change(screen.getByLabelText(/^Language$/i), { target: { value: 'hi' } });
    expect(screen.getByText(/शहरी बाढ़ और जलभराव बहु-एजेंसी शिकायत मार्गदर्शिका/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/^भाषा$/i), { target: { value: 'en' } });
    fireEvent.click(screen.getByRole('button', { name: /Save local draft/i }));
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();

    fireEvent.click(
      screen.getByLabelText(/Allow saving my redacted draft choices and evidence log/i),
    );
    fireEvent.click(screen.getByRole('button', { name: /Save local draft/i }));
    expect(window.localStorage.getItem(STORAGE_KEY)).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Withdraw consent & clear saved data/i }));
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();

    fireEvent.click(screen.getByRole('tab', { name: /6\. Report Gap/i }));
    fireEvent.change(screen.getByLabelText(/Affected State \/ UT \/ District \/ City/i), {
      target: { value: 'Delhi' },
    });
    fireEvent.change(screen.getByLabelText(/Summary of correction/i), {
      target: { value: 'Call me at 9876543210 about the conflicting drain guideline.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Generate local correction draft/i }));
    expect(screen.getByRole('alert').textContent).toContain('phone');

    fireEvent.change(screen.getByLabelText(/Summary of correction/i), {
      target: { value: 'Updated stormwater drainage office link verified on official portal.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Generate local correction draft/i }));
    expect(screen.getByText(/Local draft ready \(not sent\)/i)).toBeTruthy();
  });
});
