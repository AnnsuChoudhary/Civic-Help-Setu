// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import PublicToiletReporterWorkspace from './PublicToiletReporterWorkspace.jsx';
import { resetReporterStorage } from '../services/publicToiletReporterService.js';
import { SEED_PUBLIC_TOILETS } from '../data/publicToilets.js';
import { ToastProvider } from '../context/ToastContext.jsx';
import { NetworkProvider } from '../context/NetworkContext.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root;
let host;

async function flush(rounds = 4) {
  for (let i = 0; i < rounds; i += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  }
}

async function renderWorkspace(props = {}) {
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  await act(async () => {
    root.render(
      <ToastProvider>
        <NetworkProvider>
          <PublicToiletReporterWorkspace
            facilitiesOverride={SEED_PUBLIC_TOILETS}
            apiSubmitOverride={async () => ({ receiptSeal: 'PT-TEST-RECEIPT-001' })}
            {...props}
          />
        </NetworkProvider>
      </ToastProvider>,
    );
  });
  await flush();
}

async function setInputValue(node, value) {
  await act(async () => {
    const proto = Object.getPrototypeOf(node);
    const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
    descriptor.set.call(node, value);
    node.dispatchEvent(new Event(node.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  });
  await flush(2);
}

async function click(node) {
  await act(async () => {
    node.click();
  });
  await flush(2);
}

function makeSyntheticJpegWithExif() {
  const exif = new TextEncoder().encode('Exif\0\0GPS:12.9,77.6');
  const app1Len = exif.length + 2;
  const app1 = new Uint8Array(2 + app1Len);
  app1[0] = 0xff;
  app1[1] = 0xe1;
  app1[2] = (app1Len >> 8) & 0xff;
  app1[3] = app1Len & 0xff;
  app1.set(exif, 4);

  const chunks = [
    new Uint8Array([0xff, 0xd8]),
    app1,
    new Uint8Array([0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x01, 0x11, 0x00]),
    new Uint8Array([0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0x7f, 0xff, 0xd9]),
  ];
  const out = new Uint8Array(chunks.reduce((s, c) => s + c.length, 0));
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

describe('PublicToiletReporterWorkspace (#3586)', () => {
  beforeEach(() => {
    resetReporterStorage();
  });

  afterEach(() => {
    if (root) {
      act(() => root.unmount());
      root = null;
    }
    if (host) {
      host.remove();
      host = null;
    }
  });

  it('works without account creation and renders all 6 issue types and privacy guarantees', async () => {
    await renderWorkspace();
    expect(host.textContent).toContain('No Account Required');
    expect(host.textContent).toContain('Anonymous by design');

    const issueRadios = [...host.querySelectorAll('input[type="radio"][name="issueType"]')].map((r) => r.value);
    expect(issueRadios).toEqual([
      'cleanliness',
      'water',
      'lighting',
      'lock',
      'accessibility',
      'safety',
    ]);
  });

  it('supports switching to manual location, updates authority routing, strips photo EXIF, submits, and logs follow-ups', async () => {
    await renderWorkspace();

    const manualRadio = host.querySelector('input[type="radio"][name="locationMode"][value="manual"]');
    await click(manualRadio);

    await setInputValue(host.querySelector('#ptr-manual-place'), 'Dadar East Bus Stop Toilet');
    await setInputValue(host.querySelector('#ptr-manual-city'), 'Mumbai');

    expect(host.querySelector('[data-testid="ptr-routing-preview"]').textContent).toContain(
      'Brihanmumbai Municipal Corporation (BMC)',
    );

    const lockRadio = host.querySelector('input[type="radio"][name="issueType"][value="lock"]');
    await click(lockRadio);

    await setInputValue(
      host.querySelector('#ptr-description-input'),
      'Outer metal gate locked at 11 AM with no closure notice.',
    );

    // Simulate attaching a JPEG photo containing EXIF GPS metadata
    const jpegBytes = makeSyntheticJpegWithExif();
    const photoFile = new File([jpegBytes], 'phone_photo_gps.jpg', { type: 'image/jpeg' });
    photoFile.arrayBuffer = async () => jpegBytes.buffer.slice(0);
    const fileInput = host.querySelector('#ptr-photo-input');
    await act(async () => {
      Object.defineProperty(fileInput, 'files', { value: [photoFile], configurable: true });
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await flush(4);

    const photoStatus = host.querySelector('[data-testid="ptr-photo-status"]');
    expect(photoStatus).not.toBeNull();
    expect(photoStatus.textContent).toContain('sanitized-evidence.jpg');
    expect(photoStatus.textContent).toContain('APP1(EXIF/XMP)');

    // Submit anonymous report
    const submitBtn = [...host.querySelectorAll('button[type="submit"]')].find((b) =>
      b.textContent.includes('Submit Anonymous Report'),
    );
    await click(submitBtn);

    const receipt = host.querySelector('[data-testid="ptr-receipt-card"]');
    expect(receipt).not.toBeNull();
    const refCode = host.querySelector('[data-testid="ptr-reference-number"]').textContent.trim();
    expect(refCode).toMatch(/^PTR-\d{8}-[A-Z0-9]{6}$/);

    // Follow-up log should reflect the submitted report and accept an update
    const logPanel = host.querySelector('[data-testid="ptr-followup-log"]');
    expect(logPanel).not.toBeNull();
    expect(logPanel.textContent).toContain(refCode);

    await setInputValue(host.querySelector('#ptr-followup-note'), 'Lock still broken in evening.');
    const followUpBtn = [...host.querySelectorAll('button[type="submit"]')].find((b) =>
      b.textContent.includes('Update Follow-Up Log'),
    );
    await click(followUpBtn);

    expect(host.querySelector('[data-testid="ptr-followup-log"]').textContent).toContain('Lock still broken in evening.');
    expect(host.querySelector('[data-testid="ptr-followup-log"]').textContent).toContain('Escalated for Urgent Action');
  });

  it('surfaces explicit failure state when photo metadata removal is not feasible', async () => {
    await renderWorkspace();
    const svgFile = new File(['<svg></svg>'], 'diagram.svg', { type: 'image/svg+xml' });
    const fileInput = host.querySelector('#ptr-photo-input');
    await act(async () => {
      Object.defineProperty(fileInput, 'files', { value: [svgFile], configurable: true });
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await flush(3);

    const photoErr = host.querySelector('[data-testid="ptr-photo-error"]');
    expect(photoErr).not.toBeNull();
    expect(photoErr.getAttribute('role')).toBe('alert');
    expect(photoErr.textContent).toContain('SVG files are not permitted');
    expect(host.querySelector('[data-testid="ptr-photo-status"]')).toBeNull();
  });

  it('meets screen-reader accessibility and validation feedback requirements', async () => {
    await renderWorkspace();

    // Verify semantic landmarks and fieldsets
    expect(host.querySelector('main')).not.toBeNull();
    expect(host.querySelectorAll('fieldset').length).toBeGreaterThanOrEqual(3);
    expect(host.querySelectorAll('legend').length).toBeGreaterThanOrEqual(3);

    // Every input/select/textarea must have an accessible label
    const controls = [...host.querySelectorAll('input, select, textarea')];
    for (const el of controls) {
      const id = el.getAttribute('id');
      const hasForLabel = id && host.querySelector(`label[for="${id}"]`);
      const hasWrappingLabel = Boolean(el.closest('label'));
      const hasAriaLabel = Boolean(el.getAttribute('aria-label'));
      expect(Boolean(hasForLabel || hasWrappingLabel || hasAriaLabel)).toBe(true);
    }

    // Trigger validation failure on empty description
    const submitBtn = [...host.querySelectorAll('button[type="submit"]')].find((b) =>
      b.textContent.includes('Submit Anonymous Report'),
    );
    await click(submitBtn);

    const desc = host.querySelector('#ptr-description-input');
    expect(desc.getAttribute('aria-invalid')).toBe('true');
    const describedByIds = (desc.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
    for (const targetId of describedByIds) {
      expect(host.querySelector(`#${targetId}`)).not.toBeNull();
    }
    expect(host.querySelector('[data-testid="ptr-form-error"]').getAttribute('role')).toBe('alert');

    // Verify source contains no dangerouslySetInnerHTML
    const source = readFileSync(resolve(process.cwd(), 'src/pages/PublicToiletReporterWorkspace.jsx'), 'utf8');
    expect(source).not.toContain('dangerouslySetInnerHTML');
  });

  it('provides small-screen responsive layout rules and >=44px touch targets in CSS', async () => {
    Object.defineProperty(window, 'innerWidth', { value: 375, writable: true, configurable: true });
    await renderWorkspace();

    expect(host.querySelector('.toilet-reporter-page')).not.toBeNull();
    expect(host.querySelector('.toilet-reporter-grid')).not.toBeNull();
    expect(host.querySelector('.toilet-reporter-issue-grid')).not.toBeNull();
    expect(host.querySelector('.toilet-reporter-mode-row')).not.toBeNull();

    const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');
    expect(css).toContain('.toilet-reporter-page');
    expect(css).toContain('overflow-x: hidden');
    expect(css).toContain('min-height: 44px');
    expect(css).toContain('@media (max-width: 640px)');
    expect(css).toContain('.toilet-reporter-issue-grid');
    expect(css).toContain('focus-visible');
  });
});
