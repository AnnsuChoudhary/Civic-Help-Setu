// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import WaterSupplyTransparencyBoard from './WaterSupplyTransparencyBoard.jsx';
import { FIXTURE_REFERENCE_NOW } from './__fixtures__/waterSupplyBoardFixtures.js';

describe('WaterSupplyTransparencyBoard (#3838)', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('displays jurisdiction, effective tariff/notice year, conflicts, changed notices, and unavailable sources', () => {
    render(<WaterSupplyTransparencyBoard offlineOverride referenceNow={FIXTURE_REFERENCE_NOW} />);

    expect(screen.getByText(/No eligibility, payment, potability, or tanker dispatch outcome is guaranteed/i)).toBeTruthy();
    const alerts = screen.getAllByRole('alert');
    expect(alerts.some((el) => el.textContent.includes('Conflicting Official Sources'))).toBe(true);
    expect(alerts.some((el) => el.textContent.includes('unreachable or moved'))).toBe(true);
    expect(screen.getByText(/Updated \/ Corrected Notice/i)).toBeTruthy();
    expect(screen.getByText(/Service Unavailable/i)).toBeTruthy();
    expect(screen.getAllByText(/2026-27/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Delhi Jal Board, Central Delhi, Delhi/).length).toBeGreaterThanOrEqual(1);
  });

  it('renders standard card badges and archived notices when online', () => {
    render(<WaterSupplyTransparencyBoard referenceNow={FIXTURE_REFERENCE_NOW} />);
    expect(screen.getByText(/Updated \/ Corrected Notice/i)).toBeTruthy();
    expect(screen.getByText(/Service Unavailable/i)).toBeTruthy();
    expect(screen.getByText(/Archived Notices/i)).toBeTruthy();
  });

  it('supports keyboard tab navigation, plain-language toggle, multilingual UI, and low-bandwidth mode', () => {
    render(<WaterSupplyTransparencyBoard referenceNow={FIXTURE_REFERENCE_NOW} />);

    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(4);
    tabs[0].focus();
    fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(tabs[1], { key: 'End' });
    expect(tabs[3].getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(tabs[3], { key: 'Home' });
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');

    fireEvent.change(screen.getByLabelText('Board display language'), { target: { value: 'hi' } });
    expect(screen.getByText(/सार्वजनिक जल आपूर्ति बाधा सूचना/)).toBeTruthy();
    expect(screen.getByText(/Official Source Language Notice:/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /सरल भाषा/ }));
    fireEvent.click(screen.getByRole('button', { name: /कम-बैंडविड्थ मोड/ }));
    expect(screen.getByRole('table')).toBeTruthy();
  });

  it('renders plain-language journey, source-linked checklists, and contextual terminology', () => {
    render(<WaterSupplyTransparencyBoard offlineOverride initialTab="journey" referenceNow={FIXTURE_REFERENCE_NOW} />);

    expect(screen.getByText(/Check if your ward has a water cut notice/)).toBeTruthy();
    expect(screen.getByText(/Statutory Tariff Ceiling/)).toBeTruthy();
    expect(screen.getByText(/Never enter OTPs, passwords, Aadhaar, PAN, or bank PINs/)).toBeTruthy();
  });

  it('blocks OTPs/PII in private progress tracking and enforces review before printing', () => {
    render(<WaterSupplyTransparencyBoard offlineOverride initialTab="progress" referenceNow={FIXTURE_REFERENCE_NOW} />);

    const printBtn = screen.getByRole('button', { name: 'Print Summary' });
    expect(printBtn.disabled).toBe(true);

    const tokenInput = screen.getByLabelText(/Optional Booking Token/);
    fireEvent.change(tokenInput, { target: { value: 'OTP 4455' } });
    expect(screen.getByRole('alert').textContent).toContain('OTP / verification PIN');

    fireEvent.change(tokenInput, { target: { value: 'DJB-2026-100' } });
    fireEvent.click(screen.getByLabelText(/I reviewed this summary/));
    expect(printBtn.disabled).toBe(false);
  });

  it('separates unverified gap summaries (<5 suppressed), blocks PII reports, and gates admin verification queue', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({
        success: true,
        seal: 'WT-REP-1111-2222',
        classification: 'reported_observation',
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<WaterSupplyTransparencyBoard initialTab="gaps" referenceNow={FIXTURE_REFERENCE_NOW} />);

    expect(screen.getByText(/Fewer than 5 \(suppressed for privacy\)/)).toBeTruthy();
    expect(screen.getByText(/7 citizen observation\(s\)/)).toBeTruthy();
    expect(screen.getByText(/Moderator verification actions require an authenticated administrator account/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Observation Details/), {
      target: { value: 'Call me at 9876543210 about missed tanker' },
    });
    fireEvent.click(screen.getByLabelText(/I confirm this entry contains no OTPs/));
    fireEvent.click(screen.getByRole('button', { name: /Submit Observation to Verification Queue/ }));
    expect(screen.getByRole('alert').textContent).toContain('personal phone number');
    expect(fetchMock).not.toHaveBeenCalledWith('/api/water-tanker-reports', expect.objectContaining({ method: 'POST' }));

    fireEvent.change(screen.getByLabelText(/Observation Details/), {
      target: { value: 'Scheduled morning tanker did not arrive in Ward 78.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Submit Observation to Verification Queue/ }));
    await screen.findByText(/WT-REP-1111-2222/);
  });

  it('allows authenticated Clerk admins to load queue and append decisions to correction history', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ aggregates: [] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          items: [
            {
              id: 'wt_q_1',
              authorityId: 'delhi-djb-central',
              ward: 'Ward 78 - Karol Bagh',
              status: 'pending_review',
              details: 'Tanker schedule addendum link outdated.',
            },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          item: { id: 'wt_q_1', authorityId: 'delhi-djb-central', status: 'approved' },
          auditEntry: {
            timestamp: '2026-12-23T10:00:00Z',
            previousStatus: 'pending_review',
            nextStatus: 'approved',
            reviewerId: 'admin_42',
            reason: 'Verified DJB addendum #118-A.',
          },
        }),
      });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <WaterSupplyTransparencyBoard
        initialTab="gaps"
        referenceNow={FIXTURE_REFERENCE_NOW}
        authOverride={{
          user: { id: 'admin_42', isClerk: true, role: 'admin' },
          getSessionToken: async () => 'signed_jwt_token',
        }}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Load Pending Verification Queue/ }));
    await screen.findByText(/Tanker schedule addendum link outdated/);

    fireEvent.change(screen.getByLabelText(/Verification Reason/), {
      target: { value: 'Verified DJB addendum #118-A.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'approved' }));
    await screen.findByText(/Decision "approved" recorded in audit trail/);
    expect(screen.getByText(/review_approved/)).toBeTruthy();
  });
});
