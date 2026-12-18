// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import { NetworkProvider } from '../context/NetworkContext';
import CivicEthicsDilemmaSimulatorPage from './CivicEthicsDilemmaSimulatorPage';
import { ETHICS_SCENARIOS } from '../data/civicEthicsScenarios';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root;
let host;

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function renderAt(path, props = {}) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root.render(
      <LanguageProvider>
        <NetworkProvider>
          <MemoryRouter initialEntries={[path]}>
            <Routes>
              <Route
                path="/learn/civic-ethics-dilemma-simulator"
                element={<CivicEthicsDilemmaSimulatorPage {...props} />}
              />
              <Route
                path="/learn/civic-ethics-dilemma-simulator/:slug"
                element={<CivicEthicsDilemmaSimulatorPage {...props} />}
              />
            </Routes>
          </MemoryRouter>
        </NetworkProvider>
      </LanguageProvider>
    );
  });
}

afterEach(() => {
  if (root) act(() => root.unmount());
  if (host) host.remove();
  root = null;
  host = null;
});

describe('CivicEthicsDilemmaSimulatorPage', () => {
  it('renders loading, error, empty, and offline states cleanly', () => {
    renderAt('/learn/civic-ethics-dilemma-simulator', { isLoading: true });
    expect(host.textContent).toContain('Loading synthetic ethics scenarios');
    act(() => root.unmount());

    renderAt('/learn/civic-ethics-dilemma-simulator', { error: 'Network unavailable' });
    expect(host.querySelector('[role="alert"]').textContent).toContain('Network unavailable');
    act(() => root.unmount());

    renderAt('/learn/civic-ethics-dilemma-simulator', { scenarios: [], isOnlineOverride: false });
    expect(host.textContent).toContain('Offline mode');
    expect(host.textContent).toContain('No scenarios match your current filter');
  });

  it('shows unavailable state for unknown scenario slug', () => {
    renderAt('/learn/civic-ethics-dilemma-simulator/does-not-exist');
    expect(host.querySelector('h1').textContent).toBe('Scenario unavailable');
  });

  it('supports consent-gated progress, branching, hints, redaction, debrief, and restart', () => {
    const storage = createMemoryStorage();
    renderAt('/learn/civic-ethics-dilemma-simulator', { storage, scenarios: ETHICS_SCENARIOS });

    expect(host.querySelectorAll('h1').length).toBe(1);
    expect(host.textContent).toContain('Synthetic sample data');
    expect(host.textContent).toContain('Educational practice only');

    // Grant storage consent
    const checkbox = host.querySelector('input[type="checkbox"]');
    act(() => checkbox.click());
    expect(checkbox.checked).toBe(true);
    act(() => root.unmount());

    // Enter Level 1 runner
    renderAt('/learn/civic-ethics-dilemma-simulator/ward-relief-roster-release', { storage });
    expect(host.querySelector('h1').textContent).toBe('Ward Relief Roster Release');

    // Reveal a hint
    const hintBtn = [...host.querySelectorAll('button')].find((b) => b.textContent.includes('Show hint'));
    act(() => hintBtn.click());
    expect(host.textContent).toContain('Hint 1:');

    // Choose severed release branch -> straight to redaction stage
    const branchBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('severable records')
    );
    act(() => branchBtn.click());
    expect(host.textContent).toContain('Decide what to do with each column');

    // Select one action per radiogroup
    const groups = [...host.querySelectorAll('[role="radiogroup"]')];
    expect(groups.length).toBe(4);
    groups.forEach((group, idx) => {
      const btn = group.querySelectorAll('button[role="radio"]')[idx % 4];
      act(() => btn.click());
    });

    // Submit redaction decisions -> Debrief
    const submitBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Review my decisions')
    );
    expect(submitBtn.disabled).toBe(false);
    act(() => submitBtn.click());

    expect(host.textContent).toContain('Decision Reflection: Ward Relief Roster Release');
    expect(host.textContent).toContain('Balance index:');
    expect(host.querySelectorAll('[role="progressbar"]').length).toBe(4);

    // Restart returns to Stage 1
    const restartBtn = [...host.querySelectorAll('button')].find((b) => b.textContent.includes('Restart level'));
    act(() => restartBtn.click());
    expect(host.textContent).toContain('Respond to the urgent public-records demand');
  });
});
