// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext.jsx';
import { NetworkProvider } from '../context/NetworkContext.jsx';
import SupplyChainResilienceGamePage, {
  SupplyChainResilienceGameIndex,
} from './SupplyChainResilienceGamePage.jsx';
import { loadSupplyChainScenarios } from '../data/supplyChainResilienceScenarios/index.js';
import { SUPPLY_CHAIN_STORAGE_KEY } from '../services/supplyChainResilienceStorage.js';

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

function Providers({ initialEntries = ['/learn/supply-chain-resilience-game'], children }) {
  return (
    <MemoryRouter initialEntries={initialEntries}>
      <NetworkProvider>
        <LanguageProvider>{children}</LanguageProvider>
      </NetworkProvider>
    </MemoryRouter>
  );
}

function mount(node, initialEntries = ['/learn/supply-chain-resilience-game']) {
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

describe('SupplyChainResilienceGamePage journeys & accessibility (#3556)', () => {
  const scenarios = loadSupplyChainScenarios();

  it('renders index with single h1, non-clinical boundary, non-determination notice, and all 3 levels', () => {
    const html = renderToStaticMarkup(
      <Providers>
        <SupplyChainResilienceGameIndex scenarios={scenarios} storage={null} />
      </Providers>
    );
    expect((html.match(/<h1/g) || []).length).toBe(1);
    expect(html).toContain('Civic Supply Chain Resilience Game: Keep Essential Services Running');
    expect(html).toContain('SIMULATION ONLY — SYNTHETIC OFFLINE DATA, NOT LIVE DEPOT TELEMETRY');
    expect(html).toContain('Supply-Chain Logistics Only — NOT Clinical Advice');
    expect(html).toContain('never infer scheme eligibility');
    expect(html).toContain('href="/learn/supply-chain-resilience-game/suryapur-water-chlorination-outage"');
    expect(html).toContain('href="/learn/supply-chain-resilience-game/meera-nagar-medicine-cold-chain-buffer"');
    expect(html).toContain('href="/learn/supply-chain-resilience-game/kaveri-basin-sanitation-compound-disruption"');
  });

  it('renders loading, empty, offline, error, and unavailable-content states cleanly', () => {
    const loadingHtml = renderToStaticMarkup(
      <Providers>
        <SupplyChainResilienceGameIndex scenarios={[]} storage={null} isLoading />
      </Providers>
    );
    expect(loadingHtml).toContain('aria-busy="true"');
    expect(loadingHtml).toContain('Loading synthetic supply chain resilience scenarios');

    const emptyHtml = renderToStaticMarkup(
      <Providers>
        <SupplyChainResilienceGameIndex scenarios={[]} storage={null} />
      </Providers>
    );
    expect(emptyHtml).toContain('No supply-chain scenarios match this level filter');

    const errorHtml = renderToStaticMarkup(
      <Providers>
        <SupplyChainResilienceGameIndex scenarios={[]} storage={null} error="Catalog unavailable." />
      </Providers>
    );
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('Catalog unavailable.');

    const offlineHtml = renderToStaticMarkup(
      <Providers>
        <SupplyChainResilienceGameIndex scenarios={scenarios} storage={null} isOnlineOverride={false} />
      </Providers>
    );
    expect(offlineHtml).toContain('Offline mode detected');

    const missingHtml = renderToStaticMarkup(
      <Providers initialEntries={['/learn/supply-chain-resilience-game/unknown-level']}>
        <Routes>
          <Route
            path="/learn/supply-chain-resilience-game/:scenarioId"
            element={<SupplyChainResilienceGamePage scenarios={scenarios} storage={null} />}
          />
        </Routes>
      </Providers>
    );
    expect(missingHtml).toContain('Unavailable Content:');
  });

  it('completes a full 4-stage journey with keyboard navigation, hints, sensitive-input guard, and consent persistence', () => {
    const storage = makeMemoryStorage();

    mount(
      <Routes>
        <Route
          path="/learn/supply-chain-resilience-game/:scenarioId"
          element={<SupplyChainResilienceGamePage scenarios={scenarios} storage={storage} />}
        />
      </Routes>,
      ['/learn/supply-chain-resilience-game/suryapur-water-chlorination-outage']
    );

    expect(host.querySelectorAll('h1').length).toBe(1);

    // Enable consent
    const consentBox = host.querySelector('.scrg-consent-mini input[type="checkbox"]');
    checkBox(consentBox, true);
    expect(storage.setItem).toHaveBeenCalled();

    // Reveal hint
    click(findButton('Show Hint'));
    expect(host.textContent).toContain('Untimed Stage Hints');

    // Stage 1: classify all 3 signals
    const stage1Groups = [...host.querySelectorAll('.scrg-choice-grid')];
    expect(stage1Groups).toHaveLength(3);
    click(stage1Groups[0].querySelectorAll('button')[0]); // verified_shortage
    click(stage1Groups[1].querySelectorAll('button')[1]); // unverified_rumor
    click(stage1Groups[2].querySelectorAll('button')[2]); // stale_ledger

    click(findButton('Continue to Equity Allocation & Escalation'));
    expect(host.querySelector('h2.scrg-section-title')?.textContent).toContain('Stage 2');

    // Keyboard navigation across stage tabs (ArrowLeft -> Stage 1, ArrowRight -> Stage 2)
    const tabs = [...host.querySelectorAll('[role="tab"]')];
    keyDown(tabs[1], 'ArrowLeft');
    expect(host.querySelector('h2.scrg-section-title')?.textContent).toContain('Stage 1');
    keyDown(tabs[0], 'ArrowRight');
    expect(host.querySelector('h2.scrg-section-title')?.textContent).toContain('Stage 2');

    // Stage 2: apply equity preset & select recommended escalation
    click(findButton('Equity-First + Safe Reserve'));
    click(findButton('Escalate to Water Works Control Room'));
    click(findButton('Continue to Disruption Twist & Safeguards'));
    expect(host.querySelector('h2.scrg-section-title')?.textContent).toContain('Stage 3');

    // Stage 3: select branching response, test PII guard, check all 3 safeguards
    click(findButton('Release 2 Verified Reserve Loads'));
    const textarea = host.querySelector('#scrg-reflection-note');
    changeTextarea(textarea, 'Resident Aadhaar 1234 5678 9012');
    expect(host.textContent).toContain('Do not enter 12-digit identity or Aadhaar-like numbers.');
    changeTextarea(textarea, 'Keep chlorine test strips with driver.');

    host.querySelectorAll('.scrg-check-row input[type="checkbox"]').forEach((box) => {
      checkBox(box, true);
    });

    click(findButton('Review Learning Debrief & Evidence'));
    expect(host.querySelector('h2.scrg-section-title')?.textContent).toContain('Stage 4');
    expect(host.textContent).toContain('Practice Indicator (Untimed)');
    expect(host.textContent).toContain('Unverified Material Flagged:');

    const saved = JSON.parse(storage.getItem(SUPPLY_CHAIN_STORAGE_KEY));
    expect(saved.byScenario['suryapur-water-chlorination-outage'].completed).toBe(true);

    // Plain language toggle & reduced motion support check
    click(findButton('Plain Language'));
    expect(host.textContent).toContain('Practice Results & Evidence');

    // Restart & withdraw consent
    click(findButton('Play Level Again'));
    expect(host.querySelector('h2.scrg-section-title')?.textContent).toContain('Stage 1');
    click(findButton('Withdraw Consent & Delete'));
    expect(storage.removeItem).toHaveBeenCalledWith(SUPPLY_CHAIN_STORAGE_KEY);
  });

  it('applies reduced motion class when prefers-reduced-motion matches', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }))
    );

    const html = renderToStaticMarkup(
      <Providers>
        <SupplyChainResilienceGameIndex scenarios={scenarios} storage={null} />
      </Providers>
    );
    expect(html).toContain('scrg-reduced-motion');
  });
});
