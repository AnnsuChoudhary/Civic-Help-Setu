// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import { NetworkProvider } from '../context/NetworkContext';
import { ThemeProvider } from '../context/ThemeContext';
import { ToastProvider } from '../context/ToastContext';
import DischargeContinuitySimulatorPage, {
  DischargeContinuitySimulatorIndex,
} from './DischargeContinuitySimulatorPage';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

function renderWithProviders(element, initialEntries = ['/learn/discharge-continuity-simulator']) {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);

  act(() => {
    root.render(
      <MemoryRouter initialEntries={initialEntries}>
        <ToastProvider>
          <ThemeProvider>
            <NetworkProvider>
              <LanguageProvider>{element}</LanguageProvider>
            </NetworkProvider>
          </ThemeProvider>
        </ToastProvider>
      </MemoryRouter>
    );
  });

  return {
    host,
    cleanup: () => {
      act(() => root.unmount());
      host.remove();
    },
  };
}

describe('DischargeContinuitySimulatorPage integration & accessibility', () => {
  let storage;

  beforeEach(() => {
    storage = createMemoryStorage();
    vi.stubGlobal('localStorage', storage);
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: false,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders loading, empty, offline, error, and unavailable states accessibly', () => {
    const loadingView = renderWithProviders(
      <DischargeContinuitySimulatorIndex isLoading={true} storage={storage} />
    );
    expect(loadingView.host.querySelector('[aria-busy="true"]')).not.toBeNull();
    loadingView.cleanup();

    const emptyView = renderWithProviders(
      <DischargeContinuitySimulatorIndex scenarios={[]} storage={storage} />
    );
    expect(emptyView.host.textContent).toContain('No matching fictional scenarios');
    emptyView.cleanup();

    const offlineView = renderWithProviders(
      <DischargeContinuitySimulatorIndex isOnlineOverride={false} storage={storage} />
    );
    expect(offlineView.host.textContent).toContain('Offline mode');
    offlineView.cleanup();

    const onRetry = vi.fn();
    const errorView = renderWithProviders(
      <DischargeContinuitySimulatorIndex
        error="Simulated failure"
        onRetry={onRetry}
        storage={storage}
      />
    );
    expect(errorView.host.querySelector('[role="alert"]').textContent).toContain('Simulated failure');
    act(() => {
      errorView.host.querySelector('button.btn-primary').click();
    });
    expect(onRetry).toHaveBeenCalledTimes(1);
    errorView.cleanup();

    const unavailableView = renderWithProviders(
      <Routes>
        <Route
          path="/learn/discharge-continuity-simulator/:slug"
          element={<DischargeContinuitySimulatorPage storage={storage} />}
        />
      </Routes>,
      ['/learn/discharge-continuity-simulator/unknown-scenario-slug']
    );
    expect(unavailableView.host.textContent).toContain('Scenario not found or unavailable');
    unavailableView.cleanup();
  });

  it('filters scenarios, toggles plain language, and enforces single h1 and breadcrumb semantics on index', () => {
    const view = renderWithProviders(<DischargeContinuitySimulatorIndex storage={storage} />);
    expect(view.host.querySelectorAll('h1').length).toBe(1);
    expect(view.host.querySelector('nav[aria-label="Breadcrumb"]')).not.toBeNull();
    expect(view.host.textContent).toContain('NOT clinical or medical advice');
    expect(view.host.textContent).toContain('never a legal determination');

    const search = view.host.querySelector('#dcs-search-input');
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    act(() => {
      setter.call(search, 'PM-JAY');
      search.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(view.host.querySelectorAll('.dcs-scenario-card').length).toBe(1);

    const plainBtn = Array.from(view.host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Plain Language')
    );
    act(() => {
      plainBtn.click();
    });
    expect(view.host.querySelector('h1').textContent).toContain('Practice Game');
    view.cleanup();
  });

  it('completes full multi-stage player journey, consent-gated save/resume, PII guard, restart, and provenance checks', () => {
    const routeEl = (
      <Routes>
        <Route
          path="/learn/discharge-continuity-simulator/:slug"
          element={<DischargeContinuitySimulatorPage storage={storage} />}
        />
      </Routes>
    );

    const view = renderWithProviders(routeEl, [
      '/learn/discharge-continuity-simulator/kaveri-ward-transit-handoff',
    ]);

    expect(view.host.querySelectorAll('h1').length).toBe(1);
    expect(view.host.textContent).toContain('Unverified Content');

    // Opt in to consent-gated local save
    const consentCheckbox = view.host.querySelector('.dcs-save-group input[type="checkbox"]');
    act(() => {
      consentCheckbox.click();
    });
    expect(consentCheckbox.checked).toBe(true);

    // Reveal hint in Stage 1
    const hintBtn = Array.from(view.host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Show hint')
    );
    act(() => {
      hintBtn.click();
    });
    expect(hintBtn.getAttribute('aria-expanded')).toBe('true');
    expect(view.host.querySelector('#dcs-stage1-hint-box')).not.toBeNull();

    // Assign all 4 Stage 1 items
    const targetSelections = {
      'dcs-audit-select-item-signed-summary': 'ward-mrd',
      'dcs-audit-select-item-ramp-vehicle': 'transport-desk',
      'dcs-audit-select-item-opd-slot': 'opd-followup',
      'dcs-audit-select-item-transit-concession': 'social-worker',
    };
    Object.entries(targetSelections).forEach(([id, val]) => {
      const sel = view.host.querySelector(`#${id}`);
      act(() => {
        sel.value = val;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      });
    });

    const checkBtn = Array.from(view.host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Check Desk Coordination')
    );
    act(() => {
      checkBtn.click();
    });
    expect(view.host.textContent).toContain('4 of 4 desk routes aligned');

    const continueBtn = Array.from(view.host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Continue to Stage 2')
    );
    act(() => {
      continueBtn.click();
    });

    // Stage 2 Decision 1
    const fieldset = view.host.querySelector('fieldset.dcs-fieldset');
    expect(fieldset).not.toBeNull();
    expect(fieldset.querySelector('legend')).not.toBeNull();

    const optInterim = view.host.querySelector('input[value="opt-interim-slip"]');
    act(() => {
      optInterim.click();
    });
    const confirmBtn = Array.from(view.host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Confirm Decision')
    );
    act(() => {
      confirmBtn.click();
    });

    // Stage 2 Decision 2
    const optVerified = view.host.querySelector('input[value="opt-verified-accessible-handoff"]');
    act(() => {
      optVerified.click();
    });
    const confirmBtn2 = Array.from(view.host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Confirm Decision')
    );
    act(() => {
      confirmBtn2.click();
    });

    // Stage 3 Debrief reached
    expect(view.host.querySelector('#dcs-stage3-heading')).not.toBeNull();
    expect(view.host.querySelectorAll('[role="progressbar"]').length).toBe(4);
    expect(view.host.textContent).toContain('Coordinated Civic Handoff');

    // Test PII guard on reflection note
    const textarea = view.host.querySelector('#dcs-reflection-input');
    const textSetter = Object.getOwnPropertyDescriptor(
      window.HTMLTextAreaElement.prototype,
      'value'
    ).set;
    act(() => {
      textSetter.call(textarea, 'Aadhaar 5544 3322 1100');
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(view.host.querySelector('[role="alert"]').textContent).toContain('Blocked sensitive input');

    act(() => {
      textSetter.call(textarea, 'Collect signed interim note at Ward B');
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(view.host.querySelector('.dcs-alert--danger')).toBeNull();
    view.cleanup();

    // Remount to verify consent-gated resume
    const resumedView = renderWithProviders(routeEl, [
      '/learn/discharge-continuity-simulator/kaveri-ward-transit-handoff',
    ]);
    expect(resumedView.host.textContent).toContain('Resumed from your consent-gated saved progress');
    expect(resumedView.host.querySelector('#dcs-stage3-heading')).not.toBeNull();

    // Restart resets back to Stage 1
    const restartBtn = Array.from(resumedView.host.querySelectorAll('button')).find((b) =>
      b.textContent.trim() === 'Restart'
    );
    act(() => {
      restartBtn.click();
    });
    expect(resumedView.host.querySelector('#dcs-stage1-heading')).not.toBeNull();
    resumedView.cleanup();
  });

  it('displays stale-source warnings on scenarios with older verification dates', () => {
    const view = renderWithProviders(
      <Routes>
        <Route
          path="/learn/discharge-continuity-simulator/:slug"
          element={<DischargeContinuitySimulatorPage storage={storage} />}
        />
      </Routes>,
      ['/learn/discharge-continuity-simulator/rampur-pmjay-entitlement-continuity']
    );
    expect(view.host.textContent).toContain('Stale Source Warning');
    view.cleanup();
  });
});
