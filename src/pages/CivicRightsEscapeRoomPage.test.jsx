// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import { NetworkProvider } from '../context/NetworkContext';
import { CIVIC_RIGHTS_ESCAPE_SCENARIOS } from '../data/civicRightsEscapeScenarios/index.js';
import {
  CivicRightsEscapeRoomIndex,
  CivicRightsEscapeRoomWorkspace,
} from './CivicRightsEscapeRoomPage.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

vi.mock('../context/AuthContext', () => ({
  useOptionalAuth: () => ({ user: { id: 'test-citizen' } }),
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

function mount(ui, initialEntries = ['/learn/civic-rights-escape-room']) {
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

describe('CivicRightsEscapeRoomPage integration & accessibility (#3568)', () => {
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

  it('renders index states (loading, error, empty, offline) and handles consent & domain filters', () => {
    const storage = makeMemoryStorage();
    mount(<CivicRightsEscapeRoomIndex scenarios={[]} isLoading storage={storage} />);
    expect(host.textContent).toContain('Loading Escape Rooms');

    act(() => root.unmount());
    host.remove();
    mount(<CivicRightsEscapeRoomIndex scenarios={[]} error="Catalog fetch failed" storage={storage} />);
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('Catalog fetch failed');

    act(() => root.unmount());
    host.remove();
    mount(<CivicRightsEscapeRoomIndex scenarios={[]} storage={storage} />);
    expect(host.textContent).toContain('No Escape Rooms Available');

    act(() => root.unmount());
    host.remove();
    mount(
      <CivicRightsEscapeRoomIndex
        scenarios={CIVIC_RIGHTS_ESCAPE_SCENARIOS}
        storage={storage}
        isOnlineOverride={false}
        referenceDate={new Date('2026-12-17T00:00:00Z')}
      />
    );

    expect(host.querySelectorAll('h1')).toHaveLength(1);
    expect(host.textContent).toContain('Offline Mode');
    expect(host.textContent).toContain('never a legal determination');
    expect(host.querySelectorAll('.ecr-room-card')).toHaveLength(4);

    // Domain filter
    const rtiChip = Array.from(host.querySelectorAll('.ecr-chip')).find((btn) =>
      btn.textContent.includes('Records Access')
    );
    act(() => rtiChip.click());
    expect(host.querySelectorAll('.ecr-room-card')).toHaveLength(1);
    expect(host.textContent).toContain('The Sealed Archive');

    // Explicit consent toggle
    const checkbox = host.querySelector('.ecr-consent-toggle input[type="checkbox"]');
    expect(checkbox.checked).toBe(false);
    act(() => {
      checkbox.click();
    });
    expect(checkbox.checked).toBe(true);
    expect(host.textContent).toContain('Progress saving enabled');
  });

  it('completes a full branching journey with clue inspection, hints, detour recovery, debrief, and PII blocking', () => {
    const storage = makeMemoryStorage();
    const scenario = CIVIC_RIGHTS_ESCAPE_SCENARIOS[1]; // Records Access RTI room
    const refDate = new Date('2026-12-17T00:00:00Z');

    mount(
      <Routes>
        <Route
          path="/learn/civic-rights-escape-room/:slug"
          element={
            <CivicRightsEscapeRoomWorkspace
              scenario={scenario}
              storage={storage}
              referenceDate={refDate}
            />
          }
        />
      </Routes>,
      [`/learn/civic-rights-escape-room/${scenario.slug}`]
    );

    expect(host.querySelectorAll('h1')).toHaveLength(1);
    expect(host.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('25');

    // Enable consent to test resume persistence
    const saveCheckbox = host.querySelector('.ecr-resume-bar input[type="checkbox"]');
    act(() => saveCheckbox.click());

    // Inspect a clue
    const inspectBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Inspect Clue')
    );
    act(() => inspectBtn.click());
    expect(host.textContent).toContain('1/3 inspected');

    // Reveal hint
    const hintBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Reveal Hint')
    );
    act(() => hintBtn.click());
    expect(host.querySelector('.ecr-hint-list')).not.toBeNull();

    // Door 1: Choose wrong option -> Detour -> Recover
    const chooseOption = (value) => {
      const input = host.querySelector(`input[type="radio"][value="${value}"]`);
      expect(input, `radio ${value}`).not.toBeNull();
      act(() => input.click());
      const submitBtn = Array.from(host.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Lock Decision')
      );
      act(() => submitBtn.click());
      const nextBtn = Array.from(host.querySelectorAll('button')).find(
        (b) =>
          b.textContent.includes('Continue to Next Stage') ||
          b.textContent.includes('Inspect Detour')
      );
      act(() => nextBtn.click());
    };

    chooseOption('opt-direct-sic-skip');
    expect(host.textContent).toContain('Detour 1A');
    chooseOption('opt-recover-pio-1a');

    // Door 2 -> Door 3 -> Door 4 -> Victory
    chooseOption('opt-sec10-severability');
    chooseOption('opt-sec19-first-appeal');
    chooseOption('opt-sec4-sec19-3-lock');

    expect(host.textContent).toContain('Escape Room Completed');
    expect(host.textContent).toContain('Detour Branches Explored');
    expect(host.textContent).toContain('Not a Legal Determination');

    // PII note guard in debrief
    const textarea = host.querySelector('#ecr-reflection-note');
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLTextAreaElement.prototype,
        'value'
      ).set;
      setter.call(textarea, 'My Aadhaar is 5544 3322 1100');
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const saveNoteBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Save Reflection Note')
    );
    act(() => saveNoteBtn.click());
    expect(host.querySelector('.ecr-error-text')?.textContent).toContain('12-digit');

    // Plain language toggle works
    const plainBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Plain Language')
    );
    act(() => plainBtn.click());
    expect(host.textContent).toContain('Room Complete');
  });

  it('displays visible warning alerts for stale or unverified references and unavailable rooms', () => {
    const storage = makeMemoryStorage();
    const staleScenario = {
      ...CIVIC_RIGHTS_ESCAPE_SCENARIOS[0],
      references: [
        {
          ...CIVIC_RIGHTS_ESCAPE_SCENARIOS[0].references[0],
          verificationStatus: 'unverified',
        },
      ],
    };

    mount(
      <CivicRightsEscapeRoomWorkspace
        scenario={staleScenario}
        storage={storage}
        referenceDate={new Date('2026-12-17T00:00:00Z')}
      />
    );
    const alert = host.querySelector('.ecr-alert-banner[role="alert"]');
    expect(alert?.textContent).toContain('Stale or Unverified Reference Warning');
    expect(host.textContent).toContain('Unverified Content');

    act(() => root.unmount());
    host.remove();
    mount(
      <CivicRightsEscapeRoomWorkspace
        scenario={{ ...CIVIC_RIGHTS_ESCAPE_SCENARIOS[0], status: 'unavailable' }}
        storage={storage}
      />
    );
    expect(host.textContent).toContain('Temporarily Unavailable');
  });
});
