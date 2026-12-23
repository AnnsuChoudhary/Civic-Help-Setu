// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../context/LanguageContext';
import { NetworkProvider } from '../context/NetworkContext';
import LegalGuardianshipPlannerPage from './LegalGuardianshipPlannerPage';
import { GUARDIANSHIP_PREP_STORAGE_KEY } from '../services/legalGuardianshipStorage';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const FRESH_NOW = new Date('2026-12-23T12:00:00Z');

let host;
let root;

function mountPage(props = {}, initialEntry = '/legal-guardianship-planner') {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  act(() => {
    root.render(
      <MemoryRouter initialEntries={[initialEntry]}>
        <NetworkProvider>
          <LanguageProvider>
            <LegalGuardianshipPlannerPage referenceDate={FRESH_NOW} {...props} />
          </LanguageProvider>
        </NetworkProvider>
      </MemoryRouter>
    );
  });
}

function setControlValue(el, value) {
  const proto =
    el.tagName === 'TEXTAREA'
      ? HTMLTextAreaElement.prototype
      : el.tagName === 'SELECT'
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  setter.call(el, value);
  el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
}

describe('LegalGuardianshipPlannerPage integration & accessibility (#3708)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    if (root) {
      act(() => {
        root.unmount();
      });
    }
    if (host) {
      host.remove();
    }
    vi.restoreAllMocks();
  });

  it('registers /legal-guardianship-planner routes in App.jsx and renders accessible landmarks & skip links', () => {
    const appSource = readFileSync(resolve(globalThis.process.cwd(), 'src/App.jsx'), 'utf8');
    expect(appSource).toContain('/legal-guardianship-planner');
    expect(appSource).toContain('/services/legal-guardianship-planner');

    mountPage();
    expect(host.textContent).toContain(
      'National Trust Legal Guardianship: Local Level Committee Application Planner'
    );
    expect(host.textContent).toContain('Procedural Guidance Only — Not Legal Advice');
    expect(host.querySelectorAll('.lgp-skip-link').length).toBeGreaterThanOrEqual(6);
    expect(host.querySelectorAll('[role="tab"]').length).toBeGreaterThanOrEqual(8);
    expect(host.querySelector('[aria-live="polite"]')).not.toBeNull();

    // Verify all external links are HTTPS official links (no javascript: URLs)
    const externalLinks = Array.from(host.querySelectorAll('a[target="_blank"]'));
    expect(externalLinks.length).toBeGreaterThan(0);
    for (const anchor of externalLinks) {
      expect(anchor.getAttribute('href')).toMatch(/^https:\/\//);
    }
  });

  it('validates planner form and generates tailored step-by-step LLC plans and RPwD guidance', () => {
    mountPage();
    const buildBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Build Step-by-Step LLC Plan')
    );

    act(() => {
      buildBtn.click();
    });
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('Please select:');

    const conditionSelect = host.querySelector('select[aria-label="Disability Category"]');
    const ageSelect = host.querySelector('select[aria-label="Age Stage"]');
    const roleSelect = host.querySelector('select[aria-label="Applicant or Action Role"]');
    const femaleWardSelect = host.querySelector('select[aria-label="Female Ward Co-Guardian Check"]');

    act(() => {
      setControlValue(conditionSelect, 'autism');
      setControlValue(ageSelect, 'adult_18_plus');
      setControlValue(roleSelect, 'parent_joint_or_single');
      setControlValue(femaleWardSelect, 'yes');
    });
    act(() => {
      buildBtn.click();
    });
    expect(host.textContent).toContain('Prepared 6-Step National Trust LLC Application Plan');
    expect(host.textContent).toContain('Spouse co-guardian');

    act(() => {
      setControlValue(conditionSelect, 'other_rpwd');
    });
    act(() => {
      buildBtn.click();
    });
    expect(host.textContent).toContain('Outside National Trust Act Section 14');
    expect(host.textContent).toContain('RPwD Act, 2016 Section 14');
  });

  it('supports rule category tabs, jurisdiction filtering, empty state, and Reset all filters', () => {
    mountPage();

    const reviewTab = Array.from(host.querySelectorAll('[role="tab"]')).find((el) =>
      el.textContent.includes('Returns (Forms C/D)')
    );
    act(() => {
      reviewTab.click();
    });
    expect(reviewTab.getAttribute('aria-selected')).toBe('true');
    expect(host.textContent).toContain('Form C (Rule 27(1))');

    const searchInput = host.querySelector('input[aria-label="Search rules or State/UT"]');
    act(() => {
      setControlValue(searchInput, 'zzznonexistentquery');
    });
    expect(host.textContent).toContain('No matching statutory rules found');
    expect(host.textContent).toContain('No matching Local Level Committee jurisdiction entries found');

    const resetBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Reset all filters')
    );
    act(() => {
      resetBtn.click();
    });
    expect(host.textContent).toContain('IN-CENTRAL');
  });

  it('handles loading, offline, and service-unavailable states with recovery', async () => {
    const failingLoader = vi.fn().mockRejectedValue(new Error('Service down'));
    mountPage({ loadDirectorySnapshot: failingLoader, offlineOverride: true, loadingOverride: true });

    expect(host.textContent).toContain('Offline mode active');
    expect(host.textContent).toContain('Loading Local Level Committee rules');

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(host.textContent).toContain('Live LLC directory sync unavailable');
    expect(host.textContent).toContain('Retry sync');
  });

  it('enforces consent-gated local storage, PII blocking, share-link isolation, export, and delete', async () => {
    mountPage();

    const searchInput = host.querySelector('input[aria-label="Search rules or State/UT"]');
    act(() => {
      setControlValue(searchInput, '9876543210');
    });
    expect(host.textContent).toContain('Search blocked');

    const textarea = host.querySelector('textarea[aria-label="Private Preparation Note"]');
    const saveBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Save local note')
    );

    // Without consent, saving must fail clearly
    act(() => {
      setControlValue(textarea, 'Ask Tehsildar about Form A Part B');
    });
    act(() => {
      saveBtn.click();
    });
    expect(host.textContent).toContain('Enable browser-local storage consent');

    // Grant consent, block PII, then save valid note
    const consentCheckbox = host.querySelector('#lgp-storage-consent');
    act(() => {
      consentCheckbox.click();
    });

    act(() => {
      setControlValue(textarea, 'Ward Aadhaar 1234 5678 9012');
    });
    act(() => {
      saveBtn.click();
    });
    expect(host.textContent).toContain('Blocked for privacy');

    act(() => {
      setControlValue(textarea, 'Confirm District LLC Form A Part B attestation steps');
    });
    act(() => {
      saveBtn.click();
    });
    expect(host.textContent).toContain('Private preparation note saved locally');

    // Share link must never leak note
    const shareBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Copy safe filter link')
    );
    await act(async () => {
      shareBtn.click();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(host.textContent).toContain('Private notes and personal planner selections were excluded');
    expect(host.textContent).not.toContain('Confirm District LLC Form A Part B attestation steps?note=');

    // Export JSON preview & delete all
    const exportBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Export JSON')
    );
    act(() => {
      exportBtn.click();
    });
    expect(host.querySelector('pre.lgp-export-preview')?.textContent).toContain(
      'Confirm District LLC Form A Part B attestation steps'
    );

    const deleteBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Delete all local notes')
    );
    act(() => {
      deleteBtn.click();
    });
    expect(localStorage.getItem(GUARDIANSHIP_PREP_STORAGE_KEY)).toBeNull();
  });

  it('supports Hindi UI/rule translations and falls back cleanly for Tamil', () => {
    localStorage.setItem('civicbridge_lang', 'hi');
    mountPage();
    expect(host.textContent).toContain(
      'नेशनल ट्रस्ट कानूनी अभिभावकता: स्थानीय स्तर समिति आवेदन योजनाकार'
    );
    expect(host.textContent).toContain('Only interface labels are translated.');

    act(() => {
      root.unmount();
    });
    host.remove();

    localStorage.setItem('civicbridge_lang', 'ta');
    mountPage();
    expect(host.textContent).toContain(
      'National Trust Legal Guardianship: Local Level Committee Application Planner'
    );
    expect(host.textContent).toContain('No reviewed TA translation is available yet');
  });
});
