import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import RailwayPassengerDisabilityRightsGuide from './RailwayPassengerDisabilityRightsGuide.jsx';

describe('RailwayPassengerDisabilityRightsGuide SSR', () => {
  it('renders statically without window/localStorage with single h1 and non-government disclaimer', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <RailwayPassengerDisabilityRightsGuide />
      </MemoryRouter>,
    );
    expect((html.match(/<h1/g) || []).length).toBe(1);
    expect(html).toContain('Railway Passenger Disability Assistance and Refund Rights Guide');
    expect(html).toContain('NOT a government portal');
    expect(html).toContain('Station-Level Availability');
  });
});
