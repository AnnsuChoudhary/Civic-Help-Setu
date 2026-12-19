// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import { NetworkProvider } from '../context/NetworkContext';
import LearnRoutes from '../learn/LearnRoutes.jsx';
import MeetingMinutesReconstructionPage from './MeetingMinutesReconstructionPage.jsx';
import {
  MEETING_MINUTES_STORAGE_KEY,
  grantStorageConsent,
  saveLevelProgress,
} from '../services/meetingMinutesStorage.js';
import { createInitialRunState } from '../services/meetingMinutesGameService.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root;
let host;

function renderPage(initialEntry = '/learn/meeting-minutes-reconstruction', props = {}) {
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
                path="/learn/meeting-minutes-reconstruction"
                element={<MeetingMinutesReconstructionPage referenceDate="2026-12-19" {...props} />}
              />
              <Route
                path="/learn/meeting-minutes-reconstruction/:scenarioId"
                element={<MeetingMinutesReconstructionPage referenceDate="2026-12-19" {...props} />}
              />
              <Route path="/learn" element={<h1>Learning Index</h1>} />
            </Routes>
          </LanguageProvider>
        </NetworkProvider>
      </MemoryRouter>
    );
  });
}

function clickButton(textMatch) {
  const buttons = Array.from(host.querySelectorAll('button'));
  const target = buttons.find((b) => b.textContent.includes(textMatch));
  expect(target, `Button containing "${textMatch}" not found`).toBeTruthy();
  act(() => {
    target.click();
  });
  return target;
}

function selectInputById(id) {
  const el = host.querySelector(`#${id}`);
  expect(el, `Input #${id} not found`).toBeTruthy();
  act(() => {
    el.click();
  });
  return el;
}

