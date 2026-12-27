// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import SchoolTransferCertificateGuide from './SchoolTransferCertificateGuide.jsx';

function makeStorage() {
  const map = new Map();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

function renderGuide(props = {}) {
  return render(
    <MemoryRouter>
      <SchoolTransferCertificateGuide referenceDate="2026-12-27" storageImpl={makeStorage()} {...props} />
    </MemoryRouter>
  );
}

describe('SchoolTransferCertificateGuide integration', () => {
  it('renders independent disclaimer, privacy banner, and authority-grouped official sources', () => {
    renderGuide();
    expect(screen.getByText(/Independent Civic-Information Platform/i)).toBeTruthy();
    expect(screen.getByText(/Do not enter Aadhaar numbers/i)).toBeTruthy();
    expect(screen.getByText(/RTE Act 2009 — Section 5\(3\)/i)).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Required preparation items/i })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Optional supporting items/i })).toBeTruthy();
  });

  it('switches jurisdiction boundaries and surfaces stale & incomplete flags', () => {
    renderGuide();
    fireEvent.change(screen.getByLabelText('State / UT'), { target: { value: 'West Bengal' } });
    expect(screen.getByText(/Stale — re-verification required/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText('State / UT'), { target: { value: 'Rajasthan' } });
    expect(screen.getByText(/Incomplete metadata/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Education board'), { target: { value: 'cbse' } });
    expect(screen.getByText(/CBSE Examination Bye-Laws/i)).toBeTruthy();
  });

  it('supports keyboard tab navigation with ARIA roles', () => {
    renderGuide();
    const overviewTab = screen.getByRole('tab', { name: /Overview & Rules/i });
    overviewTab.focus();
    fireEvent.keyDown(overviewTab, { key: 'ArrowRight' });
    const detailsTab = screen.getByRole('tab', { name: /Case Details/i });
    expect(detailsTab.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(detailsTab);
  });

  it('labels user follow-up notes as non-official and blocks sensitive input', () => {
    renderGuide();
    fireEvent.click(screen.getByRole('tab', { name: /Follow-up Log/i }));

    const input = screen.getByLabelText(/New follow-up note/i);
    fireEvent.change(input, { target: { value: 'Shared OTP is 123456' } });
    fireEvent.click(screen.getByRole('button', { name: /Add user note/i }));
    expect(screen.getByRole('status').textContent).toMatch(/Note blocked/i);

    fireEvent.change(input, { target: { value: 'Submitted written request at school office.' } });
    fireEvent.click(screen.getByRole('button', { name: /Add user note/i }));
    expect(screen.getByText(/Submitted written request at school office\./i)).toBeTruthy();
    expect(screen.getAllByText(/User-entered note — NOT official status/i).length).toBeGreaterThan(0);
  });

  it('enforces reviewer permission checks, duplicate rejection, and audit logging', () => {
    renderGuide();
    fireEvent.click(screen.getByRole('tab', { name: /Source Review & Audit/i }));

    // Citizen denied
    fireEvent.change(screen.getByLabelText(/Reviewer notes/i), {
      target: { value: 'Checked official portal URL and circular.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Record review decision/i }));
    expect(screen.getByRole('alert').textContent).toMatch(/Permission denied/i);

    // Switch to Reviewer and succeed
    fireEvent.change(screen.getByLabelText(/Preview role/i), { target: { value: 'reviewer' } });
    fireEvent.click(screen.getByRole('button', { name: /Record review decision/i }));
    expect(screen.getByText(/Session audit log \(1\)/i)).toBeTruthy();

    // Duplicate record rejected
    fireEvent.change(screen.getByLabelText(/Record title/i), {
      target: { value: 'Delhi Directorate of Education — School Transfer & Grievance Portal' },
    });
    fireEvent.change(screen.getByLabelText(/Issuing authority/i), {
      target: { value: 'Directorate of Education' },
    });
    fireEvent.change(screen.getByLabelText(/Official HTTPS source URL/i), {
      target: { value: 'https://www.edudel.nic.in' },
    });
    fireEvent.change(screen.getByLabelText(/Plain-language summary/i), {
      target: { value: 'Duplicate summary text that is long enough to validate.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Validate & add record/i }));
    expect(screen.getByRole('alert').textContent).toMatch(/Duplicate record rejected/i);
  });

  it('supports consent-gated draft save, restore, and revoke/clear', () => {
    const store = makeStorage();
    renderGuide({ storageImpl: store });
    fireEvent.click(screen.getByRole('tab', { name: /Case Details/i }));

    fireEvent.change(screen.getByLabelText(/Current school name/i), { target: { value: 'Demo Public School' } });
    fireEvent.click(screen.getByRole('button', { name: /Save draft locally/i }));
    expect(screen.getByRole('status').textContent).toMatch(/Enable local storage consent/i);

    fireEvent.click(screen.getByLabelText(/Local draft consent/i));
    fireEvent.click(screen.getByRole('button', { name: /Save draft locally/i }));
    expect(screen.getByRole('status').textContent).toMatch(/Draft saved locally/i);

    fireEvent.change(screen.getByLabelText(/Current school name/i), { target: { value: 'Changed' } });
    fireEvent.click(screen.getByRole('button', { name: /Restore saved draft/i }));
    expect(screen.getByLabelText(/Current school name/i).value).toBe('Demo Public School');

    fireEvent.click(screen.getByRole('button', { name: /Revoke consent & clear/i }));
    expect(screen.getByLabelText(/Current school name/i).value).toBe('');
  });

  it('renders loading, error/retry, empty filter, and printable summary preview cleanly', () => {
    renderGuide({ initialRecords: [], initialError: 'Simulated network timeout' });
    expect(screen.getByRole('alert').textContent).toMatch(/Simulated network timeout/i);
    expect(screen.getByText(/No source records match the selected filter/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Retry loading/i }));
    fireEvent.click(screen.getByRole('button', { name: /Preview printable summary/i }));
    expect(screen.getByText(/CASE CONTEXT \(USER-ENTERED — NOT OFFICIAL STATUS\)/i)).toBeTruthy();
  });

  it('toggles language fallback and low-bandwidth mode', () => {
    renderGuide();
    fireEvent.change(screen.getByLabelText('Interface language'), { target: { value: 'hi' } });
    expect(screen.getByText(/Partial translation active \(HI\)/i)).toBeTruthy();

    const lbBtn = screen.getByRole('button', { name: /Low-bandwidth mode: OFF/i });
    fireEvent.click(lbBtn);
    expect(screen.getByRole('button', { name: /Low-bandwidth mode: ON/i })).toBeTruthy();
  });
});
