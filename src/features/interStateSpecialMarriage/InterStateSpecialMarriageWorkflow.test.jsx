// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import InterStateSpecialMarriageWorkflow from './InterStateSpecialMarriageWorkflow.jsx';
import { resetMemoryFallbackForTests } from './storage.js';

function renderWorkspace(props = {}) {
  return render(
    <MemoryRouter>
      <InterStateSpecialMarriageWorkflow {...props} />
    </MemoryRouter>,
  );
}

describe('InterStateSpecialMarriageWorkflow interactive UI (#6929)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetMemoryFallbackForTests();
  });

  afterEach(() => {
    cleanup();
  });

  it('supports keyboard tablist navigation, cross-state routing, UP conflict notice, and safety escalation jump', () => {
    renderWorkspace();

    const plannerTab = screen.getByRole('tab', { name: /1\. Jurisdiction & Authority/i });
    const docsTab = screen.getByRole('tab', { name: /2\. Checklist & Stages/i });

    plannerTab.focus();
    fireEvent.keyDown(plannerTab, { key: 'ArrowRight' });
    expect(docsTab.getAttribute('aria-selected')).toBe('true');
    expect(
      screen.getByRole('heading', { name: /Privacy-Safe Document Preparation & Process Stages/i }),
    ).toBeTruthy();

    fireEvent.keyDown(docsTab, { key: 'Home' });
    expect(plannerTab.getAttribute('aria-selected')).toBe('true');

    fireEvent.change(screen.getByLabelText(/Proposed Filing State \/ UT/i), {
      target: { value: 'UP' },
    });
    expect(screen.getByText(/Conflicting District Rules Noted in Uttar Pradesh/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Immediate Prior Residence/i), {
      target: { value: 'less_than_30_days' },
    });
    expect(screen.getByText(/30-Day Residence Threshold May Not Be Met Yet/i)).toBeTruthy();

    fireEvent.click(
      screen.getByLabelText(/Highlight safety, coercion, or notice-privacy guidance/i),
    );
    expect(screen.getByText(/Safety & Confidentiality Priority Activated/i)).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', { name: /Open Safety Helplines & Free Legal Aid/i }),
    );
    expect(screen.getByText(/National Emergency Response Support System: 112/i)).toBeTruthy();
  });

  it('updates checklist progress locally and shows empty state + reset in sources directory', () => {
    renderWorkspace({ initialTab: 'documents' });
    const firstCheckbox = screen.getByLabelText(/Age Proof for Both Parties/i);
    fireEvent.click(firstCheckbox);
    expect(firstCheckbox.checked).toBe(true);
    expect(screen.getByText(/1 \/ \d+ prepared/)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /3\. Official Sources/i }));
    fireEvent.change(screen.getByLabelText(/Search sources/i), {
      target: { value: 'zzz-not-found-zzz' },
    });
    expect(screen.getByText(/No matching official sources/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Reset Source Filters/i }));
    expect(screen.getByText(/Special Marriage Act, 1954/i)).toBeTruthy();
  });

  it('validates tracker form, redacts PII on save, loads illustrative samples, prepares correction draft, and clears data', () => {
    renderWorkspace({ initialTab: 'tracker' });
    expect(screen.getByText(/No local tracker entries yet/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Save to Local Tracker/i }));
    expect(
      screen.getByText(/Enter a masked reference code or a short factual label/i),
    ).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Masked Filing Reference/i), {
      target: { value: 'SMA-DL-2026-077' },
    });
    fireEvent.change(screen.getByLabelText(/Short Factual Preparation Label/i), {
      target: { value: 'Confirm other-district notice copy' },
    });
    fireEvent.change(screen.getByLabelText(/Private Notes/i), {
      target: { value: 'Party A: Meera Nair phone 9876543210 awaiting receipt' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save to Local Tracker/i }));

    expect(screen.getByText(/Auto-redacted sensitive patterns/i)).toBeTruthy();
    const table = screen.getByRole('table');
    expect(within(table).getByText('SMA-DL-2026-077')).toBeTruthy();
    expect(within(table).queryByText('9876543210')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Load Illustrative Samples/i }));
    expect(within(table).getByText('SAMPLE-SMA-DL-KA-01')).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/What changed or conflicts/i), {
      target: { value: 'Broken link reported via test@example.org for district notice.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Prepare Redacted Correction Draft/i }));
    expect(screen.getByText(/Draft Ready \(transmitted: false\)/i)).toBeTruthy();
    expect(screen.getByText(/\[REDACTED-EMAIL\]/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Clear Local Data/i }));
    expect(screen.getByText(/No local tracker entries yet/i)).toBeTruthy();
  });

  it('supports loading, error retry, offline banner, Hindi toggle, and compact print view', () => {
    const { rerender } = renderWorkspace({ initialLoadState: 'loading' });
    expect(screen.getByText(/Loading cross-state marriage guidance/i)).toBeTruthy();

    rerender(
      <MemoryRouter>
        <InterStateSpecialMarriageWorkflow simulateLoadError simulateOffline />
      </MemoryRouter>,
    );
    expect(screen.getByText(/Offline mode:/i)).toBeTruthy();
    expect(screen.getByText(/Could not load marriage procedures catalog/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    expect(
      screen.getByRole('heading', { name: /Guided Cross-State Authority & Procedure Finder/i }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'हिन्दी' }));
    expect(
      screen.getByText(/अंतर-राज्य विवाह पंजीकरण और विशेष विवाह प्रक्रियाएँ/i),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /संक्षिप्त \/ प्रिंट दृश्य/i }));
    expect(screen.getByRole('button', { name: /संक्षिप्त दृश्य बंद करें/i })).toBeTruthy();
  });
});
