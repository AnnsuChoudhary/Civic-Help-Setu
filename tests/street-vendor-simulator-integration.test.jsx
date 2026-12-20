import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { NetworkProvider } from '../src/context/NetworkContext.jsx';
import { ThemeProvider } from '../src/context/ThemeContext.jsx';
import { ToastProvider } from '../src/context/ToastContext.jsx';
import Navbar from '../src/components/Navbar.jsx';
import StreetVendorSimulatorPage from '../src/pages/StreetVendorSimulatorPage.jsx';
import { VENDOR_SIM_SCHEMA_VERSION } from '../src/data/streetVendorSimulatorSchema.js';
import {
  STREET_VENDOR_SIM_DATA_VERSION,
  STREET_VENDOR_SIMULATOR_PACK,
} from '../src/data/streetVendorSimulatorScenarios.js';
import {
  advanceToNextStage,
  applyDecision,
  createSimulationSession,
  gatherEvidence,
  inspectDialogue,
  revealHint,
  switchUlbConfig,
} from '../src/services/streetVendorSimulatorEngine.js';
import {
  grantStorageConsent,
  loadProgressIfConsented,
  saveProgressWithConsent,
} from '../src/services/streetVendorSimulatorStorage.js';

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'vendor-sim-test-1', role: 'citizen' }, logout: vi.fn() }),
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

