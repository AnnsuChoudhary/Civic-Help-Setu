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
  DataInteropQuestIndex,
  DataInteropQuestScenario,
} from './DataInteropQuestPage.jsx';
import {
  DISTINCT_NO_MATCH_ID,
  findScenario,
  loadScenarios,
} from '../services/dataInteropQuestService.js';
import { DATA_INTEROP_STORAGE_KEY } from '../services/dataInteropStorage.js';
import LearnRoutes from '../learn/LearnRoutes.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const scenarios = loadScenarios();
const assetScenario = findScenario('asset-drainage-culvert-sync', scenarios);
const projectScenario = findScenario('project-school-solar-convergence', scenarios);
const serviceScenario = findScenario('service-request-water-grievance-dedup', scenarios);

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

function renderWithProviders(node, initialEntries = ['/learn/data-interoperability-quest']) {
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

function mount(node, initialEntries = ['/learn/data-interoperability-quest']) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root.render(renderWithProviders(node, initialEntries)));
  return host;
}

function setReactSelect(selectEl, value) {
  const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
  act(() => {
    setter.call(selectEl, value);
    selectEl.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

function setReactTextarea(textareaEl, value) {
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
  act(() => {
    setter.call(textareaEl, value);
    textareaEl.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

const click = (el) => act(() => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
const btnByText = (text) => [...host.querySelectorAll('button')].find((b) => b.textContent.includes(text));

beforeEach(() => {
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
  try {
    window.localStorage?.removeItem('civicbridge_plain_lang');
  } catch {
    // ignore
  }
  vi.unstubAllGlobals();
});

describe('Data Interoperability Quest states (loading, empty, offline, error, unavailable) (#3563)', () => {
  it('renders loading, empty, offline, and error states on the index view', () => {
    const loadingHtml = renderToStaticMarkup(
      renderWithProviders(<DataInteropQuestIndex scenarios={scenarios} isLoading storage={null} />)
    );
    expect(loadingHtml).toContain('Loading synthetic interoperability levels');

    const emptyHtml = renderToStaticMarkup(
      renderWithProviders(<DataInteropQuestIndex scenarios={[]} storage={null} />)
    );
    expect(emptyHtml).toContain('No interoperability quest levels are currently available.');

    const offlineHtml = renderToStaticMarkup(
      renderWithProviders(
        <DataInteropQuestIndex scenarios={scenarios} isOnlineOverride={false} storage={null} />
      )
    );
    expect(offlineHtml).toContain('Offline Mode Active');

    const errorHtml = renderToStaticMarkup(
      renderWithProviders(
        <DataInteropQuestIndex scenarios={scenarios} error="Catalog offline" storage={null} />
      )
    );
    expect(errorHtml).toContain('Unable to load interoperability levels');
    expect(errorHtml).toContain('Catalog offline');
  });

  it('renders unavailable, loading, error, and offline states inside a scenario view', () => {
    const unavailableHtml = renderToStaticMarkup(
      renderWithProviders(<DataInteropQuestScenario scenario={null} storage={null} />)
    );
    expect(unavailableHtml).toContain('Quest Level Unavailable');

    const loadingHtml = renderToStaticMarkup(
      renderWithProviders(
        <DataInteropQuestScenario scenario={assetScenario} isLoading storage={null} />
      )
    );
    expect(loadingHtml).toContain('Loading synthetic interoperability level');

    const errorHtml = renderToStaticMarkup(
      renderWithProviders(
        <DataInteropQuestScenario scenario={assetScenario} error="Schema mismatch" storage={null} />
      )
    );
    expect(errorHtml).toContain('Unable to load interoperability level');

    const offlineHtml = renderToStaticMarkup(
      renderWithProviders(
        <DataInteropQuestScenario
          scenario={serviceScenario}
          isOnlineOverride={false}
          storage={null}
        />
      )
    );
    expect(offlineHtml).toContain('Offline Mode:');
    expect(offlineHtml).toContain('External reference link unavailable while offline.');
  });

  it('invokes retry callback on error state when Retry button is clicked', () => {
    const onRetry = vi.fn();
    mount(<DataInteropQuestIndex scenarios={[]} error="Timeout" onRetry={onRetry} storage={null} />);
    click(btnByText('Retry Loading Levels'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('Data Interoperability Quest full player journey, branching, consent & accessibility (#3563)', () => {
  it('completes an end-to-end asset matching, schema mapping, branching recovery, and debrief journey', () => {
    const storage = makeMemoryStorage();
    mount(
      <DataInteropQuestScenario
        scenario={assetScenario}
        storage={storage}
        referenceDate="2026-12-18"
      />
    );

    // Synthetic notice, non-determination policy, and stale-source provenance visible
    expect(host.textContent).toContain('Synthetic Non-Personal Scenario');
    expect(host.textContent).toContain('Non-Determination Policy');
    expect(host.textContent).toContain('Stale-Source Warning');
    expect(host.textContent).toContain('Stale — Re-verify');

    // Reveal untimed hint
    click(btnByText('Show Hint'));
    expect(host.textContent).toContain('Practice Hints (Untimed, zero score penalty)');

    // Interactive cross-department record matching
    setReactSelect(host.querySelector('#diq-match-AST-W04-CLV-019'), 'GIS-CLV-4019-N');
    setReactSelect(host.querySelector('#diq-match-AST-W04-CLV-027'), 'GIS-CLV-4027-OLD');
    setReactSelect(host.querySelector('#diq-match-AST-W04-CLV-031'), DISTINCT_NO_MATCH_ID);
    expect(host.textContent).toContain('Matches: 3/3 verified (60/60 pts)');

    // Interactive schema mapping
    click(host.querySelector('input[name="diq-schema-map_ward"][value="canonical_ward_code"]'));
    click(host.querySelector('input[name="diq-schema-map_width"][value="canonical_span_meters"]'));
    expect(host.textContent).toContain('Mappings: 2/2 (20/20 pts)');

    // Test PII guard on practice note
    const noteEl = host.querySelector('#diq-note-stage_match_assets');
    setReactTextarea(noteEl, 'Aadhaar 1122 3344 5566');
    expect(host.textContent).toContain('Sensitive identifier or credential pattern detected');

    // Trigger branch recovery path via suboptimal crosswalk option
    click(
      host.querySelector(
        'input[name="diq-stage-decision-stage_match_assets"][value="opt_width_ward_only"]'
      )
    );
    expect(host.textContent).toContain('False-Positive Merge Detected');
    click(btnByText('Continue to Next Stage'));

    // Now on branch-only stage
    expect(host.textContent).toContain('Follow-up Branch Recovery');
    click(
      host.querySelector(
        'input[name="diq-stage-decision-stage_branch_false_merge"][value="opt_split_audit_log"]'
      )
    );
    click(btnByText('Continue to Next Stage'));

    // Final stage: provenance & duplicate resolution
    click(
      host.querySelector(
        'input[name="diq-stage-decision-stage_provenance_resolution"][value="opt_custodian_provenance_merge"]'
      )
    );
    click(btnByText('View Interoperability Debrief'));

    expect(host.textContent).toContain('Interoperability Learning Summary');
    expect(host.textContent).toContain('Learning Feedback Only');
    expect(host.textContent).toContain('AST-W04-CLV-019');
  });

  it('flags unverified content prominently in project scenario', () => {
    const storage = makeMemoryStorage();
    mount(
      <DataInteropQuestScenario
        scenario={projectScenario}
        storage={storage}
        referenceDate="2026-12-18"
      />
    );
    expect(host.textContent).toContain('Unverified Content Flagged');
    expect(host.textContent).toContain('UNVERIFIED CONTENT');
  });

  it('persists progress only with explicit consent, supports resume, restart, and delete', () => {
    const storage = makeMemoryStorage();
    mount(<DataInteropQuestScenario scenario={serviceScenario} storage={storage} />);

    // Without consent, selecting a match does not write to storage
    setReactSelect(host.querySelector('#diq-match-SRQ-311-7701'), 'JNO-WO-4410');
    expect(storage.getItem(DATA_INTEROP_STORAGE_KEY)).toBeNull();

    // Opt in to consent
    click(btnByText('Save Progress (Consent)'));
    expect(storage.getItem(DATA_INTEROP_STORAGE_KEY)).not.toBeNull();

    // Remount and verify resume
    act(() => root.unmount());
    root = createRoot(host);
    act(() =>
      root.render(
        renderWithProviders(
          <DataInteropQuestScenario scenario={serviceScenario} storage={storage} />
        )
      )
    );
    expect(host.querySelector('#diq-match-SRQ-311-7701').value).toBe('JNO-WO-4410');
    expect(host.textContent).toContain('20 / 120');

    // Restart resets level progress
    click(btnByText('Restart'));
    expect(host.querySelector('#diq-match-SRQ-311-7701').value).toBe('');

    // Withdraw consent & delete saved data
    click(btnByText('Delete Saved & Withdraw Consent'));
    expect(storage.getItem(DATA_INTEROP_STORAGE_KEY)).toBeNull();
  });

  it('meets accessibility, reduced-motion, plain-language, and LearnRoutes integration checks', async () => {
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
    mount(<DataInteropQuestIndex scenarios={scenarios} storage={storage} />);

    // Single h1, main landmark, reduced-motion class applied
    expect(host.querySelectorAll('h1').length).toBe(1);
    expect(host.querySelector('main.diq-reduced-motion')).not.toBeNull();

    // Filter controls & plain-language toggle update aria-pressed
    const plainBtn = btnByText('Switch to Plain Language');
    expect(plainBtn.getAttribute('aria-pressed')).toBe('false');
    click(plainBtn);
    expect(host.textContent).toContain('Match City Records Across Departments Without Personal Data');
    click(btnByText('Standard Technical Mode'));
    expect(host.textContent).toContain('Local Government Data Interoperability Quest');

    const projectFilter = btnByText('Public Projects');
    click(projectFilter);
    expect(projectFilter.getAttribute('aria-pressed')).toBe('true');
    expect(host.querySelectorAll('.diq-scenario-card').length).toBe(1);

    // Verify LearnRoutes auto-discovery
    act(() => root.unmount());
    root = createRoot(host);
    await act(async () => {
      root.render(
        renderWithProviders(
          <Routes>
            <Route path="/learn/*" element={<LearnRoutes />} />
          </Routes>,
          ['/learn/data-interoperability-quest']
        )
      );
    });
    expect(host.textContent).toContain('Local Government Data Interoperability Quest');
  });
});
