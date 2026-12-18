// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import { NetworkProvider } from '../context/NetworkContext';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import { ToastProvider } from '../context/ToastContext';
import Navbar from '../components/Navbar.jsx';
import {
  CivicEvidenceRedactionIndex,
  CivicEvidenceRedactionScenario,
} from './CivicEvidenceRedactionPuzzlePage.jsx';
import { EVIDENCE_REDACTION_SCENARIOS } from '../data/evidenceRedactionScenarios';
import { findScenario, loadScenarios } from '../services/evidenceRedactionService';
import LearnRoutes from '../learn/LearnRoutes.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const scenarios = loadScenarios(EVIDENCE_REDACTION_SCENARIOS);
const wardScenario = findScenario('ward-drain-tender-inspection', scenarios);
const rationScenario = findScenario('pds-grievance-hearing-minutes', scenarios);

function makeMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

let root;
let host;

function renderWithProviders(node, initialEntries = ['/learn/civic-evidence-redaction-puzzle']) {
  return (
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <NetworkProvider>
          <LanguageProvider>{node}</LanguageProvider>
        </NetworkProvider>
      </AuthProvider>
    </MemoryRouter>
  );
}

function mount(node, initialEntries = ['/learn/civic-evidence-redaction-puzzle']) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root.render(renderWithProviders(node, initialEntries)));
  return host;
}

