import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import AmbulanceServiceAccessNavigator from './AmbulanceServiceAccessNavigator.jsx';

describe('AmbulanceServiceAccessNavigator SSR', () => {
  it('renders cleanly on the server without window or localStorage errors', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <AmbulanceServiceAccessNavigator />
      </MemoryRouter>
    );
    expect(html).toContain('Ambulance Service Access, Referral Transfer');
    expect(html).toContain('Not an emergency dispatch system');
    expect(html).toContain('Independent Informational Guide');
    expect(html).toContain('https://112.gov.in/');
    expect(html).toContain('https://nhm.gov.in/');
  });
});
