// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import UniversityDegreeVerificationTracker from './UniversityDegreeVerificationTracker.jsx';
import { clearTrackerState } from './storage.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root;
let container;

function setInputValue(el, value) {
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
  return [...container.querySelectorAll('button')].find((b) =>
    nameRe.test((b.textContent || b.getAttribute('aria-label') || '').trim())
  );
}

async function mount(props = {}) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(<UniversityDegreeVerificationTracker storageKey="test-ui" {...props} />);
  });
}

beforeEach(() => {
  clearTrackerState('test-ui');
});

afterEach(() => {
  if (root) act(() => root.unmount());
  if (container) container.remove();
  root = null;
  container = null;
  clearTrackerState('test-ui');
  vi.restoreAllMocks();
});

describe('UniversityDegreeVerificationTracker UI & accessibility', () => {
  it('renders a single h1, skip link, non-submission disclaimer, and keyboard-accessible tabs', async () => {
    await mount();
    expect(container.querySelectorAll('h1')).toHaveLength(1);
    expect(container.querySelector('a.udvt-skip-link')).toBeTruthy();
    expect(container.textContent).toMatch(/does not submit university applications/i);
    expect(container.textContent).toMatch(/verify degree eligibility/i);

    const guideTab = container.querySelector('#udvt-tab-guide');
    expect(guideTab.getAttribute('aria-selected')).toBe('true');

    await act(async () => {
      guideTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(container.querySelector('#udvt-tab-checklist').getAttribute('aria-selected')).toBe('true');

    await act(async () => {
      container.querySelector('#udvt-tab-checklist').dispatchEvent(
        new KeyboardEvent('keydown', { key: 'End', bubbles: true })
      );
    });
    expect(container.querySelector('#udvt-tab-sources').getAttribute('aria-selected')).toBe('true');

    await act(async () => {
      container.querySelector('#udvt-tab-sources').dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Home', bubbles: true })
      );
    });
    expect(container.querySelector('#udvt-tab-guide').getAttribute('aria-selected')).toBe('true');
  });

  it('filters universities by state, freshness, and empty state with reset', async () => {
    await mount();
    await act(async () => {
      setInputValue(container.querySelector('#udvt-freshness'), 'needs_review');
    });
    expect(container.textContent).toContain('IGNOU');
    expect(container.textContent).toContain('VTU');
    expect(container.textContent).not.toContain('Savitribai Phule Pune University');

    await act(async () => {
      setInputValue(container.querySelector('#udvt-search'), 'zz-no-match-999');
    });
    expect(container.textContent).toMatch(/no matching universities found/i);

    await act(async () => {
      findButton(/reset filters/i).click();
    });
    expect(container.textContent).toContain('Showing 7 of 7 universities');
  });

  it('shows institution-specific checklist, progress updates, and stale/unavailable warnings', async () => {
    await mount({ initialTab: 'checklist', initialUniversityId: 'vtu_status_unavailable_demo' });
    expect(container.textContent).toMatch(/verify live circular first/i);
    expect(container.textContent).toMatch(/source unavailable/i);

    const firstCheckbox = container.querySelector('.udvt-checklist input[type="checkbox"]');
    await act(async () => {
      firstCheckbox.click();
    });
    expect(Number(container.querySelector('[role="progressbar"]').getAttribute('aria-valuenow'))).toBeGreaterThan(0);

    await act(async () => {
      setInputValue(container.querySelector('#udvt-select-uni'), 'ignou');
    });
    expect(container.textContent).toMatch(/does not use affiliated colleges/i);
    expect(container.textContent).toMatch(/last verified/i);
  });

  it('validates tracker form, redacts sensitive values, flags unofficial payments, and manages samples', async () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    await mount({ initialTab: 'tracker' });

    // Submit empty form to trigger validation
    await act(async () => {
      findButton(/save local entry/i).click();
    });
    expect(container.textContent).toMatch(/enter a short non-sensitive label/i);
    expect(container.textContent).toMatch(/enter a placeholder or official application reference/i);

    // Fill with sensitive data + unofficial payment signal
    await act(async () => {
      setInputValue(container.querySelector('#udvt-form-label'), 'Transcript envelope test');
      setInputValue(container.querySelector('#udvt-form-appref'), 'DEMO-APP-2026-88');
      setInputValue(
        container.querySelector('#udvt-form-notes'),
        'Agent asked for WhatsApp UPI transfer; OTP 778899 phone 9876543210'
      );
    });
    await act(async () => {
      findButton(/save local entry/i).click();
    });

    expect(container.textContent).toMatch(/privacy protection applied/i);
    expect(container.textContent).toMatch(/unofficial payment warning/i);
    expect(container.textContent).not.toContain('778899');
    expect(container.textContent).not.toContain('9876543210');

    // Load fictional samples and verify reference masking toggle
    await act(async () => {
      findButton(/load privacy-safe samples/i).click();
    });
    expect(container.textContent).toContain('Fictional sample');
    expect(container.textContent).not.toContain('DEMO-TR-2026-014');

    await act(async () => {
      findButton(/show references/i).click();
    });
    expect(container.textContent).toContain('DEMO-TR-2026-014');

    // Print works cleanly
    await act(async () => {
      findButton(/print summary/i).click();
    });
    expect(printSpy).toHaveBeenCalledTimes(1);

    // Clear all removes saved entries
    await act(async () => {
      findButton(/clear local data/i).click();
    });
    expect(container.textContent).toMatch(/no tracking entries yet/i);
  });

  it('supports unavailable/error state and retry recovery', async () => {
    await mount();
    await act(async () => {
      findButton(/preview unavailable state/i).click();
    });
    expect(container.querySelector('[role="alert"]')).toBeTruthy();
    expect(container.textContent).toMatch(/reference data temporarily unavailable/i);

    await act(async () => {
      findButton(/retry loading guide/i).click();
    });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 90));
    });
    expect(container.querySelector('[role="tablist"]')).toBeTruthy();
  });

  it('renders escalation ladder and source register with stale/unavailable indicators and table headers', async () => {
    await mount({ initialTab: 'sources', initialUniversityId: 'delhi_university' });
    expect(container.textContent).toMatch(/CPGRAMS/i);
    expect(container.textContent).toMatch(/Stale:/i);
    expect(container.textContent).toMatch(/Unavailable:/i);
    expect(container.querySelectorAll('table caption').length).toBeGreaterThanOrEqual(1);
    expect(container.querySelectorAll('th[scope="col"]').length).toBeGreaterThanOrEqual(4);
  });
});
