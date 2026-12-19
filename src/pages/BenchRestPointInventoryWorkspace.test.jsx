// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import BenchRestPointInventoryWorkspace from './BenchRestPointInventoryWorkspace.jsx';
import { createBenchInventoryStore } from '../services/benchRestPointService.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root;
let host;

const createMemoryStorage = () => {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
};

const settle = async () => {
  for (let i = 0; i < 6; i += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  }
};

const renderPage = async (props = {}) => {
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  await act(async () => {
    root.render(<BenchRestPointInventoryWorkspace {...props} />);
  });
  await settle();
};

const all = (selector) => [...host.querySelectorAll(selector)];
const byId = (id) => host.querySelector(`#${CSS.escape(id)}`);
const text = () => host.textContent || '';

const setField = async (el, value) => {
  expect(el).toBeTruthy();
  const proto =
    el.tagName === 'TEXTAREA'
      ? HTMLTextAreaElement.prototype
      : el.tagName === 'SELECT'
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;
  await act(async () => {
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
    el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  });
  await settle();
};

const clickBtn = async (labelPrefix) => {
  const btn = all('button').find(
    (b) =>
      b.textContent.trim().startsWith(labelPrefix) ||
      (b.getAttribute('aria-label') || '').trim().startsWith(labelPrefix)
  );
  expect(btn, `button "${labelPrefix}"`).toBeTruthy();
  await act(async () => {
    btn.click();
  });
  await settle();
};

afterEach(() => {
  if (root) {
    act(() => root.unmount());
    root = null;
  }
  if (host) {
    host.remove();
    host = null;
  }
  vi.restoreAllMocks();
});

