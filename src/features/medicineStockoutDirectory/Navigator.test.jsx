// @vitest-environment jsdom
import { act } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Navigator from './Navigator.jsx';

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

describe('Hospital Essential Medicine Stock-Out Directory UI & Accessibility (#4302)', () => {
  beforeEach(() => {
    authMock.user = null;
    authMock.getSessionToken = null;
    vi.stubGlobal('localStorage', makeMemoryStorage());
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('meets WCAG structural landmarks, paired form labels, keyboard tablist navigation, and 5-tier authority mapping', () => {
    const { container } = render(
      <MemoryRouter>
        <Navigator skipLiveFetch />
      </MemoryRouter>
    );

    expect(container.querySelectorAll('h1')).toHaveLength(1);

    for (const el of container.querySelectorAll('input, select, textarea')) {
      expect(el.labels?.length || (el.getAttribute('aria-label') ? 1 : 0)).toBeGreaterThan(0);
    }

    expect(container.textContent).toContain('CENTRAL');
    expect(container.textContent).toContain('STATE');
    expect(container.textContent).toContain('DISTRICT');
    expect(container.textContent).toContain('MUNICIPAL');
    expect(container.textContent).toContain('INSTITUTIONAL');
    expect(container.textContent).toContain('NEVER recommends drug substitutions');

    const tab1 = screen.getByRole('tab', { name: /1\. Stock-Out & Authority Map/i });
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

  it('blocks clinical substitution prompts, isolates per-user drafts, rejects unsafe uploads, and gates summary export behind user review', async () => {
    authMock.user = { id: 'patient-a', role: 'citizen' };
    const { rerender } = render(
      <MemoryRouter>
        <Navigator skipLiveFetch />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/Primary stock-out \/ counter category/i), {
      target: { value: 'formulary_counter_stockout' },
    });
    fireEvent.change(screen.getByLabelText(/NA \(Not Available\) endorsement status/i), {
      target: { value: 'NA stamp refused or counter gave verbal refusal only' },
    });
    expect(screen.getByText(/Hospital Grievance Redressal Officer \(GRO\)/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Non-personal counter observation notes/i), {
      target: { value: 'Which medicine should I take instead of metformin?' },
    });
    expect(screen.getByRole('alert').textContent).toMatch(/Clinical substitution/i);

    fireEvent.change(screen.getByLabelText(/Non-personal counter observation notes/i), {
      target: { value: 'Counter 2 noted generic salt unavailable on 27 Dec.' },
    });

    fireEvent.click(screen.getByRole('tab', { name: /3\. Private Evidence/i }));
    fireEvent.click(screen.getByRole('button', { name: /Save local draft/i }));
    expect(screen.getAllByText(/Private draft saved locally/i).length).toBeGreaterThan(0);

    const fileInput = screen.getByLabelText(/Add redacted NA-stamp photo/i);
    const exeFile = new File(['MZ\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00'], 'bad.exe', {
      type: 'application/x-msdownload',
    });
    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [exeFile] } });
    });
    expect(screen.getByRole('alert').textContent).toMatch(/Unsupported file type/i);

    fireEvent.click(screen.getByRole('tab', { name: /4\. Editable Summary/i }));
    const downloadBtn = screen.getByRole('button', { name: /Download summary/i });
    const copyBtn = screen.getByRole('button', { name: /Copy reviewed summary/i });
    expect(downloadBtn.disabled).toBe(true);
    expect(copyBtn.disabled).toBe(true);

    const summaryTextarea = screen.getByLabelText(/Editable stock-out & accountability summary/i);
    fireEvent.change(summaryTextarea, {
      target: { value: `${summaryTextarea.value}\nAdded non-personal OPD counter timing note.` },
    });
    fireEvent.click(screen.getByLabelText(/I reviewed this summary/i));
    expect(downloadBtn.disabled).toBe(false);
    expect(copyBtn.disabled).toBe(false);

    // Switch user -> must not expose patient-a's saved draft
    authMock.user = { id: 'patient-b', role: 'citizen' };
    rerender(
      <MemoryRouter>
        <Navigator skipLiveFetch />
      </MemoryRouter>
    );
    expect(screen.getByLabelText(/NA \(Not Available\) endorsement status/i).value).toBe('Not requested yet');
  });

  it('handles 503 recovery, deterministic search/reset, and zero-PII classification appeals', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        json: async () => ({ error: 'Review store temporarily unavailable' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({
          receiptCode: 'HMS-COR-5544-ABCD',
          message: 'Source correction or classification appeal queued for maintainer review.',
        }),
      });
    vi.stubGlobal('fetch', fetchMock);

    await act(async () => {
      render(
        <MemoryRouter>
          <Navigator initialTab="sources" />
        </MemoryRouter>
      );
    });

    expect(screen.getByRole('alert').textContent).toMatch(/Server error \(503\)/i);

    fireEvent.change(screen.getByLabelText(/Plain-language phrase, authority, or location/i), {
      target: { value: 'rmsc' },
    });
    expect(
      screen.getByRole('heading', {
        level: 3,
        name: /Rajasthan RMSCL Mukhyamantri Nishulk Dava Yojana/i,
      })
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Reset filters/i }));
    expect(screen.getByLabelText(/Plain-language phrase, authority, or location/i).value).toBe('');

    fireEvent.change(screen.getByLabelText(/Non-personal factual explanation/i), {
      target: { value: 'Hospital counter belongs to municipal corporation rather than state DH.' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Send to maintainer queue/i }));
    });
    expect(screen.getAllByText(/HMS-COR-5544-ABCD/i).length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByText(/Submitted for maintainer review\. Receipt: HMS-COR-5544-ABCD/i)
    ).toBeTruthy();

    // Non-admin notice on maintainer queue
    expect(screen.getByText(/Maintainer authorization required/i)).toBeTruthy();
  });

  it('allows verified Clerk admin maintainer to load queue, review source, and view audit trail', async () => {
    authMock.user = { id: 'admin-1', role: 'admin' };
    authMock.getSessionToken = async () => 'signed-admin-token';

    const fetchMock = vi.fn(async (url) => {
      if (String(url).endsWith('/catalog')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ liveReviewStatus: 'live', items: [] }),
        };
      }
      if (String(url).endsWith('/reviews')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            records: [
              {
                id: 'HMS-IN-NLEM-001',
                title: 'MoHFW / CDSCO National List of Essential Medicines (NLEM)',
                verificationStatus: 'verified',
                reviewMeta: { revision: 0 },
              },
            ],
            pendingCorrections: [],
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
                auditId: 'aud-1',
                recordId: 'HMS-IN-NLEM-001',
                action: 'approve',
                reviewer: 'admin-1',
                reason: 'Verified NLEM portal',
                changes: [],
                at: '2026-12-28T10:00:00Z',
              },
            ],
          }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ review: { revision: 1 }, changes: [] }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    await act(async () => {
      render(
        <MemoryRouter>
          <Navigator initialTab="sources" />
        </MemoryRouter>
      );
    });

    expect(screen.getByText(/Recent source audit log \(1\)/i)).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/Audit reason/i), {
      target: { value: 'Confirmed official MoHFW link' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Record review decision/i }));
    });
    expect(screen.getByText(/Recorded "approve" on HMS-IN-NLEM-001/i)).toBeTruthy();
  });
});
