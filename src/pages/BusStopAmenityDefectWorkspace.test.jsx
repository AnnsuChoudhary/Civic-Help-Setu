// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import BusStopAmenityDefectWorkspace from './BusStopAmenityDefectWorkspace.jsx';
import { createBusStopAmenityDefectsHandler } from '../../api/_lib/handlers/bus-stop-amenity-defects.js';
import { BusStopAmenityDefectStore } from '../services/busStopAmenityDefectService.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let host;
let root;
let store;
let apiHandler;
let failStopsOnce;

function mockResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

async function settle() {
  await act(async () => {
    for (let i = 0; i < 6; i += 1) {
      await new Promise((r) => setTimeout(r, 0));
    }
  });
}

async function renderPage() {
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  act(() => {
    root.render(<BusStopAmenityDefectWorkspace />);
  });
  await settle();
}

const $ = (selector) => host.querySelector(selector);
const all = (selector) => [...host.querySelectorAll(selector)];
const findButton = (text) => all('button').find((b) => b.textContent.includes(text));

async function setInputValue(el, value) {
  await act(async () => {
    const proto = Object.getPrototypeOf(el);
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
    el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await settle();
}

async function clickEl(el) {
  await act(async () => {
    el.click();
  });
  await settle();
}

beforeEach(() => {
  failStopsOnce = false;
  store = new BusStopAmenityDefectStore({
    now: () => new Date('2026-12-18T11:00:00.000Z'),
  });
  apiHandler = createBusStopAmenityDefectsHandler({ store });

  globalThis.fetch = vi.fn(async (url, init = {}) => {
    const parsedUrl = new URL(url, 'http://localhost');
    if (failStopsOnce && parsedUrl.pathname.endsWith('/stops')) {
      failStopsOnce = false;
      return mockResponse(503, { error: 'service_unavailable', message: 'Stop lookup temporarily unavailable.' });
    }
    const res = {
      statusCode: 200,
      body: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        this.body = payload;
        return this;
      },
    };
    await apiHandler(
      {
        method: init.method || 'GET',
        url: `${parsedUrl.pathname}${parsedUrl.search}`,
        headers: { 'x-forwarded-for': '127.0.0.1' },
        body: init.body ? JSON.parse(init.body) : undefined,
      },
      res
    );
    return mockResponse(res.statusCode, res.body);
  });
});

afterEach(() => {
  if (root) {
    act(() => root.unmount());
  }
  if (host) {
    host.remove();
  }
  vi.restoreAllMocks();
});

describe('BusStopAmenityDefectWorkspace (#3607)', () => {
  it('renders accessible labelled controls, verified source metadata, and anti-fabrication notices', async () => {
    await renderPage();
    expect($('h1').textContent).toContain('Public Bus Stop Amenity Defect Reporter');
    expect(host.textContent).toContain('https://mybmtc.karnataka.gov.in/');
    expect(host.textContent).toContain('Bengaluru, Karnataka');
    expect(host.textContent).toContain('2026-11-18');
    expect(host.textContent).toContain('Not specified / Unverified');

    for (const control of all('input, select, textarea')) {
      if (control.type === 'radio' || control.type === 'checkbox') {
        expect(control.closest('label')).toBeTruthy();
      } else {
        const labelled = control.closest('label') || (control.id && host.querySelector(`label[for="${control.id}"]`));
        expect(labelled, control.outerHTML).toBeTruthy();
      }
    }
  });

  it('shows error state with retry and empty state when no verified stops match', async () => {
    failStopsOnce = true;
    await renderPage();
    expect(host.textContent).toContain('Stop lookup temporarily unavailable.');

    const retryBtn = findButton('Retry stop lookup');
    expect(retryBtn).toBeTruthy();
    await clickEl(retryBtn);
    expect(host.textContent).toContain('Koramangala Water Tank Bus Stop');

    await setInputValue($('#bsad-stop-search'), 'ZZZ_NONEXISTENT_STOP');
    expect(host.textContent).toContain('No verified stops matched your search filters.');
  });

  it('labels authority ownership as Unknown / Unverified for unlisted stops and blocks PII / empty defects', async () => {
    await renderPage();
    await setInputValue($('#bsad-stop-mode'), 'unlisted');
    expect(host.textContent).toContain('Unknown / Unverified Authority');
    expect(host.textContent).toContain('ownership not guessed');

    // Submit empty form -> validation error
    await clickEl(findButton('Submit Amenity Defect Report'));
    expect($('[role="alert"]').textContent).toContain('Unlisted stop name or intersection must be at least 3 characters.');
    expect($('[role="alert"]').textContent).toContain('Select at least one missing or damaged bus-stop amenity.');

    // Fill stop name + tick seating + enter PII in note -> blocked
    await setInputValue($('#bsad-unlisted-name'), 'Sample Ring Road Bay');
    const seatingCheckbox = all('fieldset input[type="checkbox"]')[0];
    await clickEl(seatingCheckbox);
    await setInputValue($('#bsad-note'), 'Call 9876543210 for seating fix');
    await clickEl(findButton('Submit Amenity Defect Report'));
    expect($('[role="alert"]').textContent).toContain('sensitive personal identifiers');
  });

  it('submits a report, tracks its complaint reference, corrects it, and deletes stored data', async () => {
    await renderPage();

    // Select lighting amenity (4th amenity checkbox) and mark missing
    const checkboxes = all('fieldset input[type="checkbox"]');
    await clickEl(checkboxes[3]);
    await setInputValue($('#bsad-cond-lighting'), 'missing');
    await setInputValue($('#bsad-note'), 'Overhead LED fixture missing near shelter.');
    await setInputValue($('#bsad-external-ref'), 'BMTC/2026/9012');

    await clickEl(findButton('Submit Amenity Defect Report'));
    expect(host.textContent).toContain('BSR-20261218-0001');

    // Switch to Track, Correct & Delete tab
    await clickEl(findButton('Track, Correct & Delete'));
    expect(host.textContent).toContain('BSR-20261218-0001');
    expect(host.textContent).toContain('BMTC/2026/9012');

    // Correct the report
    await clickEl(findButton('Correct / Update BSR-20261218-0001'));
    await setInputValue($('#edit-status-BSR-20261218-0001'), 'portal_submitted');
    await setInputValue($('#edit-note-BSR-20261218-0001'), 'Updated: submitted to official portal.');
    await clickEl(findButton('Save correction'));

    expect(host.textContent).toContain('Updated report BSR-20261218-0001.');
    expect(host.textContent).toContain('Submitted to Official Portal');

    // Delete the report
    await clickEl(findButton('Delete BSR-20261218-0001'));
    expect(host.textContent).toContain('Deleted report BSR-20261218-0001');
    expect(host.textContent).toContain('No complaint references match your current filter.');
  });
});
