// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import WaterStandpostRepairWorkspace from './WaterStandpostRepairWorkspace.jsx';

let container;
let root;

const flush = async () => {
  for (let i = 0; i < 6; i += 1) {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
  }
};

const renderWorkspace = async (props = {}) => {
  await act(async () => {
    root.render(
      <MemoryRouter>
        <WaterStandpostRepairWorkspace {...props} />
      </MemoryRouter>
    );
  });
  await flush();
};

const setFieldValue = async (el, value) => {
  const proto =
    el.tagName === 'TEXTAREA'
      ? HTMLTextAreaElement.prototype
      : el.tagName === 'SELECT'
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;
  await act(async () => {
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
    el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  });
};

const submitForm = async (form) => {
  await act(async () => {
    form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }));
  });
  await flush();
};

const findButton = (label) =>
  Array.from(container.querySelectorAll('button')).find((b) => b.textContent.includes(label));

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const store = new Map();
  vi.stubGlobal('localStorage', {
    getItem: vi.fn((k) => (store.has(k) ? store.get(k) : null)),
    setItem: vi.fn((k, v) => store.set(k, String(v))),
    removeItem: vi.fn((k) => store.delete(k)),
    clear: vi.fn(() => store.clear()),
  });

  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.restoreAllMocks();
});

