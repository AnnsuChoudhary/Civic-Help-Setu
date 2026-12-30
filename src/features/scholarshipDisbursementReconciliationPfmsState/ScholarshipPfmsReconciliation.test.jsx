// @vitest-environment jsdom
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ScholarshipPfmsReconciliation from './ScholarshipPfmsReconciliation.jsx';
import { resetMemoryFallbackForTests } from './storage.js';

function renderWorkspace(props = {}) {
  return render(
    <MemoryRouter>
      <ScholarshipPfmsReconciliation {...props} />
    </MemoryRouter>,
  );
}

describe('ScholarshipPfmsReconciliation interactive UI (#6938)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetMemoryFallbackForTests();
  });

  afterEach(() => {
    cleanup();
  });

  it('supports keyboard tab navigation and updates jurisdiction guidance and cautions', () => {
    renderWorkspace();
    const pathwayTab = screen.getByRole('tab', { name: /1\. Pathway & Authority/i });
    const docsTab = screen.getByRole('tab', { name: /2\. Checklist & Stages/i });

    pathwayTab.focus();
    fireEvent.keyDown(pathwayTab, { key: 'ArrowRight' });
    expect(docsTab.getAttribute('aria-selected')).toBe('true');
    expect(
      screen.getByRole('heading', { name: /Privacy-Safe Document Checklist & Process Stages/i }),
    ).toBeTruthy();

    fireEvent.keyDown(docsTab, { key: 'Home' });
    expect(pathwayTab.getAttribute('aria-selected')).toBe('true');

    fireEvent.change(screen.getByLabelText(/State \/ Union Territory/i), {
      target: { value: 'UP' },
    });
    expect(screen.getByText(/Transparent data notice/i)).toBeTruthy();
    expect(screen.getByText(/District Social Welfare Officer \(DWO\)/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Local Body \/ Community Tier/i), {
      target: { value: 'municipal_corporation' },
    });
    expect(screen.getByText(/Urban Local Body/i)).toBeTruthy();
  });

  it('toggles document checklist locally and clears it cleanly', () => {
    renderWorkspace({ initialTab: 'documents' });
    const box = screen.getByLabelText(/Masked application acknowledgement/i);
    fireEvent.click(box);
    expect(box.checked).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /Clear Checklist/i }));
    expect(box.checked).toBe(false);
  });

  it('shows empty state and reset button when source directory filters match nothing', () => {
    renderWorkspace({ initialTab: 'sources' });
    fireEvent.change(screen.getByLabelText(/Search sources/i), {
      target: { value: 'zzz-no-match-zzz' },
    });
    expect(screen.getByText(/No matching official sources/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Reset Source Filters/i }));
    expect(screen.getByText(/National Scholarship Portal \(NSP\)/i)).toBeTruthy();
  });

  it('validates masked ref, redacts PII, loads samples, previews safe CSV, and drafts correction', () => {
    renderWorkspace({ initialTab: 'register' });
    expect(screen.getByText(/No reconciliation entries saved locally/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Masked Case Reference/i), {
      target: { value: '9876543210' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save to Local Register/i }));
    expect(screen.getByRole('alert').textContent).toContain('Mask middle digits');

    fireEvent.change(screen.getByLabelText(/Masked Case Reference/i), {
      target: { value: 'SCH-MH-2026-XX41' },
    });
    fireEvent.change(screen.getByLabelText(/Follow-Up Notes/i), {
      target: { value: 'Student: Kiran Rao phone 9876543210 IFSC SBIN0001234 awaiting PFMS bill' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save to Local Register/i }));

    expect(screen.getByText(/Auto-redacted sensitive patterns/i)).toBeTruthy();
    const table = screen.getByRole('table');
    expect(within(table).getByText('SCH-MH-2026-XX41')).toBeTruthy();
    expect(within(table).getByText(/\[REDACTED-NAME\]/)).toBeTruthy();
    expect(within(table).getByText(/\[REDACTED-IFSC\]/)).toBeTruthy();
    expect(within(table).queryByText('9876543210')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Preview Safe CSV Export/i }));
    expect(screen.getByLabelText(/Privacy-Safe CSV Preview/i).value).toContain('[REDACTED-PHONE]');

    fireEvent.click(screen.getByRole('button', { name: /Load Illustrative Samples/i }));
    expect(within(table).getByText('SAMPLE-SCH-MH-XX12')).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/What changed or conflicts/i), {
      target: { value: 'Updated notice email test@example.org for cycle schedule.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Prepare Redacted Correction Draft/i }));
    expect(screen.getByText(/Draft Ready \(transmitted: false\)/i)).toBeTruthy();
    expect(screen.getByText(/\[REDACTED-EMAIL\]/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Clear All Local Data/i }));
    expect(screen.getByText(/No reconciliation entries saved locally/i)).toBeTruthy();
  });

  it('supports Hindi switch, compact print toggle, loading, offline, and error retry states', () => {
    const { rerender } = renderWorkspace({ initialLoadState: 'loading' });
    expect(screen.getByText(/Loading scholarship reconciliation guide/i)).toBeTruthy();

    rerender(
      <MemoryRouter>
        <ScholarshipPfmsReconciliation simulateLoadError simulateOffline />
      </MemoryRouter>,
    );
    expect(screen.getByText(/You are currently offline/i)).toBeTruthy();
    expect(screen.getByText(/Could not load reconciliation catalog/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    expect(screen.getByRole('tab', { name: /1\. Pathway & Authority/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'हिन्दी' }));
    expect(screen.getByRole('tab', { name: /1\. मार्ग और प्राधिकरण/i })).toBeTruthy();

    const compactBtn = screen.getByRole('button', { name: /संक्षिप्त प्रिंट दृश्य/i });
    fireEvent.click(compactBtn);
    expect(compactBtn.getAttribute('aria-pressed')).toBe('true');
  });
});
