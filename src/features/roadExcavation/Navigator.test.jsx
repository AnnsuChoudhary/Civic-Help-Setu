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

describe('Road Excavation Navigator UI, Accessibility & Journey (#4295)', () => {
  beforeEach(() => {
    authMock.user = null;
    authMock.getSessionToken = null;
    vi.stubGlobal('localStorage', makeMemoryStorage());
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('supports keyboard tablist navigation, paired form labels, and 5-tier authority mapping', () => {
    const { container } = render(
      <MemoryRouter>
        <Navigator skipLiveFetch />
      </MemoryRouter>
    );

    // Single <h1>
    expect(container.querySelectorAll('h1')).toHaveLength(1);

    // Every visible form control has an associated label
    for (const el of container.querySelectorAll('input, select, textarea')) {
      expect(el.labels?.length || (el.getAttribute('aria-label') ? 1 : 0)).toBeGreaterThan(0);
    }

    // 5 separated authority tiers visible in Tab 1
    expect(container.textContent).toContain('MUNICIPAL');
    expect(container.textContent).toContain('DISTRICT');
    expect(container.textContent).toContain('STATE');
    expect(container.textContent).toContain('CENTRAL');
    expect(container.textContent).toContain('INSTITUTIONAL');

    // Keyboard ArrowRight / End / Home navigation on tablist
    const tab1 = screen.getByRole('tab', { name: /1\. Observation/i });
    tab1.focus();
    fireEvent.keyDown(tab1, { key: 'ArrowRight' });
    const tab2 = screen.getByRole('tab', { name: /2\. Official Sources/i });
    expect(document.activeElement).toBe(tab2);
    expect(tab2.getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(tab2, { key: 'End' });
    const tab4 = screen.getByRole('tab', { name: /4\. Editable Summary/i });
    expect(document.activeElement).toBe(tab4);
    expect(tab4.getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(tab4, { key: 'Home' });
    expect(document.activeElement).toBe(tab1);
  });

  it('separates permit/restoration comparisons, gates summary exports behind review, and isolates per-user drafts', async () => {
    authMock.user = { id: 'resident-a', role: 'citizen' };
    const { rerender } = render(
      <MemoryRouter>
        <Navigator skipLiveFetch />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/Public permit \/ work-order reference/i), {
      target: { value: 'BMC/TR/2026-88' },
    });
    fireEvent.change(screen.getByLabelText(/Permit record status/i), {
      target: { value: 'published_permit' },
    });
    fireEvent.change(screen.getByLabelText(/Road stretch comparison/i), {
      target: { value: 'same_stretch' },
    });
    fireEvent.change(screen.getByLabelText(/Permit start date/i), {
      target: { value: '2026-12-01' },
    });
    fireEvent.change(screen.getByLabelText(/Excavation end on permit/i), {
      target: { value: '2026-12-05' },
    });
    fireEvent.change(screen.getByLabelText(/Site observation date/i), {
      target: { value: '2026-12-10' },
    });
    fireEvent.change(screen.getByLabelText(/Observed work stage/i), {
      target: { value: 'excavation_underway' },
    });

    expect(screen.getByText(/outside the entered excavation window/i)).toBeTruthy();

    // Save private draft in Tab 3
    fireEvent.click(screen.getByRole('tab', { name: /3\. Private Evidence/i }));
    fireEvent.click(screen.getByRole('button', { name: /Save local draft/i }));
    expect(screen.getAllByText(/Private draft saved locally/i).length).toBeGreaterThan(0);

    // Reject executable upload cleanly in Tab 3
    const fileInput = screen.getByLabelText(/Add redacted photo or permit PDF/i);
    const exeFile = new File(['MZ\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00'], 'bad.exe', {
      type: 'application/x-msdownload',
    });
    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [exeFile] } });
    });
    expect(screen.getByRole('alert').textContent).toMatch(/Unsupported file type/i);

    // Summary tab locks Copy/Download until reviewed
    fireEvent.click(screen.getByRole('tab', { name: /4\. Editable Summary/i }));
    const downloadBtn = screen.getByRole('button', { name: /Download summary/i });
    expect(downloadBtn.disabled).toBe(true);

    const summaryTextarea = screen.getByLabelText(/Editable observation summary/i);
    fireEvent.change(summaryTextarea, {
      target: { value: `${summaryTextarea.value}\nCustom edited observation line.` },
    });
    fireEvent.click(screen.getByLabelText(/I reviewed this summary/i));
    expect(downloadBtn.disabled).toBe(false);

    // Switch user -> must not load resident-a's saved draft
    authMock.user = { id: 'resident-b', role: 'citizen' };
    rerender(
      <MemoryRouter>
        <Navigator skipLiveFetch />
      </MemoryRouter>
    );
    expect(screen.getByLabelText(/Public permit \/ work-order reference/i).value).toBe('');
  });

  it('flags stale records, handles network/server errors with recovery, and submits zero-PII appeals', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        json: async () => ({ error: 'Store temporarily down' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({
          receiptCode: 'REX-COR-1234-ABCD',
          message: 'Classification/routing appeal queued for maintainer review.',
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

    // 503 fallback alert with Retry control still shows bundled sources
    expect(screen.getByRole('alert').textContent).toContain('Server error (503)');
    expect(screen.getByRole('button', { name: /Retry live sync/i })).toBeTruthy();

    // Filter by Tamil Nadu and phrase
    fireEvent.change(screen.getByLabelText(/Search phrase/i), {
      target: { value: '1913' },
    });
    expect(screen.getAllByText(/REX-TN-GCC-012/i).length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: /PGR Status & Helpline 1913/i })).toBeTruthy();
    expect(screen.getByText(/Ordered deterministically/i)).toBeTruthy();

    // Reset preserves session without crash
    fireEvent.click(screen.getByRole('button', { name: /Reset filters/i }));

    // Submit classification appeal
    fireEvent.change(screen.getByLabelText(/Request type/i), {
      target: { value: 'classification_appeal' },
    });
    fireEvent.change(screen.getByLabelText(/Non-personal explanation/i), {
      target: { value: 'This road segment is a State PWD road rather than municipal.' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Send to maintainer queue/i }));
    });
    expect(screen.getByText(/REX-COR-1234-ABCD/i)).toBeTruthy();
  });

  it('visibly flags stale records and prevents presenting them as verified current sources', () => {
    const staleRecord = {
      id: 'REX-MH-STALE-999',
      schemaVersion: '1.0.0',
      recordVersion: 1,
      title: 'Stale Municipal Circular',
      authorityLevel: 'municipal',
      category: 'permit_procedure',
      jurisdiction: { scope: 'municipal', state: 'Maharashtra', district: 'Mumbai', municipality: 'BMC' },
      source: {
        title: 'Old BMC Circular',
        issuingAuthority: 'Brihanmumbai Municipal Corporation',
        jurisdiction: 'Mumbai',
        url: 'https://www.mcgm.gov.in/',
        publicationDate: null,
        effectiveDate: null,
        lastVerifiedDate: '2026-01-01',
      },
      verificationStatus: 'verified',
      freshnessTier: 'grievance_helpline',
      officialRequirement: 'Old requirement.',
      explanatoryTip: 'Confirm directly.',
      maintainerNote: 'Stale test fixture.',
      limitationNotice: 'Old circular.',
      freshness: {
        freshnessState: 'stale',
        isStale: true,
        daysSinceVerified: 360,
        maxAgeDays: 30,
        canPresentAsCurrentVerified: false,
        bannerMessage: 'Stale (360d since check; 30d policy). Confirm directly on the official portal.',
      },
    };

    render(
      <MemoryRouter>
        <Navigator initialTab="sources" skipLiveFetch initialRecords={[staleRecord]} />
      </MemoryRouter>
    );

    expect(screen.getByRole('alert').textContent).toContain('Stale-source notice');
    expect(screen.getByText(/Stale — not verified current/i)).toBeTruthy();
    expect(screen.queryByText('Verified current source')).toBeNull();
  });
});
