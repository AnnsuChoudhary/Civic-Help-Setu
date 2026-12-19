// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import LibraryFacilityFeedbackPage from './LibraryFacilityFeedbackPage.jsx';
import { CUSTOM_LIBRARY_ID, UNKNOWN_LABEL } from '../services/libraryFacilityFeedbackService.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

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

function setField(el, value) {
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

describe('LibraryFacilityFeedbackPage (#3615)', () => {
  it('renders loading, error with retry, and filtered empty states cleanly', () => {
    mount(<LibraryFacilityFeedbackPage initialLoading storage={makeMemoryStorage()} />);
    expect(host.textContent).toContain('Loading public library directory');

    act(() => root.unmount());
    host.remove();

    mount(<LibraryFacilityFeedbackPage initialError="Registry offline" storage={makeMemoryStorage()} />);
    expect(host.querySelector('[role="alert"]').textContent).toContain('Registry offline');
    const retryBtn = [...host.querySelectorAll('button')].find((b) => b.textContent.includes('Retry'));
    expect(retryBtn).toBeTruthy();

    act(() => {
      retryBtn.click();
    });
    expect(host.textContent).toContain('Loading public library directory');
  });

  it('displays jurisdiction, official sources, verification dates, and explicit Unknown labels', () => {
    mount(<LibraryFacilityFeedbackPage storage={makeMemoryStorage()} />);

    expect(host.textContent).toContain('Zero Reading-History & Minimal-Data Guarantee');
    expect(host.textContent).toContain('Delhi Public Library - Central Library');
    expect(host.textContent).toContain('Jurisdiction: Central Delhi, Delhi');
    expect(host.textContent).toContain('October 15, 2026');
    expect(host.textContent).toContain(UNKNOWN_LABEL);
    expect(host.textContent).toContain('Rights of Persons with Disabilities (RPwD) Act, 2016');

    const searchInput = host.querySelector('#lib-search-input');
    act(() => {
      setField(searchInput, 'NonexistentLibraryXYZ');
    });
    expect(host.textContent).toContain('No verified libraries match your filter.');

    const resetBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Reset Library Filters'),
    );
    act(() => {
      resetBtn.click();
    });
    expect(host.textContent).toContain('Delhi Public Library - Central Library');
  });

  it('blocks personal info / borrowing history and validates required fields with accessible alert summary', () => {
    mount(<LibraryFacilityFeedbackPage storage={makeMemoryStorage()} />);

    const form = host.querySelector('form');
    act(() => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });

    const summary = host.querySelector('.library-fb-error-summary');
    expect(summary).toBeTruthy();
    expect(summary.getAttribute('role')).toBe('alert');
    expect(summary.textContent).toContain('Specify the floor or zone');

    const zoneInput = host.querySelector('#fb-location-zone');
    const descInput = host.querySelector('#fb-description');
    act(() => {
      setField(zoneInput, '1st Floor Reading Room');
      setField(descInput, 'My borrowing history is wrong and my phone is 9876543210');
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });

    expect(host.querySelector('.library-fb-error-summary').textContent).toContain('protect privacy');
  });

  it('supports anonymous submission, authority slip generation, status tracking, correction, and deletion with consent', () => {
    const storage = makeMemoryStorage();
    mount(<LibraryFacilityFeedbackPage storage={storage} />);

    // Enable on-device consent
    const consentBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Enable On-Device Save Consent'),
    );
    act(() => {
      consentBtn.click();
    });

    const categorySelect = host.querySelector('#fb-category');
    const zoneInput = host.querySelector('#fb-location-zone');
    const descInput = host.querySelector('#fb-description');
    const form = host.querySelector('form');

    act(() => {
      setField(categorySelect, 'drinking_water');
      setField(zoneInput, 'Ground Floor Lobby');
      setField(descInput, 'Drinking water cooler is dry and tap lever is broken.');
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });

    expect(host.textContent).toContain('Latest Privacy-Minimised Feedback Slip');
    expect(host.textContent).toContain('Drinking Water');
    expect(host.textContent).toContain('Ground Floor Lobby');
    expect(host.textContent).toContain('Authority Channel Linked');

    // Correct record
    const correctBtn = [...host.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Correct');
    act(() => {
      correctBtn.click();
    });
    const editZone = host.querySelector('input[id^="edit-zone-"]');
    act(() => {
      setField(editZone, 'Ground Floor West Lobby');
    });
    const saveCorrectionBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Save Correction'),
    );
    act(() => {
      saveCorrectionBtn.click();
    });
    expect(host.textContent).toContain('Ground Floor West Lobby');

    // Update status -> Acknowledged
    const updateStatusBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Update Status'),
    );
    act(() => {
      updateStatusBtn.click();
    });
    const ackInput = host.querySelector('input[id^="tr-ack-"]');
    act(() => {
      setField(ackInput, 'DPL-ACK-88');
    });
    const applyBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Apply Status Update'),
    );
    act(() => {
      applyBtn.click();
    });
    expect(host.textContent).toContain('DPL-ACK-88');
    expect(host.textContent).toContain('Acknowledged by Library Authority');

    // Delete record
    const deleteBtn = [...host.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Delete');
    act(() => {
      deleteBtn.click();
    });
    const confirmDeleteBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Confirm Delete'),
    );
    act(() => {
      confirmDeleteBtn.click();
    });
    expect(host.textContent).toContain('No facility feedback records to display.');

    // Custom unlisted library option marks authority contact as Unknown
    const customRadio = [...host.querySelectorAll('[role="radio"]')].find((b) =>
      b.textContent.includes('Custom / Unlisted Public Library'),
    );
    act(() => {
      customRadio.click();
    });
    expect(host.textContent).toContain(`Unlisted Library — Authority Contact: ${UNKNOWN_LABEL}`);
    expect(CUSTOM_LIBRARY_ID).toBe('custom-unlisted-library');
  });
});
