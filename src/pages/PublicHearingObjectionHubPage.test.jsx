// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import PublicHearingObjectionHubPage from './PublicHearingObjectionHubPage';
import { PublicHearingObjectionStore } from '../services/publicHearingObjectionService';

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

function renderHub(props = {}) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  const store = props.store || new PublicHearingObjectionStore();
  const storage = props.storage || createMemoryStorage();
  act(() => {
    root.render(<PublicHearingObjectionHubPage store={store} storage={storage} {...props} />);
  });
  return { store, storage };
}

afterEach(() => {
  if (root) act(() => root.unmount());
  if (host) host.remove();
  root = null;
  host = null;
});

describe('PublicHearingObjectionHubPage (#3811)', () => {
  it('renders accessible headings, guardrails, stale/conflicting/incomplete indicators, and official source URLs', () => {
    renderHub();

    expect(host.querySelectorAll('h1').length).toBe(1);
    expect(host.textContent).toContain('Public Hearing Notice & Citizen Objection Readiness Hub');
    expect(host.textContent).toContain('Authoritative Source Guardrail:');
    expect(host.textContent).toContain('BMC/TP/2026/PH-114');
    expect(host.textContent).toContain('STALE');
    expect(host.textContent).toContain('CONFLICTING');
    expect(host.textContent).toContain('INCOMPLETE');
    expect(host.textContent).toContain('UNAVAILABLE');
  });

  it('supports multilingual switching, plain-language mode, and low-bandwidth mode', () => {
    renderHub();

    const langSelect = host.querySelector('select[aria-label="Select hub language"]');
    act(() => {
      langSelect.value = 'hi';
      langSelect.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(host.querySelector('main').getAttribute('lang')).toBe('hi');
    expect(host.textContent).toContain('जन सुनवाई सूचना एवं नागरिक आपत्ति तैयारी केंद्र');

    const lowBwBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('कम-बैंडविड्थ मोड')
    );
    expect(lowBwBtn).toBeDefined();
    act(() => lowBwBtn.click());
    expect(host.querySelector('main').className).toContain('phoh-page--low-bandwidth');
    expect(lowBwBtn.getAttribute('aria-pressed')).toBe('true');
  });

  it('supports keyboard navigation across tablist and shows offline banner when offline', () => {
    renderHub({ initialOnline: false });

    expect(host.textContent).toContain('Offline Snapshot Active');
    const firstTab = host.querySelector('#phoh-tab-catalogue');
    expect(firstTab.getAttribute('aria-selected')).toBe('true');

    act(() => {
      firstTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    const secondTab = host.querySelector('#phoh-tab-guidance');
    expect(secondTab.getAttribute('aria-selected')).toBe('true');
    expect(host.textContent).toContain('Plain-Language Participation Steps');
    expect(host.textContent).toContain('Role-Specific Readiness Checklists');
  });

  it('filters cleanly across jurisdiction changes and shows empty state for unpopulated state', () => {
    renderHub();

    const stateSelect = host.querySelector('#phoh-filter-state');
    const includeNationalCheckbox = host.querySelectorAll('input[type="checkbox"]')[1];

    act(() => {
      if (includeNationalCheckbox.checked) includeNationalCheckbox.click();
      stateSelect.value = 'Sikkim';
      stateSelect.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(host.textContent).toContain('No official notices match the selected jurisdiction and filters');
  });

  it('surfaces PII rejection error alert when drafting an objection containing sensitive identifiers', () => {
    renderHub();
    const drafterTab = host.querySelector('#phoh-tab-drafter');
    act(() => drafterTab.click());

    const clauseInput = host.querySelector('#phoh-draft-clause');
    const groundsInput = host.querySelector('#phoh-draft-grounds');
    const remedyInput = host.querySelector('#phoh-draft-remedy');
    const form = clauseInput.closest('form');

    act(() => {
      const setVal = (el, val) => {
        const setter = Object.getOwnPropertyDescriptor(
          el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype,
          'value'
        ).set;
        setter.call(el, val);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      };
      setVal(clauseInput, 'Clause 4');
      setVal(groundsInput, 'Contact me at citizen@example.org or 9876543210');
      setVal(remedyInput, 'Retain green buffer');
    });

    act(() => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });

    const alert = host.querySelector('[role="alert"]');
    expect(alert).not.toBeNull();
    expect(alert.textContent).toContain('Privacy guard rejected sensitive data');
  });

  it('supports private milestones, downloadable chronology, private-by-default observations, and human review queue', () => {
    renderHub();

    // Chronology tab
    act(() => host.querySelector('#phoh-tab-chronology').click());
    expect(host.textContent).toContain('Downloadable Case Chronology');
    expect(host.textContent).toContain('Download Chronology (JSON)');
    expect(host.textContent).toContain('Download Chronology (Markdown)');

    // Observations tab
    act(() => host.querySelector('#phoh-tab-observations').click());
    expect(host.textContent).toContain('Community Observation (Non-Official)');
    expect(host.textContent).toContain('Explicitly Share for Moderation');

    // Review queue & Audit History tab
    act(() => host.querySelector('#phoh-tab-review').click());
    expect(host.textContent).toContain('Human Review Queue');
    expect(host.textContent).toContain('Audit History');
    expect(host.textContent).toContain('STORE_INITIALIZED');
  });
});
