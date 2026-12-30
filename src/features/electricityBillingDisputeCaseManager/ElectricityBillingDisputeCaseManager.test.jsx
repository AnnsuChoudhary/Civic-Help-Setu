// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ElectricityBillingDisputeCaseManager from './ElectricityBillingDisputeCaseManager.jsx';
import { clearCaseState } from './storage.js';

function renderWorkspace(props = {}) {
  return render(
    <MemoryRouter>
      <ElectricityBillingDisputeCaseManager {...props} />
    </MemoryRouter>
  );
}

describe('ElectricityBillingDisputeCaseManager UI', () => {
  beforeEach(() => {
    clearCaseState();
  });

  afterEach(() => {
    cleanup();
    clearCaseState();
  });

  it('renders independent non-government banner, intake controls, and sourced deadlines', () => {
    renderWorkspace();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain(
      'Electricity Billing Dispute & Meter Testing Case Manager'
    );
    expect(screen.getByText(/Independent Informational Guide/i)).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Authority & DISCOM Routing/i })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Transparent Sourced Deadlines/i })).toBeTruthy();
  });

  it('supports loading and error/retry states cleanly', () => {
    renderWorkspace({ initialViewState: 'loading' });
    expect(screen.getByText(/Preparing Electricity Dispute Workspace/i)).toBeTruthy();
    cleanup();

    renderWorkspace({ initialViewState: 'error' });
    expect(screen.getByRole('alert').textContent).toContain('Unable to load dispute workspace');
    fireEvent.click(screen.getByRole('button', { name: /Reload Workspace/i }));
    expect(screen.getByRole('heading', { name: /Guided Case Setup/i })).toBeTruthy();
  });

  it('branches visibly for Sec. 126 and Sec. 135, and flags UP stale portal', () => {
    renderWorkspace();
    const disputeSelect = screen.getByLabelText(/Dispute Type/i);
    fireEvent.change(disputeSelect, { target: { value: 'unauthorised_use_sec126' } });
    expect(screen.getByText(/CGRF \/ Consumer Commission Not Maintainable/i)).toBeTruthy();

    fireEvent.change(disputeSelect, { target: { value: 'theft_allegation_sec135' } });
    expect(screen.getByText(/Special Court Jurisdiction Only/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/State \/ Union Territory/i), {
      target: { value: 'uttar_pradesh' },
    });
    expect(screen.getByText(/MVVNL Consumer Billing/i)).toBeTruthy();
  });

  it('supports keyboard tablist navigation and bill comparison states', () => {
    renderWorkspace();
    const routeTab = screen.getByRole('tab', { name: /Routing & Deadlines/i });
    routeTab.focus();
    fireEvent.keyDown(routeTab, { key: 'ArrowRight' });

    const compareTab = screen.getByRole('tab', { name: /Bill Comparison/i });
    expect(compareTab.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText(/No bill comparison data entered yet/i)).toBeTruthy();

    fireEvent.click(screen.getAllByRole('button', { name: /Load Synthetic Example/i })[0]);
    expect(screen.getByText(/Sec\. 56\(1\) Deposit-Under-Protest Cap: ₹1966\.67/i)).toBeTruthy();
    expect(screen.getByText(/less than the minimum 15 clear days/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Disputed Bill Amount/i), { target: { value: '-50' } });
    expect(screen.getByText(/Please fix the highlighted input errors/i)).toBeTruthy();
  });

  it('adds, updates, and deletes redacted local case logs and switches language', () => {
    renderWorkspace({ initialTab: 'escalation' });
    expect(screen.getByText(/No local case entries saved yet/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Short Case Label/i), {
      target: { value: 'Meter test request' },
    });
    fireEvent.change(screen.getByLabelText(/Notes \(auto-redacted before saving\)/i), {
      target: { value: 'Phone 9876543210 CA 1234567890' },
    });
    expect(screen.getByText(/Privacy Shield:/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Add Local Case Entry/i }));
    expect(screen.getByText(/Saved Local Case Entries \(1\)/i)).toBeTruthy();
    expect(screen.queryByText(/9876543210/)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /^Delete$/i }));
    expect(screen.getByText(/No local case entries saved yet/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Language:/i), { target: { value: 'hi' } });
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain(
      'बिजली बिल विवाद और मीटर परीक्षण केस मैनेजर'
    );
  });

  it('redacts sensitive text in Evidence draft and filters Sources & Glossary', () => {
    renderWorkspace({ initialTab: 'checklist' });
    fireEvent.change(screen.getByLabelText(/Issue Summary \(auto-redacted\)/i), {
      target: { value: 'My CA 5544332211 email citizen@example.com' },
    });
    expect(screen.getByText(/Privacy Shield Active:/i)).toBeTruthy();
    const preview = screen.getByLabelText(/Redacted preparation note preview/i);
    expect(preview.textContent).not.toContain('citizen@example.com');
    expect(preview.textContent).not.toContain('5544332211');

    fireEvent.click(screen.getByRole('tab', { name: /Sources & Gaps/i }));
    fireEvent.click(screen.getByRole('button', { name: /Edge-Case Demos Only/i }));
    expect(screen.getByText(/Pre-2024 Meter Complaint Rule/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Glossary/i }));
    fireEvent.change(screen.getByLabelText(/Filter terms/i), { target: { value: 'zzzzz' } });
    expect(screen.getByText(/No matching glossary terms/i)).toBeTruthy();
  });
});
