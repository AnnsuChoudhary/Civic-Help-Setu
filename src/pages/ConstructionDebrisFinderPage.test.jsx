// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import ConstructionDebrisFinderPage from './ConstructionDebrisFinderPage.jsx';
import { VERIFIED_JURISDICTIONS } from '../data/constructionDebrisRulesData.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let host;
let root;

function createMockStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

async function renderPage(props = {}) {
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  await act(async () => {
    root.render(
      <MemoryRouter>
        <ConstructionDebrisFinderPage {...props} />
      </MemoryRouter>
    );
  });
}

describe('ConstructionDebrisFinderPage (#3618)', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMockStorage());
  });

  afterEach(async () => {
    if (root) {
      await act(async () => root.unmount());
    }
    if (host) {
      host.remove();
    }
    vi.unstubAllGlobals();
  });

  it('shows loading state while directory resolves, then renders jurisdiction provenance and unknown flags', async () => {
    let resolvePromise;
    const pendingLoader = () =>
      new Promise((resolve) => {
        resolvePromise = resolve;
      });

    await renderPage({ loadDirectory: pendingLoader });
    expect(host.querySelector('[aria-busy="true"]').textContent).toContain('Loading municipal C&D rules');

    await act(async () => {
      resolvePromise({
        jurisdictions: VERIFIED_JURISDICTIONS,
        facilities: [],
      });
    });

    expect(host.textContent).toContain('All India — National Statutory Baseline');
    expect(host.textContent).toContain('Unknown — verify on official ULB notice');
    expect(host.textContent).toContain('Missing or Unverified Local Information Flagged');
  });

  it('renders error state and supports retry', async () => {
    const flakyLoader = vi
      .fn()
      .mockRejectedValueOnce(new Error('Network unavailable'))
      .mockResolvedValueOnce({ jurisdictions: VERIFIED_JURISDICTIONS, facilities: [] });

    await renderPage({ loadDirectory: flakyLoader });
    expect(host.querySelector('[role="alert"]').textContent).toContain('Network unavailable');

    const retryBtn = Array.from(host.querySelectorAll('button')).find((b) => b.textContent.includes('Retry loading'));
    await act(async () => retryBtn.click());

    expect(flakyLoader).toHaveBeenCalledTimes(2);
    expect(host.textContent).toContain('Verified 4-Stream Segregation Rules');
  });

  it('renders empty state when no verified facilities exist and hides unverified facilities', async () => {
    const unverifiedOnly = [
      {
        id: 'fake-1',
        name: 'Fake Unverified Site',
        jurisdictionId: 'national-baseline',
        wardOrZone: 'Ward 1',
        authorisingBody: 'None',
        evidenceRef: '',
        sourceName: 'Blog',
        sourceUrl: 'https://example.org/unofficial',
        verifiedAt: '2026-12-10',
      },
    ];

    await renderPage({
      loadDirectory: async () => ({
        jurisdictions: VERIFIED_JURISDICTIONS,
        facilities: unverifiedOnly,
      }),
      referenceDate: '2026-12-18T12:00:00Z',
    });

    const facTab = host.querySelector('#cd-tab-facilities');
    await act(async () => facTab.click());

    expect(host.textContent).toContain('No Verified Authorised Facilities Recorded');
    expect(host.textContent).toContain('1 unverified facility record(s) were hidden');
    expect(host.textContent).not.toContain('Fake Unverified Site');
  });

  it('validates grievance notes and supports consent-gated save, correction, and deletion of user records', async () => {
    await renderPage({
      loadDirectory: async () => ({
        jurisdictions: VERIFIED_JURISDICTIONS,
        facilities: [],
      }),
      referenceDate: '2026-12-18T12:00:00Z',
    });

    // Guidance tab validation
    await act(async () => host.querySelector('#cd-tab-guidance').click());
    await act(async () => host.querySelector('form button[type="submit"]').click());
    expect(host.querySelectorAll('[role="alert"] li').length).toBeGreaterThanOrEqual(2);

    // Records tab: consent, save, correct, delete
    await act(async () => host.querySelector('#cd-tab-records').click());
    const consentCheckbox = host.querySelector('#cd-panel-records input[type="checkbox"]');
    await act(async () => consentCheckbox.click());

    const setField = async (selector, value) => {
      const el = host.querySelector(selector);
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
      await act(async () => {
        setter.call(el, value);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      });
    };

    await setField('#cd-rec-label', 'Wall plaster repair');
    await setField('#cd-rec-ward', 'Ward 9');
    await setField('#cd-rec-ref', 'REC-2026-55');
    await act(async () => host.querySelector('#cd-panel-records form button[type="submit"]').click());

    expect(host.textContent).toContain('Wall plaster repair');
    expect(host.textContent).toContain('Saved Records (1)');

    // Correct record
    const correctBtn = Array.from(host.querySelectorAll('#cd-panel-records button')).find((b) =>
      b.textContent.includes('Correct')
    );
    await act(async () => correctBtn.click());
    await setField('#cd-rec-label', 'Wall plaster repair (corrected)');
    await act(async () => host.querySelector('#cd-panel-records form button[type="submit"]').click());
    expect(host.textContent).toContain('Wall plaster repair (corrected)');

    // Delete single record
    const deleteBtn = Array.from(host.querySelectorAll('#cd-panel-records button')).find(
      (b) => b.textContent.trim() === 'Delete'
    );
    await act(async () => deleteBtn.click());
    expect(host.textContent).toContain('Saved Records (0)');
  });
});
