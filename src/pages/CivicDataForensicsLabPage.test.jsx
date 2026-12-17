// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { describe, it, expect, afterEach, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import { NetworkProvider } from '../context/NetworkContext';
import { AuthProvider } from '../context/AuthContext';
import { CivicDataForensicsLabIndex, CivicDataForensicsScenario } from './CivicDataForensicsLabPage.jsx';
import { findScenario, loadScenarios } from '../services/civicForensicsLabService.js';
import { CIVIC_FORENSICS_STORAGE_KEY } from '../services/civicForensicsStorage.js';
import LearnRoutes from '../learn/LearnRoutes.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const scenarios = loadScenarios();
const drainScenario = findScenario('ward-drain-desilting-claim', scenarios);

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

function renderWithProviders(node, initialEntries = ['/learn/forensics-lab']) {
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

function mount(node, initialEntries = ['/learn/forensics-lab']) {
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

describe('Civic Data Forensics Lab states (loading, empty, offline, error, unavailable)', () => {
  it('renders loading, empty, offline, and error states on the index page', () => {
    const loadingHtml = renderToStaticMarkup(
      renderWithProviders(<CivicDataForensicsLabIndex scenarios={scenarios} isLoading storage={null} />)
    );
    expect(loadingHtml).toContain('Loading forensic investigation cases');

    const emptyHtml = renderToStaticMarkup(
      renderWithProviders(<CivicDataForensicsLabIndex scenarios={[]} storage={null} />)
    );
    expect(emptyHtml).toContain('No simulation scenarios are currently available.');

    const offlineHtml = renderToStaticMarkup(
      renderWithProviders(<CivicDataForensicsLabIndex scenarios={scenarios} isOnlineOverride={false} storage={null} />)
    );
    expect(offlineHtml).toContain('Offline Mode Active');

    const errorHtml = renderToStaticMarkup(
      renderWithProviders(<CivicDataForensicsLabIndex scenarios={scenarios} error="Network timeout" storage={null} />)
    );
    expect(errorHtml).toContain('Unable to load scenarios:');
    expect(errorHtml).toContain('Network timeout');
  });

  it('renders unavailable-content state when a scenario is missing or unavailable', () => {
    const unavailableHtml = renderToStaticMarkup(
      renderWithProviders(<CivicDataForensicsScenario scenario={null} storage={null} />)
    );
    expect(unavailableHtml).toContain('Case Unavailable');
  });

  it('integrates with /learn registry without breaking existing learn routes', async () => {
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
    expect(host.innerHTML).toContain('href="/learn/forensics-lab"');
  });
});

describe('Full player journey integration & persistence', () => {
  it('completes a full investigation from briefing through evidence inspection, hints, branching, debrief, resume, and reset', () => {
    const storage = makeMemoryStorage();
    mount(<CivicDataForensicsScenario scenario={drainScenario} storage={storage} />);

    // Briefing screen: fictional & non-inference notices + mode selector + consent opt-in
    expect(host.querySelectorAll('h1')).toHaveLength(1);
    expect(host.textContent).toContain('Fictional Simulation.');
    expect(host.textContent).toContain('never evaluate or infer any person’s legal eligibility');
    expect(host.textContent).toContain('Stale or Unverified References Flagged');

    // Enable consent-gated local persistence
    const consentCheckbox = host.querySelector('input[type="checkbox"]');
    click(consentCheckbox);

    // Start in Guided Practice Mode (default)
    click(btnByText('Start Investigation'));
    expect(host.textContent).toContain('Mode: Practice (No timer)');
    expect(host.textContent).toContain('No penalty in Practice Mode');

    // Inspect and flag an evidence record, and open side-by-side compare
    click(btnByText('Compare versions'));
    expect(host.textContent).toContain('Version & Source Comparison');
    click(btnByText('Flag as unverified or stale'));
    expect(host.textContent).toContain('Flagged by you');

    // Reveal a hint
    click(btnByText('Show Hint 1'));
    expect(host.textContent).toContain('effective date and provenance badge');

    // Play through all 4 preferred stages
    const preferredIds = [
      'opt-check-gazette',
      'opt-adopted-v21',
      'opt-cross-deferred',
      'opt-verdict-misleading',
    ];

    preferredIds.forEach((optId) => {
      const radio = host.querySelector(`input[type="radio"][value="${optId}"]`);
      expect(radio).not.toBeNull();
      click(radio);
      const highConf = host.querySelector('input[type="radio"][value="high"]');
      click(highConf);
      submitForm(host.querySelector('form'));

      const statusBanner = host.querySelector('[role="status"]');
      expect(statusBanner.textContent).toContain('Preferred forensic reasoning');
      expect(statusBanner.textContent).toContain('Supporting evidence:');

      const nextBtn = btnByText('Continue to Next Stage') || btnByText('View Final Debrief');
      click(nextBtn);
    });

    // Debrief screen
    expect(host.querySelector('#debrief-heading').textContent).toContain('Case Debrief:');
    expect(host.textContent).toContain('Why primary sources matter here');
    expect(host.textContent).toContain('4 of 4 (100%)');
    expect(host.textContent).toContain('Well-Calibrated');
    expect(storage._map.has(CIVIC_FORENSICS_STORAGE_KEY)).toBe(true);

    // Remounting resumes the completed debrief from consented storage
    act(() => root.unmount());
    host.remove();
    mount(<CivicDataForensicsScenario scenario={drainScenario} storage={storage} />);
    expect(host.querySelector('#debrief-heading')).not.toBeNull();

    // Restarting resets to stage 1
    click(btnByText('Restart Scenario'));
    expect(host.querySelector('#stage-heading')).not.toBeNull();
  });
});

describe('Accessibility & reduced-motion checks', () => {
  it('uses accessible semantics, no real credential inputs, and includes reduced-motion and focus-visible CSS', () => {
    const html = renderToStaticMarkup(
      renderWithProviders(<CivicDataForensicsScenario scenario={drainScenario} storage={null} />)
    );
    expect((html.match(/<h1/g) || []).length).toBe(1);
    expect(html).not.toContain('type="password"');
    expect(html).not.toContain('type="text"');
    expect(html).not.toContain('<textarea');
    expect(html).toContain('never requested');
    expect(html).toContain('role="note"');

    const css = readFileSync('src/pages/CivicDataForensicsLabPage.css', 'utf8');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain(':focus-visible');
    expect(css).toContain('min-height: 44px');
  });
});