function setTextareaValue(selector, value) {
  const el = host.querySelector(selector);
  expect(el, `Textarea ${selector} not found`).toBeTruthy();
  const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
  act(() => {
    setter.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

describe('MeetingMinutesReconstructionPage integration & accessibility', () => {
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

  it('completes the full 5-step Level 1 journey with hints, reasoning, PII warning, and debrief', () => {
    renderPage();

    expect(host.querySelectorAll('h1').length).toBe(1);
    expect(host.textContent).toContain('Synthetic Data Only');
    expect(host.textContent).toContain('Untimed practice mode');
    expect(host.textContent).toContain('never measure or infer eligibility');
    expect(host.textContent).toContain('Stale or unverified material flagged');

    // Plain language toggle works cleanly
    clickButton('Plain language: Off');
    expect(host.textContent).toContain('Plain language: On');

    // Stage 1: Inspect records, reveal hint, verify sensitive note guard
    clickButton('Show Hint');
    expect(host.textContent).toContain('nudge:');
    clickButton('Mark All Records Read');

    setTextareaValue('#mmr-learner-note', 'My Aadhaar 4321 8765 1234');
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('Sensitive pattern detected');
    setTextareaValue('#mmr-learner-note', 'Compare AG-01 with RES-01/B');
    expect(host.querySelector('[role="alert"]')).toBeNull();

    clickButton('Continue to Step 2');

    // Stage 2: Reconstruct all 3 items + cite records
    selectInputById('mmr-status-item-drain-desilting-decided');
    selectInputById('mmr-cite-item-drain-desilting-rec-l1-attendance');
    selectInputById('mmr-cite-item-drain-desilting-rec-l1-resolution');
    selectInputById('mmr-cite-item-drain-desilting-rec-l1-atr');

    selectInputById('mmr-status-item-tank-valve-pending');
    selectInputById('mmr-cite-item-tank-valve-rec-l1-resolution');
    selectInputById('mmr-cite-item-tank-valve-rec-l1-atr');

    selectInputById('mmr-status-item-tea-stall-shade-not_adopted');
    selectInputById('mmr-cite-item-tea-stall-shade-rec-l1-agenda');
    selectInputById('mmr-cite-item-tea-stall-shade-rec-l1-resolution');

    clickButton('Check Reasoning & Evidence');
    expect(host.textContent).toContain('Status check: Matches record');
    clickButton('Continue to Step 3');

    // Stage 3: Branching follow-up
    expect(host.textContent).toContain('Exact Reconstruction Follow-Up');
    selectInputById('mmr-branch-opt-opt-l1-track-estimate');
    clickButton('Check Next Step Reasoning');
    expect(host.textContent).toContain('Sound record-based follow-up:');
    clickButton('Continue to Step 4');

    // Stage 4: Verification & Provenance
    selectInputById('mmr-ver-action-ver-l1-cross-check');
    selectInputById('mmr-chk-chk-l1-date-jurisdiction');
    selectInputById('mmr-chk-chk-l1-flag-unverified');
    clickButton('Check Verification Choices');
    clickButton('Finish & View Learning Debrief');

    // Stage 5: Debrief
    expect(host.textContent).toContain('Practice Score: 100 / 100');
    expect(host.textContent).toContain('Hints used: 1 (0 point penalty)');
    expect(host.textContent).toContain('Reconstructed Non-Personal Record Summary');
  });

  it('supports consent-gated persistence, resume, reset, and delete/revoke controls', () => {
    grantStorageConsent();
    saveLevelProgress('gram-sabha-quorum-adjournment', {
      ...createInitialRunState(),
      stageIndex: 2,
      inspectedRecordIds: ['rec-l2-agenda'],
      itemStatuses: {
        'item-solar-lights': 'not_adopted',
        'item-culvert-widening': 'pending',
        'item-seed-shed': 'not_adopted',
      },
      itemCitations: {
        'item-solar-lights': ['rec-l2-attendance-1'],
        'item-culvert-widening': ['rec-l2-resolution', 'rec-l2-atr'],
        'item-seed-shed': ['rec-l2-resolution', 'rec-l2-atr'],
      },
    });

    renderPage('/learn/meeting-minutes-reconstruction/gram-sabha-quorum-adjournment');
    expect(host.textContent).toContain('Resume saved practice?');
    clickButton('Resume Saved Run');
    expect(host.textContent).toContain('Targeted Clarification Branch');

    clickButton('Reset This Level');
    expect(host.textContent).toContain('Saved progress for this level was cleared.');

    clickButton('Delete Progress & Revoke Consent');
    expect(localStorage.getItem(MEETING_MINUTES_STORAGE_KEY)).toBeNull();
    expect(host.textContent).toContain('Local saving is OFF by default');
  });

  it('renders loading, empty, offline, error, and unavailable states', () => {
    renderPage('/learn/meeting-minutes-reconstruction', { statusOverride: 'loading' });
    expect(host.textContent).toContain('Loading meeting reconstruction game');
    act(() => root.unmount());
    host.remove();

    renderPage('/learn/meeting-minutes-reconstruction', { scenariosOverride: [] });
    expect(host.textContent).toContain('No meeting reconstruction levels available');
    act(() => root.unmount());
    host.remove();

    renderPage('/learn/meeting-minutes-reconstruction', { statusOverride: 'offline' });
    expect(host.textContent).toContain('You are currently offline.');
    expect(host.textContent).toContain('Monsoon Drain Desilting');
    act(() => root.unmount());
    host.remove();

    renderPage('/learn/meeting-minutes-reconstruction', { statusOverride: 'error' });
    expect(host.textContent).toContain('MMR_SCHEMA_ERROR');
    act(() => root.unmount());
    host.remove();

    renderPage('/learn/meeting-minutes-reconstruction/does-not-exist');
    expect(host.textContent).toContain('Scenario unavailable');
  });

  it('meets accessibility landmarks, CSS reduced-motion/focus rules, and LearnRoutes auto-discovery', async () => {
    renderPage();
    expect(host.querySelector('nav[aria-label="Meeting reconstruction levels"]')).toBeTruthy();
    expect(host.querySelector('nav[aria-label="Reconstruction steps"]')).toBeTruthy();
    expect(host.querySelector('label[for="mmr-learner-note"]')).toBeTruthy();
    expect(host.querySelector('[aria-live="polite"]')).toBeTruthy();

    const cssText = readFileSync(resolve('src/pages/MeetingMinutesReconstructionPage.css'), 'utf8');
    expect(cssText).toContain(':focus-visible');
    expect(cssText).toContain('prefers-reduced-motion: reduce');
    expect(cssText).toContain('@media (max-width: 720px)');

    act(() => root.unmount());
    host.remove();

    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/learn/meeting-minutes-reconstruction']}>
          <NetworkProvider>
            <LanguageProvider>
              <Routes>
                <Route path="/learn/*" element={<LearnRoutes />} />
              </Routes>
            </LanguageProvider>
          </NetworkProvider>
        </MemoryRouter>
      );
    });
    expect(host.textContent).toContain('Public Meeting Minutes Reconstruction Game');
  });
});
