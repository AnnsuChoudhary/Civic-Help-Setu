// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import { NetworkProvider } from '../context/NetworkContext';
import ServiceReliabilityQuestPage from './ServiceReliabilityQuestPage.jsx';
import {
  SERVICE_RELIABILITY_STORAGE_KEY,
  grantStorageConsent,
  saveLevelProgress,
} from '../services/serviceReliabilityStorage.js';
import { createInitialRunState } from '../services/serviceReliabilityQuestService.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root;
let host;

function renderPage(initialEntry = '/learn/service-reliability-quest', props = {}) {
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
                path="/learn/service-reliability-quest"
                element={<ServiceReliabilityQuestPage referenceDate="2026-12-18" {...props} />}
              />
              <Route
                path="/learn/service-reliability-quest/:scenarioId"
                element={<ServiceReliabilityQuestPage referenceDate="2026-12-18" {...props} />}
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

describe('ServiceReliabilityQuestPage integration & accessibility', () => {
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

  it('completes the full 5-stage Level 1 journey with hints, reasoning, PII warning, and debrief', () => {
    renderPage();

    // Accessibility landmarks, single h1, disclaimers, and flagged provenance
    expect(host.querySelectorAll('h1').length).toBe(1);
    expect(host.textContent).toContain('Synthetic Data Only');
    expect(host.textContent).toContain('Untimed practice mode');
    expect(host.textContent).toContain('never measure or infer eligibility');
    expect(host.textContent).toContain('Stale or unverified material flagged');
    expect(localStorage.getItem(SERVICE_RELIABILITY_STORAGE_KEY)).toBeNull();

    // Stage 1: Hint, inspect all clues, test sensitive note warning
    clickButton('Show Hint');
    expect(host.textContent).toContain('Practice hint');

    clickButton('Mark all inspected');
    expect(host.textContent).toContain('6 of 6');

    setTextareaValue('#srq-learner-note', 'My Aadhaar is 1234 5678 9012');
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('Sensitive pattern blocked');
    setTextareaValue('#srq-learner-note', 'Check L1-C1 vs L1-C3');
    expect(host.querySelector('[role="alert"]')).toBeNull();

    clickButton('Continue to Diagnose Cause');
    expect(document.activeElement?.id).toBe('srq-stage-heading');

    // Stage 2: Diagnosis + evidence citation
    selectInputById('srq-cat-browser');
    selectInputById('srq-cite-L1-C1');
    selectInputById('srq-cite-L1-C2');
    clickButton('Check Diagnosis & Evidence');
    expect(host.textContent).toContain('Root cause matches the evidence');
    expect(host.textContent).toContain('60 / 60 learning pts');

    clickButton('Continue to Safe Next Step');

    // Stage 3: Branching safe action (correct path)
    expect(host.textContent).toContain('Direct Safe-Action Path');
    selectInputById('srq-branch-L1-opt-safe-clear');
    clickButton('Check Safe Next Step');
    expect(host.textContent).toContain('Safe, targeted browser reset');

    clickButton('Continue to Retry & Support');

    // Stage 4: Retry, support path, safety checklist, summary
    selectInputById('srq-retry-L1-retry-site-only');
    selectInputById('srq-support-L1-sup-official-faq');
    selectInputById('srq-chk-L1-chk-no-pwd');
    selectInputById('srq-chk-L1-chk-browser-ver');
    selectInputById('srq-chk-L1-chk-save-draft');
    clickButton('Check Retry & Support Readiness');
    expect(host.textContent).toContain('15 / 15 learning pts');
    expect(host.textContent).toContain('DEMO-AMB-2026-014');

    clickButton('View Learning Debrief');

    // Stage 5: Untimed debrief + transparent decision log
    expect(host.textContent).toContain('100 / 100 learning points');
    expect(host.textContent).toContain('Transparent Decision Log');
    expect(host.textContent).toContain('What to Avoid');
    expect(host.textContent).toContain('Safe Retry Plan');
  });

  it('routes misdiagnosed learners into the deterministic recovery branch', () => {
    renderPage('/learn/service-reliability-quest/outage-portal-maintenance');
    expect(host.textContent).toContain('Error 503 Hours Before the Deadline');

    clickButton('Continue to Diagnose Cause');
    selectInputById('srq-cat-browser');
    selectInputById('srq-cite-L4-C3');
    clickButton('Check Diagnosis & Evidence');
    expect(host.textContent).toContain('compare the clues closely');

    clickButton('Continue to Safe Next Step');
    expect(host.textContent).toContain('Diagnostic Recovery Path');
    selectInputById('srq-branch-L4-opt-check-official-status');
    clickButton('Check Safe Next Step');
    expect(host.textContent).toContain('Verified calmly via official notice');
  });

  it('gates persistence on explicit consent, supports resume, reset, and delete/revoke controls', () => {
    grantStorageConsent();
    saveLevelProgress('foundation-browser-session', {
      ...createInitialRunState(),
      stageIndex: 1,
      inspectedClueIds: ['L1-C1'],
      selectedCategory: 'browser',
    });

    renderPage();
    expect(host.textContent).toContain('Resume saved practice?');
    clickButton('Resume Saved Run');
    expect(host.querySelector('#srq-stage-heading').textContent).toContain('2. Diagnose Cause');

    clickButton('Reset This Level');
    expect(host.querySelector('#srq-stage-heading').textContent).toContain('1. Inspect Clues');

    clickButton('Delete Progress & Revoke Consent');
    expect(localStorage.getItem(SERVICE_RELIABILITY_STORAGE_KEY)).toBeNull();
    expect(host.textContent).toContain('Local saving is OFF by default');
  });

  it('renders plain language mode toggle cleanly and switches scenario wording', () => {
    renderPage();
    expect(host.textContent).toContain('Session Stuck in a Login Loop');
    clickButton('Plain language: Off');
    expect(host.textContent).toContain('Plain language: On');
    expect(host.textContent).toContain('The site keeps sending you back to sign in');
  });

  it('renders loading, empty, offline, error, and unavailable states accessibly', () => {
    renderPage('/learn/service-reliability-quest', { statusOverride: 'loading' });
    expect(host.querySelector('[aria-busy="true"]')).toBeTruthy();
    act(() => root.unmount());
    host.remove();

    renderPage('/learn/service-reliability-quest', { scenariosOverride: [] });
    expect(host.textContent).toContain('No diagnostic scenarios available');
    act(() => root.unmount());
    host.remove();

    renderPage('/learn/service-reliability-quest', { statusOverride: 'offline' });
    expect(host.textContent).toContain('You are currently offline.');
    expect(host.textContent).toContain('remain playable offline');
    act(() => root.unmount());
    host.remove();

    renderPage('/learn/service-reliability-quest', { statusOverride: 'error' });
    expect(host.querySelector('[role="alert"]')).toBeTruthy();
    expect(host.textContent).toContain('Unable to load diagnostic quest');
    act(() => root.unmount());
    host.remove();

    renderPage('/learn/service-reliability-quest/does-not-exist');
    expect(host.textContent).toContain('Scenario unavailable');
  });

  it('defines reduced-motion, visible focus, mobile breakpoint, and scoped styles in CSS', () => {
    const cssPath = resolve(globalThis.process.cwd(), 'src/pages/ServiceReliabilityQuestPage.css');
    const css = readFileSync(cssPath, 'utf8');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain(':focus-visible');
    expect(css).toContain('@media (max-width: 720px)');
    expect(css).toContain('[data-theme="light"]');
  });
});
