import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import ElectricityBillingDisputeCaseManager from './ElectricityBillingDisputeCaseManager.jsx';

describe('ElectricityBillingDisputeCaseManager SSR', () => {
  it('renders cleanly on the server without window or localStorage errors', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <ElectricityBillingDisputeCaseManager />
      </MemoryRouter>
    );
    expect(html).toContain('Electricity Billing Dispute');
    expect(html).toContain('Independent Informational Guide');
    expect(html).toContain('Authority &amp; DISCOM Routing');
    expect(html).toContain('Transparent Sourced Deadlines');
  });
});
