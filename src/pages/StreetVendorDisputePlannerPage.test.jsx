import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import StreetVendorDisputePlannerPage from './StreetVendorDisputePlannerPage.jsx';

describe('StreetVendorDisputePlannerPage SSR (#4334)', () => {
  it('renders cleanly in SSR with primary heading and non-submission disclosure', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <StreetVendorDisputePlannerPage />
      </MemoryRouter>
    );
    expect(html).toContain('Street Vendor Certificate, Vending Zone and Survey Record Dispute Planner');
    expect(html).toContain('Civic Help Setu does NOT submit');
    expect(html).toContain('role="tablist"');
  });
});
