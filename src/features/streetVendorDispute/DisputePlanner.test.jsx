// @vitest-environment jsdom
import { act } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../context/LanguageContext.jsx';
import DisputePlanner from './DisputePlanner.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const authMock = vi.hoisted(() => ({ user: null, getSessionToken: null }));
vi.mock('../../context/AuthContext', () => ({
  useOptionalAuth: () => authMock,
}));

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

describe('Street Vendor Dispute Planner UI & Accessibility (#4334)', () => {
  beforeEach(() => {
    authMock.user = null;
    authMock.getSessionToken = null;
    vi.stubGlobal('localStorage', makeMemoryStorage());
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('meets single-h1, paired label, keyboard tablist, plain-language toggle, and 5-tier mapping checks', () => {
    const { container } = render(
      <MemoryRouter>
        <DisputePlanner initialLiveState="ready" />
      </MemoryRouter>
    );

    expect(container.querySelectorAll('h1')).toHaveLength(1);
    for (const el of container.querySelectorAll('input, select, textarea')) {
      expect(el.labels?.length || (el.getAttribute('aria-label') ? 1 : 0)).toBeGreaterThan(0);
    }

    expect(container.textContent).toContain('Central Government / Street Vendors Act, 2014');
    expect(container.textContent).toContain('Town Vending Committee (TVC)');
    expect(container.textContent).toContain('Civic Help Setu does NOT submit');

    // Toggle plain language mode
    const plainBtn = screen.getByRole('button', { name: /Plain language mode/i });
    fireEvent.click(plainBtn);
    expect(screen.getByRole('button', { name: /Plain language: ON/i })).toBeTruthy();

    // Keyboard tablist navigation
    const tab1 = screen.getByRole('tab', { name: /1\. Records & Authority Map/i });
    tab1.focus();
    fireEvent.keyDown(tab1, { key: 'ArrowRight' });
    const tab2 = screen.getByRole('tab', { name: /2\. Official Sources/i });
    expect(document.activeElement).toBe(tab2);
    expect(tab2.getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(tab2, { key: 'End' });
    const tab4 = screen.getByRole('tab', { name: /4\. Editable Summary/i });
    expect(document.activeElement).toBe(tab4);

    fireEvent.keyDown(tab4, { key: 'Home' });
    expect(document.activeElement).toBe(tab1);
  });

  it('isolates drafts per user, rejects unsafe files, and gates summary export behind review confirmation', async () => {
    authMock.user = { id: 'vendor-user-1', role: 'citizen' };
    const { rerender } = render(
      <MemoryRouter>
        <DisputePlanner initialLiveState="ready" />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/Primary issue to plan/i), {
      target: { value: 'survey_omission_or_error' },
    });
    fireEvent.change(screen.getByLabelText(/TVC survey roll entry/i), {
      target: { value: 'omitted_from_published_list' },
    });
    expect(screen.getByText(/Marked omitted from published survey list/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /3\. Private Evidence/i }));
    fireEvent.click(screen.getByRole('button', { name: /Save local draft/i }));
    expect(screen.getByText(/Saved sanitized local draft/i)).toBeTruthy();

    const fileInput = screen.getByLabelText(/Add redacted photo or notice PDF/i);
    const badSvg = new File(['<svg></svg>'], 'bad.svg', { type: 'image/svg+xml' });
    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [badSvg] } });
    });
    expect(screen.getByRole('alert').textContent).toMatch(/Unsupported file extension/i);

    fireEvent.click(screen.getByRole('tab', { name: /4\. Editable Summary/i }));
    const downloadBtn = screen.getByRole('button', { name: /Download \.txt/i });
    const copyBtn = screen.getByRole('button', { name: /Copy summary/i });
    expect(downloadBtn.disabled).toBe(true);
    expect(copyBtn.disabled).toBe(true);

    fireEvent.click(screen.getByLabelText(/I have reviewed this generated summary/i));
    expect(downloadBtn.disabled).toBe(false);
    expect(copyBtn.disabled).toBe(false);

    // Switch signed-in user -> vendor-user-2 must not see vendor-user-1's draft
    authMock.user = { id: 'vendor-user-2', role: 'citizen' };
    rerender(
      <MemoryRouter>
        <DisputePlanner initialLiveState="ready" />
      </MemoryRouter>
    );
    expect(screen.getByLabelText(/Primary issue to plan/i).value).toBe('not_selected');
  });

  it('handles 503 recovery, combined search/reset, and zero-PII correction submissions', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        json: async () => ({ error: 'Store temporarily unavailable' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({
          receiptCode: 'SVD-COR-9012-ABCD',
          message: 'Source correction request queued for maintainer review.',
        }),
      });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter>
        <DisputePlanner />
      </MemoryRouter>
    );

    await act(async () => {
      await Promise.resolve();
    });

    fireEvent.click(screen.getByRole('tab', { name: /2\. Official Sources/i }));
    expect(screen.getByRole('alert').textContent).toContain('HTTP 503');

    // Search + combined filter + empty + reset
    fireEvent.change(screen.getByLabelText(/Search keywords or ID/i), {
      target: { value: 'nonexistentxyztoken' },
    });
    expect(screen.getByText(/No matching source records/i)).toBeTruthy();

    const resetBtns = screen.getAllByRole('button', { name: /Reset filters/i });
    fireEvent.click(resetBtns[0]);
    expect(screen.getAllByText(/SVD-IN-SVA-001/).length).toBeGreaterThan(0);

    // Submit zero-PII correction
    fireEvent.change(screen.getByLabelText(/Factual non-PII description/i), {
      target: { value: 'Updated municipal ward survey schedule link posted.' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Submit correction \/ dispute/i }));
    });
    expect(screen.getByText(/SVD-COR-9012-ABCD/)).toBeTruthy();
  });

  it('displays translated UI labels and UntranslatedBadge in Hindi locale while keeping official guidance un-altered', () => {
    const storage = makeMemoryStorage();
    storage.setItem('civicbridge_lang', 'hi');
    vi.stubGlobal('localStorage', storage);

    render(
      <MemoryRouter>
        <LanguageProvider>
          <DisputePlanner initialLiveState="ready" />
        </LanguageProvider>
      </MemoryRouter>
    );

    expect(
      screen.getByText(/स्ट्रीट वेंडर प्रमाणपत्र, वेंडिंग ज़ोन और सर्वेक्षण अभिलेख विवाद योजनाकार/)
    ).toBeTruthy();
    expect(screen.getByText(/Service guidance shown in English/i)).toBeTruthy();
  });

  it('shows server-enforced maintainer controls for admin role and submits approve/revise transitions', async () => {
    authMock.user = { id: 'admin-1', role: 'admin' };
    authMock.getSessionToken = async () => 'admin-jwt-token';

    const fetchMock = vi.fn(async (url) => {
      if (String(url).endsWith('/catalog')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ liveReviewStatus: 'connected', items: [] }),
        };
      }
      if (String(url).endsWith('/reviews')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            records: [
              {
                id: 'SVD-DL-MCD-008',
                title: 'MCD Street Vendor Citizen Portal',
                verificationStatus: 'verified',
                reviewMeta: { revision: 1 },
              },
            ],
            pendingCorrections: [
              {
                receiptCode: 'SVD-COR-1111-2222',
                submissionKind: 'source_correction',
                recordId: 'SVD-DL-MCD-008',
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
            entries: [
              {
                id: 'aud-1',
                recordId: 'SVD-DL-MCD-008',
                action: 'revise',
                previousStatus: 'unverified',
                nextStatus: 'uncertain',
                revision: 1,
                reviewer: 'admin-1',
                at: '2026-12-28T10:00:00Z',
                reason: 'Initial verification.',
              },
            ],
          }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ review: { revision: 2 }, changes: [{ field: 'statusOverride' }] }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter>
        <DisputePlanner />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('tab', { name: /2\. Official Sources/i }));
    await screen.findByText(/Maintainer Review Queue & Audit Trail/i);
    fireEvent.change(screen.getByLabelText(/Auditable change reason/i), {
      target: { value: 'Confirmed current MCD helpdesk portal URL.' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Record maintainer transition/i }));
    });
    expect(await screen.findByText(/Recorded "approve" on SVD-DL-MCD-008/i)).toBeTruthy();
  });
});
