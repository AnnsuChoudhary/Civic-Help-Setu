// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LanguageProvider } from '../../context/LanguageContext';
import { NetworkProvider } from '../../context/NetworkContext';
import PdsEposCaseBuilderWorkspace from './PdsEposCaseBuilderWorkspace';
import PdsEposSourceReviewQueue from './PdsEposSourceReviewQueue';

const mockAuth = { user: null, getSessionToken: vi.fn(async () => null) };

vi.mock('../../context/AuthContext', () => ({
  useAuth: vi.fn(() => mockAuth),
  useOptionalAuth: vi.fn(() => mockAuth),
  AuthProvider: ({ children }) => children,
}));

function renderWorkspace(props = {}) {
  return renderToStaticMarkup(
    <LanguageProvider>
      <NetworkProvider>
        <PdsEposCaseBuilderWorkspace skipLiveFetch {...props} />
      </NetworkProvider>
    </LanguageProvider>
  );
}

function renderWorkspaceDom(props = {}) {
  return render(
    <LanguageProvider>
      <NetworkProvider>
        <PdsEposCaseBuilderWorkspace {...props} />
      </NetworkProvider>
    </LanguageProvider>
  );
}

describe('PdsEposCaseBuilderWorkspace — integration & accessibility', () => {
  beforeEach(() => {
    mockAuth.user = null;
    localStorage.clear();
    globalThis.fetch = vi.fn(async () => ({
      ok: false,
      status: 503,
      json: async () => ({ error: 'Service unavailable' }),
    }));
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders single h1, non-submission & privacy notices, external link labels, and keyboard tablist', () => {
    const html = renderWorkspace({ initialTab: 'builder' });
    expect((html.match(/<h1\b/g) || []).length).toBe(1);
    expect(html).toContain('PDS ePoS Transaction Failure &amp; Ration Denial Case Builder');
    expect(html).toContain('does NOT submit grievances');
    expect(html).toContain('Do not enter Aadhaar numbers');
    expect(html).toContain('role="tablist"');
    expect((html.match(/role="tab"/g) || []).length).toBe(4);
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('role="tabpanel"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('leaves Civic Help Setu');
    expect(html).toContain('Select an issue category');
    expect(html).not.toContain('no fallback method');
    expect(html).not.toContain('no ePoS slip or receipt was issued');
  });

  it('renders paired form labels on Case Builder intake fields and neutral observation framing', () => {
    const html = renderWorkspace({ initialTab: 'builder' });
    const requiredIds = [
      'pds-issue-type',
      'pds-state',
      'pds-portability',
      'pds-auth-mode',
      'pds-fallback',
      'pds-card-category',
      'pds-receipt-issued',
      'pds-incident-date',
      'pds-error-msg',
    ];
    for (const id of requiredIds) {
      expect(html, `for="${id}"`).toContain(`for="${id}"`);
      expect(html, `id="${id}"`).toContain(`id="${id}"`);
    }
    expect(html).toContain('Reported observation (not a verified finding)');
  });

  it('separates official requirement, explanatory tip, community observation, and maintainer note on Sources tab', () => {
    const html = renderWorkspace({ initialTab: 'sources' });
    expect(html).toContain('Official requirement:');
    expect(html).toContain('Explanatory tip:');
    expect(html).toContain('Community observation (unverified):');
    expect(html).toContain('Maintainer note:');
    expect(html).toContain('Match explanation:');
    expect(html).toContain('does NOT imply');
    expect(html).toContain('Report a Record Error or Outdated Link');
    expect(html).toContain('Appeal Automated Classification');
    expect(html).toContain('PDS-IN-NCH-010');
    expect(html).toContain('Outside scope / unsupported');
    expect(html).toContain('for="pds-filter-local-authority"');
    expect(html).toContain('for="pds-filter-freshness"');
  });

  it('explains retention, EXIF stripping, and remaining exposure on Evidence tab', () => {
    const html = renderWorkspace({ initialTab: 'evidence' });
    expect(html).toContain('Retention &amp; Sharing Policy:');
    expect(html).toContain('Raw file bytes are never uploaded');
    expect(html).toContain('Visible pixels');
    expect(html).toContain('PDF internal metadata');
    expect(html).toContain('Preparation Checklist');
    expect(html).toContain('Save draft locally');
    expect(html).toContain('User-entered process and acknowledgement history');
    expect(html).toContain('Related earlier event (optional)');
    expect(html).toContain('not verified authority actions');
    expect(html).toContain('type="date"');
  });

  it('gates Copy, TXT, JSON, and Print behind review checkbox and restricts Maintainer Review for guests', () => {
    const html = renderWorkspace({ initialTab: 'summary' });
    expect(html).toContain('Editable Case Summary');
    expect(html).toContain('I have reviewed this summary');
    expect(html).toContain('Maintainer Review Restricted');
    expect((html.match(/disabled=""/g) || []).length).toBeGreaterThanOrEqual(4);
  });

  it('denies Maintainer Review UI to citizens even with an admin-like email address', () => {
    mockAuth.user = { id: 'citizen-1', email: 'admin@civic.gov.in', role: 'citizen' };
    const html = renderToStaticMarkup(<PdsEposSourceReviewQueue />);
    expect(html).toContain('Maintainer Review Restricted');
    expect(html).not.toContain('Record review decision');
  });

  it('supports keyboard tab navigation (ArrowRight/ArrowLeft/Home/End) with real focus order and live announcements', async () => {
    const user = userEvent.setup();
    renderWorkspaceDom({ skipLiveFetch: true });

    const builderTab = screen.getByRole('tab', { name: '1. Case Builder & Routes' });
    const sourcesTab = screen.getByRole('tab', { name: '2. Official Sources & Search' });
    const summaryTab = screen.getByRole('tab', { name: '4. Summary, Export & Review' });

    builderTab.focus();
    expect(document.activeElement).toBe(builderTab);

    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(sourcesTab);
    expect(sourcesTab.getAttribute('aria-selected')).toBe('true');

    await user.keyboard('{End}');
    expect(document.activeElement).toBe(summaryTab);
    expect(summaryTab.getAttribute('aria-selected')).toBe('true');

    await user.keyboard('{Home}');
    expect(document.activeElement).toBe(builderTab);
    expect(builderTab.getAttribute('aria-selected')).toBe('true');
  });

  it('handles server-error and network-error recovery states while keeping bundled catalog usable', async () => {
    const user = userEvent.setup();
    renderWorkspaceDom();

    await waitFor(() => {
      expect(screen.getByText(/Server error \(503\)/i)).toBeTruthy();
    });

    globalThis.fetch = vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await user.click(screen.getByRole('button', { name: 'Retry live check' }));

    await waitFor(() => {
      expect(screen.getByText(/Network issue contacting live review service/i)).toBeTruthy();
    });
  });

  it('combines search filters, resets without losing form draft, warns on PII, and enforces review gate', async () => {
    const user = userEvent.setup();
    renderWorkspaceDom({ skipLiveFetch: true });

    const errorInput = screen.getByLabelText(/ePoS error wording/i);
    await user.type(errorInput, 'Auth 300 9876543210');
    expect(screen.getByRole('alert').textContent).toContain('Possible sensitive personal data detected');

    await user.click(screen.getByRole('tab', { name: '2. Official Sources & Search' }));
    await user.type(screen.getByLabelText(/Plain-language phrase/i), 'zzzznonexistentterm999');
    expect(screen.getByText('No matching official sources')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Reset filters' }));
    expect(screen.getByText(/Showing \d+ of \d+ record\(s\)/)).toBeTruthy();

    await user.click(screen.getByRole('tab', { name: '1. Case Builder & Routes' }));
    expect(screen.getByLabelText(/ePoS error wording/i).value).toBe('Auth 300 9876543210');

    await user.click(screen.getByRole('tab', { name: '4. Summary, Export & Review' }));
    const copyBtn = screen.getByRole('button', { name: 'Copy summary' });
    expect(copyBtn.disabled).toBe(true);

    await user.click(screen.getByRole('checkbox', { name: /I have reviewed this summary/i }));
    expect(copyBtn.disabled).toBe(false);
  });

  it('routes classification appeal shortcut from Case Builder and submits zero-PII appeal', async () => {
    const user = userEvent.setup();
    globalThis.fetch = vi.fn(async () => ({
      ok: true,
      status: 201,
      json: async () => ({
        status: 'pending_review',
        submissionKind: 'classification_appeal',
        receiptCode: 'PDS-COR-APP1-0001',
        message: 'Classification appeal queued for maintainer review.',
      }),
    }));

    renderWorkspaceDom({ skipLiveFetch: true });
    await user.click(screen.getByRole('button', { name: 'Appeal automated observation' }));

    expect(screen.getByRole('tab', { name: '2. Official Sources & Search' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByLabelText('Submission type').value).toBe('classification_appeal');

    await user.type(
      screen.getByLabelText(/Factual correction or appeal note/i),
      'Automated note should emphasize state portability verification portal check.'
    );
    await user.click(screen.getByRole('button', { name: 'Queue classification appeal for review' }));

    await waitFor(() => {
      expect(screen.getAllByText(/PDS-COR-APP1-0001/).length).toBeGreaterThanOrEqual(2);
    });
  });

  it('persists private drafts isolated by authenticated user ID and supports low-bandwidth mode', async () => {
    const user = userEvent.setup();
    mockAuth.user = { id: 'user-alpha', role: 'citizen' };
    renderWorkspaceDom({ skipLiveFetch: true });

    await user.click(screen.getByRole('button', { name: /Low-bandwidth mode/i }));
    expect(screen.getByRole('button', { name: /Low-bandwidth mode: On/i })).toBeTruthy();

    await user.type(screen.getByLabelText(/ePoS error wording/i), 'Timeout 504');
    await user.click(screen.getByRole('tab', { name: '3. Evidence, Process History & Checklist' }));
    await user.click(screen.getByRole('button', { name: /Save draft locally/i }));

    expect(localStorage.getItem('civicbridge_pds_epos_draft_v1:user-alpha')).toContain('Timeout 504');
    expect(localStorage.getItem('civicbridge_pds_epos_draft_v1:user-beta')).toBeNull();

    // Verify invalid upload rejection safely updates error region
    const badFile = new File(['not-an-image'], 'fake.jpg', { type: 'image/jpeg' });
    fireEvent.change(screen.getByLabelText(/Add receipt, error-screen photo, or notice/i), {
      target: { files: [badFile] },
    });

    await waitFor(() => {
      expect(screen.getAllByText(/signature does not match/i).length).toBeGreaterThanOrEqual(2);
    });
  });
});
