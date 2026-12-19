// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext.jsx';
import { NetworkProvider } from '../context/NetworkContext.jsx';
import EmergencyRelayGamePage, {
  EmergencyRelayGameIndex,
} from './EmergencyRelayGamePage.jsx';
import { loadEmergencyRelayScenarios } from '../data/emergencyRelayScenarios/index.js';
import { EMERGENCY_RELAY_STORAGE_KEY } from '../services/emergencyRelayStorage.js';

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

function Providers({ initialEntries = ['/learn/emergency-communication-relay'], children }) {
  return (
    <MemoryRouter initialEntries={initialEntries}>
      <NetworkProvider>
        <LanguageProvider>{children}</LanguageProvider>
      </NetworkProvider>
    </MemoryRouter>
  );
}

function mount(node, initialEntries = ['/learn/emergency-communication-relay']) {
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

describe('EmergencyRelayGamePage states & accessibility', () => {
  const scenarios = loadEmergencyRelayScenarios();

  it('renders index with one h1, simulation/non-determination disclaimers, and scenario links', () => {
    const html = renderToStaticMarkup(
      <Providers>
        <EmergencyRelayGameIndex scenarios={scenarios} storage={null} />
      </Providers>
    );
    expect((html.match(/<h1/g) || []).length).toBe(1);
    expect(html).toContain('Civic Emergency Communication Relay Game');
    expect(html).toContain('SIMULATION ONLY — NO REAL ALERTS ISSUED');
    expect(html).toContain('never a legal determination');
    expect(html).toContain(
      'href="/learn/emergency-communication-relay/kamla-nagar-monsoon-flash-flood"'
    );
  });

  it('renders loading, empty, offline, error, and unavailable states cleanly', () => {
    const loadingHtml = renderToStaticMarkup(
      <Providers>
        <EmergencyRelayGameIndex scenarios={[]} storage={null} isLoading />
      </Providers>
    );
    expect(loadingHtml).toContain('aria-busy="true"');
    expect(loadingHtml).toContain('Loading emergency relay scenarios');

    const emptyHtml = renderToStaticMarkup(
      <Providers>
        <EmergencyRelayGameIndex scenarios={[]} storage={null} />
      </Providers>
    );
    expect(emptyHtml).toContain('No emergency relay scenarios match this level filter');

    const errorHtml = renderToStaticMarkup(
      <Providers>
        <EmergencyRelayGameIndex
          scenarios={[]}
          storage={null}
          error="Catalog service unavailable."
        />
      </Providers>
    );
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('Catalog service unavailable.');

    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const offlineHtml = renderToStaticMarkup(
      <Providers>
        <EmergencyRelayGameIndex scenarios={scenarios} storage={null} />
      </Providers>
    );
    expect(offlineHtml).toContain('Offline mode active');

    const unavailableHtml = renderToStaticMarkup(
      <Providers initialEntries={['/learn/emergency-communication-relay/does-not-exist']}>
        <Routes>
          <Route
            path="/learn/emergency-communication-relay/:scenarioId"
            element={<EmergencyRelayGamePage storage={null} />}
          />
        </Routes>
      </Providers>
    );
    expect(unavailableHtml).toContain('Emergency Relay Scenario Not Found');
    expect(unavailableHtml).toContain('role="alert"');
  });

  it('supports filtering levels and resetting empty filter interactively', () => {
    mount(<EmergencyRelayGameIndex scenarios={scenarios} storage={null} />);
    const select = host.querySelector('#erg-level-filter');
    changeSelect(select, '3');
    expect(host.querySelectorAll('.erg-scenario-card').length).toBe(1);
    expect(host.textContent).toContain('Surya Ghat Market Steam Incident');
    changeSelect(select, 'all');
    expect(host.querySelectorAll('.erg-scenario-card').length).toBe(3);
  });
});

describe('EmergencyRelayGamePage full playable journey, consent, hints & PII guard', () => {
  it('completes all 4 stages with hints, plain-language mode, PII guard, and cited debrief', () => {
    const storage = makeMemoryStorage();
    mount(
      <Routes>
        <Route
          path="/learn/emergency-communication-relay/:scenarioId"
          element={<EmergencyRelayGamePage storage={storage} referenceDate="2026-12-17" />}
        />
      </Routes>,
      ['/learn/emergency-communication-relay/kamla-nagar-monsoon-flash-flood']
    );

    expect(host.querySelectorAll('h1').length).toBe(1);
    expect(host.querySelector('[aria-live="polite"]')).not.toBeNull();
    expect(host.textContent).toContain('Unverified Content');
    expect(host.textContent).toContain('Stale Source Warning');

    // No writes occur before consent
    expect(storage.setItem).not.toHaveBeenCalled();

    // Toggle untimed hint
    click(findButton('Show untimed hint'));
    expect(host.textContent).toContain('Spot OTP or payment traps');

    // Toggle plain language mode
    const plainBtn = findButton('Plain language:');
    click(plainBtn);
    expect(host.textContent).toContain('Flood Alert Practice: Kamla Nagar');

    // Stage 1: classify all 3 triage items
    click(host.querySelector('#triage-triage-dam-water-advisory-verified_official'));
    click(host.querySelector('#triage-triage-paid-pass-rumor-unverified_rumor'));
    click(host.querySelector('#triage-triage-old-mill-notice-stale_bulletin'));
    click(findButton('Check triage explanations'));
    expect(host.textContent).toContain('Aligned:');

    click(findButton('Continue to Stage 2'));
    expect(host.querySelector('#erg-channels-heading')).not.toBeNull();

    // Stage 2: enable audio, signage, community_network alongside sms
    checkBox(host.querySelector('#chk-ch-audio'), true);
    checkBox(host.querySelector('#chk-ch-signage'), true);
    checkBox(host.querySelector('#chk-ch-community_network'), true);
    click(host.querySelector('#timing-verify_then_stagger'));
    expect(host.textContent).toContain('SIMULATION PREVIEW (NOT TRANSMITTED)');

    click(findButton('Continue to Stage 3'));
    expect(host.querySelector('#erg-branching-heading')).not.toBeNull();

    // Stage 3: select branching response & verify PII guard blocks Aadhaar/OTP
    click(host.querySelector('#branch-opt-send-scheduled-accessibility-update'));
    checkBox(host.querySelector('#safety-chk-no-pii-otp'), true);
    checkBox(host.querySelector('#safety-chk-simulation-marker'), true);

    const noteArea = host.querySelector('#erg-reflection-note');
    changeTextarea(noteArea, 'Aadhaar 5544 3322 1100');
    expect(host.textContent).toContain('Sensitive information blocked');
    expect(findButton('Complete Simulation & View Debrief').disabled).toBe(true);

    changeTextarea(noteArea, 'All 4 channels sent calm multilingual guidance.');
    expect(findButton('Complete Simulation & View Debrief').disabled).toBe(false);

    click(findButton('Complete Simulation & View Debrief'));

    // Stage 4: verify debrief metrics, non-determination disclaimer, and rule citations
    expect(host.querySelector('#erg-debrief-heading')).not.toBeNull();
    expect(host.textContent).toContain('Simulated Reach');
    expect(host.textContent).toContain('Misinformation Resilience');
    expect(host.textContent).toContain('Every Outcome Explained With Rule Citations');
    expect(host.textContent).toContain('CAP-IND-2026.2');
    expect(host.textContent).toContain('never a legal determination');

    // Restart returns cleanly to Stage 1
    click(findButton('Restart'));
    expect(host.querySelector('#erg-triage-heading')).not.toBeNull();
  });

  it('persists only after explicit consent, resumes saved session, and supports delete/reset', () => {
    const storage = makeMemoryStorage();
    mount(
      <Routes>
        <Route
          path="/learn/emergency-communication-relay/:scenarioId"
          element={<EmergencyRelayGamePage storage={storage} referenceDate="2026-12-17" />}
        />
      </Routes>,
      ['/learn/emergency-communication-relay/meera-basti-heatwave-power-cut']
    );

    const consentToggle = host.querySelector('#erg-consent-toggle');
    expect(consentToggle.checked).toBe(false);
    expect(storage.setItem).not.toHaveBeenCalled();

    // Grant consent and advance to Stage 2
    checkBox(consentToggle, true);
    expect(storage.setItem).toHaveBeenCalled();
    const lastCall = storage.setItem.mock.calls.at(-1);
    expect(lastCall[0]).toBe(EMERGENCY_RELAY_STORAGE_KEY);

    // Unmount and verify index shows Resume banner, then delete
    act(() => root.unmount());
    mount(<EmergencyRelayGameIndex storage={storage} />);
    expect(host.textContent).toContain('Saved practice session available');
    expect(host.textContent).toContain('Resume saved simulation');

    click(findButton('Delete saved progress'));
    expect(storage.removeItem).toHaveBeenCalledWith(EMERGENCY_RELAY_STORAGE_KEY);
    expect(host.textContent).not.toContain('Saved practice session available');
  });

  it('recovers gracefully from corrupted saved storage', () => {
    const corruptedStorage = makeMemoryStorage({
      [EMERGENCY_RELAY_STORAGE_KEY]: '{bad-json',
    });
    mount(<EmergencyRelayGameIndex storage={corruptedStorage} />);
    expect(host.textContent).toContain('corrupted');
    click(findButton('Reset corrupted saved progress'));
    expect(corruptedStorage.removeItem).toHaveBeenCalledWith(EMERGENCY_RELAY_STORAGE_KEY);
  });
});
