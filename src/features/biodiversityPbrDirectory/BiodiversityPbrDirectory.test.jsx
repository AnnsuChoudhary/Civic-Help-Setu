// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import BiodiversityPbrDirectory from './BiodiversityPbrDirectory.jsx';
import { clearLocalDraft } from './storage.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root;
let container;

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

function findButton(nameRe) {
  return [...container.querySelectorAll('button')].find((btn) =>
    nameRe.test((btn.textContent || btn.getAttribute('aria-label') || '').trim()),
  );
}

async function mount(props = {}) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(
      <MemoryRouter>
        <BiodiversityPbrDirectory {...props} />
      </MemoryRouter>,
    );
  });
}

beforeEach(() => {
  clearLocalDraft('default');
});

afterEach(() => {
  if (root) act(() => root.unmount());
  if (container) container.remove();
  root = null;
  container = null;
  clearLocalDraft('default');
});

describe('BiodiversityPbrDirectory workspace', () => {
  it('renders a single h1, non-submission disclaimer, and visible source-date health summary', async () => {
    await mount();
    expect(container.querySelectorAll('h1')).toHaveLength(1);
    expect(container.textContent).toMatch(/does not submit PBR requests/i);
    expect(container.textContent).toMatch(/not connected/i);
    expect(container.textContent).toMatch(/stale \(>180d\)/i);
    expect(container.textContent).toMatch(/unavailable/i);
  });

  it('supports loading, error, retry recovery, and offline preview states', async () => {
    await mount({ initialLoadState: 'loading' });
    expect(container.querySelector('[role="status"]').getAttribute('aria-busy')).toBe('true');

    await act(async () => {
      root.render(
        <MemoryRouter>
          <BiodiversityPbrDirectory initialLoadState="ready" />
        </MemoryRouter>,
      );
    });

    await act(async () => {
      findButton(/preview offline mode/i).click();
    });
    expect(container.textContent).toMatch(/offline mode active/i);

    await act(async () => {
      findButton(/preview error state/i).click();
    });
    expect(container.querySelector('[role="alert"]')).toBeTruthy();

    await act(async () => {
      findButton(/retry loading directory/i).click();
    });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 80));
    });
    expect(container.querySelector('[role="tablist"]')).toBeTruthy();
  });

  it('filters records by state and search, renders empty state, and resets cleanly', async () => {
    await mount();
    const searchInput = container.querySelector('input[type="search"]');
    await act(async () => {
      setControlValue(searchInput, 'no-such-biodiversity-record-999');
    });
    expect(container.textContent).toMatch(/no matching bmc or pbr records/i);

    await act(async () => {
      findButton(/clear filters/i).click();
    });
    expect(container.textContent).toMatch(/Showing 8 of 8/i);
  });

  it('supports keyboard tab navigation across ARIA tabs and renders Hindi locale', async () => {
    await mount();
    const tabs = [...container.querySelectorAll('[role="tab"]')];
    expect(tabs.length).toBe(6);
    tabs[0].focus();

    await act(async () => {
      tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');

    await act(async () => {
      tabs[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    });
    expect(tabs[tabs.length - 1].getAttribute('aria-selected')).toBe('true');

    const langSelect = container.querySelector('select[aria-label="Language"]');
    await act(async () => {
      setControlValue(langSelect, 'hi');
    });
    expect(container.querySelector('h1').textContent).toContain('जिला जैव विविधता प्रबंधन समिति');
  });

  it('validates community-knowledge consent and redacts sensitive text in local request drafts', async () => {
    await mount({
      initialDraftState: {
        requestType: 'correct_pbr',
        state: 'Kerala',
        committeeRef: 'Sample Coastal Panchayat BMC',
        observedDate: '2026-12-27',
        requestSummary: 'Missing wetland species note. Contact 9876543210 at 10.1234 N, 76.4321 E.',
        involvesCommunityKnowledge: true,
        communityConsentConfirmed: false,
      },
    });

    const processTab = container.querySelector('#bpd-tab-process');
    await act(async () => {
      processTab.click();
    });

    await act(async () => {
      findButton(/validate & save redacted local draft/i).click();
    });
    expect(container.textContent).toMatch(/Prior Informed Consent \(PIC\)/i);

    const consentBoxes = [...container.querySelectorAll('input[type="checkbox"]')];
    await act(async () => {
      consentBoxes[1].click();
    });

    await act(async () => {
      findButton(/validate & save redacted local draft/i).click();
    });
    expect(container.textContent).toMatch(/\[REDACTED_PHONE\]/);
    expect(container.textContent).toMatch(/\[REDACTED_HABITAT_COORDS\]/);
    expect(container.textContent).toMatch(/NOT SUBMITTED TO ANY GOVERNMENT AUTHORITY/i);
    expect(container.textContent).not.toContain('9876543210');
  });
});
