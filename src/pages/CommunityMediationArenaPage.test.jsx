// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import { NetworkProvider } from '../context/NetworkContext';
import { COMMUNITY_MEDIATION_SCENARIOS } from '../data/communityMediationScenarios/index.js';
import {
  CommunityMediationArenaIndex,
  CommunityMediationArenaWorkspace,
} from './CommunityMediationArenaPage.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

vi.mock('../context/AuthContext', () => ({
  useOptionalAuth: () => ({ user: { id: 'test-mediator' } }),
}));

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

let host;
let root;

function mount(ui, initialEntries = ['/learn/community-mediation-arena']) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root.render(
      <MemoryRouter initialEntries={initialEntries}>
        <NetworkProvider>
          <LanguageProvider>{ui}</LanguageProvider>
        </NetworkProvider>
      </MemoryRouter>
    );
  });
}

describe('CommunityMediationArenaPage integration & accessibility (#3560)', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    window.localStorage.clear();
  });

  afterEach(() => {
    if (root) act(() => root.unmount());
    if (host) host.remove();
    root = null;
    host = null;
  });

  it('renders loading, error, empty, offline states, level filters, and consent controls on index', () => {
    const storage = makeMemoryStorage();
    mount(<CommunityMediationArenaIndex scenarios={[]} isLoading storage={storage} />);
    expect(host.textContent).toContain('Loading Mediation Scenarios');

    act(() => root.unmount());
    host.remove();
    mount(
      <CommunityMediationArenaIndex
        scenarios={[]}
        error="Scenario catalog unavailable"
        storage={storage}
      />
    );
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('Scenario catalog unavailable');

    act(() => root.unmount());
    host.remove();
    mount(<CommunityMediationArenaIndex scenarios={[]} storage={storage} />);
    expect(host.textContent).toContain('No Matching Mediation Exercises');

    act(() => root.unmount());
    host.remove();
    mount(
      <CommunityMediationArenaIndex
        scenarios={COMMUNITY_MEDIATION_SCENARIOS}
        storage={storage}
        isOnlineOverride={false}
        referenceDate={new Date('2026-12-18T00:00:00Z')}
      />
    );

    expect(host.querySelectorAll('h1')).toHaveLength(1);
    expect(host.textContent).toContain('Offline Mode');
    expect(host.textContent).toContain('never infer or decide scheme eligibility');
    expect(host.querySelectorAll('.cma-scenario-card')).toHaveLength(3);

    // Filter to Level 2
    const level2Btn = Array.from(host.querySelectorAll('.cma-chip')).find((btn) =>
      btn.textContent.includes('Level 2')
    );
    act(() => level2Btn.click());
    expect(host.querySelectorAll('.cma-scenario-card')).toHaveLength(1);
    expect(host.textContent).toContain('Market Chowk Footpath Clearance');

    // Explicit consent toggle off by default -> enable -> delete
    const checkbox = host.querySelector('.cma-consent-toggle input[type="checkbox"]');
    expect(checkbox.checked).toBe(false);
    act(() => checkbox.click());
    expect(checkbox.checked).toBe(true);
    expect(host.textContent).toContain('Progress saving enabled');

    const deleteAllBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Delete All Saved Progress')
    );
    act(() => deleteAllBtn.click());
    expect(checkbox.checked).toBe(false);
  });

  it('renders unavailable-content state for missing or archived scenarios and supports reduced motion', () => {
    vi.stubGlobal('matchMedia', (query) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    const storage = makeMemoryStorage();

    mount(<CommunityMediationArenaWorkspace scenario={null} storage={storage} />);
    expect(host.querySelectorAll('h1')).toHaveLength(1);
    expect(host.textContent).toContain('Mediation Exercise Unavailable');

    act(() => root.unmount());
    host.remove();
    mount(
      <CommunityMediationArenaWorkspace
        scenario={{ ...COMMUNITY_MEDIATION_SCENARIOS[0], status: 'unavailable' }}
        storage={storage}
      />
    );
    expect(host.textContent).toContain('Mediation Exercise Unavailable');

    act(() => root.unmount());
    host.remove();
    mount(
      <CommunityMediationArenaWorkspace
        scenario={COMMUNITY_MEDIATION_SCENARIOS[2]}
        storage={storage}
        referenceDate={new Date('2026-12-18T00:00:00Z')}
      />
    );
    expect(host.querySelector('.cma-reduced-motion')).not.toBeNull();
    // Stale reference warning in Level 3
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('over 180 days ago');
  });

  it('completes a full mediation journey with ground rules, turn rotation, detour recovery, non-binding summary, plain-language, and PII blocking', () => {
    const storage = makeMemoryStorage();
    const scenario = COMMUNITY_MEDIATION_SCENARIOS[0]; // Level 1
    const refDate = new Date('2026-12-18T00:00:00Z');

    mount(
      <Routes>
        <Route
          path="/learn/community-mediation-arena/:slug"
          element={
            <CommunityMediationArenaWorkspace
              scenario={scenario}
              storage={storage}
              referenceDate={refDate}
            />
          }
        />
      </Routes>,
      [`/learn/community-mediation-arena/${scenario.slug}`]
    );

    expect(host.querySelectorAll('h1')).toHaveLength(1);
    expect(host.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('25');

    // Enable consent to test persistence + resume
    const saveCheckbox = host.querySelector('.cma-resume-bar input[type="checkbox"]');
    act(() => saveCheckbox.click());

    // Toggle a ground rule & rotate speaker turn
    const firstGroundRule = host.querySelector('.cma-check-list input[type="checkbox"]');
    act(() => firstGroundRule.click());
    expect(host.textContent).toContain('Ground Rules (1/3)');

    const rotateBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Rotate Speaker Turn')
    );
    act(() => rotateBtn.click());
    expect(host.querySelector('.cma-active-turn-box')?.textContent).toContain('Harish Verma');

    // Reveal hint
    const hintBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Reveal Hint')
    );
    act(() => hintBtn.click());
    expect(host.querySelector('.cma-hint-list')).not.toBeNull();

    // Helper to pick an option, check reasoning/evidence, and advance
    const playStep = (value) => {
      const radio = host.querySelector(`input[type="radio"][value="${value}"]`);
      expect(radio, `radio ${value}`).not.toBeNull();
      act(() => radio.click());
      const lockBtn = Array.from(host.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Lock Mediation Choice')
      );
      act(() => lockBtn.click());
      expect(host.querySelector('.cma-feedback-box')?.textContent).toContain('Decision Evidence');
      const nextBtn = Array.from(host.querySelectorAll('button')).find(
        (b) =>
          b.textContent.includes('Continue to Next Stage') ||
          b.textContent.includes('Enter Repair Detour')
      );
      act(() => nextBtn.click());
    };

    // Step 1 wrong -> Detour 1A -> Recover -> Step 2 -> Step 3 -> Step 4 -> Terminal
    playStep('opt-s1-rush-debate');
    expect(host.textContent).toContain('Detour 1A');
    playStep('opt-detour1-reset');
    playStep('opt-s2-hold-turn');
    playStep('opt-s3-caucus');
    playStep('opt-s4-balanced-nonbinding');

    expect(host.textContent).toContain('Mediation Exercise Completed');
    expect(host.textContent).toContain('NON-BINDING LOCAL SUMMARY');
    expect(host.textContent).toContain('Decision Reasoning & Evidence Trail');

    // Plain-language toggle check
    const plainBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Plain Language')
    );
    act(() => plainBtn.click());
    expect(plainBtn.getAttribute('aria-pressed')).toBe('true');
    expect(host.textContent).toContain('NOT A LEGAL ORDER');

    // PII note rejection check
    const textarea = host.querySelector('#cma-agreement-note');
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLTextAreaElement.prototype,
        'value'
      ).set;
      setter.call(textarea, 'My Aadhaar is 5544 3322 1100');
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const saveNoteBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Save Practice Note')
    );
    act(() => saveNoteBtn.click());
    expect(host.querySelector('.cma-error-text[role="alert"]')?.textContent).toContain('12-digit');

    // Restart check
    const restartBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Restart')
    );
    act(() => restartBtn.click());
    expect(host.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('25');
  });
});
