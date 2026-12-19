// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cwd } from 'node:process';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import ParkEquipmentRepairBoard from './ParkEquipmentRepairBoard.jsx';
import {
  PARK_EQUIPMENT_REPAIR_STORAGE_KEY,
  resetParkEquipmentBoardState,
} from '../services/parkEquipmentRepairStorage.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let host;
let root;

async function settle() {
  await act(async () => {
    for (let i = 0; i < 4; i += 1) {
      await new Promise((r) => setTimeout(r, 0));
    }
  });
}

async function renderBoard() {
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  act(() => {
    root.render(
      <MemoryRouter>
        <ParkEquipmentRepairBoard />
      </MemoryRouter>
    );
  });
  await settle();
}

const $ = (sel) => host.querySelector(sel);
const all = (sel) => [...host.querySelectorAll(sel)];
const buttonMatching = (text) => all('button').find((b) => b.textContent.includes(text));

async function setFieldValue(el, value) {
  await act(async () => {
    const proto = Object.getPrototypeOf(el);
    const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
    descriptor.set.call(el, value);
    el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  });
  await settle();
}

async function click(el) {
  await act(async () => {
    el.click();
  });
  await settle();
}

describe('ParkEquipmentRepairBoard UI, Accessibility & Responsive Checks (#3599)', () => {
  beforeEach(() => {
    localStorage.clear();
    resetParkEquipmentBoardState();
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
    vi.restoreAllMocks();
  });

  it('renders prominent child safety instruction, status distinctions, contacts, and zero image/PII inputs', async () => {
    await renderBoard();

    expect($('main')).not.toBeNull();
    expect(all('h1')).toHaveLength(1);
    expect($('h1').textContent).toContain('Public Park Equipment Repair & Inspection History Board');

    // Clear instruction to keep children away from visibly unsafe equipment
    expect(host.textContent).toContain('Keep children away from visibly unsafe');

    // Privacy boundary: no file/photo uploads and no personal-detail inputs
    expect(all('input[type="file"]')).toHaveLength(0);
    const inputIds = all('input, select, textarea').map((el) => el.id.toLowerCase());
    expect(inputIds.some((id) => /name|phone|email|aadhaar|photo|child/.test(id))).toBe(false);

    // Accessibility: every form control has an explicit associated <label>
    for (const control of all('input, select, textarea')) {
      const hasLabel = Boolean(control.id && host.querySelector(`label[for="${control.id}"]`));
      expect(hasLabel, `Missing label for control ${control.outerHTML}`).toBe(true);
    }

    // Defect textarea references privacy boundary notice
    expect($('#per-defect').getAttribute('aria-describedby')).toBe('per-privacy-boundary');

    // Status labels distinguish reported, acknowledged, and verified repaired
    const badges = all('[data-status]').map((el) => el.getAttribute('data-status'));
    expect(badges).toContain('reported');
    expect(badges).toContain('acknowledged');
    expect(badges).toContain('verified_repaired');

    // Links official maintenance contacts and park rules
    expect(host.textContent).toContain('horticulture-blr@karnataka.gov.in');
    expect(host.textContent).toContain('Official Maintenance Portal');
    expect(host.textContent).toContain('Park Rules & Guidelines');
  });

  it('supports submitting a timestamped report, rejecting PII, correcting open reports, and transitioning statuses', async () => {
    await renderBoard();

    // Attempt to submit PII -> shows accessible role="alert" error
    await setFieldValue(
      $('#per-defect'),
      'Broken seesaw hinge, contact 9876543210 for details.'
    );
    await click(buttonMatching('Submit Timestamped Report'));
    expect($('[role="alert"]')?.textContent).toMatch(/personal information/i);

    // Submit valid non-identifying defect report
    await setFieldValue($('#per-park'), 'park_dl_nd_001');
    await setFieldValue($('#per-category'), 'seesaw_spring_rider');
    await setFieldValue($('#per-date'), '2026-12-17');
    await setFieldValue(
      $('#per-defect'),
      'Seesaw center pivot bolt loose; wooden seat tilts sideways.'
    );
    await click(buttonMatching('Submit Timestamped Report'));

    expect($('[role="status"]')?.textContent).toContain('recorded with status Reported');
    expect(host.textContent).toContain('Seesaw center pivot bolt loose');

    // Correct the newly reported item
    const correctButtons = all('button').filter((b) => b.textContent.includes('Correct Report'));
    await click(correctButtons[0]);

    const reasonInput = all('input').find((el) => el.id.startsWith('edit-reason-'));
    const defectTextarea = all('textarea').find((el) => el.id.startsWith('edit-defect-'));
    await setFieldValue(reasonInput, 'Clarified exact seesaw end damaged');
    await setFieldValue(
      defectTextarea,
      'Seesaw center pivot bolt loose and west handle missing rubber grip.'
    );
    await click(buttonMatching('Save Timestamped Correction'));

    expect(host.textContent).toContain('west handle missing rubber grip');
    expect(host.textContent).toContain('Correction v2');

    // Transition Reported -> Acknowledged -> Verified Repaired
    const ackButtons = all('button').filter((b) =>
      b.textContent.includes('Authority: Mark Acknowledged')
    );
    await click(ackButtons[0]);

    const noteInput = all('input').find((el) => el.id.startsWith('auth-note-'));
    await setFieldValue(noteInput, 'Cordoned off seesaw bay and ordered replacement pivot pin.');
    await click(buttonMatching('Confirm Acknowledged'));
    expect($('[role="status"]')?.textContent).toContain('updated to Acknowledged');

    const verifyBtn = all('button').find((b) =>
      b.textContent.includes('Authority: Mark Verified Repaired')
    );
    await click(verifyBtn);

    const refInput = all('input').find((el) => el.id.startsWith('auth-ref-'));
    const verifyNote = all('input').find((el) => el.id.startsWith('auth-note-'));
    await setFieldValue(refInput, 'NDMC-INSP-2026-99');
    await setFieldValue(verifyNote, 'Replaced pivot pin and handle grip; tested stable.');
    await click(buttonMatching('Confirm Verified Repaired'));
    expect($('[role="status"]')?.textContent).toContain('updated to Verified Repaired');
  });

  it('shows published vs unpublished authority inspection history and recovers from corrupt storage', async () => {
    await renderBoard();

    // Filter to Lodhi Gardens (initially has no published authority inspections)
    await setFieldValue($('#per-filter-park'), 'park_dl_nd_001');
    expect(host.textContent).toContain(
      'No inspection history has been published by the authority'
    );

    // Filter to Cubbon Park (has published authority inspection)
    await setFieldValue($('#per-filter-park'), 'park_ka_blr_001');
    expect(host.textContent).toContain('HORT-INSP-2026-412');

    // Unmount and re-render with corrupt localStorage to verify failure-state recovery
    act(() => root.unmount());
    host.remove();
    localStorage.setItem(PARK_EQUIPMENT_REPAIR_STORAGE_KEY, '{corrupt');
    await renderBoard();
    expect($('[role="alert"]')?.textContent).toContain('could not be read');
  });

  it('defines mobile-first responsive breakpoints and 44px minimum touch targets in CSS', () => {
    const css = readFileSync(
      resolve(cwd(), 'src/pages/ParkEquipmentRepairBoard.css'),
      'utf8'
    );
    expect(css).toContain('grid-template-columns: 1fr');
    expect(css).toContain('@media (min-width: 768px)');
    expect(css).toContain('@media (min-width: 1024px)');
    expect(css).toContain('min-height: 44px');
    expect(css).toContain(':focus-visible');
  });
});
