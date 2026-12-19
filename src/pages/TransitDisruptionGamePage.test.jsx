// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext.jsx';
import { NetworkProvider } from '../context/NetworkContext.jsx';
import TransitDisruptionGamePage, {
  TransitDisruptionGameIndex,
} from './TransitDisruptionGamePage.jsx';
import { loadTransitDisruptionScenarios } from '../data/transitDisruptionScenarios/index.js';
import { TRANSIT_STORAGE_KEY } from '../services/transitDisruptionStorage.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root;
let host;

function makeMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: vi.fn((k) => (map.has(k) ? map.get(k) : null)),
    setItem: vi.fn((k, v) => map.set(k, String(v))),
    removeItem: vi.fn((k) => map.delete(k)),
  };
}

function Providers({ initialEntries = ['/learn/transit-disruption-game'], children }) {
  return (
    <MemoryRouter initialEntries={initialEntries}>
      <NetworkProvider>
        <LanguageProvider>{children}</LanguageProvider>
      </NetworkProvider>
    </MemoryRouter>
  );
}

function mount(node, initialEntries = ['/learn/transit-disruption-game']) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root.render(<Providers initialEntries={initialEntries}>{node}</Providers>);
  });
  return host;
}

afterEach(() => {
  if (root) act(() => root.unmount());
  if (host) host.remove();
  root = null;
  host = null;
  vi.restoreAllMocks();
});

const click = (el) => act(() => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
const keyDown = (el, key) =>
  act(() => {
    el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  });
const changeSelect = (el, val) => {
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(el, val);
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
};
const changeTextarea = (el, val) => {
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, val);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
};
const checkBox = (el, checked) => {
  act(() => {
    if (el.checked !== checked) el.click();
  });
};
const findButton = (labelText) =>
  [...host.querySelectorAll('button')].find((b) => b.textContent.includes(labelText));

describe('TransitDisruptionGamePage states & accessibility checks', () => {
  const scenarios = loadTransitDisruptionScenarios();

  it('renders index with single h1, simulated-vs-live distinction, non-determination notice, and all 3 levels', () => {
    const html = renderToStaticMarkup(
      <Providers>
        <TransitDisruptionGameIndex scenarios={scenarios} storage={null} />
      </Providers>
    );
    expect((html.match(/<h1/g) || []).length).toBe(1);
    expect(html).toContain('Public Transport Disruption Response Game: Reroute Vulnerable Passengers');
    expect(html).toContain('SIMULATION ONLY — SYNTHETIC OFFLINE DATA, NOT LIVE TRANSIT FEEDS');
    expect(html).toContain('never determine concession eligibility');
    expect(html).toContain('href="/learn/transit-disruption-game/suryapur-metro-lift-outage"');
    expect(html).toContain('href="/learn/transit-disruption-game/nandini-monsoon-bus-diversion"');
    expect(html).toContain('href="/learn/transit-disruption-game/kaveri-suburban-rail-disruption"');
  });

  it('renders loading, empty, offline, error, and unavailable-content states cleanly', () => {
    const loadingHtml = renderToStaticMarkup(
      <Providers>
        <TransitDisruptionGameIndex scenarios={[]} storage={null} isLoading />
      </Providers>
    );
    expect(loadingHtml).toContain('aria-busy="true"');
    expect(loadingHtml).toContain('Loading synthetic public transport disruption scenarios');

    const emptyHtml = renderToStaticMarkup(
      <Providers>
        <TransitDisruptionGameIndex scenarios={[]} storage={null} />
      </Providers>
    );
    expect(emptyHtml).toContain('No transit disruption scenarios match this level filter');

    const errorHtml = renderToStaticMarkup(
      <Providers>
        <TransitDisruptionGameIndex scenarios={[]} storage={null} error="Catalog fetch failed." />
      </Providers>
    );
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('Catalog fetch failed.');

    const offlineHtml = renderToStaticMarkup(
      <Providers>
        <TransitDisruptionGameIndex scenarios={scenarios} storage={null} isOnlineOverride={false} />
      </Providers>
    );
    expect(offlineHtml).toContain('Offline fallback active');

    const unavailableHtml = renderToStaticMarkup(
      <Providers initialEntries={['/learn/transit-disruption-game/missing-route']}>
        <Routes>
          <Route
            path="/learn/transit-disruption-game/:scenarioId"
            element={<TransitDisruptionGamePage storage={null} />}
          />
        </Routes>
      </Providers>
    );
    expect(unavailableHtml).toContain('Transit Disruption Scenario Not Found');
    expect(unavailableHtml).toContain('role="alert"');
  });

  it('applies reduced-motion class when prefers-reduced-motion matches and filters levels interactively', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }))
    );

    mount(<TransitDisruptionGameIndex scenarios={scenarios} storage={null} />);
    expect(host.querySelector('.tdg-reduced-motion')).not.toBeNull();

    const select = host.querySelector('#tdg-level-filter');
    changeSelect(select, '2');
    expect(host.querySelectorAll('.tdg-scenario-card').length).toBe(1);
    expect(host.textContent).toContain('Nandini Nagar Waterlogging');

    changeSelect(select, 'all');
    expect(host.querySelectorAll('.tdg-scenario-card').length).toBe(3);
  });
});