describe('WaterStandpostRepairWorkspace (#3604)', () => {
  it('renders loading state, error state with retry recovery, and no-login intake form', async () => {
    let rejectFirst;
    let attempt = 0;
    const loader = () => {
      attempt += 1;
      if (attempt === 1) {
        return new Promise((_resolve, reject) => {
          rejectFirst = reject;
        });
      }
      return Promise.resolve({ consent: false, reports: [] });
    };

    await act(async () => {
      root.render(
        <MemoryRouter>
          <WaterStandpostRepairWorkspace initialLoader={loader} />
        </MemoryRouter>
      );
    });
    expect(container.textContent).toContain('Loading public water standpost repair tracker');

    await act(async () => {
      rejectFirst(new Error('Local store unavailable'));
    });
    await flush();

    const alert = container.querySelector('[role="alert"]');
    expect(alert.textContent).toContain('Local store unavailable');

    await act(async () => {
      findButton('Retry').click();
    });
    await flush();

    expect(container.querySelector('h1').textContent).toContain('Public Drinking-Water Standpost Repair');
    expect(container.textContent).toContain('No Login & Zero Household Consumption Data');
    expect(container.textContent).toContain('Official source:');
    expect(container.textContent).toContain('Verification date:');
  });

  it('validates empty submissions and blocks household consumption or personal data', async () => {
    await renderWorkspace();

    const form = container.querySelector('form');
    await submitForm(form);
    expect(container.querySelector('[role="alert"]').textContent).toContain('ward number');

    await setFieldValue(container.querySelector('#wsr-ward'), 'Ward 78, Karol Bagh');
    await setFieldValue(container.querySelector('#wsr-landmark'), 'Outside Public School Gate');
    await setFieldValue(container.querySelector('#wsr-notes'), 'Consumer K-No 1234567890 meter reading 80');
    await submitForm(form);

    expect(container.textContent).toContain('Do not enter household consumption data');

    await setFieldValue(container.querySelector('#wsr-notes'), 'Contact 9876543210 near standpost');
    await submitForm(form);
    expect(container.textContent).toContain('Remove personal data');
  });

  it('clearly labels unverified jurisdictions without fabricating contacts or deadlines', async () => {
    await renderWorkspace();

    await setFieldValue(container.querySelector('#wsr-jurisdiction'), 'unverified-other');
    expect(container.textContent).toContain('Unverified / Unknown Jurisdiction');
    expect(container.textContent).toContain('never assume a repair deadline');
  });

  it('submits a report without login, tracks acknowledgement -> repair visit -> resident confirmation, and supports correction & deletion', async () => {
    await renderWorkspace();

    await setFieldValue(container.querySelector('#wsr-ward'), 'Ward 78, Karol Bagh');
    await setFieldValue(container.querySelector('#wsr-landmark'), 'Outside Community Park North Gate');
    await setFieldValue(container.querySelector('#wsr-issue-type'), 'inaccessible_point');
    await setFieldValue(container.querySelector('#wsr-barrier'), 'missing_ramp_step');
    await setFieldValue(container.querySelector('#wsr-notes'), 'Broken concrete step makes standpost inaccessible.');

    await submitForm(container.querySelector('form'));

    // Automatically switches to Track & Manage Reports tab
    expect(container.textContent).toContain('Ward 78, Karol Bagh');
    expect(container.textContent).toContain('Status: Report Logged');

    // 1. Record Acknowledgement
    await act(async () => {
      findButton('Record Acknowledgement').click();
    });
    const ackForm = container.querySelector('form[aria-label="Record authority acknowledgement"]');
    await setFieldValue(ackForm.querySelector('input[id^="ack-docket-"]'), 'DJB-2026-9911');
    await submitForm(ackForm);
    expect(container.textContent).toContain('Status: Authority Acknowledged');
    expect(container.textContent).toContain('Ref: DJB-2026-9911');

    // 2. Log Repair Visit
    await act(async () => {
      findButton('Log Repair Visit').click();
    });
    const visitForm = container.querySelector('form[aria-label="Log repair visit"]');
    await submitForm(visitForm);
    expect(container.textContent).toContain('Status: Repair Visit Logged');

    // 3. Resident Confirmation
    await act(async () => {
      findButton('Resident Confirmation').click();
    });
    const confirmForm = container.querySelector('form[aria-label="Resident confirmation"]');
    await submitForm(confirmForm);
    expect(container.textContent).toContain('Status: Resident Confirmed');

    // 4. Correct / Edit report details
    await act(async () => {
      findButton('Correct / Edit').click();
    });
    const editForm = container.querySelector('form[aria-label="Correct report details"]');
    await setFieldValue(editForm.querySelector('input[id^="edit-landmark-"]'), 'Outside Community Park East Gate');
    await submitForm(editForm);
    expect(container.textContent).toContain('Outside Community Park East Gate');

    // 5. Delete report and verify empty state
    await act(async () => {
      findButton('Delete').click();
    });
    await act(async () => {
      findButton('Confirm Delete').click();
    });
    expect(container.textContent).toContain('No standpost repair reports logged yet');
  });

  it('supports keyboard tab switching, consent-gated storage, and labels every visible form control', async () => {
    await renderWorkspace();

    // Every input/select/textarea has an associated label
    const unlabeled = Array.from(container.querySelectorAll('input, select, textarea')).filter(
      (el) => !el.closest('label') && !el.getAttribute('aria-label') && !(el.id && container.querySelector(`label[for="${el.id}"]`))
    );
    expect(unlabeled).toHaveLength(0);

    // Enable device storage consent
    await act(async () => {
      findButton('Save Reports on This Device').click();
    });
    expect(localStorage.setItem).toHaveBeenCalled();

    // Keyboard ArrowRight switches tab to Track, then Authorities
    const reportTab = container.querySelector('#wsr-tab-report');
    await act(async () => {
      reportTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(container.querySelector('#wsr-tab-track').getAttribute('aria-selected')).toBe('true');

    await act(async () => {
      container.querySelector('#wsr-tab-track').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(container.querySelector('#wsr-tab-authorities').getAttribute('aria-selected')).toBe('true');
    expect(container.textContent).toContain('Delhi Jal Board (DJB)');

    // Filter authorities to trigger empty state
    await setFieldValue(container.querySelector('#wsr-auth-search'), 'no-such-city-xyz');
    expect(container.textContent).toContain('No verified municipal water authority matched');
  });
});
