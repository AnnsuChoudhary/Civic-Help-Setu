// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import { NetworkProvider } from '../context/NetworkContext';
import { AuthProvider } from '../context/AuthContext';
import { HEAT_EQUITY_SCENARIOS } from '../data/heatEquityScenarios';
import { findScenario } from '../services/heatEquityDetectiveService';
import { HEAT_EQUITY_STORAGE_KEY } from '../services/heatEquityStorage';
import {
  UrbanHeatEquityDetectiveIndex,
  UrbanHeatEquityDetectiveScenarioView,
} from './UrbanHeatEquityDetectivePage';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

function stubMatchMedia(reducedMotion = false) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query) => ({
      matches: query === '(prefers-reduced-motion: reduce)' ? reducedMotion : false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    }))
  );
}

describe('UrbanHeatEquityDetectivePage integration & accessibility', () => {
  let host;
  let root;
  let storage;

  beforeEach(() => {
    storage = createMemoryStorage();
    window.localStorage?.clear?.();
    stubMatchMedia(false);
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(() => {
    if (root) act(() => root.unmount());
    if (host) host.remove();
    vi.unstubAllGlobals();
  });

  const renderWithProviders = async (ui, initialEntries = ['/learn/heat-equity-detective']) => {
    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={initialEntries}>
          <AuthProvider>
            <NetworkProvider>
              <LanguageProvider>
                <Routes>
                  <Route path="/learn/heat-equity-detective" element={ui} />
                  <Route path="/learn/heat-equity-detective/:slug" element={ui} />
                  <Route path="/learn" element={<div>Learn Index</div>} />
                </Routes>
              </LanguageProvider>
            </NetworkProvider>
          </AuthProvider>
        </MemoryRouter>
      );
    });
  };

  it('renders loading, error, empty, offline, and unavailable storage states cleanly on Index', async () => {
    // Loading state
    await renderWithProviders(
      <UrbanHeatEquityDetectiveIndex scenarios={[]} storage={storage} isLoading />
    );
    expect(host.textContent).toContain('Loading synthetic urban heat-equity scenarios');

    // Error state with retry button
    const onRetry = vi.fn();
    await renderWithProviders(
      <UrbanHeatEquityDetectiveIndex
        scenarios={[]}
        storage={storage}
        error="Failed to read scenarios"
        onRetry={onRetry}
      />
    );
    expect(host.textContent).toContain('Unable to load scenarios');
    const retryBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Try Again')
    );
    await act(async () => {
      retryBtn.click();
    });
    expect(onRetry).toHaveBeenCalledTimes(1);

    // Offline + unavailable storage + empty filter state
    await renderWithProviders(
      <UrbanHeatEquityDetectiveIndex
        scenarios={HEAT_EQUITY_SCENARIOS}
        storage={null}
        isOnlineOverride={false}
      />
    );
    expect(host.textContent).toContain('Offline mode active');
    expect(host.textContent).toContain('Browser storage is unavailable');

    const searchInput = host.querySelector('input[type="search"]');
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(searchInput, 'nonexistent-ward-xyz');
      searchInput.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(host.textContent).toContain('No synthetic heat-equity scenarios match');
  });

  it('supports plain-language toggle, reduced-motion, consent opt-in, and data deletion on Index', async () => {
    stubMatchMedia(true);
    await renderWithProviders(
      <UrbanHeatEquityDetectiveIndex scenarios={HEAT_EQUITY_SCENARIOS} storage={storage} />
    );

    expect(host.querySelector('.he-game--reduced-motion')).not.toBeNull();
    expect(host.querySelectorAll('h1').length).toBe(1);

    // Toggle plain language
    const plainBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Plain Language')
    );
    await act(async () => {
      plainBtn.click();
    });
    expect(host.textContent).toContain('Ward 14: How One Park Hid Very Hot Neighbourhoods');

    // Enable consent
    const consentBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Enable Progress Saving')
    );
    await act(async () => {
      consentBtn.click();
    });
    expect(storage.getItem(HEAT_EQUITY_STORAGE_KEY)).not.toBeNull();

    // Delete saved data
    const deleteBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Delete Saved Data')
    );
    await act(async () => {
      deleteBtn.click();
    });
    expect(storage.getItem(HEAT_EQUITY_STORAGE_KEY)).toBeNull();
  });

  it('completes a full branching player journey with spatial map, table view, outreach selection, privacy check, debrief, and resume', async () => {
    const suryapur = findScenario('suryapur-canopy-dilution');
    await renderWithProviders(
      <UrbanHeatEquityDetectiveScenarioView scenario={suryapur} storage={storage} />,
      ['/learn/heat-equity-detective/suryapur-canopy-dilution']
    );

    // Accessibility landmarks & single h1 & progressbar
    expect(host.querySelectorAll('h1').length).toBe(1);
    const progressbar = host.querySelector('[role="progressbar"]');
    expect(progressbar).not.toBeNull();
    expect(progressbar.getAttribute('aria-valuenow')).toBe('0');

    // Must not contain real identity document or credential inputs
    const inputs = Array.from(host.querySelectorAll('input'));
    inputs.forEach((el) => {
      const descriptor = `${el.name || ''} ${el.id || ''} ${el.placeholder || ''} ${el.type || ''}`;
      expect(descriptor).not.toMatch(/aadhaar|pan\b|otp|password|bank|upi/i);
    });

    // Stale source warning must be visible
    const alerts = Array.from(host.querySelectorAll('[role="alert"]')).map((n) => n.textContent);
    expect(alerts.some((txt) => txt.includes('stale reference'))).toBe(true);

    // Enable saving consent
    const consentBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Save Progress (Consent)')
    );
    await act(async () => {
      consentBtn.click();
    });

    // Switch spatial layer to Tree Canopy and toggle Table View
    const canopyBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Tree Canopy')
    );
    await act(async () => {
      canopyBtn.click();
    });
    expect(canopyBtn.getAttribute('aria-pressed')).toBe('true');

    const tableBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Table View')
    );
    await act(async () => {
      tableBtn.click();
    });
    expect(host.querySelector('table.he-data-table')).not.toBeNull();

    // Switch back to Grid Map
    const gridBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Grid Map')
    );
    await act(async () => {
      gridBtn.click();
    });

    // Reveal hint in Stage 1
    const hintBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Show Hint')
    );
    await act(async () => {
      hintBtn.click();
    });
    expect(host.textContent).toContain('Z-A1 versus Z-C1');

    // Helper to pick a radio option and submit + advance
    const answerAndAdvance = async (optionValue) => {
      const radio = host.querySelector(`input[type="radio"][value="${optionValue}"]`);
      expect(radio, `Missing radio ${optionValue}`).not.toBeNull();
      await act(async () => {
        radio.click();
      });
      const submitBtn = Array.from(host.querySelectorAll('button[type="submit"]')).find((b) =>
        b.textContent.includes('Confirm Decision')
      );
      await act(async () => {
        submitBtn.click();
      });
      const nextBtn = Array.from(host.querySelectorAll('button')).find(
        (b) =>
          b.textContent.includes('Next Stage') || b.textContent.includes('View Investigation Debrief')
      );
      await act(async () => {
        nextBtn.click();
      });
    };

    // Stage 1 -> pick non-optimal to exercise remedial branch
    await answerAndAdvance('opt-blame-walk');
    expect(host.textContent).toContain('Remedial Spatial Check');

    // Stage 2b remedial -> back to stage 2
    await answerAndAdvance('opt-remedial-east-cluster');
    expect(host.textContent).toContain('Diagnose the Mapping Rule Flaw');

    // Stage 2 -> Stage 3 (Outreach Prioritisation)
    await answerAndAdvance('opt-combined-blindspot');
    expect(host.textContent).toContain('Prioritise Outreach on the Map');

    // Prioritise Z-C1 and Z-C2 on the map
    const prioritiseButtons = Array.from(host.querySelectorAll('button')).filter((b) =>
      b.textContent.includes('Prioritise')
    );
    expect(prioritiseButtons.length).toBe(6);
    await act(async () => {
      prioritiseButtons[4].click(); // Z-C1
    });
    await act(async () => {
      prioritiseButtons[5].click(); // Z-C2
    });
    expect(host.textContent).toContain('Strong Equity Coverage');

    // Stage 3 -> Stage 4 (Privacy Guardrail)
    await answerAndAdvance('opt-mobile-local-hubs');
    expect(host.textContent).toContain('Protect Resident Privacy');

    // Verify resume works by unmounting & remounting (simulating page revisit) at Stage 4
    act(() => {
      root.unmount();
    });
    root = createRoot(host);
    await renderWithProviders(
      <UrbanHeatEquityDetectiveScenarioView scenario={suryapur} storage={storage} />,
      ['/learn/heat-equity-detective/suryapur-canopy-dilution']
    );
    expect(host.textContent).toContain('Resumed your consented local progress');
    expect(host.textContent).toContain('Protect Resident Privacy');

    // Stage 4 -> Stage 5
    await answerAndAdvance('opt-grid-k-anon');
    expect(host.textContent).toContain('Document Evidence Limits');

    // Check limitation items and test sensitive note redaction
    const checkboxes = host.querySelectorAll('input[type="checkbox"]');
    await act(async () => {
      checkboxes[0].click();
      checkboxes[2].click();
    });

    const noteArea = host.querySelector('#he-investigator-note');
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      setter.call(noteArea, 'Aadhaar 1234 5678 9012');
      noteArea.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(host.textContent).toContain('Sensitive ID/credential pattern detected');

    // Stage 5 -> Debrief
    await answerAndAdvance('opt-complete-audit');
    expect(host.textContent).toContain('Spatial Heat Equity Debrief');
    expect(host.textContent).toContain('Non-Determination Policy');

    // Restart resets back to Stage 1
    const restartBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Restart Investigation')
    );
    await act(async () => {
      restartBtn.click();
    });
    expect(host.textContent).toContain('Spot the Aggregation Blind Spot');
  });

  it('renders unavailable state for unknown scenario slug', async () => {
    await renderWithProviders(
      <UrbanHeatEquityDetectiveScenarioView scenario={null} storage={storage} />,
      ['/learn/heat-equity-detective/unknown-ward']
    );
    expect(host.textContent).toContain('Heat Equity Scenario Unavailable');
  });
});
