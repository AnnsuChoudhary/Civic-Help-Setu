// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import HeatwaveActionDashboardPage from './HeatwaveActionDashboardPage.jsx';
import { resetHeatwaveActionStorageForTesting } from '../services/heatwaveActionDashboardService.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root;
let host;

function renderDashboard() {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root.render(<HeatwaveActionDashboardPage />);
  });
}

function changeSelect(selector, value) {
  const el = host.querySelector(selector);
  expect(el).not.toBeNull();
  act(() => {
    el.value = value;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

function setInputValue(selector, value) {
  const el = host.querySelector(selector);
  expect(el).not.toBeNull();
  const proto = Object.getPrototypeOf(el);
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
  act(() => {
    if (descriptor?.set) {
      descriptor.set.call(el, value);
    } else {
      el.value = value;
    }
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

function clickTab(tabId) {
  const el = host.querySelector(`#${tabId}`);
  expect(el).not.toBeNull();
  act(() => {
    el.click();
  });
}

describe('HeatwaveActionDashboardPage (#3813)', () => {
  beforeEach(() => {
    resetHeatwaveActionStorageForTesting();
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
  });

  it('renders accessible landmarks, official vs stale/conflict alerts, and source metadata', () => {
    renderDashboard();

    expect(host.querySelector('main')).not.toBeNull();
    expect(host.querySelector('[role="tablist"]')).not.toBeNull();
    expect(host.textContent).toContain('Heatwave Relief, Cooling-Shelter & Worker Protection Dashboard');
    expect(host.textContent).toContain('Conflicting Official Bulletins Detected');
    expect(host.textContent).toContain('Stale & Outdated Data Alerts');
    expect(host.textContent).toContain('Charbagh Municipal Cooling Hall & Transit Shelter');
  });

  it('supports keyboard ArrowRight / ArrowLeft / Home / End navigation across tabs', () => {
    renderDashboard();

    const overviewTab = host.querySelector('#tab-overview');
    act(() => {
      overviewTab.focus();
      overviewTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(host.querySelector('#tab-workers').getAttribute('aria-selected')).toBe('true');

    const workersTab = host.querySelector('#tab-workers');
    act(() => {
      workersTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    });
    expect(host.querySelector('#tab-review').getAttribute('aria-selected')).toBe('true');

    const reviewTab = host.querySelector('#tab-review');
    act(() => {
      reviewTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    });
    expect(host.querySelector('#tab-overview').getAttribute('aria-selected')).toBe('true');
  });

  it('switches jurisdictions, renders unavailable state cleanly, and displays error banner for unknown jurisdiction', () => {
    renderDashboard();

    changeSelect('#hw-jurisdiction-select', 'OD-SAMBALPUR');
    expect(host.querySelector('[data-testid="unavailable-records-card"]')).not.toBeNull();
    expect(host.textContent).toContain('Unavailable in current authoritative sources');

    changeSelect('#hw-jurisdiction-select', 'INVALID-JURISDICTION');
    expect(host.querySelector('[data-testid="jurisdiction-error-banner"]')).not.toBeNull();
    expect(host.textContent).toContain('UNKNOWN_JURISDICTION');
  });

  it('supports multilingual switching and low-bandwidth mode toggle', () => {
    renderDashboard();

    changeSelect('#hw-language-select', 'hi');
    expect(host.textContent).toContain('हीटवेव राहत, कूलिंग-शेल्टर और श्रमिक सुरक्षा एक्शन डैशबोर्ड');

    const lowBwCheckbox = Array.from(host.querySelectorAll('input[type="checkbox"]')).find((cb) =>
      cb.parentElement?.textContent?.includes('लो-बैंडविड्थ मोड')
    );
    expect(lowBwCheckbox).toBeTruthy();
    act(() => {
      lowBwCheckbox.click();
    });
    expect(host.querySelector('[data-testid="low-bandwidth-summary"]')).not.toBeNull();
  });

  it('enforces PII rejection and privacy-by-default on correction reports, plus milestone chronology and review queue', () => {
    renderDashboard();

    // Tab 4: Correction report
    clickTab('tab-report');
    setInputValue('#hw-report-note', 'Contact gatekeeper on 9876543210');
    act(() => {
      host.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(host.textContent).toContain('REAL_PHONE_DETECTED');

    // Clean private report
    setInputValue('#hw-report-note', 'Water dispenser pump needs repair at south entrance.');
    act(() => {
      host.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(host.textContent).toContain('private / private_draft');

    // Tab 5: Milestones & export preview
    clickTab('tab-chronology');
    setInputValue('#hw-ms-title', 'Logged afternoon rest period compliance check');
    act(() => {
      host.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(host.textContent).toContain('Logged afternoon rest period compliance check');

    const jsonBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Download JSON Chronology')
    );
    act(() => {
      jsonBtn.click();
    });
    expect(host.querySelector('[data-testid="chronology-export-preview"]').textContent).toContain(
      'Logged afternoon rest period compliance check'
    );

    // Tab 6: Human review queue & audit history
    clickTab('tab-review');
    setInputValue('#hw-review-rationale', 'Verified with district control room log.');
    const resolveBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Resolve Conflict')
    );
    expect(resolveBtn).toBeTruthy();
    act(() => {
      resolveBtn.click();
    });
    expect(host.textContent).toContain('resolve_conflict');
    expect(host.textContent).toContain('Verified with district control room log.');
  });
});
