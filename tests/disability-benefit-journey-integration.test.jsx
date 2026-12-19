import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { NetworkProvider } from '../src/context/NetworkContext.jsx';
import DisabilityBenefitSimulatorPage from '../src/pages/DisabilityBenefitSimulatorPage.jsx';
import DisabilityBenefitSimulator from '../src/components/disabilitySimulator/DisabilityBenefitSimulator.jsx';
import { DISABILITY_BENEFIT_SCENARIO_PACK } from '../src/data/disabilityJourneyScenarios.js';
import {
  advanceToNextLevel,
  applyDecision,
  createSimulationSession,
  revealHint,
} from '../src/services/disabilityJourneyEngine.js';
import {
  grantStorageConsent,
  saveProgressWithConsent,
} from '../src/services/disabilityJourneyStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('Disability Benefit Journey Simulator — Integration & Accessibility Tests (#3554)', () => {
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

  const renderPage = (props = {}) =>
    renderToStaticMarkup(
      <MemoryRouter>
        <LanguageProvider>
          <NetworkProvider>
            <DisabilityBenefitSimulatorPage {...props} />
          </NetworkProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

  it('renders full initial page with synthetic label, non-inference notice, provenance split, and zero sensitive fields', () => {
    const html = renderPage();

    expect(html).toContain('Disability Benefit Journey Simulator');
    expect(html).toContain('SYNTHETIC PRACTICE DATA');
    expect(html).toContain('No Eligibility or Legal Inference:');
    expect(html).toContain('Verified Statutory &amp; Official Requirements');
    expect(html).toContain('User-Reported Experiences (Unverified)');
    expect(html).toContain('Stale or Unverified Material Flagged');
    expect(html).toContain('Level 1: Disability Certificate &amp; UDID Steps');

    // Never renders password or file upload inputs
    expect(html).not.toContain('type="password"');
    expect(html).not.toContain('type="file"');
  });

  it('resumes a complete 4-level consented journey and displays non-competitive completion summary', () => {
    let session = createSimulationSession({
      pack: DISABILITY_BENEFIT_SCENARIO_PACK,
      stateCode: 'IN-UP',
      referenceDate: '2026-12-19',
    });

    session = revealHint({ session, pack: DISABILITY_BENEFIT_SCENARIO_PACK });

    const optimalPath = [
      ['verify-official-portal-prep', 'request-stamped-diary-ref'],
      ['request-ground-floor-accommodation', 'request-accessible-format-support'],
      ['structured-status-followup', 'verify-at-official-bank-branch'],
      ['request-reasoned-order-and-appeal-route', 'chronological-non-pii-appeal-checklist'],
    ];

    optimalPath.forEach((choices, idx) => {
      choices.forEach((optionId) => {
        session = applyDecision({
          session,
          pack: DISABILITY_BENEFIT_SCENARIO_PACK,
          optionId,
          referenceDate: '2026-12-19',
        });
      });
      if (idx < optimalPath.length - 1) {
        session = advanceToNextLevel({
          session,
          pack: DISABILITY_BENEFIT_SCENARIO_PACK,
        }).session;
      }
    });

    grantStorageConsent(memoryStorage);
    saveProgressWithConsent(session, memoryStorage);

    const html = renderPage();
    expect(html).toContain('4 of 4 levels completed');
    expect(html).toContain('200 / 200 (100%)');
    expect(html).toContain('Strong Barrier &amp; Evidence Readiness');
    expect(html).toContain('Uttar Pradesh (IN-UP)');
    expect(html).toContain('Level 4 Complete: Full Journey Practice Finished');
    expect(html).toContain('Reasoning &amp; Evidence for Your Last Choice');
  });

  it('supports barrier-detour journey and renders unavailable state rules cleanly', () => {
    const htmlUnavailable = renderToStaticMarkup(
      <DisabilityBenefitSimulator
        scenarioPack={DISABILITY_BENEFIT_SCENARIO_PACK}
        initialStateCode="IN-UNCONFIGURED"
        referenceDate="2026-12-19"
      />
    );

    expect(htmlUnavailable).toContain('Unverified / Unavailable State Rules');
    expect(htmlUnavailable).toContain(
      'State-specific procedural rules are unavailable for this selection'
    );
    expect(htmlUnavailable).toContain('Switch to available jurisdiction');

    // Also verify detour state resumes and renders detour checkpoint prompt
    let session = createSimulationSession({
      pack: DISABILITY_BENEFIT_SCENARIO_PACK,
      stateCode: 'IN-DL',
      referenceDate: '2026-12-19',
    });
    session = applyDecision({
      session,
      pack: DISABILITY_BENEFIT_SCENARIO_PACK,
      optionId: 'pay-kiosk-fast-track',
      referenceDate: '2026-12-19',
    });
    grantStorageConsent(memoryStorage);
    saveProgressWithConsent(session, memoryStorage);

    const htmlDetour = renderPage();
    expect(htmlDetour).toContain('Detour 1.1b: Recovering From an Unverified Referral');
    expect(htmlDetour).toContain('Process barrier encountered:');
  });

  it('renders loading, empty, offline, and error states with proper ARIA roles', () => {
    const loadingHtml = renderToStaticMarkup(
      <DisabilityBenefitSimulator
        scenarioPack={DISABILITY_BENEFIT_SCENARIO_PACK}
        loading
      />
    );
    expect(loadingHtml).toContain('role="status"');
    expect(loadingHtml).toContain('Loading Disability Benefit Journey Simulator');

    const errorHtml = renderToStaticMarkup(
      <DisabilityBenefitSimulator
        scenarioPack={DISABILITY_BENEFIT_SCENARIO_PACK}
        error="Scenario pack failed to load"
      />
    );
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('Scenario pack failed to load');
    expect(errorHtml).toContain('Retry');

    const emptyHtml = renderToStaticMarkup(
      <DisabilityBenefitSimulator
        scenarioPack={{ ...DISABILITY_BENEFIT_SCENARIO_PACK, levels: [] }}
      />
    );
    expect(emptyHtml).toContain('No simulator scenarios available');

    const offlineHtml = renderToStaticMarkup(
      <DisabilityBenefitSimulator
        scenarioPack={DISABILITY_BENEFIT_SCENARIO_PACK}
        isOnline={false}
        reducedMotion
      />
    );
    expect(offlineHtml).toContain('role="alert"');
    expect(offlineHtml).toContain('You are offline');
    expect(offlineHtml).toContain('data-reduced-motion="true"');
  });

  it('verifies accessibility semantics, reduced-motion, focus-visible, and mobile stylesheet rules', () => {
    const html = renderPage();

    // Single H1, accessible progressbar, aria-current step, aria-pressed toggle, labelled select
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('aria-label="Select state or union territory rule set"');
    expect(html).toContain('aria-live="polite"');

    // Registered routes in App.jsx and link in Navbar.jsx
    const appSource = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
    expect(appSource).toContain('path="/disability-benefit-simulator"');
    const navSource = readFileSync(new URL('../src/components/Navbar.jsx', import.meta.url), 'utf8');
    expect(navSource).toContain("to: '/disability-benefit-simulator'");

    // Stylesheet checks for reduced motion, focus-visible, high-contrast, and mobile layout
    const css = readFileSync(
      new URL('../src/pages/DisabilityBenefitSimulatorPage.css', import.meta.url),
      'utf8'
    );
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain(':focus-visible');
    expect(css).toContain('[data-high-contrast="true"]');
    expect(css).toContain('@media (max-width: 640px)');
    expect(css).toContain('min-height: 44px');
  });
});
