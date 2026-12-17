// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import KioskUsabilityChallengePage from './KioskUsabilityChallengePage.jsx';
import { LanguageProvider } from '../context/LanguageContext.jsx';
import { AccessibilityProvider } from '../context/AccessibilityContext.jsx';
import { NetworkProvider } from '../context/NetworkContext.jsx';
import { KIOSK_USABILITY_STORAGE_KEY } from '../services/kioskUsabilityStorage.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function makeMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

let root;
let host;
let mockLocalStorage;

function renderPage(initialEntry = '/learn/kiosk-usability', props = {}) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);

  act(() => {
    root.render(
      <MemoryRouter initialEntries={[initialEntry]}>
        <NetworkProvider>
          <LanguageProvider>
            <AccessibilityProvider>
              <Routes>
                <Route
                  path="/learn/kiosk-usability"
                  element={<KioskUsabilityChallengePage {...props} />}
                />
                <Route
                  path="/learn/kiosk-usability/:slug"
                  element={<KioskUsabilityChallengePage {...props} />}
                />
              </Routes>
            </AccessibilityProvider>
          </LanguageProvider>
        </NetworkProvider>
      </MemoryRouter>
    );
  });
}

describe('KioskUsabilityChallengePage integration & accessibility', () => {
  beforeEach(() => {
    mockLocalStorage = makeMemoryStorage();
    vi.stubGlobal('localStorage', mockLocalStorage);
    vi.stubGlobal('navigator', { onLine: true });
    vi.stubGlobal('speechSynthesis', {
      cancel: vi.fn(),
      speak: vi.fn(),
    });
  });

  afterEach(() => {
    if (root) act(() => root.unmount());
    if (host) host.remove();
    root = null;
    host = null;
    vi.unstubAllGlobals();
  });

  it('renders scenario directory with synthetic & non-determination notices, stale/unverified flags, and semantic landmarks', () => {
    renderPage('/learn/kiosk-usability', { referenceDate: '2026-12-17' });

    expect(host.querySelectorAll('main')).toHaveLength(1);
    expect(host.querySelectorAll('h1')).toHaveLength(1);
    expect(host.textContent).toContain('Synthetic Practice Lab');
    expect(host.textContent).toContain('Non-Determination Notice');
    expect(host.textContent).toContain('Fair-Price Ration Token Kiosk');
    expect(host.textContent).toContain('Stale Source');
    expect(host.textContent).toContain('Unverified Note');
    expect(host.querySelector('[aria-live="polite"]')).not.toBeNull();
  });

  it('renders loading, empty, error, unavailable, and offline states cleanly', () => {
    renderPage('/learn/kiosk-usability', { initialLoadState: 'loading' });
    expect(host.textContent).toContain('Loading fictional kiosk lab scenarios');
    act(() => root.unmount());
    host.remove();

    renderPage('/learn/kiosk-usability', { initialLoadState: 'error' });
    expect(host.querySelector('[role="alert"]')).not.toBeNull();
    expect(host.textContent).toContain('Unable to load kiosk scenarios');
    act(() => root.unmount());
    host.remove();

    renderPage('/learn/kiosk-usability', { scenariosOverride: [] });
    expect(host.textContent).toContain('No kiosk scenarios match your filter');
    act(() => root.unmount());
    host.remove();

    renderPage('/learn/kiosk-usability/does-not-exist');
    expect(host.textContent).toContain('Kiosk scenario unavailable');
    act(() => root.unmount());
    host.remove();

    vi.stubGlobal('navigator', { onLine: false });
    renderPage('/learn/kiosk-usability');
    expect(host.textContent).toContain('Offline Mode:');
    expect(host.textContent).toContain('Fair-Price Ration Token Kiosk');
  });

  it('plays the complete multi-stage journey (inspect -> branch -> measurable fix -> debrief) with hints, consent save, resume, and restart', () => {
    renderPage('/learn/kiosk-usability/ration-token-kiosk', {
      referenceDate: '2026-12-17',
    });

    // Consent is OFF by default; nothing stored yet
    expect(mockLocalStorage.getItem(KIOSK_USABILITY_STORAGE_KEY)).toBeNull();

    // Opt in to consent
    const consentBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Allow Local Save to Resume Later')
    );
    expect(consentBtn).toBeTruthy();
    act(() => consentBtn.click());
    expect(mockLocalStorage.getItem(KIOSK_USABILITY_STORAGE_KEY)).not.toBeNull();

    // Reveal hint in Stage 1
    const hintBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Hint (0/')
    );
    act(() => hintBtn.click());
    expect(host.textContent).toContain('Practice Hints:');

    // Inspect first element and pick 'confusing_label'
    const radioConfusing = host.querySelector('input[type="radio"][value="confusing_label"]');
    act(() => radioConfusing.click());
    expect(host.textContent).toContain('Spot on: Confusing Label');
    expect(host.textContent).toContain('Evidence Source:');

    // Plain language toggle works
    const plainBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Plain Language:')
    );
    act(() => plainBtn.click());
    expect(plainBtn.getAttribute('aria-pressed')).toBe('true');

    // Advance to Stage 2 (Branching)
    const toStage2 = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Continue to Stage 2')
    );
    act(() => toStage2.click());
    expect(host.textContent).toContain('Stage 2 of 3');

    // Pick first optimal branch choice, then second optimal branch choice
    const opt1 = Array.from(host.querySelectorAll('.kiosk-branch-option'))[0];
    act(() => opt1.click());
    const opt2 = Array.from(host.querySelectorAll('.kiosk-branch-option'))[0];
    act(() => opt2.click());
    expect(host.textContent).toContain('Branching journey complete');

    // Advance to Stage 3 (Measurable Fixes)
    const toStage3 = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Continue to Stage 3')
    );
    act(() => toStage3.click());
    expect(host.textContent).toContain('Stage 3 of 3');

    // Select first two recommended fixes and verify live redesigned preview + metric updates
    const fixCheckboxes = host.querySelectorAll('.kiosk-fix-card input[type="checkbox"]');
    act(() => fixCheckboxes[0].click());
    act(() => fixCheckboxes[1].click());
    expect(host.textContent).toContain('Redesigned Kiosk Preview');
    expect(host.textContent).toContain('22px → 48px');

    // Complete to Debrief
    const finishBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Finish & Review Usability Debrief')
    );
    act(() => finishBtn.click());
    expect(host.textContent).toContain('Kiosk Usability Lab Debrief');
    expect(host.textContent).toContain('Untimed Practice Readiness:');
    expect(host.textContent).toContain('Source Provenance & Legal Currency');
    expect(host.textContent).toContain('Unverified Content Flagged');

    // Unmount and remount to verify Resume from consented storage
    act(() => root.unmount());
    host.remove();
    renderPage('/learn/kiosk-usability/ration-token-kiosk', {
      referenceDate: '2026-12-17',
    });
    expect(host.textContent).toContain('Saved progress restored');
    expect(host.textContent).toContain('Kiosk Usability Lab Debrief');

    // Restart resets back to Stage 1
    const restartBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Restart Scenario')
    );
    act(() => restartBtn.click());
    expect(host.textContent).toContain('Stage 1 of 3');

    // Withdraw consent deletes stored snapshot
    const deleteBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Delete Saved Data & Withdraw Consent')
    );
    act(() => deleteBtn.click());
    expect(mockLocalStorage.getItem(KIOSK_USABILITY_STORAGE_KEY)).toBeNull();
  });
});
