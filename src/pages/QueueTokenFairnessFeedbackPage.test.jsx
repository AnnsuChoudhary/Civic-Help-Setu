// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import QueueTokenFairnessFeedbackPage from './QueueTokenFairnessFeedbackPage.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root;
let host;

function renderPage(props = {}) {
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  act(() => {
    root.render(<QueueTokenFairnessFeedbackPage {...props} />);
  });
}

function setControlValue(node, value) {
  act(() => {
    const proto = Object.getPrototypeOf(node);
    const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
    descriptor.set.call(node, value);
    node.dispatchEvent(new Event(node.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  });
}

function clickElement(node) {
  act(() => {
    node.click();
  });
}

describe('QueueTokenFairnessFeedbackPage (#3589)', () => {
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

  it('meets semantic accessibility requirements for landmarks, labels, fieldsets, and official links', () => {
    renderPage({ initialRecords: [] });

    expect(host.querySelector('main')).not.toBeNull();
    expect(host.querySelectorAll('h1')).toHaveLength(1);
    expect(host.querySelector('fieldset legend')?.textContent).toContain('Accessibility Issues Observed');

    const controls = [...host.querySelectorAll('input, select, textarea')];
    for (const control of controls) {
      if (control.type === 'checkbox') {
        expect(control.closest('label')).not.toBeNull();
      } else {
        expect(control.id).toBeTruthy();
        expect(host.querySelector(`label[for="${control.id}"]`)).not.toBeNull();
      }
    }

    const externalLinks = [...host.querySelectorAll('a[target="_blank"]')];
    expect(externalLinks.length).toBeGreaterThan(0);
    for (const link of externalLinks) {
      expect(link.getAttribute('href')).toMatch(/^https:\/\//);
      expect(link.getAttribute('rel')).toContain('noopener');
      expect(link.getAttribute('rel')).toContain('noreferrer');
    }
  });

  it('shows accessible validation errors and blocks PII or token numbers live and on submit', () => {
    renderPage({ initialRecords: [] });

    // Submit without selecting any accessibility observation
    clickElement(host.querySelector('button[type="submit"]'));
    const alert = host.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain('Select at least one accessibility observation');

    // Enter a token number in the optional barrier note
    const noteArea = host.querySelector('#qtf-barrier-note');
    setControlValue(noteArea, 'Token #105 was skipped before seniors');
    expect(host.textContent).toContain('Token or slip number detected');

    const checkboxes = [...host.querySelectorAll('input[type="checkbox"]')];
    clickElement(checkboxes[0]);
    clickElement(host.querySelector('button[type="submit"]'));

    expect(noteArea.getAttribute('aria-invalid')).toBe('true');
    expect(host.textContent).toContain('Could not submit feedback');
  });

  it('allows anonymous submission, generates printable visit note, and handles print fallback', () => {
    const originalPrint = window.print;
    window.print = undefined;

    try {
      renderPage({ initialRecords: [] });

      const checkboxes = [...host.querySelectorAll('input[type="checkbox"]')];
      clickElement(checkboxes[0]); // missing priority seating
      clickElement(checkboxes[1]); // unclear announcements
      setControlValue(host.querySelector('#qtf-barrier-note'), 'No display screen at counter.');

      clickElement(host.querySelector('button[type="submit"]'));

      expect(host.querySelector('[role="status"]').textContent).toContain(
        'Anonymous queue feedback recorded'
      );
      const printableNote = host.querySelector('[aria-label="Printable anonymous visit note"]');
      expect(printableNote).not.toBeNull();
      expect(printableNote.textContent).toContain('Missing or occupied priority seating');
      expect(printableNote.textContent).toContain('Helpline: 1076');

      const printBtn = [...host.querySelectorAll('button')].find((b) =>
        b.textContent.includes('Print Visit Note')
      );
      clickElement(printBtn);
      expect(host.textContent).toContain('Use Ctrl+P (or Cmd+P)');
    } finally {
      window.print = originalPrint;
    }
  });

  it('keeps trends suppressed below 5 reports and unlocks once the 5th anonymous report arrives', () => {
    const fourReports = Array.from({ length: 4 }, () => ({
      officeId: 'delhi-south-collectorate',
      officeName: 'District Magistrate Office - South Delhi',
      serviceCounter: 'certificates',
      visitMonth: '2026-12',
      waitBand: '30_60',
      tokenProcess: 'manual_slip_unclear',
      accessibilityIssues: ['missing_priority_seating'],
    }));

    renderPage({ initialRecords: fourReports });

    expect(host.textContent).toContain('Privacy Threshold Not Met (< 5 (suppressed))');
    expect(host.textContent).not.toContain('Approximate Wait Bands');

    // Submit 5th anonymous report
    clickElement(host.querySelector('input[type="checkbox"]'));
    clickElement(host.querySelector('button[type="submit"]'));

    expect(host.textContent).toContain('5 anonymous reports');
    expect(host.textContent).toContain('Approximate Wait Bands');
    expect(host.textContent).toContain('Reported Accessibility Issues');
  });

  it('still provides printable visit note if browser storage fails during save', () => {
    const failingStorage = {
      getItem: () => '[]',
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };

    renderPage({ storage: failingStorage });
    clickElement(host.querySelector('input[type="checkbox"]'));
    clickElement(host.querySelector('button[type="submit"]'));

    expect(host.textContent).toContain('Unable to save to browser storage');
    expect(host.querySelector('[aria-label="Printable anonymous visit note"]')).not.toBeNull();
  });

  it('defines responsive mobile breakpoints, touch target sizes, and print rules in CSS', () => {
    const cssPath = resolve('src/pages/QueueTokenFairnessFeedbackPage.css');
    const css = readFileSync(cssPath, 'utf8');

    expect(css).toContain('@media (max-width: 900px)');
    expect(css).toContain('@media (max-width: 640px)');
    expect(css).toContain('min-height: 2.75rem');
    expect(css).toContain('@media print');
    expect(css).toContain('.qtf-no-print');
  });
});
