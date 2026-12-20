// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import LandMutationCasePlannerPage from './LandMutationCasePlannerPage';
import { LandMutationCaseStore } from '../services/landMutationCaseService';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root;
let host;

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function renderPlanner(props = {}) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  const store = props.store || new LandMutationCaseStore();
  const storage = props.storage || createMemoryStorage();
  act(() => {
    root.render(<LandMutationCasePlannerPage store={store} storage={storage} {...props} />);
  });
  return { store, storage };
}

function setInputValue(el, value) {
  const proto =
    el.tagName === 'TEXTAREA'
      ? HTMLTextAreaElement.prototype
      : el.tagName === 'SELECT'
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
  descriptor.set.call(el, value);
  el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
}

afterEach(() => {
  if (root) act(() => root.unmount());
  if (host) host.remove();
  root = null;
  host = null;
});

describe('LandMutationCasePlannerPage integration (#3808)', () => {
  it('renders clear informational-vs-legal-advice distinction, privacy banner, and classifies mutation vs map correction vs title dispute', () => {
    renderPlanner();

    expect(host.querySelectorAll('h1').length).toBe(1);
    expect(host.textContent).toContain('Informational Guidance Only:');
    expect(host.textContent).toContain('does NOT submit applications');
    expect(host.textContent).toContain('does NOT provide legal advice');
    expect(host.textContent).toContain('Privacy Guardrail:');

    const resultBox = host.querySelector('[data-testid="classification-result"]');
    expect(resultBox.textContent).toContain('Uncontested Land Mutation');

    // Toggle boundary mismatch -> Map Correction
    const checkboxes = host.querySelectorAll('.lmcp-triage-item input[type="checkbox"]');
    act(() => {
      checkboxes[1].click();
    });
    expect(resultBox.textContent).toContain('Revenue Map / Area / Boundary Correction');

    // Toggle ownership/deed dispute -> Title Dispute (Civil Court)
    act(() => {
      checkboxes[0].click();
    });
    expect(resultBox.textContent).toContain('Substantive Title / Ownership Dispute');
  });

  it('shows state variations, missing data warnings, stale links, changed rules, and conflicting rules without inferring metrics', () => {
    renderPlanner({ initialState: 'Uttar Pradesh', initialDistrict: 'Varanasi' });

    const rulesTab = host.querySelector('#lmcp-tab-rules');
    act(() => {
      rulesTab.click();
    });

    expect(host.querySelector('[data-testid="central-rules-list"]').textContent).toContain('CENTRAL');
    expect(host.querySelector('[data-testid="state-rules-list"]').textContent).toContain('UP Revenue Code 2006');
    expect(host.querySelector('[data-testid="local-rules-list"]').textContent).toContain('STALE_LINK');
    expect(host.querySelector('[data-testid="local-rules-list"]').textContent).toContain('UNAVAILABLE');

    // Switch to Nagpur, Maharashtra -> conflicting rules flagged, timelines hidden
    const stateSelect = host.querySelector('select[aria-label="State or Union Territory"]');
    const districtInput = host.querySelector('input[aria-label="District"]');
    act(() => {
      setInputValue(stateSelect, 'Maharashtra');
      setInputValue(districtInput, 'Nagpur');
    });
    expect(host.querySelector('[data-testid="local-rules-list"]').textContent).toContain('CONFLICTING');
    expect(host.querySelector('[data-testid="human-verification-banner"]')).not.toBeNull();

    // Switch to Tamil Nadu -> changed/superseded notice visible
    act(() => {
      setInputValue(stateSelect, 'Tamil Nadu');
      setInputValue(districtInput, '');
    });
    expect(host.textContent).toContain('Changed / Superseded Rule Notice:');

    // Switch to Assam (no verified state fixture) -> MISSING_STATE_RULE & UNKNOWN routing
    act(() => {
      setInputValue(stateSelect, 'Assam');
    });
    expect(host.textContent).toContain('MISSING_STATE_RULE');
    expect(host.querySelector('[data-testid="office-routing-card"]').textContent).toContain('HUMAN_VERIFICATION_REQUIRED');
  });

  it('supports multilingual switching, low-bandwidth mode, offline indicator, error state, and keyboard tab navigation', () => {
    renderPlanner({ initialOnline: false, initialError: 'Simulated transient error' });

    expect(host.textContent).toContain('Offline Mode');
    expect(host.textContent).toContain('Simulated transient error');

    const langSelect = host.querySelector('select[aria-label="Language"]');
    act(() => {
      setInputValue(langSelect, 'hi');
    });
    expect(host.querySelector('h1').textContent).toContain('भूमि दाखिल-खारिज');

    const lowBwToggle = host.querySelectorAll('.lmcp-toolbar input[type="checkbox"]')[1];
    act(() => {
      lowBwToggle.click();
    });
    expect(host.querySelector('.lmcp-page').classList.contains('lmcp-low-bandwidth')).toBe(true);

    // Keyboard tab navigation (ArrowRight from first tab -> second tab)
    const firstTab = host.querySelector('#lmcp-tab-triage');
    act(() => {
      firstTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(host.querySelector('#lmcp-tab-rules').getAttribute('aria-selected')).toBe('true');
  });

  it('tracks manual references/milestones, blocks OTP/Aadhaar, renders printable summary, and runs human review queue', () => {
    renderPlanner();

    // Switch to Tracker tab
    act(() => {
      host.querySelector('#lmcp-tab-tracker').click();
    });

    // Enable consent
    const consentBtn = host.querySelector('.lmcp-consent-box button');
    act(() => {
      consentBtn.click();
    });

    // Attempt to save OTP in private note -> rejected with alert
    const noteArea = host.querySelector('textarea[aria-label="Private case note"]');
    const noteForm = noteArea.closest('form');
    act(() => {
      setInputValue(noteArea, 'My OTP is 123456');
    });
    act(() => {
      noteForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(host.querySelector('.lmcp-alert--error').textContent).toContain('Sensitive data');

    // Save clean application ref
    const refInput = host.querySelector('input[placeholder*="RCCMS"]');
    const officeInput = host.querySelector('input[placeholder*="Tehsildar"]');
    const refForm = refInput.closest('form');
    act(() => {
      setInputValue(refInput, 'RCCMS-2026-991');
      setInputValue(officeInput, 'Tehsildar Sadar Lucknow');
    });
    act(() => {
      refForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });

    // Switch to Printable Summary tab -> verify ref appears
    act(() => {
      host.querySelector('#lmcp-tab-summary').click();
    });
    expect(host.querySelector('[data-testid="printable-case-summary"]').textContent).toContain('RCCMS-2026-991');

    // Switch to Glossary & Review Queue tab -> filter glossary & resolve pending item
    act(() => {
      host.querySelector('#lmcp-tab-glossary_review').click();
    });
    expect(host.textContent).toContain('Istihar / Public Proclamation Notice');

    const rationaleInput = host.querySelector('input[placeholder*="Confirmed updated official portal URL"]');
    act(() => {
      setInputValue(rationaleInput, 'Confirmed updated NIC portal URL and date.');
    });
    const acceptBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Accept & Mark Verified')
    );
    act(() => {
      acceptBtn.click();
    });
    expect(host.querySelector('[data-testid="review-queue-list"]').textContent).toContain('RESOLVED_ACCEPTED');
  });
});
