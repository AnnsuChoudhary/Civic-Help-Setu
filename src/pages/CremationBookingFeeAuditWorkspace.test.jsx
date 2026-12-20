// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { ROUTE_PATTERNS } from '../utils/diagnostics.js';
import { CREMATION_AUDIT_STORAGE_KEY } from '../services/cremationBookingFeeAuditStorage.js';
import CremationBookingFeeAuditWorkspace from './CremationBookingFeeAuditWorkspace.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

let root;
let host;

function mountWorkspace(props = {}) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root.render(
      <MemoryRouter>
        <CremationBookingFeeAuditWorkspace {...props} />
      </MemoryRouter>
    );
  });
}

function setFieldValue(el, value) {
  act(() => {
    const proto =
      el.tagName === 'SELECT'
        ? HTMLSelectElement.prototype
        : el.tagName === 'TEXTAREA'
          ? HTMLTextAreaElement.prototype
          : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
    el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  });
}

function clickButton(labelText) {
  const btn = [...host.querySelectorAll('button')].find((b) => b.textContent.includes(labelText));
  expect(btn, `Expected button containing "${labelText}"`).toBeTruthy();
  act(() => {
    btn.click();
  });
  return btn;
}

describe('CremationBookingFeeAuditWorkspace (#3830)', () => {
  let storage;

  beforeEach(() => {
    storage = createMemoryStorage();
  });

  afterEach(() => {
    if (root) {
      act(() => {
        root.unmount();
      });
    }
    if (host && host.parentNode) {
      host.parentNode.removeChild(host);
    }
    root = null;
    host = null;
    vi.restoreAllMocks();
  });

  it('displays official sources, jurisdiction, scheme year, and explicit anomaly notices with zero default storage writes', () => {
    mountWorkspace({ storage, referenceDateIso: '2026-12-19' });

    const text = host.textContent;
    expect(text).toContain('Privacy-by-Default & Zero-Outcome-Guarantee Notice');
    expect(text).toContain('Official Published Information');
    expect(text).toContain('Fee / Scheme Year: 2026-27');
    expect(text).toContain('Changed Notice');
    expect(text).toContain('Conflicting Rules');
    expect(text).toContain('Temporarily Unavailable');
    expect(text).toContain('Missing Official Data');
    expect(text).toContain('Stale / Expired Source');
    expect(storage.getItem(CREMATION_AUDIT_STORAGE_KEY)).toBeNull();
  });

  it('supports multilingual switching, low-bandwidth mode toggle, and keyboard ArrowRight tab navigation', () => {
    mountWorkspace({ storage, referenceDateIso: '2026-12-19' });

    const langSelect = host.querySelector('#cbf-lang-select');
    setFieldValue(langSelect, 'hi');
    expect(host.textContent).toContain('सार्वजनिक श्मशान एवं कब्रिस्तान बुकिंग पारदर्शिता');

    clickButton('लो-बैंडविड्थ टेक्स्ट मोड');
    const main = host.querySelector('main');
    expect(main.className).toContain('cbf-workspace--low-bandwidth');

    const firstTab = host.querySelector('#cbf-tab-official');
    act(() => {
      firstTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(host.querySelector('#cbf-tab-checklists').getAttribute('aria-selected')).toBe('true');
  });

  it('supports consent-gated checklists, printable evidence summary, and consent withdrawal', () => {
    const onPrint = vi.fn();
    mountWorkspace({ storage, onPrint, referenceDateIso: '2026-12-19' });

    clickButton('Enable Private Browser Progress Tracking');
    expect(storage.getItem(CREMATION_AUDIT_STORAGE_KEY)).not.toBeNull();

    clickButton('2. Journey & Receipt Checklist');
    const firstCheckbox = host.querySelector('#cbf-panel-checklists input[type="checkbox"]');
    act(() => {
      firstCheckbox.click();
    });
    expect(host.textContent).toContain('Document Readiness Checklist (1/4)');

    clickButton('Print Evidence Summary');
    expect(onPrint).toHaveBeenCalledTimes(1);
    const preview = host.querySelector('.cbf-printable-pre');
    expect(preview.textContent).toContain('CIVIC HELP SETU — PUBLIC CREMATION & BURIAL AUDIT SUMMARY');
    expect(preview.textContent).toContain('Zero PII');

    clickButton('Clear Saved Data & Withdraw Consent');
    expect(storage.getItem(CREMATION_AUDIT_STORAGE_KEY)).toBeNull();
  });

  it('blocks OTP/PII in fee complaints, logs valid reports separately, and updates auditable correction history on human verification', () => {
    mountWorkspace({ storage, referenceDateIso: '2026-12-19' });

    clickButton('3. Fee Audit & Complaint');
    const amountInput = host.querySelector('#cbf-report-amount');
    const summaryInput = host.querySelector('#cbf-report-summary');

    setFieldValue(amountInput, '1500');
    setFieldValue(summaryInput, 'Demanded OTP: 123456 and Aadhaar 1234 5678 9012');
    expect(host.textContent).toContain('Privacy Guard Warning');

    clickButton('Submit Privacy-Safe Audit Report');
    expect(host.textContent).toContain('Privacy guard blocked submission');

    setFieldValue(summaryInput, 'Counter clerk demanded ₹1500 instead of published ₹500 statutory fee.');
    clickButton('Submit Privacy-Safe Audit Report');
    expect(host.textContent).toContain('logged separately as unverified user content');

    clickButton('4. Human Verification Queue');
    expect(host.textContent).toContain('Unverified User Report — Pending Human Review');
    expect(host.textContent).toContain('Auditable Correction History');

    const firstNote = host.querySelector('input[id^="note-"]');
    const firstSrc = host.querySelector('input[id^="src-"]');
    setFieldValue(firstNote, 'Verified against LMC circular and municipal board rate.');
    setFieldValue(firstSrc, 'https://lmc.up.nic.in/cremation-schedule');

    const roleSelect = host.querySelector('#cbf-verifier-role');
    setFieldValue(roleSelect, 'citizen');
    clickButton('Approve Verified');
    expect(host.textContent).toContain('cannot verify or alter');

    setFieldValue(roleSelect, 'admin');
    clickButton('Approve Verified');
    expect(host.textContent).toContain('marked "verified_issue"');
  });

  it('registers route patterns in diagnostics ROUTE_PATTERNS', () => {
    expect(ROUTE_PATTERNS).toContain('/cremation-booking-fee-audit');
    expect(ROUTE_PATTERNS).toContain('/services/cremation-booking-fee-audit');
  });
});
