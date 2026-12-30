// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import FootpathContinuityMapWorkspace from './FootpathContinuityMapWorkspace.jsx';
import FootpathContinuityMapPage from '../../pages/FootpathContinuityMapPage.jsx';
import { BASELINE_CORRIDOR_RECORDS } from './catalog.js';
import { UNASSESSED_GAP_WITHOUT_EVIDENCE } from './fixtures.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root = null;
let container = null;

afterEach(() => {
  if (root) {
    act(() => root.unmount());
  }
  if (container) {
    container.remove();
  }
  root = null;
  container = null;
  vi.restoreAllMocks();
});

function mountWorkspace(ui) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root.render(<MemoryRouter>{ui}</MemoryRouter>);
  });
  return container;
}

describe('FootpathContinuityMapWorkspace Integration & Accessibility (#5232)', () => {
  it('renders a single <h1>, accessible labeled controls, and separates verified vs community observations', () => {
    const el = mountWorkspace(<FootpathContinuityMapWorkspace skipLiveFetch />);

    expect(el.querySelectorAll('h1')).toHaveLength(1);
    expect(el.textContent).toContain('Not a Government Portal');
    expect(el.textContent).toContain('Public map protects reporter location');
    expect(el.textContent).toContain('Verified Official Observations');
    expect(el.textContent).toContain('Unverified Community Observations');

    // Every visible form control must have a matching <label for="...">
    const controls = el.querySelectorAll('input:not(.sr-only), select, textarea');
    for (const control of controls) {
      const id = control.getAttribute('id');
      expect(id).toBeTruthy();
      expect(el.querySelector(`label[for="${id}"]`)).not.toBeNull();
    }
  });

  it('shows unassessed safety-without-evidence disclosure and never labels unverified gaps as safe/unsafe', () => {
    const el = mountWorkspace(
      <FootpathContinuityMapWorkspace
        skipLiveFetch
        initialRecords={[UNASSESSED_GAP_WITHOUT_EVIDENCE]}
      />
    );
    expect(el.textContent).toContain('Unassessed — Evidence Required (Not Classified Safe/Unsafe)');
  });

  it('filters segments by individual accessible features, shows match reasons, and supports empty state reset', () => {
    const el = mountWorkspace(<FootpathContinuityMapWorkspace skipLiveFetch />);

    const tactileCheckbox = el.querySelector('#fcg-feat-tactileWarningBlocks');
    const modeSelect = el.querySelector('#fcg-feature-filter-mode');
    act(() => {
      modeSelect.value = 'gap_or_missing';
      modeSelect.dispatchEvent(new Event('change', { bubbles: true }));
    });
    act(() => {
      tactileCheckbox.click();
    });

    expect(el.textContent).toContain('Showing 1 of');
    expect(el.textContent).toContain('FGC-KA-DULT-2026-002');
    expect(el.textContent).toContain('Why this matched:');

    // Combine with non-matching locality to trigger empty state & reset recovery
    const localityInput = el.querySelector('#fcg-filter-locality');
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(localityInput, 'NonExistentWardXYZ');
      localityInput.dispatchEvent(new Event('input', { bubbles: true }));
      localityInput.dispatchEvent(new Event('change', { bubbles: true }));
    });

    expect(el.textContent).toContain('No footpath segments or crossings match the current filters');
    const resetBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Reset All Filters')
    );
    act(() => {
      resetBtn.click();
    });
    expect(el.textContent).toContain(`Showing ${BASELINE_CORRIDOR_RECORDS.length} of ${BASELINE_CORRIDOR_RECORDS.length}`);
  });

  it('supports keyboard tab navigation across tabs, blocks PII on report tab, and gates summary export', async () => {
    const el = mountWorkspace(<FootpathContinuityMapWorkspace skipLiveFetch />);

    const tabs = el.querySelectorAll('[role="tab"]');
    expect(tabs).toHaveLength(5);

    // ArrowRight moves from Tab 1 -> Tab 2
    act(() => {
      tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(el.querySelector('#fcg-panel-report')).not.toBeNull();

    // Typing PII into summary triggers privacy guard block
    const summaryBox = el.querySelector('#fcg-sub-summary');
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
      setter.call(summaryBox, 'Call me at 9876543210 outside Flat No. 12');
      summaryBox.dispatchEvent(new Event('input', { bubbles: true }));
      summaryBox.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(el.textContent).toContain('Privacy guard blocked submission');

    // Navigate to Tab 3 (Evidence & Reminders) and add user-entered reminder
    act(() => {
      tabs[2].click();
    });
    const remNote = el.querySelector('#fcg-rem-note');
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(remNote, 'Check repaired kerb slope next week');
      remNote.dispatchEvent(new Event('input', { bubbles: true }));
      remNote.dispatchEvent(new Event('change', { bubbles: true }));
    });
    const remForm = remNote.closest('form');
    await act(async () => {
      remForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(el.textContent).toContain('User-entered reminder (non-official)');

    // Navigate to Tab 5 (Handoff & Export) and check review-gate checkbox
    act(() => {
      tabs[4].click();
    });
    const copyBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Copy Summary')
    );
    expect(copyBtn.disabled).toBe(true);

    const confirmChk = el.querySelector('#fcg-export-confirm');
    act(() => {
      confirmChk.click();
    });
    expect(copyBtn.disabled).toBe(false);
  });

  it('displays recoverable error state when live API fails and wraps cleanly in FootpathContinuityMapPage', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network down'));

    let el;
    await act(async () => {
      el = mountWorkspace(<FootpathContinuityMapPage />);
    });

    expect(el.textContent).toContain('Network down');
    expect(el.querySelectorAll('h1')).toHaveLength(1);
  });
});
