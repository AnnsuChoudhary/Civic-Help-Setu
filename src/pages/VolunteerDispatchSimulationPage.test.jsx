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
  VolunteerDispatchIndex,
  VolunteerDispatchScenario,
} from './VolunteerDispatchSimulationPage.jsx';
import { findScenario, loadScenarios } from '../services/volunteerDispatchSimulationService.js';
import { VOLUNTEER_DISPATCH_STORAGE_KEY } from '../services/volunteerDispatchStorage.js';
import LearnRoutes from '../learn/LearnRoutes.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const scenarios = loadScenarios();
const rationScenario = findScenario('ward-ration-helpdesk-drive', scenarios);
const parkScenario = findScenario('neighbourhood-park-accessibility-audit', scenarios);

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

function renderWithProviders(node, initialEntries = ['/learn/volunteer-dispatch']) {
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

function mount(node, initialEntries = ['/learn/volunteer-dispatch']) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root.render(renderWithProviders(node, initialEntries)));
  return host;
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

const click = (el) => act(() => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
const btnByText = (text) => [...host.querySelectorAll('button')].find((b) => b.textContent.includes(text));
function chooseSelect(el, value) {
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(el, value);
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

describe('VolunteerDispatch states (loading, empty, offline, error, unavailable)', () => {
  it('renders loading, empty, offline, and error states on the index page', () => {
    const loadingHtml = renderToStaticMarkup(
      renderWithProviders(<VolunteerDispatchIndex scenarios={scenarios} isLoading storage={null} />)
    );
    expect(loadingHtml).toContain('Loading synthetic volunteer dispatch scenarios');

    const emptyHtml = renderToStaticMarkup(
      renderWithProviders(<VolunteerDispatchIndex scenarios={[]} storage={null} />)
    );
    expect(emptyHtml).toContain('No volunteer dispatch scenarios match');

    const offlineHtml = renderToStaticMarkup(
      renderWithProviders(
        <VolunteerDispatchIndex scenarios={scenarios} isOnlineOverride={false} storage={null} />
      )
    );
    expect(offlineHtml).toContain('Offline Mode Active');

    const errorHtml = renderToStaticMarkup(
      renderWithProviders(
        <VolunteerDispatchIndex scenarios={scenarios} error="Catalog fetch failed" storage={null} />
      )
    );
    expect(errorHtml).toContain('Unable to load dispatch scenarios:');
    expect(errorHtml).toContain('Catalog fetch failed');
  });

  it('renders unavailable state, offline warning, and unverified content banner inside scenario view', () => {
    const unavailableHtml = renderToStaticMarkup(
      renderWithProviders(<VolunteerDispatchScenario scenario={null} storage={null} />)
    );
    expect(unavailableHtml).toContain('Scenario Unavailable');

    const offlineScenarioHtml = renderToStaticMarkup(
      renderWithProviders(
        <VolunteerDispatchScenario
          scenario={parkScenario}
          isOnlineOverride={false}
          storage={null}
        />
      )
    );
    expect(offlineScenarioHtml).toContain('Offline Mode:');
    expect(offlineScenarioHtml).toContain('Unverified Content Flagged');
    expect(offlineScenarioHtml).toContain(parkScenario.jurisdiction);
    expect(offlineScenarioHtml).toContain(parkScenario.sourceVersion);
    expect(offlineScenarioHtml).toContain(parkScenario.effectiveDate);
  });
});

describe('VolunteerDispatch player journey, branching, accessibility, and consent storage', () => {
  it('meets accessibility structure: single h1, table scopes, labelled selects, non-determination notice, no sensitive text inputs', () => {
    const html = renderToStaticMarkup(
      renderWithProviders(<VolunteerDispatchScenario scenario={rationScenario} storage={null} />)
    );
    expect((html.match(/<h1/g) || []).length).toBe(1);
    expect(html).toContain('scope="col"');
    expect(html).toContain('scope="row"');
    expect(html).toContain('for="vd-assign-task-kiosk-desk"');
    expect(html).toContain('NEVER a legal determination');
    expect(html).not.toContain('type="text"');
    expect(html).not.toContain('type="password"');
  });

  it('completes full journey through remediation branch, hints, decision stages, debrief, audit trail, restart, and consent storage', () => {
    const storage = makeMemoryStorage();
    mount(<VolunteerDispatchScenario scenario={rationScenario} storage={storage} />);

    // Verify nothing is written to storage before explicit consent
    expect(storage.getItem(VOLUNTEER_DISPATCH_STORAGE_KEY)).toBeNull();

    // Grant storage consent
    click(btnByText('Save Progress (Consent)'));
    expect(storage.getItem(VOLUNTEER_DISPATCH_STORAGE_KEY)).toBeTruthy();

    // Toggle plain language
    click(btnByText('Plain Language: Off'));
    expect(host.textContent).toContain('Plain Language: On');
    expect(host.textContent).toContain(rationScenario.plainLanguageTitle);

    // Reveal hint
    click(btnByText('Show Hint'));
    expect(host.textContent).toContain('Sana still needs her safety briefing');

    // Trigger remediation branch intentionally by assigning Sana (pending orientation & overloaded)
    chooseSelect(host.querySelector('#vd-assign-task-kiosk-desk'), 'vol-sana');
    chooseSelect(host.querySelector('#vd-assign-task-senior-access'), 'vol-meera');
    chooseSelect(host.querySelector('#vd-assign-task-queue-shade'), 'vol-rohan');

    click(btnByText('Check Volunteer Matches'));
    expect(host.textContent).toContain('Continue to Fix Warning');
    click(btnByText('Continue to Fix Warning'));

    // Stage 2A remediation decision
    expect(host.textContent).toContain('Step 2A');
    const remRadio = host.querySelector('input[type="radio"][value="opt-rebalance-documented"]');
    act(() => { remRadio.click(); });
    expect(host.textContent).toContain('Aligned with Volunteer Rules');
    click(btnByText('Next Step'));

    // Stage 2B consent withdrawal
    const cwRadio = host.querySelector('input[type="radio"][value="opt-honour-withdrawal"]');
    act(() => { cwRadio.click(); });
    click(btnByText('Next Step'));

    // Stage 3 ID/OTP safeguarding boundary
    const credRadio = host.querySelector('input[type="radio"][value="opt-refuse-safely"]');
    act(() => { credRadio.click(); });
    click(btnByText('Next Step'));

    // Stage 4 Audit trail closure
    const audRadio = host.querySelector('input[type="radio"][value="opt-pseudonymous-audit"]');
    act(() => { audRadio.click(); });
    click(btnByText('View Practice Summary'));

    // Debrief & audit trail verification
    expect(host.textContent).toContain('Your Practice Summary & Audit Log');
    expect(host.textContent).toContain('VOLUNTEER_ASSIGNED');
    expect(host.textContent).toContain('WORKLOAD_FAIRNESS_CHECK');
    expect(host.textContent).toContain('BRANCH_DECISION');
    expect(host.textContent).toContain('SIMULATION_COMPLETED');

    // Restart clears back to Stage 1
    click(btnByText('Try This Scenario Again'));
    expect(host.textContent).toContain('Step 1: Match Volunteers to Stations');

    // Withdraw consent & delete saved progress
    click(btnByText('Withdraw Storage Consent'));
    expect(storage.getItem(VOLUNTEER_DISPATCH_STORAGE_KEY)).toBeNull();
  });

  it('resolves via LearnRoutes at /learn/volunteer-dispatch and /learn/volunteer-dispatch/:slug', async () => {
    mount(
      <Routes>
        <Route path="/learn/*" element={<LearnRoutes />} />
      </Routes>,
      ['/learn/volunteer-dispatch']
    );
    await act(async () => {
      await new Promise((r) => setTimeout(r, 30));
    });
    expect(host.textContent).toContain('Community Volunteer Dispatch Simulation');

    act(() => root.unmount());
    host.remove();
    mount(
      <Routes>
        <Route path="/learn/*" element={<LearnRoutes />} />
      </Routes>,
      ['/learn/volunteer-dispatch/ward-ration-helpdesk-drive']
    );
    await act(async () => {
      await new Promise((r) => setTimeout(r, 30));
    });
    expect(host.textContent).toContain('Sample Ward 14: Weekend Ration & Form Helpdesk Drive');
  });
});
