// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import DustMitigationComplianceMonitor from './DustMitigationComplianceMonitor.jsx';
import { clearMemoryDraftsForTests, DRAFT_STORAGE_KEY } from './storage.js';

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
        <DustMitigationComplianceMonitor {...props} />
      </MemoryRouter>,
    );
  });
}

beforeEach(() => {
  window.localStorage.removeItem(DRAFT_STORAGE_KEY);
  clearMemoryDraftsForTests();
});

afterEach(() => {
  if (root) act(() => root.unmount());
  if (container) container.remove();
  root = null;
  container = null;
});

describe('DustMitigationComplianceMonitor', () => {
  it('renders an accessible single-h1 workspace with strict official vs citizen separation', async () => {
    await mount();
    expect(container.querySelectorAll('h1')).toHaveLength(1);
    expect(container.querySelector('[role="tablist"]')).not.toBeNull();

    const officialSection = container.querySelector('[aria-labelledby="dcm-official-heading"]');
    const citizenSection = container.querySelector('[aria-labelledby="dcm-citizen-heading"]');
    expect(officialSection).not.toBeNull();
    expect(citizenSection).not.toBeNull();
    expect(citizenSection.textContent).toMatch(/not an official finding/i);
    expect(container.textContent).toMatch(/does not submit complaints/i);
  });

  it('supports keyboard tab switching and displays official source URLs with dates', async () => {
    await mount();
    const firstTab = container.querySelector('#dcm-tab-monitor');
    firstTab.focus();
    await act(async () => {
      firstTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    });
    expect(container.querySelector('#dcm-tab-glossary').getAttribute('aria-selected')).toBe('true');

    const glossaryTab = container.querySelector('#dcm-tab-glossary');
    await act(async () => {
      glossaryTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    });
    expect(container.querySelector('#dcm-tab-sources').getAttribute('aria-selected')).toBe('true');
    expect(container.textContent).toContain('G.S.R. 219(E)');
    expect(container.textContent).toContain('Last verified');
    expect(container.querySelector('a[href="https://caqm.nic.in/"]')).not.toBeNull();
  });

  it('shows empty, loading, and error states cleanly and supports retry/reset', async () => {
    await mount();
    const searchInput = container.querySelector('#dcm-search');
    await act(async () => {
      setControlValue(searchInput, 'zzzz-no-matching-corridor');
    });
    expect(container.textContent).toMatch(/no matching ward records found/i);

    await act(async () => {
      findButton(/reset filters/i).click();
    });
    expect(container.querySelector('[aria-labelledby="dcm-official-heading"]')).not.toBeNull();

    await act(async () => {
      findButton(/preview loading state/i).click();
    });
    expect(container.querySelector('[role="status"]').getAttribute('aria-busy')).toBe('true');

    await act(async () => {
      findButton(/preview source error/i).click();
    });
    expect(container.textContent).toContain('FEED_OFFLINE_DEMO');

    await act(async () => {
      findButton(/restore monitor/i).click();
    });
    expect(container.querySelector('[aria-labelledby="dcm-official-heading"]')).not.toBeNull();
  });

  it('raises a stale source alert when reference date exceeds 180 days past verification', async () => {
    await mount({ initialAsOfDate: '2027-08-01' });
    expect(container.textContent).toMatch(/source freshness alert/i);
  });

  it('switches language to Hindi', async () => {
    await mount();
    const langSelect = container.querySelector('#dcm-locale-select');
    await act(async () => {
      setControlValue(langSelect, 'hi');
    });
    expect(container.querySelector('h1').textContent).toContain('धूल नियंत्रण');
  });

  it('validates and saves redacted local complaint-preparation drafts without submitting', async () => {
    await mount();
    await act(async () => {
      findButton(/authority & draft prep/i).click();
    });
    expect(container.textContent).toMatch(/find the right official authority/i);

    // Submitting empty form reports validation errors
    await act(async () => {
      container.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(container.textContent).toMatch(/enter a ward\/sector/i);
    expect(container.textContent).toMatch(/confirm that home addresses/i);

    await act(async () => {
      setControlValue(container.querySelector('#dcm-draft-corridor'), 'Ward 104 near Sample Gate');
      setControlValue(
        container.querySelector('#dcm-draft-summary'),
        'Loose debris near drain, vehicle DL01AB1234, phone 9876543210.',
      );
      setControlValue(
        container.querySelector('#dcm-draft-url'),
        'https://mcdonline.nic.in/notice?token=abc',
      );
      container.querySelector('#dcm-draft-privacy').click();
    });
    await act(async () => {
      container.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });

    const preview = container.querySelector('.dcm-pre');
    expect(preview).not.toBeNull();
    expect(preview.textContent).toContain('NOT SUBMITTED TO ANY GOVERNMENT PORTAL');
    expect(preview.textContent).not.toContain('9876543210');
    expect(preview.textContent).not.toContain('DL01AB1234');
    expect(preview.textContent).not.toContain('token=abc');
    expect(container.textContent).toContain('Saved Local Drafts (1)');

    await act(async () => {
      findButton(/^delete$/i).click();
    });
    expect(container.textContent).not.toContain('Saved Local Drafts');
  });
});
