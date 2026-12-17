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
  WardBoundarySimulatorIndex,
  WardBoundarySimulatorScenario,
} from './WardBoundarySimulatorPage.jsx';
import { findScenario, loadScenarios } from '../services/wardBoundarySimulatorService.js';
import { WARD_BOUNDARY_STORAGE_KEY } from '../services/wardBoundaryStorage.js';
import LearnRoutes from '../learn/LearnRoutes.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const scenarios = loadScenarios();
const splitScenario = findScenario('suryanagar-ward-split', scenarios);
const mergerScenario = findScenario('kaveripuram-ward-merger', scenarios);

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

function renderWithProviders(node, initialEntries = ['/learn/ward-boundary-simulator']) {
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

function mount(node, initialEntries = ['/learn/ward-boundary-simulator']) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root.render(renderWithProviders(node, initialEntries)));
  return host;
}

const click = (el) => act(() => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
const btnByText = (text) => [...host.querySelectorAll('button')].find((b) => b.textContent.includes(text));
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

describe('WardBoundarySimulatorPage states (loading, empty, offline, error, unavailable)', () => {
  it('renders loading, empty, offline, and error states on index view', () => {
    const loadingHtml = renderToStaticMarkup(
      renderWithProviders(<WardBoundarySimulatorIndex scenarios={scenarios} isLoading storage={null} />)
    );
    expect(loadingHtml).toContain('Loading synthetic ward boundary scenarios');

    const emptyHtml = renderToStaticMarkup(
      renderWithProviders(<WardBoundarySimulatorIndex scenarios={[]} storage={null} />)
    );
    expect(emptyHtml).toContain('No ward boundary scenarios match');

    const offlineHtml = renderToStaticMarkup(
      renderWithProviders(
        <WardBoundarySimulatorIndex scenarios={scenarios} isOnlineOverride={false} storage={null} />
      )
    );
    expect(offlineHtml).toContain('Offline Mode Active');

    const errorHtml = renderToStaticMarkup(
      renderWithProviders(
        <WardBoundarySimulatorIndex scenarios={scenarios} error="Network timeout" storage={null} />
      )
    );
    expect(errorHtml).toContain('Unable to load ward boundary scenarios:');
    expect(errorHtml).toContain('Network timeout');
  });

  it('renders unavailable state, offline warning, and unverified/stale banners in scenario view', () => {
    const unavailableHtml = renderToStaticMarkup(
      renderWithProviders(<WardBoundarySimulatorScenario scenario={null} storage={null} />)
    );
    expect(unavailableHtml).toContain('Scenario Unavailable');

    const draftHtml = renderToStaticMarkup(
      renderWithProviders(
        <WardBoundarySimulatorScenario
          scenario={mergerScenario}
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

describe('WardBoundarySimulatorPage player journey, map comparison, consent, and accessibility', () => {
  it('filters scenarios, supports plain-language mode, and honors reduced motion', () => {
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
    mount(<WardBoundarySimulatorIndex scenarios={scenarios} storage={storage} />);

    expect(host.querySelectorAll('h1').length).toBe(1);
    expect(host.querySelector('main')?.className).toContain('wb-reduced-motion');
    expect(host.querySelectorAll('article.wb-scenario-card').length).toBe(3);

    click(btnByText('Level 2'));
    expect(host.querySelectorAll('article.wb-scenario-card').length).toBe(1);
    expect(host.textContent).toContain('Kaveripuram');

    click(btnByText('Plain Language Mode'));
    expect(host.querySelector('h1').textContent).toContain('Ward Boundary Change Practice Game');

    click(btnByText('All Levels'));
    expect(host.querySelectorAll('article.wb-scenario-card').length).toBe(3);
  });

  it('completes a full multi-stage journey with Before/After map comparison, branching, hints, and consent storage', () => {
    const storage = makeMemoryStorage();
    mount(<WardBoundarySimulatorScenario scenario={splitScenario} storage={storage} />);

    // Verify landmarks & progressbar accessibility attributes
    expect(host.querySelector('main')).toBeTruthy();
    expect(host.querySelector('nav[aria-label="Breadcrumb"]')).toBeTruthy();
    const progressBar = host.querySelector('[role="progressbar"]');
    expect(progressBar.getAttribute('aria-valuenow')).toBe('0');

    // Interactive Before/After map comparison checks
    expect(host.querySelectorAll('svg.wb-map-svg').length).toBe(2);
    click(btnByText('Before'));
    expect(host.querySelectorAll('svg.wb-map-svg').length).toBe(1);
    click(btnByText('Side-by-Side'));
    expect(host.querySelectorAll('svg.wb-map-svg').length).toBe(2);

    click(btnByText('Block S1 · Canal Colony'));
    const inspector = host.querySelector('.wb-block-inspector');
    expect(inspector.textContent).toContain('Ward 14B Sub-Office');
    expect(inspector.textContent).toContain('Booth 14B/02');

    click(btnByText('Accessible Table View'));
    expect(host.querySelector('table.wb-comparison-table')).toBeTruthy();

    // Grant storage consent before progressing
    const consentCheckbox = host.querySelector('.wb-progress-card input[type="checkbox"]');
    click(consentCheckbox);
    expect(storage.getItem(WARD_BOUNDARY_STORAGE_KEY)).toBeTruthy();

    // Step 1: Map Audit + hint reveal
    click(btnByText('Reveal Practice Hint'));
    expect(host.textContent).toContain('SMC-ORD-412');
    const step1Radios = host.querySelectorAll('input[name="stage-stage-map-audit"]');
    click(step1Radios[0]);
    click(btnByText('Confirm Decision'));
    expect(host.textContent).toContain('Outcome Recorded (+25 alignment points)');
    click(btnByText('Continue to Next Step'));

    // Step 2: Impact Mapping across all 4 pillars
    expect(host.textContent).toContain('Step 2');
    const selects = host.querySelectorAll('select.wb-select');
    expect(selects.length).toBe(4);
    chooseSelect(selects[0], 'target-ward14b-office');
    chooseSelect(selects[1], 'target-booth-14b02');
    chooseSelect(selects[2], 'target-route-14a');
    chooseSelect(selects[3], 'target-je-14b-sla');
    click(btnByText('Check Service Mapping'));
    expect(host.textContent).toContain('4 of 4 matched');
    click(btnByText('Continue to Next Step'));

    // Step 3: Branching Decision (Grievance handoff)
    const step3Radios = host.querySelectorAll('input[name="stage-stage-branch-grievance"]');
    click(step3Radios[0]);
    click(btnByText('Confirm Decision'));
    click(btnByText('Continue to Next Step'));

    // Step 4: Branching Decision (Polling & Waste Cutover with conditional branch context)
    expect(host.textContent).toContain('Branch Context:');
    const step4Radios = host.querySelectorAll('input[name="stage-stage-branch-polling"]');
    click(step4Radios[0]);
    click(btnByText('Confirm Decision'));
    click(btnByText('Continue to Next Step'));

    // Step 5: Debrief
    expect(host.textContent).toContain('Strong Service Continuity Practice');
    expect(host.textContent).toContain('100%');
    expect(host.textContent).toContain('Non-Determination Policy:');

    // Unmount and remount to confirm saved session resumes at Debrief
    act(() => root.unmount());
    host.remove();
    mount(<WardBoundarySimulatorScenario scenario={splitScenario} storage={storage} />);
    expect(host.textContent).toContain('Resumed your saved session');
    expect(host.textContent).toContain('Strong Service Continuity Practice');

    // Restart resets back to Step 1
    click(btnByText('Restart Scenario'));
    expect(host.textContent).toContain('Step 1 of 5');

    // Withdrawing consent deletes saved progress
    click(host.querySelector('.wb-progress-card input[type="checkbox"]'));
    expect(storage.getItem(WARD_BOUNDARY_STORAGE_KEY)).toBeNull();
  });

  it('mounts cleanly through LearnRoutes at /learn/ward-boundary-simulator', async () => {
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    await act(async () => {
      root.render(
        renderWithProviders(
          <Routes>
            <Route path="/learn/*" element={<LearnRoutes />} />
          </Routes>,
          ['/learn/ward-boundary-simulator']
        )
      );
    });
    expect(host.textContent).toContain('Municipal Boundary Change Impact Simulator');
  });
});
