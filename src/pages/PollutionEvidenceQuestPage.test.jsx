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
  PollutionEvidenceQuestIndex,
  PollutionEvidenceQuestScenario,
} from './PollutionEvidenceQuestPage.jsx';
import { findScenario, loadScenarios } from '../services/pollutionEvidenceQuestService.js';
import { POLLUTION_QUEST_STORAGE_KEY } from '../services/pollutionEvidenceStorage.js';
import LearnRoutes from '../learn/LearnRoutes.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const scenarios = loadScenarios();
const airScenario = findScenario('air-pm25-roadside-calibration', scenarios);
const waterScenario = findScenario('water-turbidity-drain-sampling', scenarios);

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

function renderWithProviders(node, initialEntries = ['/learn/pollution-evidence-quest']) {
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

function mount(node, initialEntries = ['/learn/pollution-evidence-quest']) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root.render(renderWithProviders(node, initialEntries)));
  return host;
}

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
  vi.unstubAllGlobals();
});

const click = (el) => act(() => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
const btnByText = (text) => [...host.querySelectorAll('button')].find((b) => b.textContent.includes(text));

describe('Pollution Evidence Quest states (loading, empty, offline, error, unavailable)', () => {
  it('renders loading, empty, offline, and error states on the index view', () => {
    const loadingHtml = renderToStaticMarkup(
      renderWithProviders(<PollutionEvidenceQuestIndex scenarios={scenarios} isLoading storage={null} />)
    );
    expect(loadingHtml).toContain('Loading synthetic pollution evidence quests');

    const emptyHtml = renderToStaticMarkup(
      renderWithProviders(<PollutionEvidenceQuestIndex scenarios={[]} storage={null} />)
    );
    expect(emptyHtml).toContain('No pollution evidence scenarios are currently available.');

    const offlineHtml = renderToStaticMarkup(
      renderWithProviders(
        <PollutionEvidenceQuestIndex scenarios={scenarios} isOnlineOverride={false} storage={null} />
      )
    );
    expect(offlineHtml).toContain('Offline Mode Active');

    const errorHtml = renderToStaticMarkup(
      renderWithProviders(
        <PollutionEvidenceQuestIndex scenarios={scenarios} error="Network timeout" storage={null} />
      )
    );
    expect(errorHtml).toContain('Unable to load pollution evidence quests');
    expect(errorHtml).toContain('Network timeout');
  });

  it('renders unavailable, loading, error, and offline states inside a scenario view', () => {
    const unavailableHtml = renderToStaticMarkup(
      renderWithProviders(<PollutionEvidenceQuestScenario scenario={null} storage={null} />)
    );
    expect(unavailableHtml).toContain('Quest Unavailable');

    const loadingHtml = renderToStaticMarkup(
      renderWithProviders(<PollutionEvidenceQuestScenario scenario={airScenario} isLoading storage={null} />)
    );
    expect(loadingHtml).toContain('Loading synthetic pollution scenario');

    const errorHtml = renderToStaticMarkup(
      renderWithProviders(
        <PollutionEvidenceQuestScenario scenario={airScenario} error="Corrupt fixture" storage={null} />
      )
    );
    expect(errorHtml).toContain('Unable to load scenario');

    const offlineHtml = renderToStaticMarkup(
      renderWithProviders(
        <PollutionEvidenceQuestScenario
          scenario={waterScenario}
          isOnlineOverride={false}
          storage={null}
        />
      )
    );
    expect(offlineHtml).toContain('Offline Mode:');
    expect(offlineHtml).toContain('External reference link unavailable while offline.');
  });
});

describe('Pollution Evidence Quest player journey, branching, and consent storage (#3574)', () => {
  it('completes a branching air quest end-to-end with hints, metadata checklist, health guard, and debrief', () => {
    const storage = makeMemoryStorage();
    mount(<PollutionEvidenceQuestScenario scenario={airScenario} storage={storage} />);

    // Synthetic & non-determination banners + stale/unverified provenance visible
    expect(host.textContent).toContain('Synthetic Scenario Notice');
    expect(host.textContent).toContain('Non-Determination Policy');
    expect(host.textContent).toContain('Stale-Source Warning');
    expect(host.textContent).toContain('UNVERIFIED CONTENT');

    // Reveal hint without penalty
    click(btnByText('Show Hint'));
    expect(host.textContent).toContain('Practice Hints (Untimed, no score penalty)');

    // Stage 1: Choose secondary branch option -> routes to calibration_recheck
    const zeroOnlyRadio = host.querySelector('input[type="radio"][value="cal-opt-verify-only-zero"]');
    act(() => {
      zeroOnlyRadio.click();
    });
    expect(host.textContent).toContain('Partial check');
    expect(host.textContent).toContain('Supporting rule / evidence');
    click(btnByText('Continue to Next Stage'));

    // Branch stage: calibration_recheck
    expect(host.textContent).toContain('Follow-up Branch Check');
    expect(host.querySelector('#peq-stage-heading').textContent).toContain('Slope Drift vs. Zero Offset');
    act(() => {
      host.querySelector('input[type="radio"][value="recheck-rh-curve"]').click();
    });
    click(btnByText('Continue to Next Stage'));

    // Stage 2: sampling_bias_audit
    expect(host.querySelector('#peq-stage-heading').textContent).toContain('Diagnose Sampling & Siting Bias');
    act(() => {
      host.querySelector('input[type="radio"][value="bias-both-plume-window"]').click();
    });
    click(btnByText('Continue to Next Stage'));

    // Stage 3: metadata_checklist
    expect(host.querySelector('#peq-stage-heading').textContent).toContain('Verify Missing Metadata');
    act(() => {
      host.querySelector('input[type="checkbox"][value]')?.click();
    });
    const checkboxes = [...host.querySelectorAll('fieldset input[type="checkbox"]')];
    act(() => {
      checkboxes[0].click();
      checkboxes[1].click();
      checkboxes[2].click();
    });
    expect(host.textContent).toContain('All 3 missing metadata fields identified');
    act(() => {
      host.querySelector('input[type="radio"][value="meta-attach-gaps"]').click();
    });
    click(btnByText('Continue to Next Stage'));

    // Stage 4: responsible_reporting + health claims guard
    expect(host.querySelector('#peq-stage-heading').textContent).toContain('Unsupported Health Conclusions');
    const guardCheckboxes = [...host.querySelectorAll('fieldset input[type="checkbox"]')];
    act(() => {
      guardCheckboxes[1].click();
    });
    expect(host.textContent).toContain('Correctly flagged unsupported health conclusion (1/1)');

    act(() => {
      host.querySelector('input[type="radio"][value="rep-evidence-bounded"]').click();
    });
    click(btnByText('View Validation Debrief'));

    // Debrief reached
    expect(host.querySelector('#peq-debrief-heading').textContent).toContain('Evidence Validation Debrief');
    expect(host.textContent).toContain('Pre-Report Validation Checklist');
    expect(storage._map.size).toBe(0); // Still nothing persisted without consent

    // Restart returns to Stage 1
    click(btnByText('Restart This Quest'));
    expect(host.querySelector('#peq-stage-heading').textContent).toContain('Stage 1: Identify the Calibration Gap');
  });

  it('persists and resumes progress only with explicit consent and deletes on withdrawal', () => {
    const storage = makeMemoryStorage();
    mount(<PollutionEvidenceQuestScenario scenario={waterScenario} storage={storage} />);

    // Without consent, selecting an option writes nothing
    act(() => {
      host.querySelector('input[type="radio"][value="wat-cal-flag-expired"]').click();
    });
    expect(storage._map.size).toBe(0);

    // Grant consent -> saves current progress
    click(btnByText('Save Progress (Consent)'));
    expect(storage.getItem(POLLUTION_QUEST_STORAGE_KEY)).toBeTruthy();

    click(btnByText('Continue to Next Stage'));
    expect(host.querySelector('#peq-stage-heading').textContent).toContain('Stage 2');

    // Unmount and remount -> resumes at Stage 2 with saved points
    act(() => root.unmount());
    mount(<PollutionEvidenceQuestScenario scenario={waterScenario} storage={storage} />);
    expect(host.querySelector('#peq-stage-heading').textContent).toContain('Stage 2');
    expect(host.textContent).toContain('30 / 100');

    // Withdraw consent deletes saved data
    click(btnByText('Delete Saved & Withdraw Consent'));
    expect(storage.getItem(POLLUTION_QUEST_STORAGE_KEY)).toBeNull();
  });

  it('filters scenarios on index, switches to plain language, and mounts cleanly via LearnRoutes', async () => {
    mount(
      <Routes>
        <Route path="/learn/*" element={<LearnRoutes />} />
      </Routes>,
      ['/learn/pollution-evidence-quest']
    );

    await act(async () => {
      await new Promise((r) => setTimeout(r, 30));
    });

    expect(host.querySelectorAll('h1')).toHaveLength(1);
    expect(host.textContent).toContain('Roadside PM2.5 Sensor vs. Reference Station Audit');

    // Filter to Noise only
    click(btnByText('Acoustic / Noise'));
    expect(host.textContent).toContain('Silence Zone & Night Curfew Acoustic Evidence Check');
    expect(host.textContent).not.toContain('Roadside PM2.5 Sensor vs. Reference Station Audit');

    // Switch to Plain Language
    click(btnByText('Switch to Plain Language'));
    expect(host.textContent).toContain('Check Phone Sound Meter Readings Near a Hospital Zone');
  });
});

describe('Pollution Evidence Quest accessibility & reduced-motion checks (#3574)', () => {
  it('meets structural landmarks, table headers, fieldsets, focus target, and reduced-motion rules', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn((q) => ({
        matches: q === '(prefers-reduced-motion: reduce)',
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }))
    );

    mount(<PollutionEvidenceQuestScenario scenario={airScenario} storage={makeMemoryStorage()} />);

    expect(host.querySelector('main.peq-page.peq-reduced-motion')).not.toBeNull();
    expect(host.querySelectorAll('h1')).toHaveLength(1);
    expect(host.querySelector('nav[aria-label="Breadcrumb"]')).not.toBeNull();
    expect(host.querySelector('table.peq-table caption')).not.toBeNull();
    expect(host.querySelectorAll('table.peq-table th[scope="col"]').length).toBeGreaterThan(0);
    expect(host.querySelector('fieldset.peq-options-fieldset legend')).not.toBeNull();

    // Focus moves to stage heading on mount/transition
    const stageHeading = host.querySelector('#peq-stage-heading');
    expect(stageHeading.getAttribute('tabindex')).toBe('-1');
    expect(document.activeElement).toBe(stageHeading);
  });
});
