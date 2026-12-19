// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import { NetworkProvider } from '../context/NetworkContext';
import FacilityMaintenanceGamePage from './FacilityMaintenanceGamePage.jsx';
import { FACILITY_GAME_STORAGE_KEY } from '../services/facilityMaintenanceStorage.js';
import { FACILITY_MAINTENANCE_SCENARIOS } from '../data/facilityMaintenanceScenarios/index.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root;
let host;

function renderPage(initialEntry = '/learn/facility-maintenance-priority', props = {}) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root.render(
      <MemoryRouter initialEntries={[initialEntry]}>
        <NetworkProvider>
          <LanguageProvider>
            <Routes>
              <Route
                path="/learn/facility-maintenance-priority"
                element={<FacilityMaintenanceGamePage {...props} />}
              />
              <Route
                path="/learn/facility-maintenance-priority/:scenarioId"
                element={<FacilityMaintenanceGamePage {...props} />}
              />
              <Route path="/learn" element={<h1>Learning Index</h1>} />
            </Routes>
          </LanguageProvider>
        </NetworkProvider>
      </MemoryRouter>
    );
  });
}

function clickButtonByText(textMatch) {
  const buttons = Array.from(host.querySelectorAll('button'));
  const target = buttons.find((b) => b.textContent.includes(textMatch));
  expect(target, `Button containing "${textMatch}" not found`).toBeTruthy();
  act(() => {
    target.click();
  });
  return target;
}

