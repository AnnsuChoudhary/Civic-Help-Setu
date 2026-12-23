// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import OmbudspersonTracker from './OmbudspersonTracker.jsx';
import {
  BOUNDARY_TEST_FIXTURES,
  STUDENT_GRIEVANCE_AUTHORITIES,
} from './__fixtures__/ombudspersonFixtures.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  if (typeof localStorage !== 'undefined') localStorage.clear();
});

describe('OmbudspersonTracker UI (#3834)', () => {
  it('renders jurisdiction, academic year, source provenance, alerts, duplicate notices, and non-guarantee boundaries', () => {
    render(
      <OmbudspersonTracker
        authoritiesData={[
          ...STUDENT_GRIEVANCE_AUTHORITIES,
          BOUNDARY_TEST_FIXTURES.duplicateAuthorities[1],
        ]}
      />
    );

    expect(
      screen.getByText(/Public University Student Grievance & Ombudsperson Escalation Tracker/i)
    ).toBeTruthy();
    expect(
      screen.getByText(/No eligibility, fee refund, scholarship payout, exam revaluation result/i)
    ).toBeTruthy();
    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Jurisdiction:/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Academic \/ Scheme Year: 2026-27/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/2026-12-20T10:00:00Z/i).length).toBeGreaterThan(0);
  });

  it('supports keyboard tab navigation (ArrowRight, ArrowLeft, Home, End)', () => {
    render(<OmbudspersonTracker />);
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

  it('supports multilingual switching, plain language toggle, and low-bandwidth/offline mode', () => {
    render(<OmbudspersonTracker offlineOverride={true} />);

    expect(screen.getByText(/Offline \/ low-bandwidth mode active/i)).toBeTruthy();
    const langSelect = screen.getByLabelText('Select language');
    fireEvent.change(langSelect, { target: { value: 'hi' } });

    expect(
      screen.getByText(/सार्वजनिक विश्वविद्यालय छात्र शिकायत और लोकपाल/i)
    ).toBeTruthy();
    expect(screen.getByText(/Interface labels are localized; statutory UGC Regulations/i)).toBeTruthy();

    const plainBtn = screen.getByRole('button', { name: /सरल भाषा/i });
    fireEvent.click(plainBtn);
    expect(plainBtn.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(screen.getByRole('tab', { name: /सरल मार्गदर्शन/i }));
    expect(screen.getByText(/Plain-Language Student Grievance & Ombudsperson Journey/i)).toBeTruthy();
  });

  it('filters authorities, shows archived/expired entries, and evaluates planner escalation routes', () => {
    render(<OmbudspersonTracker />);

    const search = screen.getByLabelText(/Search authority, statute, or grievance route/i);
    fireEvent.change(search, { target: { value: 'Maharashtra' } });
    expect(
      screen.getByRole('heading', { name: /Maharashtra Higher & Technical Education/i })
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Reset Filters/i }));
    fireEvent.click(screen.getByRole('button', { name: /Show Archived \/ Expired/i }));
    expect(
      screen.getByRole('heading', { name: /UGC Fee Refund Circular \(2024-25 — Expired Window\)/i })
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /SGRC & Ombudsperson Route Planner/i }));
    expect(screen.getByText(/Outcome Guaranteed: No/i)).toBeTruthy();
    expect(screen.getByText(/4-Tier Escalation Ladder/i)).toBeTruthy();
  });

  it('manages confidential chronology, evidence index, acknowledgement tracking, duplicate warnings, sensitive input blocking, and printable summary', () => {
    render(<OmbudspersonTracker initialTab="tracker" />);

    // Sensitive input rejection in chronology
    fireEvent.change(screen.getByLabelText(/Event Date/i), { target: { value: '2026-12-01' } });
    fireEvent.change(screen.getByLabelText(/Factual Event Summary/i), {
      target: { value: 'My OTP is 654321 for portal login' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Add to Confidential Chronology/i }));
    expect(screen.getByRole('alert').textContent).toMatch(/Blocked privacy-sensitive data/i);

    // Valid chronology entry + duplicate detection
    fireEvent.change(screen.getByLabelText(/Factual Event Summary/i), {
      target: { value: 'Submitted written fee refund appeal to SGRC desk.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Add to Confidential Chronology/i }));
    fireEvent.change(screen.getByLabelText(/Event Date/i), { target: { value: '2026-12-01' } });
    fireEvent.change(screen.getByLabelText(/Factual Event Summary/i), {
      target: { value: 'Submitted written fee refund appeal to SGRC desk.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Add to Confidential Chronology/i }));
    expect(screen.getByText(/Duplicate Chronology Entry Detected/i)).toBeTruthy();

    // Evidence index
    fireEvent.change(screen.getByLabelText(/Evidence Title/i), {
      target: { value: 'SGRC Stamped Diary Slip' },
    });
    fireEvent.change(screen.getByLabelText(/Evidence Date/i), {
      target: { value: '2026-12-01' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Add to Private Evidence Index/i }));
    expect(screen.getAllByText(/SGRC Stamped Diary Slip/i).length).toBeGreaterThan(0);

    // Acknowledgement tracker
    fireEvent.change(screen.getByLabelText(/Receiving Committee \/ Ombudsperson Office/i), {
      target: { value: 'University SGRC Cell' },
    });
    fireEvent.change(screen.getByLabelText(/Submitted Date/i), {
      target: { value: '2026-11-20' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Track Acknowledgement/i }));
    expect(screen.getAllByText(/University SGRC Cell/i).length).toBeGreaterThan(0);

    const preview = screen.getByLabelText(/Printable grievance and evidence summary/i);
    expect(preview.textContent).toContain('[FILL OFFLINE]');
    expect(preview.textContent).toContain('Submitted written fee refund appeal to SGRC desk.');
  });

  it('separates official records from user reports, displays suppressed aggregates (<5), and submits reports safely', async () => {
    const fetchMock = vi.fn(async (_url, opts = {}) => {
      if (opts.method === 'POST') {
        return {
          ok: true,
          status: 201,
          json: async () => ({ ok: true, reportId: 'UGR-1234-ABCD', status: 'pending_review' }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          aggregates: [
            {
              authorityId: 'private-univ-sgrc-missing-disclosure',
              jurisdictionLabel: 'National',
              schemeYear: '2026-27',
              category: 'sgrc_not_constituted_or_missing',
              displayCount: 'Suppressed (<5)',
            },
          ],
          correctionHistory: [],
        }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<OmbudspersonTracker initialTab="reports" />);

    expect(screen.getByText(/Suppressed \(<5\)/i)).toBeTruthy();
    expect(screen.getByText(/Auditable Correction History Ledger/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Discrepancy Description/i), {
      target: { value: 'University website does not list current Ombudsperson office email.' },
    });
    fireEvent.click(
      screen.getByLabelText(/I confirm this correction report contains zero personal IDs/i)
    );
    fireEvent.click(screen.getByRole('button', { name: /Submit to Human Verification Queue/i }));

    expect(await screen.findByText(/Report UGR-1234-ABCD queued for human verification/i)).toBeTruthy();
  });
});
