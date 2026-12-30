import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import ClinicalEstablishmentRegistrationVerification from './ClinicalEstablishmentRegistrationVerification.jsx';

const allRouteModules = import.meta.glob('../../learn/routes/*.js', { eager: true });

describe('ClinicalEstablishmentRegistrationVerification SSR & route registration', () => {
  it('renders cleanly on the server without window or localStorage errors', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <ClinicalEstablishmentRegistrationVerification />
      </MemoryRouter>,
    );
    expect(html).toContain('Clinical Establishment Registration Verification');
    expect(html).toContain('Not a Government Service');
    expect(html).toContain('Emergency &amp; Safety Boundary');
    expect(html).toContain('Live Registration Registry Lookup: UNAVAILABLE');
    expect(html).toContain('https://www.clinicalestablishments.gov.in/');
  });

  it('registers its auto-discovered learn route cleanly', () => {
    const defs = Object.values(allRouteModules).flatMap((m) => m.default || []);
    const match = defs.find(
      (d) => d.path === 'clinical-establishment-registration-verification',
    );
    expect(match).toBeDefined();
    expect(typeof match.load).toBe('function');
  });
});
