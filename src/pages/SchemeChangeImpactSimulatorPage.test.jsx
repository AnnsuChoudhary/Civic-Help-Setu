// @vitest-environment jsdom
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { LanguageProvider } from '../context/LanguageContext';
import { NetworkProvider } from '../context/NetworkContext';
import {
  SchemeChangeImpactSimulatorIndex,
  SchemeChangeImpactSimulatorScenario,
} from './SchemeChangeImpactSimulatorPage.jsx';
import { findScenario, loadScenarios } from '../services/schemeChangeImpactService.js';
import { SCHEME_CHANGE_IMPACT_STORAGE_KEY } from '../services/schemeChangeImpactStorage.js';
import LearnRoutes from '../learn/LearnRoutes.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const scenarios = loadScenarios();
const nirmalScenario = findScenario('nirmal-jal-subsidy-amendment', scenarios);
const kiranScenario = findScenario('kiran-skill-stipend-amendment', scenarios);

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

function renderWithProviders(node, initialEntries = ['/learn/scheme-change-impact-simulator']) {
  return (
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <NetworkProvider>
          <LanguageProvider>{node}</LanguageProvider>
        </NetworkProvider>
      </AuthProvider>
    </MemoryRouter>
  );
}

function mount(node, initialEntries = ['/learn/scheme-change-impact-simulator']) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root.render(renderWithProviders(node, initialEntries)));
  return host;
}

const click = (el) =>
  act(() => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
const btnByText = (text) =>
  [...host.querySelectorAll('button')].find((b) => b.textContent.includes(text));
function chooseSelect(el, value) {
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(el, value);
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      matches: false,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))
  );
});

afterEach(() => {
  if (root) act(() => root.unmount());
  if (host) host.remove();
  root = null;
  host = null;
  vi.unstubAllGlobals();
});

describe('SchemeChangeImpactSimulatorPage states (loading, empty, offline, error, unavailable)', () => {
  it('renders loading, empty, offline, and error states on index view', () => {
    const loadingHtml = renderToStaticMarkup(
      renderWithProviders(
        <SchemeChangeImpactSimulatorIndex scenarios={scenarios} isLoading storage={null} />
      )
    );
    expect(loadingHtml).toContain('Loading synthetic scheme amendment scenarios');

    const emptyHtml = renderToStaticMarkup(
      renderWithProviders(<SchemeChangeImpactSimulatorIndex scenarios={[]} storage={null} />)
    );
    expect(emptyHtml).toContain('No scheme amendment scenarios match');

    const offlineHtml = renderToStaticMarkup(
      renderWithProviders(
        <SchemeChangeImpactSimulatorIndex
          scenarios={scenarios}
          isOnlineOverride={false}
          storage={null}
        />
      )
    );
    expect(offlineHtml).toContain('Offline Mode Active');

    const errorHtml = renderToStaticMarkup(
      renderWithProviders(
        <SchemeChangeImpactSimulatorIndex
          scenarios={scenarios}
          error="Catalog read failed"
          storage={null}
        />
      )
    );
    expect(errorHtml).toContain('Unable to load scheme amendment scenarios:');
    expect(errorHtml).toContain('Catalog read failed');
  });

  it('renders unavailable state, offline notice, and unverified/stale banners in scenario view', () => {
    const unavailableHtml = renderToStaticMarkup(
      renderWithProviders(<SchemeChangeImpactSimulatorScenario scenario={null} storage={null} />)
    );
    expect(unavailableHtml).toContain('Scenario Unavailable');

    const draftHtml = renderToStaticMarkup(
      renderWithProviders(
        <SchemeChangeImpactSimulatorScenario
          scenario={kiranScenario}
          isOnlineOverride={false}
          storage={null}
        />
      )
    );
    expect(draftHtml).toContain('Offline Mode');
    expect(draftHtml).toContain('Unverified Content Warning');
    expect(draftHtml).toContain('Stale Source Warning');
    expect(draftHtml).toContain('Educational Simulation Only');
  });
});

