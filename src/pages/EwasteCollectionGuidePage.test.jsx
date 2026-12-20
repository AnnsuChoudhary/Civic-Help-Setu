// @vitest-environment jsdom
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import EwasteCollectionGuidePage from './EwasteCollectionGuidePage.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root;
let host;
const REF_DATE = new Date('2026-12-18T12:00:00Z');

const sampleEntries = [
  {
    id: 'ew-verified-1',
    name: 'CPCB Authorised Network',
    optionType: 'collection_centre',
    city: 'Delhi NCR',
    area: 'NCT of Delhi',
    accessNote: 'Verify facility consent before travel.',
    acceptedCategories: ['phones_tablets', 'laptops_pcs'],
    hours: 'Mon–Sat, 10:00–17:00',
    sourceName: 'Central Pollution Control Board',
    sourceUrl: 'https://cpcb.nic.in/e-waste/',
    lastChecked: '2026-12-15',
    evidenceReference: 'CPCB-EPR-2026-09',
    evidenceType: 'Official CPCB Registry',
    evidenceVerified: true,
    claimedAuthorised: true,
  },
  {
    id: 'ew-unverified-1',
    name: 'Corner Electronics Scrap Stall',
    optionType: 'retail_takeback',
    city: 'Pune',
    area: 'Ward 5',
    accessNote: 'Claimed authorised without certificate.',
    acceptedCategories: ['phones_tablets'],
    hours: 'Daily',
    sourceName: 'Community Tip',
    sourceUrl: '',
    lastChecked: '2025-02-01',
    evidenceReference: '',
    evidenceType: '',
    evidenceVerified: false,
    claimedAuthorised: true,
  },
  {
    id: 'ew-broken-record',
    name: '',
  },
];

const renderPage = (entries = sampleEntries, referenceDate = REF_DATE) => {
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  act(() => {
    root.render(
      <MemoryRouter>
        <EwasteCollectionGuidePage entries={entries} referenceDate={referenceDate} />
      </MemoryRouter>
    );
  });
};

const setFieldValue = (el, value) => {
  const proto =
    el.tagName === 'TEXTAREA'
      ? HTMLTextAreaElement.prototype
      : el.tagName === 'SELECT'
      ? HTMLSelectElement.prototype
      : HTMLInputElement.prototype;
  act(() => {
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
    el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  });
};

