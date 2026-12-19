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
  TranslationTournamentIndex,
  TranslationTournamentScenario,
} from './TranslationTournamentPage.jsx';
import { findScenario, loadScenarios } from '../services/translationTournamentService.js';
import { TRANSLATION_TOURNAMENT_STORAGE_KEY } from '../services/translationTournamentStorage.js';
import LearnRoutes from '../learn/LearnRoutes.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const scenarios = loadScenarios();
const showCauseScenario = findScenario('show-cause-hearing-translation', scenarios);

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

function renderWithProviders(
  node,
  initialEntries = ['/learn/translation-quality-tournament']
) {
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

function mount(node, initialEntries = ['/learn/translation-quality-tournament']) {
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

const click = (el) => {
  act(() => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
};

const btnByText = (text) =>
  [...host.querySelectorAll('button')].find((b) => b.textContent.includes(text));

const setInputValue = (el, val) => {
  act(() => {
    const proto =
      el.tagName === 'TEXTAREA'
        ? HTMLTextAreaElement.prototype
        : el.tagName === 'SELECT'
          ? HTMLSelectElement.prototype
          : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    setter?.call(el, val);
    el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
};

describe('Civic Translation Quality Tournament UI states (loading, empty, offline, error, unavailable)', () => {
  it('renders loading, empty, offline, and error states on the index view', () => {
    const loadingHtml = renderToStaticMarkup(
      renderWithProviders(
        <TranslationTournamentIndex scenarios={scenarios} isLoading storage={null} />
      )
    );
    expect(loadingHtml).toContain('Loading synthetic Civic Translation Quality Tournament scenarios');

    const emptyHtml = renderToStaticMarkup(
      renderWithProviders(<TranslationTournamentIndex scenarios={[]} storage={null} />)
    );
    expect(emptyHtml).toContain('No translation tournament scenarios are currently available.');

    const offlineHtml = renderToStaticMarkup(
      renderWithProviders(
        <TranslationTournamentIndex
          scenarios={scenarios}
          isOnlineOverride={false}
          storage={null}
        />
      )
    );
    expect(offlineHtml).toContain('Offline Mode Active');

    const errorHtml = renderToStaticMarkup(
      renderWithProviders(
        <TranslationTournamentIndex
          scenarios={scenarios}
          error="Catalog fetch failed"
          storage={null}
        />
      )
    );
    expect(errorHtml).toContain('Unable to load translation tournament scenarios');
    expect(errorHtml).toContain('Catalog fetch failed');
  });

  it('renders unavailable, loading, error, and offline states inside a scenario view', () => {
    const unavailableHtml = renderToStaticMarkup(
      renderWithProviders(<TranslationTournamentScenario scenario={null} storage={null} />)
    );
    expect(unavailableHtml).toContain('Scenario Unavailable');

    const loadingHtml = renderToStaticMarkup(
      renderWithProviders(
        <TranslationTournamentScenario
          scenario={showCauseScenario}
          isLoading
          storage={null}
        />
      )
    );
    expect(loadingHtml).toContain('Loading Translation Quality Scenario');

    const errorHtml = renderToStaticMarkup(
      renderWithProviders(
        <TranslationTournamentScenario
          scenario={showCauseScenario}
          error="Fixture error"
          storage={null}
        />
      )
    );
    expect(errorHtml).toContain('Unable to load scenario');
    expect(errorHtml).toContain('Fixture error');

    const offlineHtml = renderToStaticMarkup(
      renderWithProviders(
        <TranslationTournamentScenario
          scenario={showCauseScenario}
          isOnlineOverride={false}
          storage={null}
        />
      )
    );
    expect(offlineHtml).toContain('Offline Mode Active');
    expect(offlineHtml).toContain('External reference link unavailable while offline.');
  });
});

describe('Complete player journey, branching, human-review packet, consent storage, and a11y', () => {
  it('completes a full multi-stage journey including branch remediation, correction packet, and debrief', () => {
    const storage = makeMemoryStorage();
    mount(<TranslationTournamentScenario scenario={showCauseScenario} storage={storage} />);

    // Single h1, landmarks, synthetic & non-determination notices, and provenance warnings
    expect(host.querySelectorAll('h1').length).toBe(1);
    expect(host.querySelector('main')).not.toBeNull();
    expect(host.querySelector('nav[aria-label="Breadcrumb"]')).not.toBeNull();
    expect(host.textContent).toContain('Synthetic Fixture');
    expect(host.textContent).toContain('Non-Determination Policy');
    expect(host.textContent).toContain('Stale-Source Warning');
    expect(host.textContent).toContain('UNVERIFIED CONTENT');

    // Inspect clause meaning loss
    const inspectBtn = btnByText('Inspect Meaning Loss');
    expect(inspectBtn).toBeTruthy();
    click(inspectBtn);
    expect(inspectBtn.getAttribute('aria-pressed')).toBe('true');
    expect(host.textContent).toContain('Meaning-Loss Audit:');

    // Reveal hint
    click(btnByText('Show Hint'));
    expect(host.textContent).toContain('Hint 1:');

    // Step 1: pick distractor to enter remediation branch
    const distractorRadio = host.querySelector('input[value="s1-opt-fee-distractor"]');
    click(distractorRadio);
    expect(host.textContent).toContain('Course Correction Needed');
    click(btnByText('Continue'));
    expect(host.textContent).toContain('Branch Remediation Checkpoint');

    // Acknowledge remediation -> Step 2
    click(host.querySelector('input[value="b1-opt-ack"]'));
    click(btnByText('Continue'));
    expect(host.textContent).toContain('Step 2');

    // Step 2: choose publication hold -> Step 3 (Correction Builder)
    click(host.querySelector('input[value="s2-opt-hold"]'));
    click(btnByText('Continue'));
    expect(host.textContent).toContain('Step 3');

    // Select replacement translations for clauses 1 & 2
    setInputValue(host.querySelector('#fix-clause-1'), 'c1-opt-accurate');
    setInputValue(host.querySelector('#fix-clause-2'), 'c2-opt-accurate');

    // Check required checklist items and reject unsafe shortcuts
    const checkboxes = [...host.querySelectorAll('.tqt-correction-builder input[type="checkbox"]')];
    expect(checkboxes.length).toBe(5);
    checkboxes.forEach((cb) => click(cb));

    // Verify PII blocking on reviewer note, then enter clean note
    const textarea = host.querySelector('#tqt-reviewer-note');
    setInputValue(textarea, '1234 5678 9012');
    expect(host.textContent).toContain('Sensitive pattern detected');

    setInputValue(textarea, 'Restore permissive show-cause modal and receipt-date clock.');
    expect(host.textContent).toContain('2/2 accurate clause fixes');

    // Submit packet -> Step 4
    click(host.querySelector('input[value="s3-opt-submit-packet"]'));
    click(btnByText('Continue'));
    expect(host.textContent).toContain('Step 4');

    // Step 4 -> Debrief
    click(host.querySelector('input[value="s4-opt-glossary-lock"]'));
    click(btnByText('Complete & View Debrief'));
    expect(host.textContent).toContain('Translation Audit Debrief');
    expect(host.textContent).toContain('LOCAL-REV-');
    expect(host.textContent).toContain('Restore permissive show-cause modal');
    expect(host.textContent).toContain('Citation:');
    expect(host.textContent).toContain('Civic Help Setu Translation Coverage Policy');

    // Restart resets back to Step 1
    click(btnByText('Restart Scenario'));
    expect(host.textContent).toContain('Step 1');
    expect(storage.getItem(TRANSLATION_TOURNAMENT_STORAGE_KEY)).toBeNull();
  });

  it('persists and resumes progress only after explicit consent and honors reset/delete', () => {
    const storage = makeMemoryStorage();
    mount(<TranslationTournamentScenario scenario={showCauseScenario} storage={storage} />);

    // No writes before consent
    click(host.querySelector('input[value="s1-opt-accurate"]'));
    expect(storage.getItem(TRANSLATION_TOURNAMENT_STORAGE_KEY)).toBeNull();

    // Opt in -> saved
    click(btnByText('Save Progress Locally'));
    expect(storage.getItem(TRANSLATION_TOURNAMENT_STORAGE_KEY)).not.toBeNull();
    click(btnByText('Continue'));
    expect(host.textContent).toContain('Step 2');

    // Remount -> resumes at Step 2
    act(() => root.unmount());
    root = null;
    host.remove();
    host = null;

    mount(<TranslationTournamentScenario scenario={showCauseScenario} storage={storage} />);
    expect(host.textContent).toContain('Step 2');
    expect(host.textContent).toContain('Resumed your saved practice session');

    // Delete saved progress withdraws consent and clears storage
    click(btnByText('Delete Saved Progress'));
    expect(storage.getItem(TRANSLATION_TOURNAMENT_STORAGE_KEY)).toBeNull();
  });

  it('supports plain-language toggle, reduced motion class, index filtering, and LearnRoutes mounting', async () => {
    const storage = makeMemoryStorage();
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

    mount(<TranslationTournamentIndex scenarios={scenarios} storage={storage} />);
    expect(host.querySelector('.tqt-reduced-motion')).not.toBeNull();
    expect(host.querySelectorAll('h1').length).toBe(1);

    // Toggle plain language
    const plainBtn = btnByText('Switch to Plain Language');
    expect(plainBtn.getAttribute('aria-pressed')).toBe('false');
    click(plainBtn);
    expect(host.textContent).toContain('Civic Translation Quality Check');

    // Filter by hazard type
    click(btnByText('Inverted Safety Warnings'));
    expect(host.querySelectorAll('.tqt-scenario-card').length).toBe(1);
    expect(host.textContent).toContain('Water Safety Notice');

    // Verify LearnRoutes mounts /learn/translation-quality-tournament cleanly
    act(() => root.unmount());
    root = null;
    host.remove();
    host = null;

    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/learn/translation-quality-tournament']}>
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
    expect(host.textContent).toContain('Civic Translation Quality');
  });
});
