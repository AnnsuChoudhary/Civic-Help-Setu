// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import { NetworkProvider } from '../context/NetworkContext';
import NoiseEvidenceLabPage from './NoiseEvidenceLabPage.jsx';
import { NOISE_EVIDENCE_LAB_SCENARIOS } from '../data/noiseEvidenceLabScenarios/index.js';
import { NOISE_EVIDENCE_LAB_STORAGE_KEY } from '../services/noiseEvidenceLabStorage.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root;
let host;

function renderPage(initialEntry = '/learn/neighbourhood-noise-evidence-lab', props = {}) {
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
                path="/learn/neighbourhood-noise-evidence-lab"
                element={<NoiseEvidenceLabPage {...props} />}
              />
              <Route
                path="/learn/neighbourhood-noise-evidence-lab/:scenarioId"
                element={<NoiseEvidenceLabPage {...props} />}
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

describe('NoiseEvidenceLabPage integration & accessibility', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    if (root) act(() => root.unmount());
    if (host) host.remove();
    root = null;
    host = null;
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('completes the full 5-step timeline journey with hints, keyboard reordering, PII guard, and reasoning debrief', () => {
    renderPage();

    // Accessibility, synthetic, non-determination & stale/unverified source notices
    expect(host.querySelectorAll('h1').length).toBe(1);
    expect(host.querySelector('[role="progressbar"]')).toBeTruthy();
    expect(host.textContent).toContain('never determine legal admissibility');
    expect(host.textContent).toContain('Synthetic & Non-Confrontational');
    expect(host.textContent).toContain('Stale or Unverified Reference Flagged');

    // Step 1: Reveal hint and classify all entries accurately
    clickButtonByText('Hint (0/');
    expect(host.textContent).toContain('Practice Hint:');

    const level1 = NOISE_EVIDENCE_LAB_SCENARIOS[0];
    level1.logEntries.forEach((entry) => {
      const radio = host.querySelector(
        `input[name="nne-log-${entry.id}"][value="${entry.expectedClassification}"]`
      );
      expect(radio).toBeTruthy();
      act(() => {
        radio.click();
      });
    });
    clickButtonByText('Check Time-Log Screening');
    expect(host.textContent).toContain('4 of 4 classified accurately');
    clickButtonByText('Continue to Step 2: Rule Lookup');

    // Step 2: Focus moved to stage heading + Rule Lookup
    expect(host.querySelector('#nne-stage-heading').textContent).toContain('Applicable Noise Rules');
    expect(document.activeElement).toBe(host.querySelector('#nne-stage-heading'));

    const zoneSelect = host.querySelector('#nne-zone-select');
    const windowSelect = host.querySelector('#nne-window-select');
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
      setter.call(zoneSelect, 'RESIDENTIAL_AREA');
      zoneSelect.dispatchEvent(new Event('change', { bubbles: true }));
      setter.call(windowSelect, 'NIGHT');
      windowSelect.dispatchEvent(new Event('change', { bubbles: true }));
    });
    const curfewYes = Array.from(host.querySelectorAll('input[name="nne-curfew-applies"]'))[0];
    act(() => {
      curfewYes.click();
    });

    level1.ruleLookup.questions.forEach((q) => {
      const correctOpt = q.options.find((o) => o.isCorrect);
      const radio = host.querySelector(`input[name="nne-rq-${q.id}"][value="${correctOpt.id}"]`);
      act(() => {
        radio.click();
      });
    });
    clickButtonByText('Check Rule Lookup');
    expect(host.textContent).toContain('Zone Matched');
    clickButtonByText('Continue to Step 3: Branching Decision');

    // Step 3: Ready-for-safe-escalation branch
    expect(host.querySelector('#nne-stage-heading').textContent).toContain('Branch B:');
    const optRadio = host.querySelector('input[type="radio"][value="opt-l1-formal-timeline"]');
    expect(optRadio).toBeTruthy();
    act(() => {
      optRadio.click();
    });
    expect(host.textContent).toContain('Lawful & Non-Confrontational');
    clickButtonByText('Continue to Step 4: Build Timeline');

    // Step 4: Keyboard reordering, timeline inclusion, and PII blocking
    expect(host.querySelector('#nne-stage-heading').textContent).toContain(
      'Filter & Sequence the Responsible Complaint Timeline'
    );

    const moveDownFirst = host.querySelector('button[aria-label^="Move down "]');
    act(() => {
      moveDownFirst.click();
    });
    const moveUpSecond = host.querySelectorAll('button[aria-label^="Move up "]')[1];
    act(() => {
      moveUpSecond.click();
    });

    ['l1-tl-1', 'l1-tl-3', 'l1-tl-4'].forEach((id) => {
      const cb = host.querySelector(`#nne-include-${id}`);
      act(() => {
        cb.click();
      });
    });

    const noteArea = host.querySelector('#nne-practice-note');
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      setter.call(noteArea, 'Aadhaar 1122 3344 5566');
      noteArea.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(host.textContent).toContain('Sensitive data blocked');
    const submitBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Complete Timeline & View Reasoning')
    );
    expect(submitBtn.disabled).toBe(true);

    act(() => {
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      setter.call(noteArea, 'Observed cleanly from indoor apartment window.');
      noteArea.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(submitBtn.disabled).toBe(false);
    act(() => {
      submitBtn.click();
    });

    // Step 5: Debrief reasoning & non-competitive learning band
    expect(host.querySelector('#nne-stage-heading').textContent).toContain('Strong Responsible Practice');
    expect(host.textContent).toContain('Decision-by-Decision Reasoning & Evidence');
    expect(host.textContent).toContain('EV-L1-01');
  });

  it('routes to privacy-repair branch when a covert recording risk is missed in Step 1', () => {
    renderPage();
    const level1 = NOISE_EVIDENCE_LAB_SCENARIOS[0];
    level1.logEntries.forEach((entry) => {
      const val =
        entry.id === 'l1-log-covert-fence' ? 'lawful_safe_log' : entry.expectedClassification;
      const radio = host.querySelector(`input[name="nne-log-${entry.id}"][value="${val}"]`);
      act(() => {
        radio.click();
      });
    });
    clickButtonByText('Continue to Step 2: Rule Lookup');

    const zoneSelect = host.querySelector('#nne-zone-select');
    const windowSelect = host.querySelector('#nne-window-select');
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
      setter.call(zoneSelect, 'RESIDENTIAL_AREA');
      zoneSelect.dispatchEvent(new Event('change', { bubbles: true }));
      setter.call(windowSelect, 'NIGHT');
      windowSelect.dispatchEvent(new Event('change', { bubbles: true }));
    });
    act(() => {
      host.querySelectorAll('input[name="nne-curfew-applies"]')[0].click();
    });
    level1.ruleLookup.questions.forEach((q) => {
      const correctOpt = q.options.find((o) => o.isCorrect);
      act(() => {
        host.querySelector(`input[name="nne-rq-${q.id}"][value="${correctOpt.id}"]`).click();
      });
    });
    clickButtonByText('Continue to Step 3: Branching Decision');
    expect(host.querySelector('#nne-stage-heading').textContent).toContain(
      'Branch A: Repair Privacy & Safety Before Proceeding'
    );
  });

  it('enforces consent-gated persistence, resume, restart, and delete/revoke controls', () => {
    renderPage();
    expect(localStorage.getItem(NOISE_EVIDENCE_LAB_STORAGE_KEY)).toBeNull();

    const firstRadio = host.querySelector('input[name="nne-log-l1-log-window"][value="lawful_safe_log"]');
    act(() => {
      firstRadio.click();
    });
    expect(localStorage.getItem(NOISE_EVIDENCE_LAB_STORAGE_KEY)).toBeNull();

    clickButtonByText('Allow saving progress on this device');
    expect(localStorage.getItem(NOISE_EVIDENCE_LAB_STORAGE_KEY)).toBeTruthy();

    // Unmount and remount to verify resume prompt
    act(() => root.unmount());
    host.remove();
    renderPage();
    expect(host.textContent).toContain('Resume Saved Run');
    clickButtonByText('Resume Saved Run');
    expect(
      host.querySelector('input[name="nne-log-l1-log-window"][value="lawful_safe_log"]').checked
    ).toBe(true);

    // Delete & revoke
    clickButtonByText('Delete saved progress & revoke consent');
    expect(localStorage.getItem(NOISE_EVIDENCE_LAB_STORAGE_KEY)).toBeNull();
  });

  it('supports plain language toggle, guided mode, level switching, reduced-motion, and offline/loading/empty/error/unavailable states', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        matches: true,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }))
    );

    renderPage('/learn/neighbourhood-noise-evidence-lab', { isOnlineOverride: false });
    expect(host.querySelector('.nne-reduced-motion')).toBeTruthy();
    expect(host.textContent).toContain('Offline mode active');

    clickButtonByText('Plain Language: OFF');
    expect(host.textContent).toContain('Build a Safe, Respectful Noise Complaint Timeline');

    clickButtonByText('Untimed Practice Mode');
    expect(host.textContent).toContain('Guided Hints: ON');

    clickButtonByText('Document Noise Near a Clinic & School');
    expect(host.textContent).toContain('Vidya Vihar');

    act(() => root.unmount());
    host.remove();
    renderPage('/learn/neighbourhood-noise-evidence-lab', { statusOverride: 'loading' });
    expect(host.textContent).toContain('Loading Neighbourhood Noise Evidence Lab');

    act(() => root.unmount());
    host.remove();
    renderPage('/learn/neighbourhood-noise-evidence-lab', { statusOverride: 'empty' });
    expect(host.textContent).toContain('No Noise Evidence Scenarios Available');

    act(() => root.unmount());
    host.remove();
    renderPage('/learn/neighbourhood-noise-evidence-lab', { statusOverride: 'error' });
    expect(host.textContent).toContain('Unable to Load Noise Evidence Lab');

    act(() => root.unmount());
    host.remove();
    renderPage('/learn/neighbourhood-noise-evidence-lab/unknown-scenario');
    expect(host.textContent).toContain('Noise Evidence Scenario Unavailable');
  });
});