describe('TransitDisruptionGamePage full 4-stage journey, keyboard nav, consent & PII guard', () => {
  it('completes the full journey with hints, keyboard stepper, plain-language, PII guard, consent resume & delete', () => {
    const storage = makeMemoryStorage();

    mount(
      <Routes>
        <Route
          path="/learn/transit-disruption-game/:scenarioId"
          element={<TransitDisruptionGamePage storage={storage} />}
        />
      </Routes>,
      ['/learn/transit-disruption-game/suryapur-metro-lift-outage']
    );

    expect(host.querySelectorAll('h1').length).toBe(1);
    expect(host.textContent).toContain('Unverified Material');
    expect(host.textContent).toContain('Stale Source');

    // No writes occur before explicit consent
    expect(storage.setItem).not.toHaveBeenCalled();

    // Grant consent and toggle hints
    const consentCheckbox = host.querySelector('.tdg-consent-compact input[type="checkbox"]');
    checkBox(consentCheckbox, true);
    expect(storage.setItem).toHaveBeenCalledWith(TRANSIT_STORAGE_KEY, expect.any(String));

    click(findButton('Show Hint'));
    expect(host.querySelector('#tdg-hints-panel')).not.toBeNull();
    click(findButton('Reveal Next Hint'));

    // Toggle plain language and switch between Practice & Guided modes
    click(findButton('Plain language: OFF'));
    expect(host.textContent).toContain('Broken Station Lift');
    click(findButton('Guided Walkthrough Mode'));
    click(findButton('Untimed Practice Mode'));

    // Stage 1: Classify all 3 fictional alerts
    const officialBtns = [...host.querySelectorAll('button')].filter(
      (b) => b.textContent === 'True Official Transit Notice'
    );
    const rumorBtns = [...host.querySelectorAll('button')].filter(
      (b) => b.textContent === 'Unchecked Rumor or Overcharge Risk'
    );
    const staleBtns = [...host.querySelectorAll('button')].filter(
      (b) => b.textContent === 'Old Outdated Sign (Do Not Use)'
    );

    click(officialBtns[0]);
    click(rumorBtns[1]);
    click(staleBtns[2]);

    click(findButton('Next: Pick Safe Route'));

    // Stage 2: Select accessible route & backup contingency
    const chooseRouteBtns = [...host.querySelectorAll('button')].filter(
      (b) => b.textContent === 'Choose Route'
    );
    click(chooseRouteBtns[0]);
    expect(host.textContent).toContain('Simulated Route Impact');
    expect(host.textContent).toContain('INR 30 / INR 15');

    // Keyboard ArrowRight test on stepper -> moves to Stage 3
    const activeStep = host.querySelector('.tdg-step-btn[aria-current="step"]');
    keyDown(activeStep, 'ArrowRight');
    expect(host.querySelector('#tdg-branch-heading')).not.toBeNull();

    // Stage 3: Choose branch response, check all checklist boxes, test PII guard
    click(findButton('Check the flat path to Bay C'));
    const checkboxes = [...host.querySelectorAll('.tdg-checkbox-row input[type="checkbox"]')];
    expect(checkboxes.length).toBe(3);
    checkboxes.forEach((cb) => checkBox(cb, true));

    const textarea = host.querySelector('#tdg-reflection-note');
    changeTextarea(textarea, 'Aadhaar 9999 8888 7777');
    expect(host.textContent).toContain('Sensitive Data Blocked');
    expect(findButton('See Results & Why').disabled).toBe(true);

    changeTextarea(textarea, 'Meet rider at Bay C flat curb cut.');
    expect(findButton('See Results & Why').disabled).toBe(false);

    // Stage 4: Debrief
    click(findButton('See Results & Why'));
    expect(host.querySelector('#tdg-debrief-heading')).not.toBeNull();
    expect(host.textContent).toContain('100 / 100');
    expect(host.textContent).toContain('Learning Only: Your score only helps you practise');

    // Verify resume works by remounting from saved storage
    act(() => root.unmount());
    host.remove();
    mount(
      <Routes>
        <Route
          path="/learn/transit-disruption-game/:scenarioId"
          element={<TransitDisruptionGamePage storage={storage} />}
        />
      </Routes>,
      ['/learn/transit-disruption-game/suryapur-metro-lift-outage']
    );
    expect(host.querySelector('#tdg-debrief-heading')).not.toBeNull();

    // Restart resets back to Stage 1
    click(findButton('Play This Level Again'));
    expect(host.querySelector('#tdg-alerts-heading')).not.toBeNull();

    // Delete saved data withdraws consent & purges key
    click(findButton('Delete Saved Data'));
    expect(storage.removeItem).toHaveBeenCalledWith(TRANSIT_STORAGE_KEY);
  });
});
