// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import { NetworkProvider } from '../context/NetworkContext';
import CommunityBudgetGamePage from './CommunityBudgetGamePage.jsx';
import { COMMUNITY_BUDGET_STORAGE_KEY } from '../services/communityBudgetStorage.js';
import { COMMUNITY_BUDGET_SCENARIOS } from '../data/communityBudgetScenarios/index.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root;
let host;

function renderPage(initialEntry = '/learn/community-budget-assembly', props = {}) {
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
                path="/learn/community-budget-assembly"
                element={<CommunityBudgetGamePage {...props} />}
              />
              <Route
                path="/learn/community-budget-assembly/:scenarioId"
                element={<CommunityBudgetGamePage {...props} />}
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

describe('CommunityBudgetGamePage integration & accessibility', () => {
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

  it('completes the full 5-stage participatory budgeting journey with anonymous ballot, PII guard, and transparent decision log', () => {
    renderPage();

    // Accessibility, synthetic, non-determination & stale-source warnings
    expect(host.querySelectorAll('h1').length).toBe(1);
    expect(host.textContent).toContain('never a legal determination');
    expect(host.textContent).toContain('Synthetic Data Only');
    expect(host.textContent).toContain('Stale or Unverified Content Flagged');

    // Round 1: Reveal hint and classify all scrutiny items
    clickButtonByText('Hint (0/');
    expect(host.textContent).toContain('Practice Hint:');

    const scenario = COMMUNITY_BUDGET_SCENARIOS[0];
    scenario.scrutinyItems.forEach((ev) => {
      const radio = host.querySelector(`input[name="scr-${ev.id}"][value="${ev.expectedClassification}"]`);
      expect(radio).toBeTruthy();
      act(() => {
        radio.click();
      });
    });

    clickButtonByText('Check Evidence Scrutiny');
    expect(host.textContent).toContain('4 of 4 classified accurately');
    clickButtonByText('Continue to Round 2');

    // Round 2: Keyboard reordering & budget allocation within ₹30L
    expect(host.querySelector('#cb-stage-heading').textContent).toContain('Prioritise Proposals');
    expect(document.activeElement).toBe(host.querySelector('#cb-stage-heading'));

    const moveDownFirst = host.querySelector('button[aria-label^="Move down "]');
    act(() => {
      moveDownFirst.click();
    });
    const moveUpSecond = host.querySelectorAll('button[aria-label^="Move up "]')[1];
    act(() => {
      moveUpSecond.click();
    });

    // Fund drain (11L) + clinic ramp (9L) + LEDs (8L) = 28L
    const fundCheckboxes = Array.from(host.querySelectorAll('input[id^="fund-"]'));
    act(() => {
      fundCheckboxes[0].click();
      fundCheckboxes[1].click();
      fundCheckboxes[2].click();
    });
    expect(host.textContent).toContain('Allocated: ₹28 Lakh');
    expect(host.textContent).toContain('Remaining: ₹2 Lakh');

    clickButtonByText('Lock Draft Budget & Continue');

    // Round 3: Branching deliberation
    expect(host.querySelector('#cb-stage-heading').textContent).toContain('Remaining ₹2 Lakh');
    const branchRadio = host.querySelector('input[type="radio"][value="opt-amrit-contingency"]');
    act(() => {
      branchRadio.click();
    });
    clickButtonByText('Continue to Round 4');

    // Round 4: Anonymous ballot + PII guard + decision log
    const ballotBoxes = Array.from(host.querySelectorAll('input[id^="ballot-"]'));
    act(() => {
      ballotBoxes[0].click();
      ballotBoxes[1].click();
      ballotBoxes[2].click();
    });
    clickButtonByText('Generate Anonymous Practice Ballot Slip');
    expect(host.textContent).toContain('ANON-SLIP-');

    const tagBox = host.querySelector('input[id^="tag-"]');
    act(() => {
      tagBox.click();
    });

    const textarea = host.querySelector('#cb-rationale-input');
    const setTextareaValue = (val) => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
      act(() => {
        setter.call(textarea, val);
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
      });
    };

    setTextareaValue('Use my Aadhaar 1234 5678 9012');
    expect(host.textContent).toContain('Blocked sensitive pattern detected');

    setTextareaValue(
      'Allocated ₹28 Lakh to verified Lower Basti drain, clinic ramp, and worker lane LEDs within the ₹30L cap.'
    );
    expect(host.textContent).not.toContain('Blocked sensitive pattern detected');

    clickButtonByText('View Assembly Outcome & Full Decision Log');

    // Round 5 Debrief assertions
    expect(host.textContent).toContain('Practice Index');
    expect(host.textContent).toContain('Transparent Decision Log & Evidence Citations');
    expect(host.textContent).toContain('Supporting evidence IDs:');
    expect(host.textContent).toContain('Rule & cost citations:');
    expect(host.textContent).toContain('Non-Determination Notice:');

    // Restart returns cleanly to Round 1
    clickButtonByText('Play Amritpur Municipal Ward 4');
    expect(host.querySelector('#cb-stage-heading').textContent).toContain('Scrutinise Proposal Evidence');
  });

  it('stores progress only with explicit consent and supports resume, plain language, and delete/revoke', () => {
    renderPage();
    expect(localStorage.getItem(COMMUNITY_BUDGET_STORAGE_KEY)).toBeNull();

    // Plain language toggle works
    clickButtonByText('Plain Language: OFF');
    expect(host.textContent).toContain('Plain Language: ON');
    expect(host.querySelector('h1').textContent).toContain('Pick and Vote on Fictional Ward Budget Projects');

    // Grant consent and answer one scrutiny item
    clickButtonByText('Allow saving progress on this device');
    const radio = host.querySelector('input[type="radio"]');
    act(() => {
      radio.click();
    });
    expect(localStorage.getItem(COMMUNITY_BUDGET_STORAGE_KEY)).not.toBeNull();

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
    expect(localStorage.getItem(COMMUNITY_BUDGET_STORAGE_KEY)).toBeNull();
  });

  it('renders loading, empty, error, unavailable, and offline states cleanly', () => {
    renderPage('/learn/community-budget-assembly', { statusOverride: 'loading' });
    expect(host.textContent).toContain('Loading Community Budget Assembly Game');

    act(() => root.unmount());
    host.remove();
    renderPage('/learn/community-budget-assembly', { statusOverride: 'empty' });
    expect(host.textContent).toContain('No Budget Assembly Scenarios Available');

    act(() => root.unmount());
    host.remove();
    renderPage('/learn/community-budget-assembly', { statusOverride: 'error' });
    expect(host.textContent).toContain('Unable to Load Budget Assembly Scenario');

    act(() => root.unmount());
    host.remove();
    renderPage('/learn/community-budget-assembly/unknown-ward');
    expect(host.textContent).toContain('Budget Assembly Scenario Unavailable');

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
