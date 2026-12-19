import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { NetworkProvider } from '../src/context/NetworkContext.jsx';
import { ThemeProvider } from '../src/context/ThemeContext.jsx';
import { ToastProvider } from '../src/context/ToastContext.jsx';
import Navbar from '../src/components/Navbar.jsx';
import CivicCaptionQuestPage from '../src/pages/CivicCaptionQuestPage.jsx';
import CivicCaptionQuest from '../src/components/captionQuest/CivicCaptionQuest.jsx';
import { CAPTION_QUEST_SCENARIO_PACK } from '../src/data/captionQuestScenarios.js';
import {
  advanceToNextLevel,
  applyDecision,
  createQuestSession,
  revealHint,
  toggleHumanReviewCheck,
} from '../src/services/captionQuestEngine.js';
import {
  grantStorageConsent,
  loadProgressIfConsented,
  saveProgressWithConsent,
} from '../src/services/captionQuestStorage.js';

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

describe('Civic Accessibility Caption Quest — Integration & Accessibility Tests (#3551)', () => {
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
            <CivicCaptionQuestPage
              referenceDate={new Date('2026-12-19T00:00:00Z')}
              {...props}
            />
          </NetworkProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

  it('renders the full page with synthetic banner, non-inference notice, untimed mode, automated+human review, provenance split, and zero sensitive inputs', () => {
    const html = renderPageHtml();

    expect(html).toContain('Civic Accessibility Caption Quest');
    expect(html).toContain('SYNTHETIC PRACTICE DATA');
    expect(html).toContain('No Legal, Eligibility, or Compliance Inference:');
    expect(html).toContain('Untimed Practice Mode');
    expect(html).toContain('Automated Checks + Human Review');
    expect(html).toContain('Human Review Checklist (What Automated Tools Cannot Verify)');
    expect(html).toContain('Verified Official Standards &amp; Statutes');
    expect(html).toContain('Stale or Unverified References (Flagged)');
    expect(html).toContain('Stale or Unverified Material Flagged');
    expect(html).toContain('Level 1: Meaningful Headings &amp; Reading Order');

    expect(html).not.toContain('type="password"');
    expect(html).not.toContain('type="file"');
    expect(html).not.toContain('Enter Aadhaar');
  });

  it('completes and resumes a full 4-level consented journey and renders non-competitive skill breakdown', () => {
    let session = createQuestSession({
      pack: CAPTION_QUEST_SCENARIO_PACK,
      languagePreview: 'hi',
      referenceDate: new Date('2026-12-19T00:00:00Z'),
    });

    session = revealHint(session, 'l1-heading-structure', CAPTION_QUEST_SCENARIO_PACK);
    session = toggleHumanReviewCheck(session, 'l1-heading-structure', 'hr-l1-meaningful-title');

    session = applyDecision(session, 'l1-opt-semantic-h2', CAPTION_QUEST_SCENARIO_PACK);
    session = applyDecision(session, 'l1-ro-dom-fix', CAPTION_QUEST_SCENARIO_PACK);

    session = advanceToNextLevel(session, CAPTION_QUEST_SCENARIO_PACK);
    session = applyDecision(session, 'l2-opt-concise-plus-text', CAPTION_QUEST_SCENARIO_PACK);
    session = applyDecision(session, 'l2-seal-null-alt', CAPTION_QUEST_SCENARIO_PACK);

    session = advanceToNextLevel(session, CAPTION_QUEST_SCENARIO_PACK);
    session = applyDecision(session, 'l3-opt-full-caption-transcript', CAPTION_QUEST_SCENARIO_PACK);
    session = applyDecision(session, 'l3-t-descriptive-html', CAPTION_QUEST_SCENARIO_PACK);

    session = advanceToNextLevel(session, CAPTION_QUEST_SCENARIO_PACK);
    session = applyDecision(session, 'l4-opt-plain-plus-ref', CAPTION_QUEST_SCENARIO_PACK);
    session = applyDecision(session, 'l4-m-fix-parity', CAPTION_QUEST_SCENARIO_PACK);

    grantStorageConsent(memoryStorage);
    expect(saveProgressWithConsent(session, memoryStorage)).toEqual({ ok: true });
    const resumed = loadProgressIfConsented(
      CAPTION_QUEST_SCENARIO_PACK.dataVersion,
      CAPTION_QUEST_SCENARIO_PACK.schemaVersion,
      memoryStorage
    );
    expect(resumed.status).toBe('resumed');

    const html = renderToStaticMarkup(
      <MemoryRouter>
        <CivicCaptionQuest
          scenarioPack={CAPTION_QUEST_SCENARIO_PACK}
          initialSession={resumed.session}
          referenceDate={new Date('2026-12-19T00:00:00Z')}
        />
      </MemoryRouter>
    );

    expect(html).toContain('Quest Learning Reflection:');
    expect(html).toContain('Exemplary Inclusive Publisher');
    expect(html).toContain('200 / 200 practice points');
    expect(html).toContain('lang="hi"');
  });

  it('renders loading, empty, offline, error, and unavailable-content states cleanly', () => {
    const loadingHtml = renderPageHtml({ loading: true });
    expect(loadingHtml).toContain('Loading notice repair scenarios');
    expect(loadingHtml).toContain('role="status"');

    const emptyHtml = renderPageHtml({
      scenarioPack: { ...CAPTION_QUEST_SCENARIO_PACK, levels: [] },
    });
    expect(emptyHtml).toContain('No notice repair levels available yet');

    const errorHtml = renderPageHtml({
      error: 'Failed to load synthetic pack',
      onRetry: () => {},
    });
    expect(errorHtml).toContain('Unable to load Caption Quest');
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('Retry');

    const unavailableHtml = renderPageHtml({ scenarioPack: null, onRetry: () => {} });
    expect(unavailableHtml).toContain('Scenario content unavailable');

    const offlineHtml = renderToStaticMarkup(
      <MemoryRouter>
        <CivicCaptionQuest
          scenarioPack={CAPTION_QUEST_SCENARIO_PACK}
          isOnline={false}
          referenceDate={new Date('2026-12-19T00:00:00Z')}
        />
      </MemoryRouter>
    );
    expect(offlineHtml).toContain('Offline Practice Mode Active');
    expect(offlineHtml).toContain('Offline — external reference link paused');
  });

  it('meets accessibility, keyboard focus, reduced-motion, plain-language, and route/navbar integration requirements', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <CivicCaptionQuest
          scenarioPack={CAPTION_QUEST_SCENARIO_PACK}
          isPlainLanguage={true}
          reducedMotion={true}
          referenceDate={new Date('2026-12-19T00:00:00Z')}
        />
      </MemoryRouter>
    );

    expect(html).toContain('ccq-reduced-motion');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain('Level 1: Clear Headings &amp; Reading Order');

    const css = readFileSync(
      new URL('../src/pages/CivicCaptionQuestPage.css', import.meta.url),
      'utf8'
    );
    expect(css).toContain(':focus-visible');
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(css).toContain('@media (max-width: 820px)');

    const navHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/accessibility-caption-quest']}>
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
    expect(navHtml).toContain('href="/accessibility-caption-quest"');

    const appSource = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
    expect(appSource).toContain('/accessibility-caption-quest');
    expect(appSource).toContain('/notice-accessibility-quest');
    expect(appSource).toContain('/caption-quest');
  });
});
