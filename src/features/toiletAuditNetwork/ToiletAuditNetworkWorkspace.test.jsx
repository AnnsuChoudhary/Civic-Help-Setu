// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import ToiletAuditNetworkWorkspace from './ToiletAuditNetworkWorkspace';
import ToiletAuditReviewQueue from './ToiletAuditReviewQueue';
import { LanguageProvider } from '../../context/LanguageContext';

const mockAuth = { user: null, getSessionToken: vi.fn(async () => null) };

vi.mock('../../context/AuthContext', () => ({
  useOptionalAuth: vi.fn(() => mockAuth),
}));

const NOW = new Date('2026-12-27T12:00:00Z');

const renderStaticWorkspace = (props = {}) => renderToStaticMarkup(
  <LanguageProvider>
    <ToiletAuditNetworkWorkspace
      initialOverlayFetch={async () => ({ state: 'ok', data: { records: [] } })}
      referenceNow={NOW}
      {...props}
    />
  </LanguageProvider>,
);

describe('ToiletAuditNetworkWorkspace — integration & accessibility (#4297 / #4317)', () => {
  beforeEach(() => {
    mockAuth.user = null;
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.clear();
    }
  });

  afterEach(() => {
    cleanup();
  });

  it('renders single h1, journey stages, authority mapping, cross-links, non-submission notice, and separated blocks', () => {
    const html = renderStaticWorkspace();
    expect((html.match(/<h1\b/g) || []).length).toBe(1);
    expect(html).toContain('Public Toilet Availability, Accessibility');
    expect(html).toContain('End-to-End Audit Journey');
    expect(html).toContain('/public-toilets');
    expect(html).toContain('/public-toilet-reporter');
    expect(html).toContain('/toilet-inspections');
    expect(html).toContain('/services/public-toilet-directory');
    expect(html).toContain('Authority Mapping Across Workflow Steps');
    expect(html).toContain('Source Provenance');
    expect(html).toContain('Official Requirements');
    expect(html).toContain('Explanatory Tips (Non-Binding)');
    expect(html).toContain('User Observations (Unverified)');
    expect(html).toContain('Maintainer Notes');
    expect(html).toContain('does not confirm live toilet opening status');
    expect(html).toContain('does not submit complaints or applications');
    expect(html).toContain('Stale — not shown as current verified fact');
    expect(html).toContain('Conflicting sources — verify before acting');
    expect(html).toContain('PTA-KA-BBMP-001');
    expect(html).toContain('PTA-MH-BMC-001');
  });

  it('pairs form controls with unique IDs/labels and keeps export buttons disabled before review', () => {
    const html = renderStaticWorkspace();
    const expectedIds = [
      'tan-search-input',
      'tan-filter-authority',
      'tan-filter-state',
      'tan-filter-category',
      'tan-filter-type',
      'tan-filter-status',
      'tan-filter-freshness',
      'tan-filter-sort',
      'tan-chk-record',
      'tan-chk-category',
      'tan-chk-date',
      'tan-chk-notes',
      'tan-evidence-input',
      'tan-editable-summary',
      'tan-corr-type',
      'tan-corr-target',
      'tan-corr-record',
      'tan-corr-reason',
      'tan-corr-url',
      'tan-corr-summary',
    ];
    for (const id of expectedIds) {
      expect(html, `missing id="${id}"`).toContain(`id="${id}"`);
      expect(html, `missing label for="${id}"`).toContain(`for="${id}"`);
      const idMatches = html.match(new RegExp(`id="${id}"`, 'g')) || [];
      expect(idMatches.length, `duplicate id="${id}"`).toBe(1);
    }

    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>[\s\S]*?Copy summary/);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>[\s\S]*?Download TXT/);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>[\s\S]*?Download JSON/);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>[\s\S]*?Print checklist/);
  });

  it('marks every external official link safely with rel="noopener noreferrer" and leave-platform notice', () => {
    const html = renderStaticWorkspace();
    const anchors = html.match(/<a\b[^>]*target="_blank"[^>]*>[\s\S]*?<\/a>/g) || [];
    expect(anchors.length).toBeGreaterThanOrEqual(8);
    for (const anchor of anchors) {
      expect(anchor).toContain('rel="noopener noreferrer"');
      expect(anchor).toContain('leaves Civic Help Setu');
      expect(anchor).toContain('href="https://');
    }
  });

  it('supports keyboard tablist navigation (ArrowRight, ArrowLeft, End, Home) and moves focus accurately', async () => {
    render(
      <LanguageProvider>
        <ToiletAuditNetworkWorkspace
          initialOverlayFetch={async () => ({ state: 'partial', message: 'Offline bundled mode', data: { records: [] } })}
          referenceNow={NOW}
        />
      </LanguageProvider>,
    );

    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(4);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    expect(tabs[0].tabIndex).toBe(0);
    expect(tabs[1].tabIndex).toBe(-1);

    tabs[0].focus();
    fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs[1]);

    fireEvent.keyDown(tabs[1], { key: 'End' });
    expect(tabs[3].getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs[3]);

    fireEvent.keyDown(tabs[3], { key: 'ArrowLeft' });
    expect(tabs[2].getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs[2]);

    fireEvent.keyDown(tabs[2], { key: 'Home' });
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs[0]);
  });

  it('supports combined filters, unavailable-authority state, and resetting filters without losing checklist context', async () => {
    render(
      <LanguageProvider>
        <ToiletAuditNetworkWorkspace
          initialOverlayFetch={async () => ({ state: 'partial', data: { records: [] } })}
          referenceNow={NOW}
        />
      </LanguageProvider>,
    );

    // Tick a checklist item in Tab 2 first
    fireEvent.click(screen.getByRole('tab', { name: /2\. Checklist/i }));
    const checkbox = screen.getByLabelText(/Running water available in flush/i);
    fireEvent.click(checkbox);
    expect(checkbox.checked).toBe(true);

    // Return to Tab 1 and search unavailable locality
    fireEvent.click(screen.getByRole('tab', { name: /1\. Directory/i }));
    const searchInput = screen.getByLabelText(/Search phrase, authority, location/i);
    fireEvent.change(searchInput, { target: { value: 'Shillong Nonexistent Toilet' } });
    expect(screen.getByText(/Authority or locality unavailable in current catalog/i)).toBeTruthy();

    // Reset filters and verify checklist context remained intact
    fireEvent.click(screen.getAllByRole('button', { name: /Reset all filters/i })[0]);
    expect(searchInput.value).toBe('');
    expect(screen.getByText(/Showing 12 of 12 catalog records/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /2\. Checklist/i }));
    expect(screen.getByLabelText(/Running water available in flush/i).checked).toBe(true);
  });

  it('handles network_error, server_error, and retry recovery while keeping catalog usable', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ state: 'server_error', message: 'Backend 503 outage.' })
      .mockResolvedValueOnce({ state: 'network_error', message: 'Offline network failure.' })
      .mockResolvedValueOnce({ state: 'partial', message: 'Partial overlay fallback.', data: { records: [] } });

    render(
      <LanguageProvider>
        <ToiletAuditNetworkWorkspace initialOverlayFetch={fetchMock} referenceNow={NOW} />
      </LanguageProvider>,
    );

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('Server error');
    });
    expect(screen.getAllByText(/PTA-IN-MOHUA-001/).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('Network notice');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => {
      expect(screen.getByText(/Partial data:/i)).toBeTruthy();
    });
  });

  it('enforces inline PII warning, guest draft save/load, review gate lock/reset, and appeal submission', async () => {
    const submitMock = vi.fn(async () => ({
      ok: true,
      data: {
        receiptCode: 'PTA-COR-1234-ABCD-5678',
        message: 'Request queued for Civic Help Setu maintainer review. This does NOT submit a complaint to any government authority.',
      },
    }));

    render(
      <LanguageProvider>
        <ToiletAuditNetworkWorkspace
          initialOverlayFetch={async () => ({ state: 'partial', data: { records: [] } })}
          initialCorrectionSubmit={submitMock}
          referenceNow={NOW}
        />
      </LanguageProvider>,
    );

    // Tab 2: PII warning fires immediately
    fireEvent.click(screen.getByRole('tab', { name: /2\. Checklist/i }));
    const notes = screen.getByLabelText(/Neutral observation notes/i);
    fireEvent.change(notes, { target: { value: 'Call caretaker 9876543210' } });
    expect(screen.getByRole('alert').textContent).toContain('mobile phone number');

    // Clean note saves as guest without login
    fireEvent.change(notes, { target: { value: 'Ramp clear at 09:00; tap dry in stall 1.' } });
    fireEvent.click(screen.getByRole('button', { name: /Save draft \(local browser\)/i }));
    expect(screen.getByText(/Draft saved privately in this browser \(guest scope\)/i)).toBeTruthy();

    // Tab 3: Export locked until review checkbox checked, and resets on edit
    fireEvent.click(screen.getByRole('button', { name: /Build Editable Summary/i }));
    const copyBtn = screen.getByRole('button', { name: /Copy summary/i });
    const txtBtn = screen.getByRole('button', { name: /Download TXT/i });
    expect(copyBtn.disabled).toBe(true);
    expect(txtBtn.disabled).toBe(true);

    const reviewCheckbox = screen.getByLabelText(/Required before export:/i);
    fireEvent.click(reviewCheckbox);
    expect(copyBtn.disabled).toBe(false);
    expect(txtBtn.disabled).toBe(false);

    const summaryArea = screen.getByLabelText(/Editable preparation summary/i);
    fireEvent.change(summaryArea, { target: { value: `${summaryArea.value}\nEdited line.` } });
    expect(copyBtn.disabled).toBe(true);

    // Submit classification appeal
    fireEvent.change(screen.getByLabelText(/Request type/i), { target: { value: 'classification_appeal' } });
    fireEvent.change(screen.getByLabelText(/Factual correction or appeal summary/i), {
      target: { value: 'Freshness interval should remain flagged for temporary closure.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Queue correction \/ appeal/i }));

    await waitFor(() => {
      expect(submitMock).toHaveBeenCalledTimes(1);
      expect(screen.getByText(/PTA-COR-1234-ABCD-5678/)).toBeTruthy();
    });
  });

  it('denies email-spoofed admin in Maintainer Queue and renders admin review + What Changed audit table for Clerk admin', async () => {
    mockAuth.user = {
      id: 'u-spoof',
      email: 'admin@civic.gov.in',
      role: 'citizen',
    };
    const deniedHtml = renderToStaticMarkup(<ToiletAuditReviewQueue auth={mockAuth} />);
    expect(deniedHtml).toContain('Server-enforced maintainer access required');
    expect(deniedHtml).toContain('never inferred from email addresses');
    expect(deniedHtml).not.toContain('Record maintainer decision');

    const adminAuth = {
      user: { id: 'u-admin', role: 'admin' },
      getSessionToken: async () => 'tok',
    };
    const fetchMock = vi.fn(async (url) => {
      if (String(url).endsWith('/reviews')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            ok: true,
            reviewerRef: 'rev-123456abcdef',
            jurisdiction: '*',
            records: [
              { id: 'PTA-KA-BBMP-001', title: 'Koramangala Complex', verificationStatus: 'conflicting', revision: 1 },
            ],
            pendingCorrections: [
              {
                receiptCode: 'PTA-COR-1111-2222-3333',
                requestType: 'classification_appeal',
                recordId: 'PTA-KA-BBMP-001',
                reasonCode: 'stale_classification_dispute',
                summary: 'Official portal was updated today.',
                submittedAt: '2026-12-27T10:00:00Z',
              },
            ],
          }),
        };
      }
      if (String(url).endsWith('/audit')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            ok: true,
            entries: [
              {
                auditId: 'aud-1',
                recordId: 'PTA-KA-BBMP-001',
                action: 'correct',
                previousStatus: 'conflicting',
                nextStatus: 'verified',
                nextRevision: 2,
                changes: [{ field: 'status', from: 'conflicting', to: 'verified' }],
                reviewerRef: 'rev-123456abcdef',
                reason: 'Confirmed updated BBMP portal link.',
                timestamp: '2026-12-27T11:00:00Z',
              },
            ],
          }),
        };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    });

    const originalFetch = globalThis.fetch;
    globalThis.fetch = fetchMock;
    try {
      render(<ToiletAuditReviewQueue auth={adminAuth} />);
      await waitFor(() => {
        expect(screen.getByText('What Changed')).toBeTruthy();
        expect(screen.getByText(/status: conflicting → verified/)).toBeTruthy();
        expect(screen.getByText('PTA-COR-1111-2222-3333')).toBeTruthy();
        expect(screen.getByRole('button', { name: /Record correction\/appeal resolution/i })).toBeTruthy();
      });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
