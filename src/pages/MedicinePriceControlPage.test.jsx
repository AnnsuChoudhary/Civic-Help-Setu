// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import MedicinePriceControlPage from './MedicinePriceControlPage.jsx';
import MedicinePriceReviewQueue from '../components/admin/MedicinePriceReviewQueue.jsx';
import { ROUTE_PATTERNS } from '../utils/diagnostics.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('MedicinePriceControlPage (#3837)', () => {
  it('registers all routes in diagnostics ROUTE_PATTERNS', () => {
    expect(ROUTE_PATTERNS).toContain('/medicine-price-control');
    expect(ROUTE_PATTERNS).toContain('/essential-drug-price-comparison');
    expect(ROUTE_PATTERNS).toContain('/services/medicine-price-control');
  });

  it('renders accessible <main> landmark, sets document title, and handles forced offline mode', () => {
    render(
      <MemoryRouter initialEntries={['/medicine-price-control']}>
        <MedicinePriceControlPage offline={true} />
      </MemoryRouter>
    );

    expect(document.title).toContain('Medicine Price-Control');
    expect(
      screen.getByRole('main', { name: 'Medicine Price-Control and Essential Drug Availability Source Comparison' })
    ).toBeTruthy();
    expect(screen.getByText(/Offline \/ low-bandwidth mode active/i)).toBeTruthy();
  });

  it('renders MedicinePriceReviewQueue only for Clerk admins and moderates pending items', async () => {
    const fetchMock = vi.fn(async (url, opts = {}) => {
      if (url.includes('view=queue')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            items: [
              {
                id: 'MPC-2001-BBBB',
                category: 'overcharge_above_mrp',
                jurisdictionLabel: 'National',
                schemeYear: '2026-27',
                status: 'pending_review',
                officialSourceUrl: 'https://nppaipdms.gov.in/',
                details: 'Retail store charged GST above printed MRP.',
              },
            ],
          }),
        };
      }
      if (opts.method === 'PATCH') {
        return {
          ok: true,
          status: 200,
          json: async () => ({ ok: true, item: { id: 'MPC-2001-BBBB', status: 'needs_correction' } }),
        };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    });
    vi.stubGlobal('fetch', fetchMock);

    const { rerender } = render(<MedicinePriceReviewQueue auth={{ user: { isClerk: true, role: 'citizen' } }} />);
    expect(screen.queryByRole('button', { name: /Load Pending Medicine Reports/i })).toBeNull();

    rerender(
      <MedicinePriceReviewQueue
        auth={{ user: { isClerk: true, role: 'admin' }, getSessionToken: vi.fn(async () => 'tok') }}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /Load Pending Medicine Reports/i }));
    expect(await screen.findByText(/1 medicine price-control report\(s\) loaded for review/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Review reason/i), {
      target: { value: 'Confirmed against official portal.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'needs_correction' }));
    expect(await screen.findByText(/Decision "needs_correction" recorded in audit history/i)).toBeTruthy();
  });
});
