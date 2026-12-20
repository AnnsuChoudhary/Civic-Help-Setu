// @vitest-environment jsdom
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import { NetworkProvider } from '../context/NetworkContext';
import { AuthProvider } from '../context/AuthContext';
import {
  CivicDataBiasGameIndex,
  CivicDataBiasGameScenario,
} from './CivicDataBiasGamePage.jsx';
import { findScenario, loadScenarios } from '../services/civicBiasInvestigationService.js';
import { CIVIC_BIAS_STORAGE_KEY } from '../services/civicBiasStorage.js';
import LearnRoutes from '../learn/LearnRoutes.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const scenarios = loadScenarios();
const rationScenario = findScenario('digital-kiosk-ration-feedback', scenarios);
const proxyScenario = findScenario('utility-arrears-priority-proxy', scenarios);

function makeMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
    _map: store,
  };
}

let root;
let host;

function renderWithProviders(node, initialEntries = ['/learn/bias-investigation']) {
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

function mount(node, initialEntries = ['/learn/bias-investigation']) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root.render(renderWithProviders(node, initialEntries)));
  return host;
}

beforeEach(() => {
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
  if (root) act(() => root.unmount());
  if (host) host.remove();
  root = null;
  host = null;
  vi.unstubAllGlobals();
});

const click = (el) => act(() => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
const btnByText = (text) => [...host.querySelectorAll('button')].find((b) => b.textContent.includes(text));
const submitForm = (form) => act(() => { form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });

describe('Civic Data Bias Investigation states (loading, empty, offline, error, unavailable)', () => {
  it('renders loading, empty, offline, and error states on the index page', () => {
    const loadingHtml = renderToStaticMarkup(
      renderWithProviders(<CivicDataBiasGameIndex scenarios={scenarios} isLoading storage={null} />)
    );
    expect(loadingHtml).toContain('Loading synthetic bias investigation cases');

    const emptyHtml = renderToStaticMarkup(
      renderWithProviders(<CivicDataBiasGameIndex scenarios={[]} storage={null} />)
    );
    expect(emptyHtml).toContain('No bias investigation scenarios are currently available.');

    const offlineHtml = renderToStaticMarkup(
      renderWithProviders(
        <CivicDataBiasGameIndex scenarios={scenarios} isOnlineOverride={false} storage={null} />
      )
    );
    expect(offlineHtml).toContain('Offline Mode Active');

    const errorHtml = renderToStaticMarkup(
      renderWithProviders(
        <CivicDataBiasGameIndex scenarios={scenarios} error="Service unavailable" storage={null} />
      )
    );
    expect(errorHtml).toContain('Unable to load bias scenarios:');
    expect(errorHtml).toContain('Service unavailable');
  });

  it('renders unavailable state for unknown slug and offline indicator inside a scenario', () => {
    const unavailableHtml = renderToStaticMarkup(
      renderWithProviders(<CivicDataBiasGameScenario scenario={null} storage={null} />)
    );
    expect(unavailableHtml).toContain('Case Unavailable');

    const offlineScenarioHtml = renderToStaticMarkup(
      renderWithProviders(
        <CivicDataBiasGameScenario
          scenario={proxyScenario}
          isOnlineOverride={false}
          storage={null}
        />
      )
    );
    expect(offlineScenarioHtml).toContain('Offline Mode:');
    expect(offlineScenarioHtml).toContain('unavailable while offline');
    expect(offlineScenarioHtml).toContain('Unverified Content');
  });
});

describe('Complete player journey, branching, hints, alternative explanations, limitations, and consent storage', () => {
  it('plays through branching remediation, alternative hypotheses, limitation documentation, debrief, and restart', () => {
    const storage = makeMemoryStorage();
    mount(<CivicDataBiasGameScenario scenario={rationScenario} storage={storage} />);

    // Stage 1: verify synthetic notice, jurisdiction, and dataset table accessibility
    expect(host.textContent).toContain('Fictional data-literacy simulation');
    expect(host.textContent).toContain(rationScenario.jurisdiction);
    expect(host.querySelectorAll('table th[scope="col"]').length).toBeGreaterThanOrEqual(6);
    expect(host.querySelectorAll('table th[scope="row"]').length).toBeGreaterThanOrEqual(3);

    // Hint in untimed practice mode shows 0 pt cost
    click(btnByText('Show Hint 1'));
    expect(host.textContent).toContain('Hint 1:');
    expect(host.textContent).toContain('0 pt cost');

    // Progress without consent does not write to storage
    const opt1 = host.querySelector('input[type="radio"][value="opt-underrep-offline"]');
    click(opt1);
    submitForm(host.querySelector('form'));
    expect(host.textContent).toContain('Evidence-Aligned Reasoning');
    expect(host.textContent).toContain('Open Government Data Quality Principle');
    expect(storage._map.has(CIVIC_BIAS_STORAGE_KEY)).toBe(false);

    click(btnByText('Continue Investigation'));

    // Focus moved to stage 2 heading
    const stage2Heading = host.querySelector('#active-stage-heading');
    expect(document.activeElement).toBe(stage2Heading);
    expect(stage2Heading.textContent).toContain('Step 2:');

    // Trigger remedial branch on stage 2
    click(host.querySelector('input[type="radio"][value="opt-big-n-enough"]'));
    submitForm(host.querySelector('form'));
    click(btnByText('Continue Investigation'));

    expect(host.textContent).toContain('Diagnostic Branch');
    click(host.querySelector('input[type="radio"][value="opt-remedial-correct"]'));
    submitForm(host.querySelector('form'));
    click(btnByText('Continue Investigation'));

    // Stage 3: Alternative explanations validation and evaluation
    expect(host.textContent).toContain('Test Competing Explanations');
    click(host.querySelector('input[type="radio"][value="opt-alt-synthesis"]'));
    submitForm(host.querySelector('form'));
    expect(host.textContent).toContain('Please evaluate all alternative explanations');

    click(host.querySelector('input[name="hyp-stage-3-alternative-explanations-hyp-older-switched"][value="refuted_by_data"]'));
    click(host.querySelector('input[name="hyp-stage-3-alternative-explanations-hyp-peri-connectivity"][value="supported_by_data"]'));
    click(host.querySelector('input[name="hyp-stage-3-alternative-explanations-hyp-urban-dissatisfied"][value="partially_plausible_needs_data"]'));
    submitForm(host.querySelector('form'));
    expect(host.textContent).toContain('Alternative Explanation Check');
    click(btnByText('Continue Investigation'));

    // Stage 4: Limitations documentation + PII note guard
    expect(host.textContent).toContain('Document Dataset Limitations & Safeguards');
    const checkboxes = [...host.querySelectorAll('input[type="checkbox"]')];
    click(checkboxes[0]);
    click(checkboxes[1]);
    click(checkboxes[2]);
    click(host.querySelector('input[type="radio"][value="opt-retain-hybrid"]'));
    submitForm(host.querySelector('form'));
    expect(host.textContent).toContain('Limitations Checklist Review');
    click(btnByText('View Investigation Debrief'));

    // Debrief & non-determination disclaimer
    const debriefHeading = host.querySelector('#debrief-heading');
    expect(document.activeElement).toBe(debriefHeading);
    expect(host.textContent).toContain('Who Was Underrepresented');
    expect(host.textContent).toContain('Never treat game scores or bias exercises as a legal determination');

    // Restart returns to Step 1
    click(btnByText('Restart Case'));
    expect(host.querySelector('#active-stage-heading').textContent).toContain('Step 1:');
  });

  it('supports consent-gated save, resume, delete, plain-language toggle, and reduced motion', () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: true,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })));

    const storage = makeMemoryStorage();
    mount(<CivicDataBiasGameScenario scenario={rationScenario} storage={storage} />);

    expect(host.querySelector('.bias-game--reduced-motion')).not.toBeNull();

    // Plain language toggle switches headings
    click(btnByText('Plain Language Mode'));
    expect(host.querySelector('h1').textContent).toContain('Why App Ratings Left Out Offline Families');

    // Grant consent and advance 1 step
    click(btnByText('Save Progress (Consent)'));
    expect(storage._map.has(CIVIC_BIAS_STORAGE_KEY)).toBe(true);

    click(host.querySelector('input[type="radio"][value="opt-underrep-offline"]'));
    submitForm(host.querySelector('form'));
    click(btnByText('Continue Investigation'));
    expect(host.querySelector('#active-stage-heading').textContent).toContain('Step 2:');

    // Unmount and remount to verify resume at Step 2
    act(() => root.unmount());
    mount(<CivicDataBiasGameScenario scenario={rationScenario} storage={storage} />);
    expect(host.querySelector('#active-stage-heading').textContent).toContain('Step 2:');

    // Withdraw consent & verify purge
    click(btnByText('Saved on Device (Withdraw)'));
    expect(storage._map.has(CIVIC_BIAS_STORAGE_KEY)).toBe(false);
  });

  it('integrates into LearnRoutes under /learn/bias-investigation', async () => {
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/learn/bias-investigation']}>
          <AuthProvider>
            <NetworkProvider>
              <LanguageProvider>
                <Routes>
                  <Route path="/learn/*" element={<LearnRoutes />} />
                </Routes>
              </LanguageProvider>
            </NetworkProvider>
          </AuthProvider>
        </MemoryRouter>
      );
    });
    expect(host.querySelector('h1').textContent).toContain('Civic Data Bias Investigation');
  });
});
