// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ClinicalEstablishmentExplorerPage from './ClinicalEstablishmentExplorerPage.jsx';
import ClinicalEstablishmentReviewQueue from '../components/admin/ClinicalEstablishmentReviewQueue.jsx';
import { ROUTE_PATTERNS } from '../utils/diagnostics.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('ClinicalEstablishmentExplorerPage (#3836)', () => {
  it('registers all routes in diagnostics ROUTE_PATTERNS', () => {
    expect(ROUTE_PATTERNS).toContain('/clinical-establishment-explorer');
    expect(ROUTE_PATTERNS).toContain('/facility-disclosure-explorer');
    expect(ROUTE_PATTERNS).toContain('/services/clinical-establishment-explorer');
  });

  it('renders accessible <main> landmark, sets document title, and handles forced offline mode', () => {
    render(
      <MemoryRouter initialEntries={['/clinical-establishment-explorer']}>
        <ClinicalEstablishmentExplorerPage offline={true} />
      </MemoryRouter>
    );

    expect(document.title).toContain('Clinical Establishment Registration');
    expect(
      screen.getByRole('main', {
        name: 'Clinical Establishment Registration and Public Facility Disclosure Explorer',
      })
    ).toBeTruthy();
    expect(screen.getByText(/Offline \/ low-bandwidth mode active/i)).toBeTruthy();
  });

  it('renders ClinicalEstablishmentReviewQueue only for Clerk admins and moderates pending items', async () => {
    const fetchMock = vi.fn(async (url, opts = {}) => {
      if (url.includes('view=queue')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            items: [
              {
                id: 'CEE-2001-BBBB',
                category: 'missing_tariff_or_certificate_display',
                jurisdictionLabel: 'Lucknow, Uttar Pradesh',
                schemeYear: '2026-27',
                status: 'pending_review',
                officialSourceUrl: 'https://www.clinicalestablishments.gov.in/',
                details: 'Tariff board missing in ground floor lobby.',
              },
            ],
          }),
        };
      }
      if (opts.method === 'PATCH') {
        return {
          ok: true,
          status: 200,
          json: async () => ({ ok: true, item: { id: 'CEE-2001-BBBB', status: 'needs_correction' } }),
        };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    });
    vi.stubGlobal('fetch', fetchMock);

    const { rerender } = render(
      <ClinicalEstablishmentReviewQueue auth={{ user: { isClerk: true, role: 'citizen' } }} />
    );
    expect(screen.queryByRole('button', { name: /Load Pending Facility Reports/i })).toBeNull();

    rerender(
      <ClinicalEstablishmentReviewQueue
        auth={{ user: { isClerk: true, role: 'admin' }, getSessionToken: vi.fn(async () => 'tok') }}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /Load Pending Facility Reports/i }));
    expect(
      await screen.findByText(/1 clinical establishment correction report\(s\) loaded for review/i)
    ).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Review reason/i), {
      target: { value: 'Confirmed against official register.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'needs_correction' }));
    expect(await screen.findByText(/Decision "needs_correction" recorded in audit history/i)).toBeTruthy();
  });
});
