import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { NetworkProvider } from '../src/context/NetworkContext.jsx';
import { ThemeProvider } from '../src/context/ThemeContext.jsx';
import { ToastProvider } from '../src/context/ToastContext.jsx';
import Navbar from '../src/components/Navbar.jsx';
import MunicipalContractMonitorPage from '../src/pages/MunicipalContractMonitorPage.jsx';
import { CONTRACT_MONITOR_SCHEMA_VERSION } from '../src/data/municipalContractSchema.js';
import {
  MUNICIPAL_CONTRACT_DATA_VERSION,
  MUNICIPAL_CONTRACT_SCENARIO_PACK,
} from '../src/data/municipalContractScenarios.js';
import {
  advanceToNextStage,
  applyDecision,
  createMonitorSession,
  getOrderedLevels,
  revealHint,
  switchScenario,
  toggleAnomalyFlag,
} from '../src/services/municipalContractEngine.js';
import {
  grantStorageConsent,
  loadProgressIfConsented,
  saveProgressWithConsent,
} from '../src/services/municipalContractStorage.js';

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'citizen-test-1', role: 'citizen' }, logout: vi.fn() }),
  AuthProvider: ({ children }) => children,
}));

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('Municipal Contract Monitor — Integration & Accessibility Tests (#3547)', () => {
  let memoryStorage;
  const refDate = new Date('2026-12-20T00:00:00Z');
  const testActor = { id: 'citizen-test-1', role: 'citizen' };

  beforeEach(() => {
    memoryStorage = createMemoryStorage();
    vi.stubGlobal('localStorage', memoryStorage);
    const mockMatchMedia = vi.fn((query) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    }));
    vi.stubGlobal('matchMedia', mockMatchMedia);
    vi.stubGlobal('window', { matchMedia: mockMatchMedia });
    vi.stubGlobal('navigator', { onLine: true });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const renderPage = (props = {}) =>
    renderToStaticMarkup(
      <MemoryRouter>
        <LanguageProvider>
          <NetworkProvider>
            <MunicipalContractMonitorPage referenceDate={refDate} {...props} />
          </NetworkProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

  it('renders entry screen with synthetic notice, non-inference banner, assumptions, and dated provenance', () => {
    const html = renderPage();
    expect(html).toContain('Municipal Contract Monitor: Delays &amp; Scope Changes');
    expect(html).toContain('SYNTHETIC SCENARIO DATA');
    expect(html).toContain('Educational Only');
    expect(html).toContain('Start Contract Audit');
    expect(html).toContain('ASM-BOQ-VARIANCE');
    expect(html).toContain('SRC-GFR-2017');
    expect(html).toContain('VERIFIED');
    expect(html).toContain('STALE');
    expect(html).toContain('UNVERIFIED');
    expect(html).toContain('data-reduced-motion="true"');
  });

  it('supports full player journey from entry through playing stages, contract ledger, and debrief', () => {
    let session = createMonitorSession({
      pack: MUNICIPAL_CONTRACT_SCENARIO_PACK,
      scenarioId: 'WARD-ROAD-DRAIN-01',
      referenceDate: refDate,
    });
    session = revealHint({ session, hintId: 'h-s1-1' });
    session = toggleAnomalyFlag({
      pack: MUNICIPAL_CONTRACT_SCENARIO_PACK,
      session,
      signalId: 'SIG-14-CO',
    });
    session = applyDecision({
      pack: MUNICIPAL_CONTRACT_SCENARIO_PACK,
      session,
      optionId: 's1-flag-variance',
      referenceDate: refDate,
    });
    session = revealHint({ session, hintId: 'h-s1-2' });

    const playingHtml = renderPage({
      initialScreenPhase: 'playing',
      initialSession: session,
    });
    expect(playingHtml).toContain('Stage 1 of 4');
    expect(playingHtml).toContain('5-Dimension Contract Parity Dashboard');
    expect(playingHtml).toContain('Contract Comparison Dossier &amp; Anomaly Flagger');
    expect(playingHtml).toContain('EST-02');
    expect(playingHtml).toContain('Practice Hint:');
    expect(playingHtml).toContain('Strong Audit Signal');
    expect(playingHtml).toContain('Supporting Evidence:');
    expect(playingHtml).toContain('Restart This Stage');

    // Complete remaining stages and persist with explicit consent
    grantStorageConsent({ storage: memoryStorage, actor: testActor });
    session = applyDecision({
      pack: MUNICIPAL_CONTRACT_SCENARIO_PACK,
      session,
      optionId: 's1-check-hindrance',
      referenceDate: refDate,
    });

    const restChoices = [
      's2-flag-test-gap',
      's2-pair-current-sources',
      's3-flag-unapproved-co',
      's3-flag-payment-mismatch',
      's4-neutral-citation-brief',
      's4-structured-rti-audit',
    ];
    const ordered = getOrderedLevels(MUNICIPAL_CONTRACT_SCENARIO_PACK);
    let idx = 0;
    for (let sIdx = 1; sIdx < ordered.length; sIdx += 1) {
      session = advanceToNextStage({ pack: MUNICIPAL_CONTRACT_SCENARIO_PACK, session });
      session = applyDecision({
        pack: MUNICIPAL_CONTRACT_SCENARIO_PACK,
        session,
        optionId: restChoices[idx++],
        referenceDate: refDate,
      });
      session = applyDecision({
        pack: MUNICIPAL_CONTRACT_SCENARIO_PACK,
        session,
        optionId: restChoices[idx++],
        referenceDate: refDate,
      });
    }

    saveProgressWithConsent(session, { storage: memoryStorage, actor: testActor });
    const reloaded = loadProgressIfConsented(
      MUNICIPAL_CONTRACT_DATA_VERSION,
      CONTRACT_MONITOR_SCHEMA_VERSION,
      { storage: memoryStorage, actor: testActor }
    );
    expect(reloaded.status).toBe('loaded');

    const debriefHtml = renderPage({
      initialScreenPhase: 'debrief',
      initialSession: reloaded.session,
    });
    expect(debriefHtml).toContain('Municipal Contract Audit Debrief &amp; Neutral Follow-Up');
    expect(debriefHtml).toContain('200 / 200');
    expect(debriefHtml).toContain('8 of 8 preferred evidence paths');
    expect(debriefHtml).toContain('Neutral Verification Follow-Up — SYN-ULB-2026-14A');
    expect(debriefHtml).toContain('Evidence-Backed &amp; Non-Accusatory');
    expect(debriefHtml).toContain('Copy Follow-Up Text');
  });

  it('renders loading, empty, offline, error, and unavailable-content edge states cleanly', () => {
    const loadingHtml = renderPage({ loading: true });
    expect(loadingHtml).toContain('Loading synthetic municipal contract dossiers');

    const errorHtml = renderPage({ error: 'Corrupt contract manifest', onRetry: () => {} });
    expect(errorHtml).toContain('Monitor Pack Unavailable');
    expect(errorHtml).toContain('Corrupt contract manifest');
    expect(errorHtml).toContain('Retry');

    const emptyHtml = renderPage({
      scenarioPack: { ...MUNICIPAL_CONTRACT_SCENARIO_PACK, levels: [] },
      onResetPack: () => {},
    });
    expect(emptyHtml).toContain('No Contract Scenarios Available');
    expect(emptyHtml).toContain('Load Default Scenarios');

    vi.stubGlobal('navigator', { onLine: false });
    const offlineHtml = renderPage();
    expect(offlineHtml).toContain('Offline Mode Active:');

    const unavailableSession = switchScenario({
      pack: MUNICIPAL_CONTRACT_SCENARIO_PACK,
      session: createMonitorSession({
        pack: MUNICIPAL_CONTRACT_SCENARIO_PACK,
        referenceDate: refDate,
      }),
      scenarioId: 'WARD-BRIDGE-UNAVAILABLE-03',
      referenceDate: refDate,
    });
    const unavailableHtml = renderPage({ initialSession: unavailableSession });
    expect(unavailableHtml).toContain('Contract Dossier Temporarily Unavailable');
    expect(unavailableHtml).toContain('Switch to Available Synthetic Contract');
  });

  it('integrates with Navbar active navigation for primary and alias routes', () => {
    const renderNav = (path) =>
      renderToStaticMarkup(
        <MemoryRouter initialEntries={[path]}>
          <ToastProvider>
            <ThemeProvider>
              <NetworkProvider>
                <LanguageProvider>
                  <Navbar initialOpen={true} />
                </LanguageProvider>
              </NetworkProvider>
            </ThemeProvider>
          </ToastProvider>
        </MemoryRouter>
      );

    for (const route of ['/municipal-contract-monitor', '/contract-monitor', '/contract-anomaly-simulator']) {
      const navHtml = renderNav(route);
      const linkMatch = navHtml.match(
        /<a\b[^>]*href="\/municipal-contract-monitor"[^>]*>[\s\S]*?<\/a>/
      );
      expect(linkMatch).not.toBeNull();
      expect(linkMatch[0]).toContain('aria-current="page"');
      expect(linkMatch[0]).toContain('is-active');
    }
  });

  it('passes structural accessibility, plain-language, reduced-motion, and non-PII checks', () => {
    memoryStorage.setItem('civicbridge_plain_lang', 'true');
    const html = renderPage({ initialScreenPhase: 'playing' });

    // Accessible structure: status region, progressbar, tablist, table headers, labels
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('role="tablist"');
    expect(html).toContain('scope="col"');
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('for="mcm-scenario-select"');

    // Plain-language text rendered when plain mode enabled
    expect(html).toContain('Costs Match Official Rates');
    expect(html).toContain('Checking Approved Costs &amp; Planned Dates');

    // No real Aadhaar / IFSC / PAN leaks in output
    expect(html).not.toMatch(/\b[A-Z]{5}\d{4}[A-Z]\b/);
    expect(html).not.toMatch(/\b[A-Z]{4}0[A-Z0-9]{6}\b/);

    // Verify reduced-motion, focus-visible, and mobile responsive CSS rules exist
    const css = readFileSync('src/pages/MunicipalContractMonitorPage.css', 'utf8');
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(css).toContain(':focus-visible');
    expect(css).toContain('@media (max-width: 768px)');
  });
});
