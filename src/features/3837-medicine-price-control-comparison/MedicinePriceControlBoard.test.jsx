// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import MedicinePriceControlBoard from './MedicinePriceControlBoard.jsx';
import { EDGE_CASE_FIXTURES, FIXTURE_REFERENCE_NOW, PRICE_NOTIFICATIONS } from './__fixtures__/medicinePriceFixtures.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('MedicinePriceControlBoard (#3837)', () => {
  it('displays visible jurisdiction, scheme year, provenance, conflicts, and non-guarantee/non-clinical banners', () => {
    render(
      <MedicinePriceControlBoard
        notifications={[...PRICE_NOTIFICATIONS, ...EDGE_CASE_FIXTURES.conflictingNotifications.slice(1)]}
        referenceNow={FIXTURE_REFERENCE_NOW}
      />
    );

    expect(screen.getByText(/Medicine Price-Control & Essential Drug Availability Source Comparison/i)).toBeTruthy();
    expect(screen.getByText(/No eligibility, reimbursement, refund, legal outcome/i)).toBeTruthy();
    expect(screen.getByText(/Never substitute medicines/i)).toBeTruthy();
    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Jurisdiction:/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Year: 2026-27/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/2026-12-18T10:00:00Z/i).length).toBeGreaterThan(0);
  });

  it('supports WAI-ARIA keyboard tab navigation (ArrowRight, ArrowLeft, Home, End)', () => {
    render(<MedicinePriceControlBoard referenceNow={FIXTURE_REFERENCE_NOW} />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');

    tabs[0].focus();
    fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs[1]);

    fireEvent.keyDown(tabs[1], { key: 'End' });
    expect(tabs[4].getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs[4]);

    fireEvent.keyDown(tabs[4], { key: 'Home' });
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(tabs[0], { key: 'ArrowLeft' });
    expect(tabs[4].getAttribute('aria-selected')).toBe('true');
  });

  it('supports multilingual UI switching, plain language toggle, and offline/low-bandwidth mode', () => {
    render(<MedicinePriceControlBoard offlineOverride={true} referenceNow={FIXTURE_REFERENCE_NOW} />);

    expect(screen.getByText(/Offline \/ low-bandwidth mode active/i)).toBeTruthy();
    const langSelect = screen.getByLabelText('Select display language');
    fireEvent.change(langSelect, { target: { value: 'hi' } });

    expect(screen.getByText(/दवा मूल्य नियंत्रण और आवश्यक औषधि उपलब्धता स्रोत तुलना/i)).toBeTruthy();
    expect(screen.getByText(/Official Source Language Notice:/i)).toBeTruthy();

    const plainBtn = screen.getByRole('button', { name: /सरल भाषा/i });
    expect(plainBtn.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(plainBtn);
    expect(plainBtn.getAttribute('aria-pressed')).toBe('false');
  });

  it('runs pack/formulation comparison and refuses clinical substitution and OTP inputs', () => {
    render(<MedicinePriceControlBoard initialTab="compare" referenceNow={FIXTURE_REFERENCE_NOW} />);

    const runBtn = screen.getByRole('button', { name: /Run Price & Equivalence Check/i });
    fireEvent.click(runBtn);
    expect(screen.getByText(/Outcome Guaranteed: No/i)).toBeTruthy();
    expect(screen.getByText(/Equivalence: exact_match/i)).toBeTruthy();

    // Enter clinical substitution question
    const noteField = screen.getByLabelText(/Non-sensitive question or observation/i);
    fireEvent.change(noteField, { target: { value: 'Which alternative brand should I take?' } });
    fireEvent.click(runBtn);
    expect(screen.getByText(/Clinical substitution, dosage, or treatment guidance cannot be provided/i)).toBeTruthy();

    // Enter OTP
    fireEvent.change(noteField, { target: { value: 'My OTP is 998877' } });
    fireEvent.click(runBtn);
    expect(screen.getByRole('alert').textContent).toMatch(/Blocked sensitive or prohibited input/i);
  });

  it('filters notices by jurisdiction/search and blocks OTPs in the citizen report form', () => {
    render(<MedicinePriceControlBoard referenceNow={FIXTURE_REFERENCE_NOW} />);

    const search = screen.getByLabelText(/Search salt, S\.O\. number, or notice ID/i);
    fireEvent.change(search, { target: { value: 'Insulin Glargine' } });
    expect(screen.getByText(/Official Price Notifications & Essential Drug Sources \(1\)/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Reset Filters/i }));
    expect(screen.getByText(/Official Price Notifications & Essential Drug Sources \(5\)/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Reports, Verification Queue & History/i }));
    const detailsBox = screen.getByLabelText(/Non-identifying discrepancy details/i);
    fireEvent.change(detailsBox, { target: { value: 'Retailer asked for OTP 123456 on counter.' } });
    fireEvent.click(screen.getByLabelText(/Confirm zero OTPs/i));
    fireEvent.click(screen.getByRole('button', { name: /Submit for Human Review/i }));
    expect(screen.getByText(/Blocked sensitive or prohibited input/i)).toBeTruthy();
  });

  it('builds printable evidence summary and supports admin verification decisions without mutating official records', async () => {
    const fetchMock = vi.fn(async (url, opts = {}) => {
      if (url.includes('view=queue')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            items: [
              {
                id: 'MPC-1001-AAAA',
                category: 'stale_or_broken_link',
                jurisdictionLabel: 'Tamil Nadu',
                schemeYear: '2025-26',
                status: 'pending_review',
                details: 'TNMSC link needs re-verification for 2026.',
              },
            ],
            correctionHistory: [],
          }),
        };
      }
      if (opts.method === 'PATCH') {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            ok: true,
            item: { id: 'MPC-1001-AAAA', status: 'approved' },
            auditEntry: {
              id: 'audit-1',
              recordId: 'MPC-1001-AAAA',
              timestamp: '2026-12-23T12:15:00Z',
              reviewerId: 'admin_test',
              previousStatus: 'pending_review',
              nextStatus: 'approved',
              reason: 'Confirmed stale circular requires update.',
              jurisdictionLabel: 'Tamil Nadu',
              schemeYear: '2025-26',
            },
          }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          aggregates: [],
          disclaimer: 'Citizen-reported observations only. Counts under 5 are suppressed for privacy.',
        }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    const adminAuth = {
      user: { isClerk: true, role: 'admin', id: 'admin_test' },
      getSessionToken: vi.fn(async () => 'test-token'),
    };

    render(
      <MedicinePriceControlBoard
        initialTab="reports"
        authOverride={adminAuth}
        referenceNow={FIXTURE_REFERENCE_NOW}
      />
    );

    const loadBtn = screen.getByRole('button', { name: /Load Pending Medicine Price Reports/i });
    fireEvent.click(loadBtn);
    expect(await screen.findByText(/1 report\(s\) loaded for human verification/i)).toBeTruthy();

    const reasonInput = screen.getByLabelText(/Verification decision reason/i);
    fireEvent.change(reasonInput, { target: { value: 'Confirmed stale circular requires update.' } });
    fireEvent.click(screen.getByRole('button', { name: 'approved' }));
    expect(await screen.findByText(/Decision "approved" recorded in auditable correction history/i)).toBeTruthy();
    expect(screen.getByText(/Confirmed stale circular requires update\./i)).toBeTruthy();

    // Switch to progress tab and verify printable summary renders [FILL OFFLINE]
    fireEvent.click(screen.getByRole('tab', { name: /Private Progress & Printable Summary/i }));
    expect(screen.getByText(/\[FILL OFFLINE\]/)).toBeTruthy();
  });
});
