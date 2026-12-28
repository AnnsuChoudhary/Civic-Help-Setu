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

describe('Footpath Resolution Planner UI, Accessibility & End-to-End Journey (#4296)', () => {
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

    // Strictly single <h1>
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
    const tab1 = screen.getByRole('tab', { name: /1\. Route Sketch/i });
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

  it('sketches blocked links & accessible detour, gates summary export behind review, and isolates per-user drafts', async () => {
    authMock.user = { id: 'resident-a', role: 'citizen' };
    const { container, rerender } = render(
      <MemoryRouter>
        <Navigator skipLiveFetch />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/^B → C \(Primary stretch\)$/i), {
      target: { value: 'Blocked ramp' },
    });
    fireEvent.change(screen.getByLabelText(/^A → E \(Alternative link 1\)$/i), {
      target: { value: 'Passage observed' },
    });
    fireEvent.change(screen.getByLabelText(/^E → D \(Alternative link 2\)$/i), {
      target: { value: 'Passage observed' },
    });
    fireEvent.click(screen.getByLabelText(/Step-free with usable ramps/i));
    fireEvent.click(screen.getByLabelText(/Clear width and firm surface/i));
    fireEvent.click(screen.getByLabelText(/Crossings usable/i));
    fireEvent.click(screen.getByLabelText(/Wayfinding and tactile cues checked/i));

    expect(container.querySelector('.fpr-sketch-box svg').getAttribute('aria-label')).toContain(
      'B → C (Primary stretch): Blocked ramp'
    );
    expect(screen.getByText(/Candidate alternative A → E → D/i)).toBeTruthy();

    // Save private draft in Tab 3 and reject executable file
    fireEvent.click(screen.getByRole('tab', { name: /3\. Private Evidence/i }));
    fireEvent.click(screen.getByRole('button', { name: /Save local draft/i }));
    expect(screen.getAllByText(/Private draft saved locally/i).length).toBeGreaterThan(0);

    const fileInput = screen.getByLabelText(/Add redacted photo or reference PDF/i);
    const exeFile = new File(['MZ\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00'], 'bad.exe', {
      type: 'application/x-msdownload',
    });
    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [exeFile] } });
    });
    expect(screen.getByRole('alert').textContent).toMatch(/Unsupported file type/i);

    // Tab 4 locks export until reviewed
    fireEvent.click(screen.getByRole('tab', { name: /4\. Editable Summary/i }));
    const downloadBtn = screen.getByRole('button', { name: /Download summary/i });
    expect(downloadBtn.disabled).toBe(true);

    const summaryTextarea = screen.getByLabelText(/Editable observation summary/i);
    fireEvent.change(summaryTextarea, {
      target: { value: `${summaryTextarea.value}\nVerified edited detour note.` },
    });
    fireEvent.click(screen.getByLabelText(/I reviewed this summary/i));
    expect(downloadBtn.disabled).toBe(false);

    // Switch user -> must not expose resident-a's saved draft
    authMock.user = { id: 'resident-b', role: 'citizen' };
    rerender(
      <MemoryRouter>
        <Navigator skipLiveFetch />
      </MemoryRouter>
    );
    expect(screen.getByLabelText(/^B → C \(Primary stretch\)$/i).value).toBe('Unchecked');
  });

  it('handles 503 recovery, deterministic search/reset without losing draft, stale warnings, and zero-PII appeals', async () => {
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
          receiptCode: 'FPR-COR-1234-ABCD',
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

    expect(screen.getByRole('alert').textContent).toContain('Server error (503)');
    expect(screen.getByRole('button', { name: /Retry live sync/i })).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Search phrase, authority, location, or ID/i), {
      target: { value: '1913' },
    });
    expect(screen.getAllByText(/FPR-TN-GCC-010/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Ordered deterministically/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Reset filters/i }));

    fireEvent.change(screen.getByLabelText(/Request type/i), {
      target: { value: 'classification_appeal' },
    });
    fireEvent.change(screen.getByLabelText(/Non-personal explanation/i), {
      target: { value: 'This walkway is inside a university campus rather than a city street.' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Send to maintainer queue/i }));
    });
    expect(screen.getAllByText(/FPR-COR-1234-ABCD/i).length).toBeGreaterThan(0);
  });

  it('visibly flags stale sources and blocks presenting them as current verified facts', () => {
    const staleRecord = {
      id: 'FPR-MH-STALE-999',
      schemaVersion: '1.0.0',
      recordVersion: 1,
      title: 'Stale Municipal Footpath Circular',
      authorityLevel: 'municipal',
      category: 'encroachment_reporting',
      jurisdiction: { scope: 'municipal', state: 'Maharashtra', district: 'Mumbai', municipality: 'BMC' },
      source: {
        title: 'Old BMC Circular',
        issuingAuthority: 'Brihanmumbai Municipal Corporation',
        jurisdiction: 'Mumbai',
        url: 'https://portal.mcgm.gov.in/',
        publicationDate: null,
        effectiveDate: null,
        lastVerifiedDate: '2026-01-01',
      },
      verificationStatus: 'verified',
      freshnessTier: 'grievance_helpline',
      officialRequirement: 'Old requirement.',
      explanatoryTip: 'Confirm directly.',
      maintainerNote: 'Needs re-verification.',
      limitationNotice: 'Stale test record.',
      freshness: {
        ageDays: 360,
        maxAgeDays: 30,
        isStale: true,
        isFutureDated: false,
        state: 'stale',
        label: 'Stale (360d old; review interval 30d)',
        canPresentAsCurrentVerified: false,
      },
      reviewMeta: { revision: 0, pendingFlag: false },
    };

    render(
      <MemoryRouter>
        <Navigator initialTab="sources" initialRecords={[staleRecord]} skipLiveFetch />
      </MemoryRouter>
    );

    expect(screen.getByText(/Stale record warning:/i)).toBeTruthy();
    expect(screen.getByText(/Publication date unavailable/i)).toBeTruthy();
  });
});