describe('Street Vendor Livelihood Simulator — Integration & Accessibility Tests (#3543)', () => {
  let memoryStorage;
  const refDate = new Date('2026-12-20T00:00:00Z');
  const testActor = { id: 'vendor-sim-test-1', role: 'citizen' };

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
            <StreetVendorSimulatorPage referenceDate={refDate} {...props} />
          </NetworkProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

  it('renders entry briefing, synthetic & non-inference notices, State/ULB config, provenance audit, and a11y landmarks', () => {
    const html = renderPage();

    expect(html).toContain('Street Vendor Livelihood Simulator');
    expect(html).toContain('SYNTHETIC SCENARIO DATA');
    expect(html).toContain('4-Stage Untimed Livelihood &amp; Permit Briefing');
    expect(html).toContain('Select State / ULB Source Configuration');
    expect(html).toContain('Jurisdiction: NCT of Delhi');
    expect(html).toContain('Effective: 2018-01-10');
    expect(html).toContain('Educational Only — No Legal Eligibility, Credibility, or Risk Inference:');
    expect(html).toContain('Verified Official Statute &amp; ULB References');
    expect(html).toContain('Stale or Unverified References (Flagged)');
    expect(html).toContain('Stale or Unverified Material Flagged');
    expect(html).toContain('data-reduced-motion="true"');
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');

    // Never asks for real credentials, Aadhaar, passwords, or document uploads
    expect(html).not.toContain('type="password"');
    expect(html).not.toContain('type="file"');
    expect(html).not.toContain('Enter Aadhaar');
  });

  it('renders loading, error, empty, offline, and unavailable-ULB edge states', () => {
    const loadingHtml = renderPage({ loading: true });
    expect(loadingHtml).toContain('Loading synthetic street vendor scenarios');

    const errorHtml = renderPage({
      error: 'Unable to parse ULB scenario pack',
      onRetry: () => {},
    });
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('Retry Loading Scenarios');

    const emptyHtml = renderPage({
      scenarioPack: { ...STREET_VENDOR_SIMULATOR_PACK, levels: [] },
      onResetPack: () => {},
    });
    expect(emptyHtml).toContain('No Scenarios Loaded');

    vi.stubGlobal('navigator', { onLine: false });
    const offlineHtml = renderPage();
    expect(offlineHtml).toContain('Offline Practice Mode Active:');

    vi.stubGlobal('navigator', { onLine: true });
    let unavailableSession = createSimulationSession({
      pack: STREET_VENDOR_SIMULATOR_PACK,
      referenceDate: refDate,
    });
    unavailableSession = switchUlbConfig({
      pack: STREET_VENDOR_SIMULATOR_PACK,
      session: unavailableSession,
      ulbConfigId: 'ULB-PEND-04',
      referenceDate: refDate,
    });
    const unavailableHtml = renderPage({ initialSession: unavailableSession });
    expect(unavailableHtml).toContain('State / ULB Rule Pack Temporarily Unavailable');
    expect(unavailableHtml).toContain('Switch to Available Synthetic State/ULB');
  });

  it('renders gameplay screen with evidence locker, stakeholder dialogue, feedback, consent resume, and final debrief', () => {
    let session = createSimulationSession({
      pack: STREET_VENDOR_SIMULATOR_PACK,
      ulbConfigId: 'ULB-KA-03',
      referenceDate: refDate,
    });

    session = gatherEvidence({ session, evidenceId: 'ev-tvc-survey-slip' });
    session = inspectDialogue({ session, dialogueId: 'dlg-tvc-survey' });
    session = revealHint({ session, hintId: 'hint-s1-1' });
    session = applyDecision({
      pack: STREET_VENDOR_SIMULATOR_PACK,
      session,
      optionId: 's1-n1-opt-official',
      referenceDate: refDate,
    });

    const playingHtml = renderPage({
      initialScreenPhase: 'playing',
      initialSession: session,
    });
    expect(playingHtml).toContain('role="progressbar"');
    expect(playingHtml).toContain('Case Evidence Locker (Synthetic)');
    expect(playingHtml).toContain('1 gathered');
    expect(playingHtml).toContain('Stakeholder Dialogue');
    expect(playingHtml).toContain('1 consulted');
    expect(playingHtml).toContain('Your Decision Reasoning');
    expect(playingHtml).toContain('Preferred Strategy Confirmed &amp; Supporting Evidence');
    expect(playingHtml).toContain('Livelihood Balance Index:');

    // Complete remaining decisions and verify persistence & debrief
    const remainingMoves = [
      ['s1-n2-opt-stationary'],
      ['s2-n1-opt-clearance', 's2-n2-opt-tvc-protocol'],
      ['s3-n1-opt-challan', 's3-n2-opt-sec19'],
      ['s4-n1-opt-sec18', 's4-n2-opt-package'],
    ];

    remainingMoves.forEach((opts, stageOffset) => {
      opts.forEach((optId) => {
        session = applyDecision({
          pack: STREET_VENDOR_SIMULATOR_PACK,
          session,
          optionId: optId,
          referenceDate: refDate,
        });
      });
      if (stageOffset < remainingMoves.length - 1) {
        session = advanceToNextStage({ pack: STREET_VENDOR_SIMULATOR_PACK, session });
      }
    });

    grantStorageConsent({ actor: testActor });
    const saved = saveProgressWithConsent(session, { actor: testActor });
    expect(saved.ok).toBe(true);

    const resumed = loadProgressIfConsented(
      STREET_VENDOR_SIM_DATA_VERSION,
      VENDOR_SIM_SCHEMA_VERSION,
      { actor: testActor }
    );
    expect(resumed.status).toBe('loaded');

    const debriefHtml = renderPage({
      initialScreenPhase: 'debrief',
      initialSession: resumed.session,
    });
    expect(debriefHtml).toContain('Street Vendor Livelihood Simulation Debrief');
    expect(debriefHtml).toContain('Preferred choices: 8 / 8 (100%)');
    expect(debriefHtml).toContain('Decision-by-Decision Evidence Review');
    expect(debriefHtml).toContain('Delete Saved Data');
  });

  it('integrates with Civic Help Setu navigation and App route registration', () => {
    const navHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/street-vendor-simulator']}>
        <ToastProvider>
          <ThemeProvider>
            <NetworkProvider>
              <LanguageProvider>
                <Navbar initialOpen />
              </LanguageProvider>
            </NetworkProvider>
          </ThemeProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(navHtml).toContain('href="/street-vendor-simulator"');
    expect(navHtml).toContain('Street Vendor Livelihood Simulator');
    expect(navHtml).toContain('aria-current="page"');

    const appSource = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
    expect(appSource).toContain('/street-vendor-simulator');
    expect(appSource).toContain('/street-vendor-livelihood-simulator');
    expect(appSource).toContain('/vendor-permits-simulator');
    expect(appSource).toContain('StreetVendorSimulatorPage');
  });
});