describe('FacilityMaintenanceGamePage integration & accessibility', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    if (root) act(() => root.unmount());
    if (host) host.remove();
    root = null;
    host = null;
    localStorage.clear();
  });

  it('completes the full 4-stage branching player journey with keyboard reordering, hints, and cited debrief', () => {
    renderPage();

    // Accessibility & non-determination & synthetic banners
    expect(host.querySelectorAll('h1').length).toBe(1);
    expect(host.textContent).toContain('never a legal determination');
    expect(host.textContent).toContain('Synthetic Ward');
    expect(host.textContent).toContain('Stale or Unverified Content Flagged');

    // Stage 1: Reveal hint and classify all 4 evidence items
    clickButtonByText('Hint (0/');
    expect(host.textContent).toContain('Practice Hint:');

    const scenario = FACILITY_MAINTENANCE_SCENARIOS[0];
    scenario.evidenceItems.forEach((ev) => {
      const radio = host.querySelector(`input[name="ev-${ev.id}"][value="${ev.expectedClassification}"]`);
      expect(radio).toBeTruthy();
      act(() => {
        radio.click();
      });
    });

    clickButtonByText('Check Evidence Classification');
    expect(host.textContent).toContain('4 of 4 classified accurately');
    clickButtonByText('Continue to Stage 2');

    // Stage 2: Keyboard reordering & budget allocation
    expect(host.querySelector('#fm-stage-heading').textContent).toContain('Rank Facilities');
    const moveDownFirst = host.querySelector('button[aria-label^="Move down "]');
    act(() => {
      moveDownFirst.click();
    });
    const moveUpSecond = host.querySelectorAll('button[aria-label^="Move up "]')[1];
    act(() => {
      moveUpSecond.click();
    });

    // Fund drain (10L) + PHC (9L) + Streetlight (5L) = 24L
    const checkboxes = Array.from(host.querySelectorAll('input[type="checkbox"]'));
    act(() => {
      checkboxes[0].click();
      checkboxes[1].click();
      checkboxes[2].click();
    });
    expect(host.textContent).toContain('₹24 Lakh');

    clickButtonByText('Lock Plan & Continue');

    // Stage 3: Branching consequence
    expect(host.querySelector('#fm-stage-heading').textContent).toContain('Market Lane');
    const branchRadio = host.querySelector('input[type="radio"][value="opt-verify-both"]');
    act(() => {
      branchRadio.click();
    });
    clickButtonByText('Continue to Stage 4');

    // Stage 4: PII guard blocks sensitive pattern, then allows clean rationale
    const pillarBox = host.querySelector('.fm-pillar-option input[type="checkbox"]');
    act(() => {
      pillarBox.click();
    });

    const textarea = host.querySelector('#fm-rationale-input');
    const setTextareaValue = (val) => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
      act(() => {
        setter.call(textarea, val);
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
      });
    };

    setTextareaValue('My Aadhaar 1234 5678 9012 for priority');
    expect(host.textContent).toContain('Blocked sensitive pattern detected');

    setTextareaValue(
      'We prioritised verified drain safety and clinic wheelchair access within the 24 Lakh budget while holding unverified road claims.'
    );
    expect(host.textContent).not.toContain('Blocked sensitive pattern detected');

    clickButtonByText('View Practice Reflection');

    // Debrief assertions
    expect(host.textContent).toContain('Practice Index');
    expect(host.textContent).toContain('Supporting evidence:');
    expect(host.textContent).toContain('Rule citations:');
    expect(host.textContent).toContain('Non-Determination Notice:');

    // Restart returns cleanly to Stage 1
    clickButtonByText('Play Nandapur Municipal Ward 7');
    expect(host.querySelector('#fm-stage-heading').textContent).toContain('Audit Field Evidence');
  });

  it('stores progress only with explicit consent and supports resume, plain language, and delete/revoke', () => {
    renderPage();
    expect(localStorage.getItem(FACILITY_GAME_STORAGE_KEY)).toBeNull();

    // Plain language toggle works
    clickButtonByText('Plain Language: OFF');
    expect(host.textContent).toContain('Plain Language: ON');
    expect(host.querySelector('h1').textContent).toContain('Pick Which Public Repairs Come First');

    // Grant consent and answer one evidence item
    clickButtonByText('Allow saving progress on this device');
    const radio = host.querySelector('input[type="radio"]');
    act(() => {
      radio.click();
    });
    expect(localStorage.getItem(FACILITY_GAME_STORAGE_KEY)).not.toBeNull();

    // Unmount and re-render to verify Resume Saved Run appears
    act(() => {
      root.unmount();
    });
    host.remove();
    renderPage();
    expect(host.textContent).toContain('Saved run found');
    clickButtonByText('Resume Saved Run');

    // Delete & revoke clears storage
    clickButtonByText('Delete saved progress & revoke consent');
    expect(localStorage.getItem(FACILITY_GAME_STORAGE_KEY)).toBeNull();
  });

  it('renders loading, empty, error, unavailable, and offline states cleanly', () => {
    renderPage('/learn/facility-maintenance-priority', { statusOverride: 'loading' });
    expect(host.textContent).toContain('Loading Facility Maintenance Game');

    act(() => root.unmount());
    host.remove();
    renderPage('/learn/facility-maintenance-priority', { statusOverride: 'empty' });
    expect(host.textContent).toContain('No Maintenance Scenarios Available');

    act(() => root.unmount());
    host.remove();
    renderPage('/learn/facility-maintenance-priority', { statusOverride: 'error' });
    expect(host.textContent).toContain('Unable to Load Practice Scenario');

    act(() => root.unmount());
    host.remove();
    renderPage('/learn/facility-maintenance-priority/unknown-ward');
    expect(host.textContent).toContain('Scenario Unavailable');

    // Offline banner when navigator.onLine is false
    act(() => root.unmount());
    host.remove();
    const originalOnLine = Object.getOwnPropertyDescriptor(Navigator.prototype, 'onLine');
    Object.defineProperty(Navigator.prototype, 'onLine', { configurable: true, get: () => false });
    try {
      renderPage();
      expect(host.textContent).toContain('Offline mode active');
    } finally {
      if (originalOnLine) {
        Object.defineProperty(Navigator.prototype, 'onLine', originalOnLine);
      } else {
        Object.defineProperty(Navigator.prototype, 'onLine', { configurable: true, get: () => true });
      }
    }
  });
});
