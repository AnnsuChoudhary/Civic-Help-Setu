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
  ImpactEvaluationLabIndex,
  ImpactEvaluationScenarioView,
} from './ImpactEvaluationLabPage.jsx';
import { findScenario, loadScenarios } from '../services/civicImpactEvaluationService.js';
import { IMPACT_EVAL_STORAGE_KEY } from '../services/civicImpactEvaluationStorage.js';
import LearnRoutes from '../learn/LearnRoutes.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const scenarios = loadScenarios();
const noorpur = findScenario('noorpur-streetlight-walkability-eval', scenarios);
const devgarh = findScenario('devgarh-attendance-millet-eval', scenarios);

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

let root;
let host;

function renderWithProviders(node, initialEntries = ['/learn/impact-evaluation-lab']) {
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

function mount(node, initialEntries = ['/learn/impact-evaluation-lab']) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root.render(renderWithProviders(node, initialEntries)));
  return host;
}

beforeEach(() => {
  try {
    window.localStorage.clear();
  } catch {
    // Ignore when storage unavailable
  }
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

describe('Civic Impact Evaluation Lab — states & /learn integration', () => {
  it('renders loading, empty, offline, error, and unavailable states', () => {
    const loadingHtml = renderToStaticMarkup(
      renderWithProviders(<ImpactEvaluationLabIndex scenarios={scenarios} isLoading storage={null} />)
    );
    expect(loadingHtml).toContain('Loading synthetic impact evaluation scenarios');

    const emptyHtml = renderToStaticMarkup(
      renderWithProviders(<ImpactEvaluationLabIndex scenarios={[]} storage={null} />)
    );
    expect(emptyHtml).toContain('No matching evaluation scenarios');

    const offlineHtml = renderToStaticMarkup(
      renderWithProviders(<ImpactEvaluationLabIndex scenarios={scenarios} isOnlineOverride={false} storage={null} />)
    );
    expect(offlineHtml).toContain('Offline Mode Active');

    const errorHtml = renderToStaticMarkup(
      renderWithProviders(<ImpactEvaluationLabIndex scenarios={scenarios} error="Service unavailable" storage={null} />)
    );
    expect(errorHtml).toContain('Unable to load evaluation scenarios: Service unavailable');

    const unavailableHtml = renderToStaticMarkup(
      renderWithProviders(<ImpactEvaluationScenarioView scenario={null} storage={null} />)
    );
    expect(unavailableHtml).toContain('Scenario Unavailable');
  });

  it('registers under /learn index without touching App.jsx', async () => {
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    await act(async () => {
      root.render(
        renderWithProviders(
          <Routes>
            <Route path="/learn/*" element={<LearnRoutes />} />
          </Routes>,
          ['/learn']
        )
      );
    });
    expect(host.innerHTML).toContain('href="/learn/impact-evaluation-lab"');
  });
});

describe('Civic Impact Evaluation Lab — full player journey, branching, consent & accessibility', () => {
  it('completes the full multi-stage journey with dataset exploration, remedial branch, anti-overclaim check, and debrief', () => {
    const storage = makeMemoryStorage();
    mount(<ImpactEvaluationScenarioView scenario={noorpur} storage={storage} />);

    // Single h1 & required disclaimers
    expect(host.querySelectorAll('h1').length).toBe(1);
    expect(host.textContent).toContain('Synthetic Practice Only'.replace('Synthetic ', '') ? 'Practice Only' : 'Practice');
    expect(host.textContent).toContain('never a legal determination');
    expect(host.textContent).toContain('Untimed Practice');

    // Toggle plain language and visual bars
    click(btnByText('Plain Language'));
    expect(host.querySelector('h1').textContent).toContain('Did New Streetlights Make Evening Streets Busier?');
    click(btnByText('Visual Bars'));
    expect(host.textContent).toContain('Pre (40)');
    click(btnByText('Table'));

    // Audit 2 rows
    const rowCheckboxes = [...host.querySelectorAll('input[aria-label^="Mark "]')];
    expect(rowCheckboxes.length).toBe(6);
    click(rowCheckboxes[0]);
    click(rowCheckboxes[3]);
    expect(host.textContent).toContain('Units audited in table: 2 of 6');

    // Step 1: deliberately pick Before/After -> routes into diagnostic detour (remedial branch)
    const beforeAfterRadio = host.querySelector('input[value="opt-before-after"]');
    click(beforeAfterRadio);
    submitForm(host.querySelector('form'));
    expect(host.textContent).toContain('Methodological Caution');
    expect(host.textContent).toContain('DMEO');
    click(btnByText('Continue to Next Step'));

    // Remedial stage: focus moves to heading & reveal hint
    expect(host.textContent).toContain('Quick Check');
    expect(document.activeElement?.id).toBe('stage-heading');
    click(btnByText('Hint (0/1)'));
    expect(host.textContent).toContain('24 minus 14 equals 10');

    click(host.querySelector('input[value="opt-remedial-fix"]'));
    submitForm(host.querySelector('form'));
    expect(host.textContent).toContain('+10');
    click(btnByText('Continue to Next Step'));

    // Step 2: Confounder identification
    const confChecks = [...host.querySelectorAll('.iel-subpanel input[type="checkbox"]')];
    click(confChecks[0]);
    click(confChecks[1]);
    click(host.querySelector('input[value="opt-conf-both"]'));
    submitForm(host.querySelector('form'));
    expect(host.textContent).toContain('Matched all active confounders');
    click(btnByText('Continue to Next Step'));

    // Step 3: Anti-overclaim builder + calibrated selection
    const limChecks = [...host.querySelectorAll('.iel-subpanel input[type="checkbox"]')];
    limChecks.slice(0, 3).forEach((cb) => click(cb));
    click(host.querySelector('input[value="opt-claim-calibrated"]'));
    submitForm(host.querySelector('form'));
    expect(host.textContent).toContain('Anti-Overclaim Check (calibrated)');
    click(btnByText('Open Evaluation Debrief'));

    // Debrief reached
    expect(host.textContent).toContain('Evaluation Debrief & Learning Reflection');
    expect(host.textContent).toContain('Confounders Caught');
    expect(host.textContent).toContain('2 / 2');
    expect(host.textContent).toContain('3 / 3');

    // Restart returns to Step 1
    click(btnByText('Restart Evaluation'));
    expect(host.textContent).toContain('Step 1:');
  });

  it('stores progress only with explicit consent, supports resume, and deletes on withdrawal', () => {
    const storage = makeMemoryStorage();
    mount(<ImpactEvaluationScenarioView scenario={noorpur} storage={storage} />);

    // Without consent nothing is written
    click(host.querySelector('input[value="opt-did"]'));
    submitForm(host.querySelector('form'));
    click(btnByText('Continue to Next Step'));
    expect(storage.getItem(IMPACT_EVAL_STORAGE_KEY)).toBeNull();

    // Grant consent -> saved immediately
    click(btnByText('Save Progress (Consent)'));
    expect(storage.getItem(IMPACT_EVAL_STORAGE_KEY)).not.toBeNull();

    // Unmount and remount -> resumes at Step 2
    act(() => root.unmount());
    host.remove();
    mount(<ImpactEvaluationScenarioView scenario={noorpur} storage={storage} />);
    expect(host.textContent).toContain('Resumed saved evaluation progress');
    expect(host.textContent).toContain('Step 2: Identify Active Confounders');

    // Withdraw consent -> purges stored progress
    click(btnByText('Delete Saved Progress & Withdraw Consent'));
    expect(storage.getItem(IMPACT_EVAL_STORAGE_KEY)).toBeNull();
  });

  it('displays unverified-content warning alert and respects reduced-motion media preference', () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: true,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })));

    const storage = makeMemoryStorage();
    mount(<ImpactEvaluationScenarioView scenario={devgarh} storage={storage} />);
    expect(host.querySelector('.iel-page.is-reduced-motion')).not.toBeNull();
    const alertBanner = host.querySelector('[role="alert"]');
    expect(alertBanner).not.toBeNull();
    expect(alertBanner.textContent).toContain('unverified local note');
  });
});
