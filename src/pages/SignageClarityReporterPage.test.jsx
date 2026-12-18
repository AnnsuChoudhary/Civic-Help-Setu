// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import SignageClarityReporterPage from './SignageClarityReporterPage.jsx';
import { SIGNAGE_STORAGE_KEY } from '../services/signageClarityReporterStorage.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const TEST_BUILDINGS = [
  {
    id: 'delhi-south-collectorate',
    name: 'District Magistrate Office - South Delhi',
    officeType: 'Tehsil / Collectorate',
    jurisdiction: 'New Delhi, South Delhi, Delhi',
    state: 'Delhi',
    district: 'South Delhi',
    address: 'MB Road, Saket, New Delhi',
    adminOffice: {
      unitName: 'Building Administration — Shri R. K. Sharma (Sub-Divisional Magistrate)',
      phone: '+91 11 2953 5025',
      email: 'dmsouth.delhi@nic.in',
      portalUrl: 'https://edistrict.delhigovt.nic.in',
      routingMethod: 'directory_verified_desk',
    },
    officialSource: {
      verifiedBy: 'Delhi Social Welfare Dept & District Audit',
      verificationDate: '2026-10-01',
      sourceUrl: 'https://edistrict.delhigovt.nic.in/accessibility-audit',
      isStale: false,
      sourceKind: 'official_directory',
    },
    signageBaseline: {
      supportedLanguages: ['Hindi', 'English'],
      brailleSignage: 'absent',
      tactilePaving: 'unknown',
    },
  },
];

function makeMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: vi.fn((k) => (map.has(k) ? map.get(k) : null)),
    setItem: vi.fn((k, v) => map.set(k, String(v))),
    removeItem: vi.fn((k) => map.delete(k)),
  };
}

let host;
let root;

function mount(node) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root.render(node);
  });
}

function setInputValue(el, value) {
  const proto =
    el instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : el instanceof HTMLSelectElement
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  setter.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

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

describe('SignageClarityReporterPage (#3621)', () => {
  it('renders loading, error with retry, and empty states cleanly', () => {
    mount(<SignageClarityReporterPage buildings={TEST_BUILDINGS} initialLoading storage={makeMemoryStorage()} />);
    expect(host.textContent).toContain('Loading public office signage directory');

    act(() => root.unmount());
    host.remove();

    mount(
      <SignageClarityReporterPage
        buildings={TEST_BUILDINGS}
        initialError="Directory unavailable"
        storage={makeMemoryStorage()}
      />,
    );
    expect(host.querySelector('[role="alert"]').textContent).toContain('Directory unavailable');
    const retryBtn = [...host.querySelectorAll('button')].find((b) => b.textContent.includes('Retry loading'));
    expect(retryBtn).toBeTruthy();

    act(() => retryBtn.click());
    expect(host.textContent).toContain('No signage clarity reports stored on this device yet');
    expect(host.textContent).toContain('Delhi Social Welfare Dept & District Audit');
    expect(host.textContent).toContain('2026-10-01');
  });

  it('displays jurisdiction, official sources, verification dates, and unknown labels without fabricating', () => {
    const unknownBuilding = {
      ...TEST_BUILDINGS[0],
      id: 'unknown-office',
      name: 'Unverified Tehsil Office',
      adminOffice: {
        unitName: 'Building Administration (Desk name unknown)',
        phone: null,
        email: null,
        portalUrl: null,
        routingMethod: 'manual_facility_desk',
      },
      officialSource: {
        verifiedBy: null,
        verificationDate: null,
        sourceUrl: null,
        isStale: true,
        sourceKind: 'unverified_record',
      },
      signageBaseline: { supportedLanguages: null, brailleSignage: 'unknown', tactilePaving: 'unknown' },
    };

    mount(<SignageClarityReporterPage buildings={[unknownBuilding]} storage={makeMemoryStorage()} />);
    expect(host.textContent).toContain('New Delhi, South Delhi, Delhi');
    expect(host.textContent).toContain('Unknown (not recorded)');
    expect(host.textContent).toContain('Unknown (no official URL recorded)');
    expect(host.textContent).toContain('Needs re-verification');
  });

  it('validates input, blocks visitor case details, submits report, and allows correction and deletion', () => {
    const storage = makeMemoryStorage();
    mount(<SignageClarityReporterPage buildings={TEST_BUILDINGS} storage={storage} />);

    // Trigger validation error with personal case detail
    act(() => {
      setInputValue(host.querySelector('#scr-counter'), 'Counter 3');
      setInputValue(host.querySelector('#scr-description'), 'My application SRV-987654 is waiting at Counter 3.');
    });
    act(() => {
      host.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(host.textContent).toContain('Remove personal or visitor case details');

    // Submit valid factual report
    act(() => {
      setInputValue(
        host.querySelector('#scr-description'),
        'Corridor arrow at Ground Floor lift lobby points wrong way for Counter 3.',
      );
    });
    act(() => {
      host.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });

    expect(host.textContent).toContain('Stored Reports & Correction Tracker (1)');
    expect(host.textContent).toContain('Routed to Building Administration');
    expect(storage.setItem).toHaveBeenCalled();

    // Correct stored report
    const editBtn = [...host.querySelectorAll('button')].find((b) => b.textContent.includes('Correct Report'));
    act(() => editBtn.click());
    const editCounter = host.querySelector('input[id^="edit-counter-"]');
    act(() => setInputValue(editCounter, 'Counter 3B'));
    const saveBtn = [...host.querySelectorAll('button')].find((b) => b.textContent.includes('Save Correction'));
    act(() => saveBtn.click());
    expect(host.textContent).toContain('Counter 3B');

    // Building Admin review status transition
    const adminToggle = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Building Admin Review Mode'),
    );
    act(() => adminToggle.click());
    const adminNote = host.querySelector('input[id^="admin-note-"]');
    act(() => setInputValue(adminNote, 'Facility manager scheduled bilingual board replacement.'));
    const updateBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Update Correction Status'),
    );
    act(() => updateBtn.click());
    expect(host.textContent).toContain('Acknowledged by Building Admin');

    // Delete individual report
    const delBtn = [...host.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Delete');
    act(() => delBtn.click());
    const confirmDelBtn = [...host.querySelectorAll('button')].find((b) => b.textContent.includes('Confirm Delete'));
    act(() => confirmDelBtn.click());
    expect(host.textContent).toContain('Stored Reports & Correction Tracker (0)');
  });

  it('shows corrupt storage alert with retry without erasing existing storage value', () => {
    const storage = makeMemoryStorage({ [SIGNAGE_STORAGE_KEY]: '{broken-json' });
    mount(<SignageClarityReporterPage buildings={TEST_BUILDINGS} storage={storage} />);
    expect(host.querySelector('[role="alert"]').textContent).toContain('could not be read');
    expect(storage.getItem(SIGNAGE_STORAGE_KEY)).toBe('{broken-json');
  });

  it('supports empty directory search state and clearing filters', () => {
    mount(<SignageClarityReporterPage buildings={TEST_BUILDINGS} storage={makeMemoryStorage()} />);
    act(() => {
      setInputValue(host.querySelector('#scr-building-search'), 'Nonexistent Building XYZ');
    });
    expect(host.textContent).toContain('No directory buildings matched your search');
    const clearBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Clear directory filters'),
    );
    act(() => clearBtn.click());
    expect(host.textContent).not.toContain('No directory buildings matched your search');
  });
});
