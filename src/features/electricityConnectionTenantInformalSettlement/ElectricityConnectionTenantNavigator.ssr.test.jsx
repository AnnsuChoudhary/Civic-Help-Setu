import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import ElectricityConnectionTenantNavigator from './ElectricityConnectionTenantNavigator.jsx';

describe('ElectricityConnectionTenantNavigator SSR', () => {
  it('renders valid static markup with a single h1 and core safeguard notice', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <ElectricityConnectionTenantNavigator />
      </MemoryRouter>
    );
    expect((html.match(/<h1/g) || []).length).toBe(1);
    expect(html).toContain('Not a Government or DISCOM Portal');
    expect(html).toContain('Electricity Act, 2003');
    expect(html).toContain('eligibility is NOT promised');
  });
});
