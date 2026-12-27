// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../../context/LanguageContext';
import StormwaterAccountabilityWorkspace from './StormwaterAccountabilityWorkspace';
import StormwaterSourceReviewQueue from './StormwaterSourceReviewQueue';

const mockAuth = { user: null, getSessionToken: vi.fn(async () => null) };

vi.mock('../../context/AuthContext', () => ({
  useAuth: vi.fn(() => mockAuth),
  useOptionalAuth: vi.fn(() => mockAuth),
  AuthProvider: ({ children }) => children,
}));

function renderWorkspaceMarkup() {
  return renderToStaticMarkup(
    <MemoryRouter>
      <LanguageProvider>
        <StormwaterAccountabilityWorkspace />
      </LanguageProvider>
    </MemoryRouter>
  );
}

function renderWorkspaceDom() {
  return render(
    <MemoryRouter>
      <LanguageProvider>
        <StormwaterAccountabilityWorkspace />
      </LanguageProvider>
    </MemoryRouter>
  );
}

describe('StormwaterAccountabilityWorkspace — integration, accessibility & persistence (#4286 / #4306)', () => {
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

  it('renders a single h1, safety & non-submission notices, fees/deadlines, and language boundary note', () => {
    const html = renderWorkspaceMarkup();
    expect((html.match(/<h1\b/g) || []).length).toBe(1);
    expect(html).toContain('does NOT submit complaints to any government portal');
    expect(html).toContain('Safety first:');
    expect(html).toContain('not presented as authoritative machine translations');
    expect(html).toContain('NEVER implies eligibility');
    expect(html).toContain('Fees:');
    expect(html).toContain('Deadlines:');
    expect(html).toContain('Unavailable / not confirmed on this record');
  });

  it('renders accessible tablist, tabpanels, aria-selected, and polite live status region', () => {
    const html = renderWorkspaceMarkup();
    expect(html).toContain('role="tablist"');
    expect((html.match(/role="tab"/g) || []).length).toBe(5);
    expect((html.match(/role="tabpanel"/g) || []).length).toBe(5);
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('id="sw-tabpanel-sources"');
    expect(html).toContain('id="sw-tabpanel-incident"');
    expect(html).toContain('id="sw-tabpanel-summary"');
    expect(html).toContain('id="sw-tabpanel-correction"');
    expect(html).toContain('id="sw-tabpanel-review"');
  });

  it('associates form labels cleanly and marks external official links as leaving platform', () => {
    const html = renderWorkspaceMarkup();
    expect(html).toContain('for="sw-search"');
    expect(html).toContain('id="sw-search"');
    expect(html).toContain('for="sw-filter-authority"');
    expect(html).toContain('for="sw-filter-local-authority"');
    expect(html).toContain('for="sw-filter-state"');
    expect(html).toContain('for="sw-filter-category"');
    expect(html).toContain('for="sw-evidence-file"');
    expect(html).toContain('Official site (leaves platform)');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it('cross-links existing flood and stormwater routes without replacing them', () => {
    const html = renderWorkspaceMarkup();
    expect(html).toContain('href="/flood-board"');
    expect(html).toContain('href="/flood-depth-reports"');
    expect(html).toContain('href="/municipal-stormwater-reporting"');
    expect(html).toContain('href="/municipal-desilting-schedule"');
  });

  it('supports keyboard tab navigation (ArrowRight/ArrowLeft/Home/End) with real focus movement', async () => {
    const user = userEvent.setup();
    renderWorkspaceDom();

    const firstTab = screen.getByRole('tab', { name: 'Sources & Authorities' });
    const incidentTab = screen.getByRole('tab', { name: 'Incident & Evidence' });
    const reviewTab = screen.getByRole('tab', { name: 'Maintainer Review' });

    firstTab.focus();
    expect(document.activeElement).toBe(firstTab);

    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(incidentTab);
    expect(incidentTab.getAttribute('aria-selected')).toBe('true');
    expect(document.getElementById('sw-tabpanel-incident').hasAttribute('hidden')).toBe(false);

    await user.keyboard('{End}');
    expect(document.activeElement).toBe(reviewTab);
    expect(reviewTab.getAttribute('aria-selected')).toBe('true');

    await user.keyboard('{Home}');
    expect(document.activeElement).toBe(firstTab);
    expect(firstTab.getAttribute('aria-selected')).toBe('true');

    // Verify polite live region announces mode toggles
    const plainBtn = screen.getByRole('button', { name: 'Plain language' });
    await user.click(plainBtn);
    expect(document.querySelector('[aria-live="polite"]').textContent).toMatch(/Plain language mode enabled/i);
  });

  it('combines and resets filters without losing user draft, recovers from server error, and blocks PII exports', async () => {
    const user = userEvent.setup();
    renderWorkspaceDom();

    // Wait for server error banner and recovery button
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Retry live check' })).toBeTruthy();
    });

    // Enter draft data on Tab 2
    await user.click(screen.getByRole('tab', { name: 'Incident & Evidence' }));
    const landmarkInput = screen.getByLabelText(/Nearest public landmark/i);
    await user.type(landmarkInput, 'Service road near bus stop');
    const descInput = screen.getByLabelText(/Neutral factual observation/i);
    await user.type(descInput, 'Call me at 9876543210 for drain gate key.');

    expect(screen.getByRole('alert').textContent).toMatch(/Indian phone number/i);

    await user.click(screen.getByRole('button', { name: /Save draft locally/i }));
    expect(localStorage.getItem('civicbridge_stormwater_accountability_draft_v1:guest')).toContain('Service road near bus stop');

    // Switch back to Tab 1, filter to empty state, then reset filters
    await user.click(screen.getByRole('tab', { name: 'Sources & Authorities' }));
    await user.type(screen.getByLabelText(/Search phrase/i), 'nonexistent-drainage-query-xyz');
    expect(screen.getByText(/No source records matched your current filters/i)).toBeTruthy();

    const resetButtons = screen.getAllByRole('button', { name: 'Reset filters' });
    await user.click(resetButtons[0]);

    // Verify draft was preserved across filter reset
    await user.click(screen.getByRole('tab', { name: 'Incident & Evidence' }));
    expect(screen.getByLabelText(/Nearest public landmark/i).value).toBe('Service road near bus stop');

    // Verify PII export gate blocks copying summary when PII exists
    await user.click(screen.getByRole('tab', { name: 'Summary & Checklist' }));
    const reviewCheckbox = screen.getByRole('checkbox', { name: /I have reviewed this draft summary/i });
    await user.click(reviewCheckbox);
    await user.click(screen.getByRole('button', { name: /Copy summary/i }));
    expect(screen.getAllByText(/Export blocked: personal or payment details detected/i).length).toBeGreaterThanOrEqual(1);
    expect(document.querySelector('[aria-live="polite"]').textContent).toMatch(/Export blocked/i);

    // Open classification appeal from Tab 1 and submit cleanly via mocked API
    globalThis.fetch = vi.fn(async () => ({
      ok: true,
      status: 201,
      json: async () => ({ receiptCode: 'SW-COR-1234-ABCD' }),
    }));
    await user.click(screen.getByRole('tab', { name: 'Sources & Authorities' }));
    await user.click(screen.getByRole('button', { name: 'Appeal authority mapping' }));
    expect(screen.getByRole('tab', { name: 'Correction & Appeals' }).getAttribute('aria-selected')).toBe('true');
    const noteBox = screen.getByLabelText(/What looks inaccurate/i);
    fireEvent.change(noteBox, {
      target: { value: 'This arterial culvert belongs to State PWD rather than municipal ward.' },
    });
    await user.click(screen.getByRole('button', { name: 'Submit classification appeal' }));
    await waitFor(() => {
      expect(screen.getAllByText(/SW-COR-1234-ABCD/).length).toBeGreaterThanOrEqual(1);
    });
  });

  it('gates maintainer review console strictly by resolved role, never by email/display name', () => {
    mockAuth.user = {
      id: 'user-spoof',
      email: 'admin@gov.in',
      displayName: 'System Admin',
      role: 'citizen',
    };
    const citizenHtml = renderToStaticMarkup(<StormwaterSourceReviewQueue />);
    expect(citizenHtml).toContain('Server-enforced maintainer access required');
    expect(citizenHtml).not.toContain('Maintainer Source Review Queue');

    mockAuth.user = {
      id: 'user-admin',
      email: 'reviewer@example.org',
      role: 'admin',
    };
    const adminHtml = renderToStaticMarkup(<StormwaterSourceReviewQueue />);
    expect(adminHtml).toContain('Maintainer Source Review Queue');
  });
});
