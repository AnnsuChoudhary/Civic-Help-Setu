// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ItiTradeAffiliationVerification from './ItiTradeAffiliationVerification.jsx';
import { clearReportDraft } from './storage.js';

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

function getButtonByText(pattern) {
  return [...container.querySelectorAll('button')].find((b) =>
    pattern.test((b.textContent || b.getAttribute('aria-label') || '').trim()),
  );
}

async function mount(props = {}) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(
      <MemoryRouter>
        <ItiTradeAffiliationVerification {...props} />
      </MemoryRouter>,
    );
  });
}

beforeEach(() => {
  clearReportDraft('default');
});

afterEach(() => {
  if (root) act(() => root.unmount());
  if (container) container.remove();
  root = null;
  container = null;
  clearReportDraft('default');
  vi.restoreAllMocks();
});

describe('ItiTradeAffiliationVerification workspace', () => {
  it('renders a single h1, non-submission disclaimer, and stale/unavailable health counts', async () => {
    await mount();
    expect(container.querySelectorAll('h1')).toHaveLength(1);
    expect(container.textContent).toMatch(/independent civic-information platform/i);
    expect(container.textContent).toMatch(/does not submit applications/i);
    expect(container.textContent).toMatch(/stale or incomplete/i);
    expect(container.textContent).toMatch(/conflicting or unavailable/i);
  });

  it('supports loading, error, retry recovery, and offline mode preview', async () => {
    await mount({ initialLoadState: 'loading' });
    expect(container.querySelector('[role="status"]').getAttribute('aria-busy')).toBe('true');

    await act(async () => {
      root.render(
        <MemoryRouter>
          <ItiTradeAffiliationVerification initialLoadState="ready" />
        </MemoryRouter>,
      );
    });

    await act(async () => {
      getButtonByText(/preview offline mode/i).click();
    });
    expect(container.textContent).toMatch(/offline mode active/i);

    await act(async () => {
      getButtonByText(/preview error state/i).click();
    });
    expect(container.querySelector('[role="alert"]')).toBeTruthy();

    await act(async () => {
      getButtonByText(/retry loading directory/i).click();
    });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 90));
    });
    expect(container.querySelector('[role="tablist"]')).toBeTruthy();
  });

  it('filters records, shows empty state, resets filters, and updates comparison table', async () => {
    await mount();
    const search = container.querySelector('#iti-search');
    await act(async () => {
      setInputValue(search, 'zz-no-match-000');
    });
    expect(container.textContent).toMatch(/no matching iti trade records/i);

    await act(async () => {
      getButtonByText(/reset filters/i).click();
    });
    expect(container.querySelectorAll('.iti-record-card').length).toBeGreaterThanOrEqual(5);
    expect(container.querySelector('.iti-compare-box table')).toBeTruthy();
  });

  it('supports keyboard arrow navigation across tabs and displays official authority steps', async () => {
    await mount();
    const tabs = [...container.querySelectorAll('[role="tab"]')];
    await act(async () => {
      tabs[0].focus();
      tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    expect(container.textContent).toMatch(/workshop equipment disclosures/i);

    await act(async () => {
      tabs[3].click();
    });
    expect(container.textContent).toMatch(/5-step verification workflow/i);
    expect(container.textContent).toMatch(/documents to keep ready/i);
  });

  it('validates MIS code format and redacts personal data in discrepancy reports', async () => {
    await mount();
    const codeValidator = container.querySelector('#iti-code-validator');
    await act(async () => {
      setInputValue(codeValidator, '9876543210');
    });
    expect(container.textContent).toMatch(/removed possible personal data|do not enter a phone/i);

    const reportTab = container.querySelector('#iti-tab-report');
    await act(async () => {
      reportTab.click();
    });

    const summary = container.querySelector('#iti-report-summary');
    await act(async () => {
      setInputValue(summary, 'Prospectus mismatch; call me at 9876543210 or mail test@example.com');
    });

    const submitBtn = getButtonByText(/add to local unverified log/i);
    await act(async () => {
      submitBtn.click();
    });

    expect(container.textContent).toMatch(/sensitive data redacted/i);
    const printable = container.querySelector('.iti-pre').textContent;
    expect(printable).not.toContain('9876543210');
    expect(printable).not.toContain('test@example.com');
    expect(printable).toMatch(/not an official filing/i);
  });

  it('switches UI language to Hindi cleanly', async () => {
    await mount();
    const localeSelect = container.querySelector('#iti-locale');
    await act(async () => {
      setInputValue(localeSelect, 'hi');
    });
    expect(container.querySelector('h1').textContent).toContain('जिला आईटीआई');
  });
});
