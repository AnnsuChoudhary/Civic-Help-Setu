// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext.jsx';
import { MUNICIPAL_AUTHORITIES, TRADE_LICENCE_TEST_FIXTURES } from '../data/tradeLicenceNocPlannerData.js';
import TradeLicenceNocPlannerPage from './TradeLicenceNocPlannerPage.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let container;
let root;

async function renderPage(props = {}) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(
      <MemoryRouter>
        <LanguageProvider>
          <TradeLicenceNocPlannerPage {...props} />
        </LanguageProvider>
      </MemoryRouter>
    );
  });
}

async function setControlValue(el, value) {
  const proto =
    el.tagName === 'SELECT'
      ? HTMLSelectElement.prototype
      : el.tagName === 'TEXTAREA'
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
  await act(async () => {
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
    el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

beforeEach(() => {
  localStorage.clear();
  Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
});

afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  vi.restoreAllMocks();
});

describe('TradeLicenceNocPlannerPage (#3829)', () => {
  it('renders jurisdiction, financial year, source provenance, non-guarantee, and privacy banners', async () => {
    await renderPage();
    const text = container.textContent;
    expect(text).toContain('Municipal Trade Licence Renewal & NOC Dependency Planner');
    expect(text).toContain('IN-DL-MCD');
    expect(text).toContain('FY 2026-27');
    expect(text).toContain('does NOT guarantee');
    expect(text).toContain('Never enter OTPs');
    expect(text).toContain('Verified Official Rule');
  });

  it('re-evaluates conditional NOC dependencies when category and triggers change', async () => {
    await renderPage();
    const categorySelect = container.querySelector('#tlp-category');
    await setControlValue(categorySelect, 'eating_house');

    expect(container.textContent).toContain('FSSAI Registration');
    expect(container.textContent).toContain('Fire Safety Certificate');
  });

  it('shows expired source, stale link, unavailable service, and conflicting rule disclosures explicitly', async () => {
    await renderPage({
      initialAuthorities: [TRADE_LICENCE_TEST_FIXTURES.expiredAuthorityFixture, ...MUNICIPAL_AUTHORITIES],
    });
    const jurSelect = container.querySelector('#tlp-jurisdiction');
    await setControlValue(jurSelect, 'IN-RJ-JMC-EXPIRED');
    expect(container.textContent).toContain('Expired / Stale (>180 days)');

    await setControlValue(jurSelect, 'IN-TG-GHMC');
    const svcSelect = container.querySelector('#tlp-service');
    await setControlValue(svcSelect, 'surrender_closure');
    expect(container.textContent).toContain('Service / Rule Unavailable');
    expect(container.textContent).toContain('currently unavailable during GHMC portal transition');
  });

  it('supports multilingual switching with fallback notice and low-bandwidth mode', async () => {
    await renderPage();
    const langSelect = container.querySelector('#tlp-lang-select');
    await setControlValue(langSelect, 'hi');
    expect(container.textContent).toContain('नगरपालिका व्यापार लाइसेंस नवीनीकरण');
    expect(container.textContent).toContain('अंग्रेज़ी में दिखाए गए हैं');

    const lowBwBtn = container.querySelector('#tlp-low-bandwidth-btn');
    await act(async () => {
      lowBwBtn.click();
    });
    expect(container.querySelector('.tlp-low-bandwidth')).not.toBeNull();
  });

  it('supports keyboard navigation on workflow tabs and triggers printable summary callback', async () => {
    const onPrint = vi.fn();
    await renderPage({ onPrint });

    const firstTab = container.querySelector('#tlp-tab-journey');
    await act(async () => {
      firstTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(container.querySelector('#tlp-tab-fees').getAttribute('aria-selected')).toBe('true');

    await act(async () => {
      container.querySelector('#tlp-tab-summary').click();
    });
    const printBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Print Evidence')
    );
    await act(async () => {
      printBtn.click();
    });
    expect(onPrint).toHaveBeenCalledTimes(1);
    expect(onPrint.mock.calls[0][0]).toContain('MUNICIPAL TRADE LICENCE & MULTI-DEPARTMENT NOC EVIDENCE SUMMARY');
  });

  it('separates user reports from official rules, rejects OTP/PII reports, and records human verification audit trail', async () => {
    await renderPage({ initialTab: 'verification', allowModeratorPreview: true });

    const summaryArea = container.querySelector('#tlp-report-summary');
    const urlInput = container.querySelector('#tlp-report-url');
    const dateInput = container.querySelector('#tlp-report-date');
    const form = summaryArea.closest('form');

    // Attempt report with OTP -> rejected
    await setControlValue(summaryArea, 'Updated fee rule check OTP 889900');
    await setControlValue(urlInput, 'https://mcdonline.nic.in/notice');
    await setControlValue(dateInput, '2026-11-10');
    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(container.textContent).toContain('Remove OTPs, passwords');

    // Valid official-source report -> queued as unverified_citizen_report
    await setControlValue(summaryArea, 'MCD revised the eating house renewal fee slab circular for 2026-27.');
    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(container.textContent).toContain('unverified_citizen_report');

    const approveBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Approve for Catalog Update')
    );
    await act(async () => {
      approveBtn.click();
    });
    expect(container.textContent).toContain('approved_for_catalog_update');
  });
});