const click = (el) => act(() => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
const btnByText = (text) => [...host.querySelectorAll('button')].find((b) => b.textContent.includes(text));

beforeEach(() => {
  vi.stubGlobal('matchMedia', vi.fn(() => ({
    matches: false,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })));
});

afterEach(() => {
  if (root) act(() => root.unmount());
  if (host) host.remove();
  root = null;
  host = null;
  vi.unstubAllGlobals();
});

describe('Civic Evidence Redaction Puzzle — states & routing integration', () => {
  it('renders loading, empty, offline, error, and unavailable states', () => {
    const loadingHtml = renderToStaticMarkup(
      renderWithProviders(<CivicEvidenceRedactionIndex scenarios={scenarios} isLoading storage={null} />)
    );
    expect(loadingHtml).toContain('Loading synthetic redaction puzzle levels');

    const emptyHtml = renderToStaticMarkup(
      renderWithProviders(<CivicEvidenceRedactionIndex scenarios={[]} storage={null} />)
    );
    expect(emptyHtml).toContain('No redaction puzzle levels are currently available.');

    const offlineHtml = renderToStaticMarkup(
      renderWithProviders(
        <CivicEvidenceRedactionIndex scenarios={scenarios} isOnlineOverride={false} storage={null} />
      )
    );
    expect(offlineHtml).toContain('Offline Mode Active');

    const errorHtml = renderToStaticMarkup(
      renderWithProviders(
        <CivicEvidenceRedactionIndex scenarios={scenarios} error="Storage offline" storage={null} />
      )
    );
    expect(errorHtml).toContain('Unable to load redaction levels:');
    expect(errorHtml).toContain('Storage offline');

    const unavailableHtml = renderToStaticMarkup(
      renderWithProviders(<CivicEvidenceRedactionScenario scenario={null} storage={null} />)
    );
    expect(unavailableHtml).toContain('Puzzle Level Unavailable');
  });

  it('auto-registers under /learn in LearnRoutes without modifying App.jsx', async () => {
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    await act(async () => {
      root.render(
        renderWithProviders(
          <Routes>
            <Route path="/learn/*" element={<LearnRoutes />} />
          </Routes>,
          ['/learn']
        )
      );
    });
    expect(host.innerHTML).toContain('href="/learn/civic-evidence-redaction-puzzle"');
    expect(host.textContent).toContain('Civic Evidence Redaction Puzzle');
  });
});

describe('Civic Evidence Redaction Puzzle — end-to-end journey & accessibility', () => {
  it('completes redaction, PII scan, irreversible export check, branching, debrief, and consent persistence', () => {
    const storage = makeMemoryStorage();
    mount(<CivicEvidenceRedactionScenario scenario={wardScenario} storage={storage} />);

    // Single h1 heading
    expect(host.querySelectorAll('h1')).toHaveLength(1);

    // Enable consent to save progress
    const consentBox = host.querySelector('input[type="checkbox"]');
    click(consentBox);

    // Toggle plain language on & off
    const plainBtn = btnByText('Plain Language:');
    expect(plainBtn.getAttribute('aria-pressed')).toBe('false');
    click(plainBtn);
    expect(plainBtn.getAttribute('aria-pressed')).toBe('true');
    click(plainBtn);

    // Redact PII segments and mask quasi-identifier
    const fieldsets = [...host.querySelectorAll('fieldset.redaction-puzzle__segment-card')];
    expect(fieldsets.length).toBe(wardScenario.document.segments.length);
    fieldsets.forEach((fs) => {
      const legend = fs.querySelector('legend').textContent;
      const seg = wardScenario.document.segments.find((s) => s.label === legend);
      const targetBtnText =
        seg.expectedAction === 'redact'
          ? 'Redact'
          : seg.expectedAction === 'mask'
            ? 'Mask / Generalize'
            : 'Preserve';
      const actionBtn = [...fs.querySelectorAll('button')].find((b) => b.textContent === targetBtnText);
      click(actionBtn);
    });

    // Run PII scan and confirm clean pass
    click(btnByText('Run PII & Accountability Scan'));
    expect(host.textContent).toContain('Zero direct PII or quasi-identifier linkage risks detected');

    // Toggle preview output
    click(btnByText('Preview Redacted Output'));
    expect(host.textContent).toContain('[REDACTED: COMPLAINANT CONTACT]');
    click(btnByText('Back to Clause Editor'));

    // Select irreversible export & metadata scrub & human review approval
    const flattenRadio = host.querySelector('input[value="flatten_and_scrub"]');
    click(flattenRadio);
    const metaCheckboxes = [...host.querySelectorAll('input[type="checkbox"]')];
    const scrubCheckbox = metaCheckboxes[metaCheckboxes.length - 1];
    click(scrubCheckbox);
    const approveRadio = host.querySelector('input[value="approve_public_release"]');
    click(approveRadio);
    expect(host.textContent).toContain('5 / 5 Gate Checks Passed');

    // Reveal hint & complete branching stages
    click(btnByText('Show Hint'));
    expect(host.textContent).toContain('Learning Hints (No Score Penalty)');

    const stage1Radio = host.querySelector('input[value="opt-sever-pii-only"]');
    click(stage1Radio);
    click(btnByText('Continue to Next Stage'));

    const stage2Radio = host.querySelector('input[value="opt-flatten-strip-review"]');
    click(stage2Radio);
    click(btnByText('Complete & View Learning Debrief'));

    // Debrief rendered with disclaimer and citations
    expect(host.textContent).toContain('Learning Debrief');
    expect(host.textContent).toContain('Never infer legal eligibility, credibility, legal outcomes, or institutional risk');
    expect(host.textContent).toContain('Clause-by-Clause Evidence Review');

    // Unmount and remount to verify resume works from consent-saved storage
    act(() => root.unmount());
    mount(<CivicEvidenceRedactionScenario scenario={wardScenario} storage={storage} />);
    expect(host.textContent).toContain('Learning Debrief');

    // Restart resets back to active workbench
    click(btnByText('Restart Puzzle Level'));
    expect(host.textContent).toContain('Step 1 · Synthetic Record Redaction Workbench');
  });

  it('flags unverified sources without rendering outbound links and respects reduced motion + CSS tokens', () => {
    const html = renderToStaticMarkup(
      renderWithProviders(<CivicEvidenceRedactionScenario scenario={rationScenario} storage={null} />)
    );
    expect(html).toContain('Unverified Content (Flagged)');
    expect(html).toContain('https://nfsa.gov.in/');
    expect(html).toContain('Unverified Commentary');

    const css = readFileSync(
      resolve(process.cwd(), 'src/pages/CivicEvidenceRedactionPuzzlePage.css'),
      'utf8'
    );
    expect(css).toContain(':focus-visible');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('@media (max-width: 860px)');
  });

  it('applies reduced-motion class when prefers-reduced-motion matches and blocks PII in reviewer note UI', () => {
    vi.stubGlobal('matchMedia', vi.fn((query) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })));

    mount(<CivicEvidenceRedactionScenario scenario={wardScenario} storage={null} />);
    expect(host.querySelector('.redaction-puzzle--reduced-motion')).not.toBeNull();

    // Switch to Guided Review Mode
    const modeBtn = btnByText('Mode:');
    expect(modeBtn.getAttribute('aria-pressed')).toBe('true');
    click(modeBtn);
    expect(modeBtn.textContent).toContain('Mode: Guided Review');
    expect(modeBtn.getAttribute('aria-pressed')).toBe('false');

    // Attempt entering prohibited Aadhaar pattern in optional reviewer note -> blocked with alert
    const noteInput = host.querySelector('#reviewer-note-ward-drain-tender-inspection');
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(noteInput, 'Check Aadhaar 1234 5678 9012');
      noteInput.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('Blocked sensitive pattern');

    // Navbar active state on redaction puzzle route
    const navHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/learn/civic-evidence-redaction-puzzle']}>
        <AuthProvider>
          <ToastProvider>
            <ThemeProvider>
              <NetworkProvider>
                <LanguageProvider>
                  <Navbar initialOpen />
                </LanguageProvider>
              </NetworkProvider>
            </ThemeProvider>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>
    );
    expect(navHtml).toContain('href="/learn/civic-evidence-redaction-puzzle"');
    expect(navHtml).toContain('aria-current="page"');
  });
});