describe('SchemeChangeImpactSimulatorPage player journey, versioned comparison, consent, and accessibility', () => {
  it('filters scenarios, toggles plain-language mode, and honors reduced motion', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        matches: true,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }))
    );

    const storage = makeMemoryStorage();
    mount(<SchemeChangeImpactSimulatorIndex scenarios={scenarios} storage={storage} />);

    expect(host.querySelectorAll('h1').length).toBe(1);
    expect(host.querySelector('main')?.className).toContain('sci-reduced-motion');
    expect(host.querySelectorAll('article.sci-scenario-card').length).toBe(3);

    click(btnByText('Level 2'));
    expect(host.querySelectorAll('article.sci-scenario-card').length).toBe(1);
    expect(host.textContent).toContain('Kiran Youth Skill Stipend');

    click(btnByText('Plain Language Mode'));
    expect(host.querySelector('h1').textContent).toContain('Scheme Rule Update Practice Simulator');

    click(btnByText('All Levels'));
    expect(host.querySelectorAll('article.sci-scenario-card').length).toBe(3);
  });

  it('completes full multi-stage journey with preserved version comparison, hints, branching, and consent storage', () => {
    const storage = makeMemoryStorage();
    mount(<SchemeChangeImpactSimulatorScenario scenario={nirmalScenario} storage={storage} />);

    expect(host.querySelector('main')).toBeTruthy();
    expect(host.querySelector('nav[aria-label="Breadcrumb"]')).toBeTruthy();
    const progressBar = host.querySelector('[role="progressbar"]');
    expect(progressBar.getAttribute('aria-valuenow')).toBe('0');

    // Version comparison board preserves both NJ-2024.1 and NJ-2026.2 with effective dates
    expect(host.textContent).toContain('Preserved Prior: NJ-2024.1');
    expect(host.textContent).toContain('Effective: 2024-04-01');
    expect(host.textContent).toContain('Amended: NJ-2026.2');
    expect(host.textContent).toContain('Effective: 2026-10-01');

    click(btnByText('Prior (NJ-2024.1)'));
    expect(host.querySelectorAll('.sci-rule-amended').length).toBe(0);
    click(btnByText('Accessible Table'));
    expect(host.querySelector('table.sci-comparison-table')).toBeTruthy();
    click(btnByText('Side-by-Side'));
    expect(host.querySelectorAll('.sci-rule-prior').length).toBe(4);
    expect(host.querySelectorAll('.sci-rule-amended').length).toBe(4);

    // Grant storage consent before progressing
    const consentCheckbox = host.querySelector('.sci-progress-card input[type="checkbox"]');
    click(consentCheckbox);
    expect(storage.getItem(SCHEME_CHANGE_IMPACT_STORAGE_KEY)).toBeTruthy();

    // Step 1: Versioned Rule Audit + hint reveal
    click(btnByText('Reveal Practice Hint'));
    expect(host.textContent).toContain('SMC-WS-2026-14');
    const step1Radios = host.querySelectorAll('input[name="stage-stage-nj-diff-audit"]');
    click(step1Radios[0]);
    click(btnByText('Confirm Decision'));
    expect(host.textContent).toContain('Outcome Recorded (+25 alignment points)');
    click(btnByText('Continue to Next Step'));

    // Step 2: Impact Mapping across all 4 pillars
    expect(host.textContent).toContain('Step 2 of 5');
    const selects = host.querySelectorAll('select.sci-select');
    expect(selects.length).toBe(4);
    chooseSelect(selects[0], 'tgt-nj-elig');
    chooseSelect(selects[1], 'tgt-nj-doc');
    chooseSelect(selects[2], 'tgt-nj-dead');
    chooseSelect(selects[3], 'tgt-nj-pend');
    click(btnByText('Check Impact Mapping'));
    expect(host.textContent).toContain('4 of 4 matched');
    click(btnByText('Continue to Next Step'));

    // Step 3: Branching Decision (Pending queue bridge)
    const step3Radios = host.querySelectorAll('input[name="stage-stage-nj-branch-queue"]');
    click(step3Radios[0]);
    click(btnByText('Confirm Decision'));
    click(btnByText('Continue to Next Step'));

    // Step 4: Branching Decision with Branch Context
    expect(host.textContent).toContain('Branch Context:');
    const step4Radios = host.querySelectorAll('input[name="stage-stage-nj-branch-comms"]');
    click(step4Radios[0]);
    click(btnByText('Confirm Decision'));
    click(btnByText('Continue to Next Step'));

    // Step 5: Debrief
    expect(host.textContent).toContain('Strong Amendment Impact Practice');
    expect(host.textContent).toContain('100%');
    expect(host.textContent).toContain('Non-Determination Policy:');

    // Unmount and remount to confirm saved session resumes at Debrief
    act(() => root.unmount());
    host.remove();
    mount(<SchemeChangeImpactSimulatorScenario scenario={nirmalScenario} storage={storage} />);
    expect(host.textContent).toContain('Resumed your saved session');
    expect(host.textContent).toContain('Strong Amendment Impact Practice');

    // Restart resets back to Step 1
    click(btnByText('Restart Scenario'));
    expect(host.textContent).toContain('Step 1 of 5');

    // Withdrawing consent deletes saved progress
    click(host.querySelector('.sci-progress-card input[type="checkbox"]'));
    expect(storage.getItem(SCHEME_CHANGE_IMPACT_STORAGE_KEY)).toBeNull();
  });

  it('mounts cleanly through LearnRoutes at /learn/scheme-change-impact-simulator', async () => {
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    await act(async () => {
      root.render(
        renderWithProviders(
          <Routes>
            <Route path="/learn/*" element={<LearnRoutes />} />
          </Routes>,
          ['/learn/scheme-change-impact-simulator']
        )
      );
    });
    expect(host.textContent).toContain('Public Scheme Change-Impact Simulator');
  });
});
