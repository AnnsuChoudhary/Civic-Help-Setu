// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PatientRightsWorkflowPage from './PatientRightsWorkflowPage.jsx';
import PatientRightsReviewQueue from '../components/admin/PatientRightsReviewQueue.jsx';
import { ROUTE_PATTERNS } from '../utils/diagnostics.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('PatientRightsWorkflowPage (#3835)', () => {
  it('registers all routes in diagnostics ROUTE_PATTERNS', () => {
    expect(ROUTE_PATTERNS).toContain('/patient-rights-workflow');
    expect(ROUTE_PATTERNS).toContain('/medical-record-access-workflow');
    expect(ROUTE_PATTERNS).toContain('/services/patient-rights-workflow');
  });

  it('renders accessible <main> landmark, sets document title, and handles forced offline mode', () => {
    render(
      <MemoryRouter initialEntries={['/patient-rights-workflow']}>
        <PatientRightsWorkflowPage offline={true} />
      </MemoryRouter>
    );

    expect(document.title).toContain('Public Hospital Patient Rights');
    expect(
      screen.getByRole('main', {
        name: 'Public Hospital Patient Rights and Medical Record Access Request Workflow',
      })
    ).toBeTruthy();
    expect(screen.getByText(/Offline \/ low-bandwidth mode active/i)).toBeTruthy();
  });

  it('renders PatientRightsReviewQueue only for Clerk admins and moderates pending items', async () => {
    const fetchMock = vi.fn(async (url, opts = {}) => {
      if (url.includes('view=queue')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            items: [
              {
                id: 'PRW-2001-BBBB',
                category: 'mrd_request_channel_missing',
                jurisdictionLabel: 'Lucknow, Uttar Pradesh',
                schemeYear: '2026-27',
                status: 'pending_review',
                officialSourceUrl: 'https://lucknow.nic.in/',
                details: 'MRD public counter hours not listed on hospital board.',
              },
            ],
          }),
        };
      }
      if (opts.method === 'PATCH') {
        return {
          ok: true,
          status: 200,
          json: async () => ({ ok: true, item: { id: 'PRW-2001-BBBB', status: 'needs_correction' } }),
        };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    });
    vi.stubGlobal('fetch', fetchMock);

    const { rerender } = render(
      <PatientRightsReviewQueue auth={{ user: { isClerk: true, role: 'citizen' } }} />
    );
    expect(screen.queryByRole('button', { name: /Load Pending Patient Rights Reports/i })).toBeNull();

    rerender(
      <PatientRightsReviewQueue
        auth={{ user: { isClerk: true, role: 'admin' }, getSessionToken: vi.fn(async () => 'tok') }}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /Load Pending Patient Rights Reports/i }));
    expect(
      await screen.findByText(/1 patient rights report\(s\) loaded for human verification/i)
    ).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Review reason/i), {
      target: { value: 'Verified against Lucknow CMO notice.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'needs_correction' }));
    expect(await screen.findByText(/Decision "needs_correction" recorded in audit history/i)).toBeTruthy();
  });
});
