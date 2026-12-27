// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DistrictReliefMaterialDonationPortal from './DistrictReliefMaterialDonationPortal.jsx';
import { clearLocalDraft } from './storage.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root;
let container;

function setFieldValue(el, value) {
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

function findTab(nameRe) {
  return [...container.querySelectorAll('[role="tab"]')].find((tab) =>
    nameRe.test((tab.textContent || '').trim()),
  );
}

function findControlByLabel(labelRe) {
  const labels = [...container.querySelectorAll('label')];
  const label = labels.find((lbl) => labelRe.test((lbl.textContent || '').trim()));
  if (!label) return null;
  return label.querySelector('input, select, textarea');
}

async function click(el) {
  await act(async () => {
    el.click();
  });
}

async function mount(props = {}) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(<DistrictReliefMaterialDonationPortal {...props} />);
  });
}

afterEach(() => {
  if (root) act(() => root.unmount());
  if (container) container.remove();
  root = null;
  container = null;
  clearLocalDraft();
  vi.restoreAllMocks();
});

describe('DistrictReliefMaterialDonationPortal', () => {
  it('renders single h1, independent platform disclaimer, skip link, and accessible tablist', async () => {
    await mount();

    expect(container.querySelectorAll('h1')).toHaveLength(1);
    expect(container.textContent).toMatch(/independent civic-information platform/i);
    expect(container.querySelector('a[href="#drm-main-content"]')).toBeTruthy();
    expect(container.querySelector('[role="tablist"]')).toBeTruthy();
    expect(container.querySelectorAll('[role="tab"]')).toHaveLength(5);
  });

  it('supports keyboard navigation across tabs', async () => {
    await mount();
    const firstTab = findTab(/collection points & authority/i);
    firstTab.focus();
    await act(async () => {
      firstTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(findTab(/accepted materials/i).getAttribute('aria-selected')).toBe('true');

    const secondTab = findTab(/accepted materials/i);
    await act(async () => {
      secondTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    });
    expect(findTab(/prep sheet & sources/i).getAttribute('aria-selected')).toBe('true');
  });

  it('filters by state and search, showing empty state and reset action', async () => {
    await mount();

    await act(async () => {
      setFieldValue(findControlByLabel(/^State/), 'Odisha');
    });
    expect(container.textContent).toMatch(/DEOC Central Godown/i);
    expect(container.textContent).not.toMatch(/Collectorate Relief Annex Hub/i);

    await act(async () => {
      setFieldValue(findControlByLabel(/^Search/), 'nonexistent-keyword-xyz');
    });
    expect(container.textContent).toMatch(/No collection points match your filters/i);

    await click(findButton(/reset filters/i));
    expect(container.textContent).toMatch(/Collectorate Relief Annex Hub/i);
  });

  it('reveals superseded archive records only when audit toggle is enabled', async () => {
    await mount();
    expect(container.textContent).not.toMatch(/Archived v1 Notice/i);

    const toggle = findControlByLabel(/show superseded \(archived\) notices/i);
    await click(toggle);
    expect(container.textContent).toMatch(/Archived v1 Notice/i);
  });

  it('displays inventory needs with stale warnings and deficit audit alerts', async () => {
    await mount();
    await click(findTab(/inventory needs/i));

    expect(container.textContent).toMatch(/DEFICIT_AUDIT_REQUIRED/i);
    expect(container.textContent).toMatch(/Stale/i);
    expect(container.textContent).toMatch(/Sealed Drinking Water/i);
  });

  it('evaluates anti-fraud red flags and provides official reporting links', async () => {
    await mount();
    await click(findTab(/receipts & fraud check/i));

    expect(container.textContent).toMatch(/Risk Level: LOW/i);
    await click(findControlByLabel(/personal UPI handle/i));
    expect(container.textContent).toMatch(/Risk Level: HIGH/i);

    const reportLink = [...container.querySelectorAll('a')].find((a) =>
      /national cyber crime portal/i.test(a.textContent || ''),
    );
    expect(reportLink.getAttribute('href')).toBe('https://cybercrime.gov.in/');
    expect(reportLink.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('validates and saves redacted local preparation sheet without leaking PII', async () => {
    await mount();
    await click(findTab(/prep sheet & sources/i));

    await act(async () => {
      setFieldValue(findControlByLabel(/estimated units/i), '0');
    });
    await click(findButton(/save redacted local sheet/i));
    expect(container.textContent).toMatch(/between 1 and 10,000/i);

    await act(async () => {
      setFieldValue(findControlByLabel(/estimated units/i), '6');
      setFieldValue(findControlByLabel(/receipt \/ challan reference/i), 'RCPT-2026-4455');
      setFieldValue(
        findControlByLabel(/local notes/i),
        'Contact 9876543210 or helper@okaxis',
      );
    });
    await click(findButton(/save redacted local sheet/i));

    const preview = container.querySelector(
      '[aria-label="Redacted printable preparation summary"]',
    );
    expect(preview.textContent).not.toContain('9876543210');
    expect(preview.textContent).not.toContain('helper@okaxis');
    expect(preview.textContent).toContain('••••4455');
    expect(preview.textContent).toContain('NOT an official government receipt');

    await click(findButton(/clear local draft/i));
    expect(container.textContent).toMatch(/Local draft cleared/i);
  });

  it('handles unavailable upstream data preview and error/retry states gracefully', async () => {
    await mount();

    await click(findButton(/preview unavailable source data/i));
    expect(container.textContent).toMatch(/Upstream Source Data Unavailable/i);

    await click(findButton(/preview error state/i));
    expect(container.querySelector('[role="alert"]')).toBeTruthy();
    expect(container.textContent).toMatch(/UPSTREAM_BULLETIN_OFFLINE/i);

    await click(findButton(/restore offline directory/i));
    expect(container.textContent).toMatch(/Authorized Collection Points & Responsible Authority/i);
  });

  it('filters accepted vs not-accepted material rules', async () => {
    await mount();
    await click(findTab(/accepted materials/i));

    await click(findButton(/^Not Accepted$/i));
    expect(container.textContent).toMatch(/Cooked \/ Perishable Food/i);
    expect(container.textContent).not.toMatch(/Dry Rations & Packaged Food/i);
  });
});
