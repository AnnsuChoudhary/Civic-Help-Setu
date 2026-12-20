// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { ROUTE_PATTERNS } from '../utils/diagnostics.js';
import AnimalCarcassRemovalWorkspace from './AnimalCarcassRemovalWorkspace.jsx';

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
        <AnimalCarcassRemovalWorkspace {...props} />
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

function toggleCheckbox(el, checked) {
  act(() => {
    if (el.checked !== checked) {
      el.click();
    }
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

describe('AnimalCarcassRemovalWorkspace (#3592)', () => {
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

  it('works without signing in, displays explicit non-contact warning, hygiene precautions, and verified municipal contact', () => {
    mountWorkspace({ storage });

    const text = host.textContent;
    expect(text).toContain('No Sign-In Required');
    expect(text).toContain('DO NOT TOUCH, LIFT, DRAG, OR MOVE THE CARCASS');
    expect(text).toContain('Non-Contact Hygiene & Safety Precautions');
    expect(text).toContain('Municipal Corporation of Delhi (MCD)');
    expect(text).toContain('Call 155305');
    expect(text.toLowerCase()).toContain('no precise reporter location is collected or shared publicly');
  });

  it('blocks submission without non-contact pledge or when precise reporter location / PII is entered', () => {
    mountWorkspace({ storage });

    clickButton('Log Removal Request');
    let alertEl = host.querySelector('[role="alert"]');
    expect(alertEl).toBeTruthy();
    expect(alertEl.textContent).toContain('NOT touch, lift, or move');

    toggleCheckbox(host.querySelector('#acr-non-contact-pledge'), true);
    setFieldValue(host.querySelector('#acr-ward'), 'Ward 42');
    setFieldValue(host.querySelector('#acr-landmark'), 'Outside Flat No 12B near 28.6139, 77.2090');
    clickButton('Log Removal Request');

    alertEl = host.querySelector('[role="alert"]');
    expect(alertEl).toBeTruthy();
    expect(alertEl.textContent).toContain('Remove personal identifiers or precise reporter location');
  });

  it('completes the full no-login workflow: report -> acknowledge -> confirm removal -> completion receipt', async () => {
    const onPrint = vi.fn();
    mountWorkspace({ storage, onPrint });

    setFieldValue(host.querySelector('#acr-ward'), 'Ward 42 / Rohini');
    setFieldValue(host.querySelector('#acr-landmark'), 'Outer Ring Road near Madhuban Chowk bus stop');
    setFieldValue(host.querySelector('#acr-animal-category'), 'large_livestock');
    setFieldValue(host.querySelector('#acr-road-risk'), 'active_traffic_obstruction');
    toggleCheckbox(host.querySelector('#acr-non-contact-pledge'), true);

    clickButton('Log Removal Request');

    // Switches to Track & Completion Receipt tab
    expect(host.querySelector('#acr-panel-track')).toBeTruthy();
    expect(host.textContent).toContain('Precise Location Omitted');
    expect(host.textContent).toContain('Ward 42 / Rohini — Outer Ring Road near Madhuban Chowk bus stop');

    // Record Authority Acknowledgement
    clickButton('Record Acknowledgement');
    setFieldValue(host.querySelector('[id^="ack-docket-"]'), 'MCD-2026-88412');
    setFieldValue(host.querySelector('[id^="ack-channel-"]'), 'Helpline 155305');
    clickButton('Save Acknowledgement');
    expect(host.textContent).toContain('Docket MCD-2026-88412');

    // Confirm Removal & Issue Completion Receipt
    clickButton('Confirm Removal & Issue Receipt');
    const checkboxes = [...host.querySelectorAll('.acr-inline-panel input[type="checkbox"]')];
    expect(checkboxes.length).toBe(2);
    toggleCheckbox(checkboxes[0], true);
    toggleCheckbox(checkboxes[1], true);
    clickButton('Issue Completion Receipt');

    expect(host.textContent).toContain('Completion Receipt: RCP-');
    expect(host.textContent).toContain('Confirmed (washed / disinfected)');
    expect(host.querySelector('#acr-printable-receipt')).toBeTruthy();
    expect(host.querySelector('#acr-printable-receipt').textContent).toContain('Precise Reporter Location: OMITTED');

    // Print & Copy fallback
    clickButton('Print Receipt');
    expect(onPrint).toHaveBeenCalledTimes(1);

    // Enable consent-gated local storage & withdraw consent
    clickButton('Save Requests on This Device');
    expect(host.textContent).toContain('Delete All & Withdraw Consent');
    clickButton('Delete All & Withdraw Consent');
    expect(host.textContent).toContain('Save Requests on This Device');
  });

  it('supports keyboard tab navigation and accessible ARIA attributes', () => {
    mountWorkspace({ storage });

    const tabs = [...host.querySelectorAll('[role="tab"]')];
    expect(tabs).toHaveLength(3);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');

    act(() => {
      tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    expect(host.querySelector('#acr-panel-track')).toBeTruthy();

    act(() => {
      tabs[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    });
    expect(tabs[2].getAttribute('aria-selected')).toBe('true');
    expect(host.querySelector('#acr-panel-authorities')).toBeTruthy();

    act(() => {
      tabs[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    });
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
  });

  it('defines responsive mobile breakpoints, 44px touch targets, and focus-visible styles in CSS', () => {
    const css = readFileSync(
      resolve(process.cwd(), 'src/pages/AnimalCarcassRemovalWorkspace.css'),
      'utf8'
    );
    expect(css).toContain('@media (max-width: 640px)');
    expect(css).toContain('min-height: 44px');
    expect(css).toContain(':focus-visible');
    expect(css).toContain('@media print');
    expect(ROUTE_PATTERNS).toContain('/animal-carcass-removal');
    expect(ROUTE_PATTERNS).toContain('/services/animal-carcass-removal');
  });
});