describe('EwasteCollectionGuidePage (#3602)', () => {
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

  it('shows source and last-checked date, and never labels unverified points as authorised', () => {
    renderPage();

    const cards = Array.from(host.querySelectorAll('article.ewaste-card'));
    expect(cards).toHaveLength(2);

    const verifiedCard = cards.find((c) => c.textContent.includes('CPCB Authorised Network'));
    expect(verifiedCard.textContent).toContain('Authorised (Evidence Verified)');
    expect(verifiedCard.textContent).toContain('December 15, 2026');
    expect(verifiedCard.querySelector('a').href).toBe('https://cpcb.nic.in/e-waste/');

    const unverifiedCard = cards.find((c) => c.textContent.includes('Corner Electronics Scrap Stall'));
    expect(unverifiedCard.textContent).toContain('Unverified (No Evidence)');
    expect(unverifiedCard.textContent).not.toContain('Authorised (Evidence Verified)');

    expect(host.textContent).toContain('1 incomplete record(s) were hidden');
    expect(host.textContent).toContain('Re-check notice:');
  });

  it('never asks users to upload device contents and enforces privacy boundary', () => {
    renderPage();
    expect(host.querySelectorAll('input[type="file"]')).toHaveLength(0);
    expect(host.textContent).toContain('never asks you to upload device contents');
  });

  it('filters directory, handles empty failure state, and resets filters', () => {
    renderPage();
    const searchInput = host.querySelector('input[type="search"]');
    setFieldValue(searchInput, 'NonExistentCity999');
    expect(host.textContent).toContain('No collection options matched your current filters');

    const resetBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Reset filters')
    );
    act(() => resetBtn.click());
    expect(host.querySelectorAll('article.ewaste-card')).toHaveLength(2);

    const authOnlyCheckbox = host.querySelector('.ewaste-filters input[type="checkbox"]');
    act(() => authOnlyCheckbox.click());
    expect(host.querySelectorAll('article.ewaste-card')).toHaveLength(1);
  });

  it('switches safe preparation & data-wiping tabs cleanly', () => {
    renderPage();
    const batteryTab = Array.from(host.querySelectorAll('[role="tab"]')).find((tab) =>
      tab.textContent.includes('Batteries')
    );
    act(() => batteryTab.click());
    expect(batteryTab.getAttribute('aria-selected')).toBe('true');
    const panel = host.querySelector('[role="tabpanel"]');
    expect(panel.textContent).toContain('non-conductive tape');
  });

  it('supports handover checklist, optional receipt generation, clipboard fallback, and reset', async () => {
    renderPage();

    const firstChecklistBox = host.querySelector('.cl-list input[type="checkbox"]');
    expect(firstChecklistBox).not.toBeNull();
    act(() => firstChecklistBox.click());
    expect(firstChecklistBox.checked).toBe(true);

    // Pre-fill receipt from directory card
    const useBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Use in receipt record')
    );
    act(() => useBtn.click());

    const receiptForm = host.querySelector('form[aria-label="Optional handover receipt record"]');
    expect(receiptForm.querySelector('[name="collectionPointName"]').value).toBe('CPCB Authorised Network');

    // Submit without date -> validation alert
    act(() => {
      receiptForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(host.querySelector('[role="alert"]').textContent).toContain('valid handover date');

    // Fill valid date & generate receipt
    setFieldValue(receiptForm.querySelector('[name="handoverDate"]'), '2026-12-17');
    setFieldValue(receiptForm.querySelector('[name="receiptRef"]'), 'EPR-TOKEN-88');
    act(() => {
      receiptForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });

    const receiptOutput = host.querySelector('textarea[readonly]');
    expect(receiptOutput.value).toContain('EPR-TOKEN-88');

    // Clipboard failure fallback
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
    });
    const copyBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Copy receipt summary')
    );
    await act(async () => {
      copyBtn.click();
      await Promise.resolve();
    });
    expect(host.textContent).toContain('Select and copy the text box manually');

    // Clear receipt state transition
    const clearBtn = Array.from(receiptForm.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Clear receipt')
    );
    act(() => clearBtn.click());
    expect(receiptForm.querySelector('[name="collectionPointName"]').value).toBe('');
  });

  it('validates and builds unverified dumping / misleading claim report and blocks PII', () => {
    renderPage();
    const reportForm = host.querySelector(
      'form[aria-label="Report unverified dumping or misleading collection claim"]'
    );
    setFieldValue(reportForm.querySelector('[name="area"]'), 'Ward 9');
    setFieldValue(reportForm.querySelector('[name="observedDate"]'), '2026-12-16');
    setFieldValue(
      reportForm.querySelector('[name="description"]'),
      'Caller 9876543210 is dumping broken monitors behind the depot.'
    );
    act(() => {
      reportForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(host.querySelector('[role="alert"]').textContent).toContain('Remove phone numbers');

    setFieldValue(
      reportForm.querySelector('[name="description"]'),
      'Unverified collector dumping broken monitors beside the ward drain.'
    );
    act(() => {
      reportForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    const out = Array.from(host.querySelectorAll('textarea[readonly]')).at(-1);
    expect(out.value).toContain('Public E-Waste Compliance / Unverified Collection Report');
    expect(out.value).toContain('Ward 9');
  });

  it('satisfies accessibility and responsive layout checks', () => {
    renderPage();

    // Exactly one h1
    expect(host.querySelectorAll('h1')).toHaveLength(1);

    // Every input, select, textarea has a label or aria-label
    const unlabeled = Array.from(host.querySelectorAll('input, select, textarea')).filter(
      (el) => el.type !== 'hidden' && !el.closest('label') && !el.getAttribute('aria-label')
    );
    expect(unlabeled).toHaveLength(0);

    // Status live region exists
    expect(host.querySelector('[role="status"][aria-live="polite"]')).not.toBeNull();

    // Verify responsive & touch-target rules in CSS
    const css = fs.readFileSync(
      path.resolve('src/pages/EwasteCollectionGuidePage.css'),
      'utf8'
    );
    expect(css).toContain('@media (max-width: 768px)');
    expect(css).toContain('min-height: 44px');
    expect(css).toContain('overflow-wrap: anywhere');
    expect(css).toContain('minmax(min(100%,');
  });
});