describe('BenchRestPointInventoryWorkspace (#3610)', () => {
  it('renders accessible headings, labelled controls, non-fabrication notice, and public inventory', async () => {
    const store = createBenchInventoryStore({
      storage: createMemoryStorage(),
      now: () => new Date('2026-12-18T00:00:00Z'),
    });
    await renderPage({ store });

    // Single h1 and no nested <main>
    expect(all('h1').map((h) => h.textContent)).toEqual([
      'Municipal Public Bench and Rest-Point Accessibility Inventory',
    ]);
    expect(host.querySelector('main')).toBeNull();

    // Every input, select, and textarea has a matching label
    for (const control of all('input, select, textarea')) {
      expect(host.querySelector(`label[for="${control.id}"]`), control.id).toBeTruthy();
    }

    // Notice, official sources, jurisdiction, verification dates, and unknown labels visible
    expect(text()).toContain('Private seating (shopfront, restaurant, commercial, or gated residential seating) is never listed');
    expect(text()).toContain('never fabricates fees, repair deadlines, helpline numbers, or legal mandates');
    expect(text()).toContain('Central Civic Market Pedestrian Corridor');
    expect(text()).toContain('Sample Municipal Urban Street Furniture Register');
    expect(text()).toContain('Unverified — no verification date recorded');
    expect(text()).toContain('Confidence: HIGH');
    expect(text()).toContain('Confidence: UNVERIFIED');

    // Switch to accessible table view and verify caption + th scopes
    await clickBtn('Accessible table view');
    const tables = all('table');
    expect(tables.length).toBeGreaterThanOrEqual(2);
    for (const table of tables) {
      expect(table.querySelector('caption')).toBeTruthy();
      expect(table.querySelector('th[scope="col"]')).toBeTruthy();
      expect(table.querySelector('th[scope="row"]')).toBeTruthy();
    }
  });

  it('handles loading, recoverable error + retry, and empty filter states', async () => {
    let attempts = 0;
    let resolveLoad;
    const loadInventory = vi.fn(
      () =>
        new Promise((resolve, reject) => {
          attempts += 1;
          if (attempts === 1) {
            resolveLoad = reject;
          } else {
            resolve();
          }
        })
    );

    const store = createBenchInventoryStore({
      storage: createMemoryStorage(),
      now: () => new Date('2026-12-18T00:00:00Z'),
    });
    await renderPage({ store, loadInventory });

    // Loading state visible while promise is pending
    expect(text()).toContain('Loading municipal public bench and rest-point inventory');

    // Trigger load failure -> error state with retry button
    await act(async () => {
      resolveLoad(new Error('Storage temporarily unavailable'));
    });
    await settle();
    expect(text()).toContain('Could not load inventory: Storage temporarily unavailable');

    await clickBtn('Retry loading inventory');
    expect(text()).toContain('Central Civic Market Pedestrian Corridor');

    // Filter to non-matching query -> empty state + Reset filters button
    await setField(byId('brp-filter-query'), 'NoSuchCorridorAnywhere');
    expect(text()).toContain('No public rest points match your current filters.');

    await clickBtn('Reset filters');
    expect(text()).toContain('Central Civic Market Pedestrian Corridor');
  });

  it('validates against private seating and PII, and supports defect reporting, correction, deletion, and ward export', async () => {
    const store = createBenchInventoryStore({
      storage: createMemoryStorage(),
      now: () => new Date('2026-12-18T00:00:00Z'),
    });
    await renderPage({ store });

    // Attempt private seating submission -> inline alert error
    await setField(byId('brp-obs-ward'), 'Ward 7');
    await setField(byId('brp-obs-corridor'), 'Market Sidewalk');
    await setField(byId('brp-obs-landmark'), 'Private shopfront seating outside bakery');
    await clickBtn('Save public rest point');
    expect(text()).toContain('Private seating cannot be listed');

    // Valid public rest point submission
    await setField(byId('brp-obs-landmark'), 'Public bus shelter east bay');
    await setField(byId('brp-obs-condition'), 'good');
    await setField(byId('brp-obs-shade'), 'full_shade');
    await setField(byId('brp-obs-stepfree'), 'step_free');
    await clickBtn('Save public rest point');
    expect(text()).toContain('Public corridor rest-point observation added locally.');
    expect(text()).toContain('Market Sidewalk');

    // Correct stored observation
    await clickBtn('Correct observation Market Sidewalk');
    await setField(byId('brp-obs-condition'), 'fair');
    await clickBtn('Save observation correction');
    expect(text()).toContain('Stored public corridor observation updated.');

    // Submit defect report (first test PII refusal, then valid)
    await setField(byId('brp-defect-desc'), 'Call 9876543210 for repair');
    await clickBtn('Submit defect report');
    expect(text()).toContain('Remove personal data');

    await setField(byId('brp-defect-desc'), 'Broken backrest slat along east walkway.');
    await clickBtn('Submit defect report');
    expect(text()).toContain('Defect report recorded locally as unverified.');

    // Correct defect report
    await clickBtn('Correct defect report');
    await setField(byId('brp-defect-desc'), 'Corrected: backrest bolt missing on east bench.');
    await clickBtn('Save defect correction');
    expect(text()).toContain('Stored defect report updated.');

    // Export ward summary CSV and JSON
    const anchorClickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    await clickBtn('Export ward summary (CSV)');
    expect(anchorClickSpy).toHaveBeenCalledTimes(1);
    expect(text()).toContain('Latest CSV export preview');
    expect(text()).toContain('total_public_rest_points');

    await clickBtn('Export ward summary (JSON)');
    expect(anchorClickSpy).toHaveBeenCalledTimes(2);
    expect(text()).toContain('Latest JSON export preview');
    expect(text()).toContain('"excludesPrivateSeating": true');

    // Delete single defect report, then clear all local submissions
    await clickBtn('Delete defect report');
    expect(text()).toContain('Deleted locally stored defect report.');

    await clickBtn('Delete all my local reports and observations');
    expect(text()).toContain('Cleared 1 user observation(s) and 0 defect report(s)');
  });
});
