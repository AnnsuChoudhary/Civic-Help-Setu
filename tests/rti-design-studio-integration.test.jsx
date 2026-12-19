import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { NetworkProvider } from '../src/context/NetworkContext.jsx';
import { ThemeProvider } from '../src/context/ThemeContext.jsx';
import { ToastProvider } from '../src/context/ToastContext.jsx';
import Navbar from '../src/components/Navbar.jsx';
import RtiRequestDesignStudioPage from '../src/pages/RtiRequestDesignStudioPage.jsx';
import RtiRequestDesignStudio from '../src/components/rtiStudio/RtiRequestDesignStudio.jsx';
import { RTI_STUDIO_SCENARIO_PACK } from '../src/data/rtiStudioScenarios.js';
import {
  advanceToNextLevel,
  applyStudioDecision,
  createStudioSession,
  inspectRecordClue,
  revealStudioHint,
} from '../src/services/rtiStudioEngine.js';
import {
  grantStorageConsent,
  loadProgressIfConsented,
  saveProgressWithConsent,
} from '../src/services/rtiStudioStorage.js';

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: null, logout: vi.fn() }),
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

describe('RTI Request Design Studio — Integration & Accessibility Tests (#3550)', () => {
  let memoryStorage;

  beforeEach(() => {
    memoryStorage = createMemoryStorage();
    vi.stubGlobal('localStorage', memoryStorage);
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query) => ({
        matches: query.includes('prefers-reduced-motion'),
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }))
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const renderPageHtml = (props = {}) =>
    renderToStaticMarkup(
      <MemoryRouter>
        <LanguageProvider>
          <NetworkProvider>
            <RtiRequestDesignStudioPage
              referenceDate={new Date('2026-12-19T00:00:00Z')}
              {...props}
            />
          </NetworkProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

  it('renders the full page with synthetic notice, non-inference disclaimer, untimed mode, live draft, provenance split, and zero sensitive inputs', () => {
    const html = renderPageHtml();

    expect(html).toContain('RTI Request Design Studio');
    expect(html).toContain('SYNTHETIC PRACTICE DATA');
    expect(html).toContain('No Legal, Eligibility, or Outcome Inference:');
    expect(html).toContain('Untimed Practice Mode');
    expect(html).toContain('Live Synthetic RTI Draft');
    expect(html).toContain('Department File-Room Clues');
    expect(html).toContain('Verified Official Standards &amp; Statutes');
    expect(html).toContain('Stale or Unverified References (Flagged)');
    expect(html).toContain('Stale or Unverified Material Flagged');
    expect(html).toContain('Level 1: Ask for Existing Records, Not Explanations');

    expect(html).not.toContain('type="password"');
    expect(html).not.toContain('Enter Aadhaar');
    expect(html).not.toContain('Enter OTP');
  });

  it('supports loading, empty, offline, error, and unavailable-content states cleanly', () => {
    const loadingHtml = renderPageHtml({ loading: true });
    expect(loadingHtml).toContain('Loading RTI Request Design Studio');
    expect(loadingHtml).toContain('role="status"');

    const errorHtml = renderPageHtml({
      error: new Error('Network pack fetch error'),
      onRetry: () => {},
    });
    expect(errorHtml).toContain('Unable to Load Scenario Pack');
    expect(errorHtml).toContain('Network pack fetch error');
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('Retry');

    const emptyHtml = renderPageHtml({
      scenarioPack: { ...RTI_STUDIO_SCENARIO_PACK, levels: [] },
    });
    expect(emptyHtml).toContain('No RTI Practice Scenarios Available');

    const unavailableHtml = renderPageHtml({
      scenarioPack: { ...RTI_STUDIO_SCENARIO_PACK, isSynthetic: false },
    });
    expect(unavailableHtml).toContain('Scenario Content Unavailable');

    const offlineHtml = renderToStaticMarkup(
      <MemoryRouter>
        <RtiRequestDesignStudio
          scenarioPack={RTI_STUDIO_SCENARIO_PACK}
          isOnline={false}
          referenceDate={new Date('2026-12-19T00:00:00Z')}
        />
      </MemoryRouter>
    );
    expect(offlineHtml).toContain('Offline Practice Active');
    expect(offlineHtml).toContain('Offline — external reference link paused');
    expect(offlineHtml).toContain('Live Synthetic RTI Draft');
  });

  it('renders plain-language variants and restores consented saved progress on reload', () => {
    const plainHtml = renderToStaticMarkup(
      <MemoryRouter>
        <RtiRequestDesignStudio
          scenarioPack={RTI_STUDIO_SCENARIO_PACK}
          isPlainLanguage={true}
          referenceDate={new Date('2026-12-19T00:00:00Z')}
        />
      </MemoryRouter>
    );
    expect(plainHtml).toContain('Plain Language Active');
    expect(plainHtml).toContain('PRACTICE DATA ONLY');
    expect(plainHtml).toContain('Ask for Real Files');

    // Simulate consented save + reload resume
    grantStorageConsent(memoryStorage);
    let session = createStudioSession(RTI_STUDIO_SCENARIO_PACK);
    session = revealStudioHint(RTI_STUDIO_SCENARIO_PACK, session).session;
    session = inspectRecordClue(RTI_STUDIO_SCENARIO_PACK, session, 'l1_clue_mb42');
    session = applyStudioDecision(
      RTI_STUDIO_SCENARIO_PACK,
      session,
      'l1_n1_opt_records'
    ).session;
    saveProgressWithConsent(session, memoryStorage);

    const resumed = loadProgressIfConsented(
      RTI_STUDIO_SCENARIO_PACK.dataVersion,
      RTI_STUDIO_SCENARIO_PACK.schemaVersion,
      memoryStorage
    );
    expect(resumed.status).toBe('resumed');

    const resumedHtml = renderPageHtml();
    expect(resumedHtml).toContain('Consent Granted (Local Browser Only)');
    expect(resumedHtml).toContain('25/200');
  });

  it('completes a full multi-level journey and shows non-competitive learning summary', () => {
    let session = createStudioSession(RTI_STUDIO_SCENARIO_PACK);
    const choices = [
      ['l1_n1_opt_records', 'l1_n2_opt_inspection_memos'],
      ['l2_n1_opt_narrow', 'l2_n2_opt_split'],
      ['l3_n1_opt_eng_cell', 'l3_n2_opt_via_authority'],
      ['l4_n1_opt_severed_totals', 'l4_n2_opt_inspect'],
    ];
    choices.forEach(([a, b], idx) => {
      session = applyStudioDecision(RTI_STUDIO_SCENARIO_PACK, session, a).session;
      session = applyStudioDecision(RTI_STUDIO_SCENARIO_PACK, session, b).session;
      if (idx < choices.length - 1) {
        session = advanceToNextLevel(RTI_STUDIO_SCENARIO_PACK, session);
      }
    });

    grantStorageConsent(memoryStorage);
    saveProgressWithConsent(session, memoryStorage);

    const completedHtml = renderPageHtml();
    expect(completedHtml).toContain('Non-Competitive Learning Summary');
    expect(completedHtml).toContain('Sharp Record Framer');
    expect(completedHtml).toContain('200/200');
  });

  it('meets accessibility, reduced-motion, responsive CSS, Navbar, and App routing requirements', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <RtiRequestDesignStudio
          scenarioPack={RTI_STUDIO_SCENARIO_PACK}
          reducedMotion={true}
          referenceDate={new Date('2026-12-19T00:00:00Z')}
        />
      </MemoryRouter>
    );
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('aria-expanded=');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('rti-reduced-motion');

    const css = readFileSync(
      'src/pages/RtiRequestDesignStudioPage.css',
      'utf-8'
    );
    expect(css).toContain(':focus-visible');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('@media (max-width: 960px)');
    expect(css).toContain('@media (max-width: 600px)');

    const navHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/rti-request-design-studio']}>
        <ThemeProvider>
          <LanguageProvider>
            <NetworkProvider>
              <ToastProvider>
                <Navbar defaultOpen={true} />
              </ToastProvider>
            </NetworkProvider>
          </LanguageProvider>
        </ThemeProvider>
      </MemoryRouter>
    );
    expect(navHtml).toContain('RTI Request Design Studio');
    expect(navHtml).toContain('/rti-request-design-studio');

    const appSource = readFileSync('src/App.jsx', 'utf-8');
    expect(appSource).toContain('RtiRequestDesignStudioPage');
    expect(appSource).toContain('/rti-request-design-studio');
    expect(appSource).toContain('/rti-design-studio');
    expect(appSource).toContain('/rti-studio');
  });
});
