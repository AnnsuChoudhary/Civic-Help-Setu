// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import DistrictAirPollutionTracker from './DistrictAirPollutionTracker.jsx';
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
        <DistrictAirPollutionTracker {...props} />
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

describe('DistrictAirPollutionTracker workspace', () => {
  it('renders a single h1, non-submission disclaimer, safety banner, and data-health metrics', async () => {
    await mount();
    expect(container.querySelectorAll('h1')).toHaveLength(1);
    expect(container.textContent).toMatch(/not a government submission portal/i);
    expect(container.textContent).toMatch(/no live government feed is connected/i);
    expect(container.textContent).toMatch(/dial 112/i);
    expect(container.textContent).toMatch(/Stale \(>180d\)/i);
    expect(container.textContent).toMatch(/Unavailable/i);
    expect(container.textContent).toMatch(/Conflicting Records/i);
  });

  it('supports loading, error, retry recovery, and offline preview states', async () => {
    await mount({ initialLoadState: 'loading' });
    expect(container.querySelector('[role="status"]').getAttribute('aria-busy')).toBe('true');

    await act(async () => {
      root.render(
        <MemoryRouter>
          <DistrictAirPollutionTracker initialLoadState="ready" />
        </MemoryRouter>,
      );
    });

    await act(async () => {
      findButton(/simulate source outage/i).click();
    });
    expect(container.querySelector('[role="alert"]').textContent).toMatch(/SOURCE_UNAVAILABLE/i);

    await act(async () => {
      findButton(/restore bundled view/i).click();
    });
    expect(container.textContent).toMatch(/DEMO-UNIT-MH-104/i);

    await act(async () => {
      findButton(/preview offline mode/i).click();
    });
    expect(container.textContent).toMatch(/Offline preview active/i);
  });

  it('filters records, handles empty state with reset, and expands lifecycle timeline', async () => {
    await mount();

    await act(async () => {
      setControlValue(container.querySelector('#dapt-search'), 'xyznonexistent');
    });
    expect(container.textContent).toMatch(/No matching disclosure records/i);

    await act(async () => {
      findButton(/reset filters/i).click();
    });
    expect(container.textContent).toMatch(/DEMO-UNIT-MH-104/i);

    await act(async () => {
      findButton(/show lifecycle timeline/i).click();
    });
    expect(container.querySelector('.dapt-timeline')).not.toBeNull();
  });

  it('routes authorities dynamically and shows emergency alert for chemical odour/gas', async () => {
    await mount({ initialTab: 'routing' });

    await act(async () => {
      setControlValue(container.querySelector('#route-state'), 'Uttar Pradesh');
    });
    await act(async () => {
      setControlValue(container.querySelector('#route-district'), 'Gautam Buddh Nagar');
    });
    expect(container.textContent).toMatch(/CAQM/);
    expect(container.textContent).toMatch(/Regional airshed rules apply/i);

    await act(async () => {
      setControlValue(container.querySelector('#route-category'), 'chemical_odour_gas');
    });
    expect(container.textContent).toMatch(/Immediate safety alert/i);
    expect(container.textContent).toMatch(/Never trespass/i);
  });

  it('validates and redacts local complaint notes without claiming submission', async () => {
    await mount({ initialTab: 'draft' });

    await act(async () => {
      findButton(/save redacted local note/i).click();
    });
    expect(container.textContent).toMatch(/at least 15 characters/i);
    expect(container.textContent).toMatch(/without trespassing/i);

    await act(async () => {
      setControlValue(
        container.querySelector('#draft-summary'),
        'Dense black smoke observed. Contact 9876543210, ref SPCB-2026-8844, coords 18.5204N, 73.8567E',
      );
      setControlValue(container.querySelector('#draft-landmark'), 'Flat 3A near bus stand');
      container.querySelector('#draft-safety-confirm').click();
    });
    await act(async () => {
      findButton(/save redacted local note/i).click();
    });

    expect(container.textContent).toMatch(/local_draft_unverified/i);
    expect(container.textContent).toMatch(/\[REDACTED_PHONE\]/);
    expect(container.textContent).toMatch(/\[REDACTED_COMPLAINT_REF\]/);
    expect(container.textContent).toMatch(/\[REDACTED_COORDS\]/);
    expect(container.textContent).toMatch(/\[AREA ONLY\]/);
    expect(container.textContent).not.toContain('9876543210');
    expect(container.textContent).not.toContain('SPCB-2026-8844');

    await act(async () => {
      findButton(/clear local draft/i).click();
    });
    expect(container.textContent).toMatch(/cleared from this browser/i);
  });

  it('switches language to Hindi and exposes official sources & glossary tab', async () => {
    await mount();
    await act(async () => {
      findButton(/हिन्दी में देखें/i).click();
    });
    expect(container.querySelector('main').getAttribute('lang')).toBe('hi');
    expect(container.querySelector('h1').textContent).toContain('जिला वायु प्रदूषण');

    await act(async () => {
      container.querySelector('#dapt-tab-sources').click();
    });
    expect(container.textContent).toContain('https://cpcb.gov.in/');
    expect(container.textContent).toContain('https://caqm.nic.in/');
    expect(container.textContent).toContain('OCEMS');
  });
});
