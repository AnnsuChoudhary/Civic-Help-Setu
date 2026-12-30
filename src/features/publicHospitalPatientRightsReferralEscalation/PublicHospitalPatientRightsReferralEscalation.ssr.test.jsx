import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import PublicHospitalPatientRightsReferralEscalation from './PublicHospitalPatientRightsReferralEscalation.jsx';

const allRouteModules = import.meta.glob('../../learn/routes/*.js', { eager: true });

describe('PublicHospitalPatientRightsReferralEscalation SSR & route registration', () => {
  it('renders cleanly on the server without window or localStorage errors', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <PublicHospitalPatientRightsReferralEscalation />
      </MemoryRouter>,
    );
    expect(html).toContain('Public Hospital Patient Rights, Medical Records &amp; Referral Escalation');
    expect(html).toContain('Not a Government Service');
    expect(html).toContain('Emergency &amp; Care-Safety Boundary');
    expect(html).toContain('Live Hospital Records, Bed Availability &amp; Grievance Tracking: UNAVAILABLE');
    expect(html).toContain('https://mohfw.gov.in/');
  });

  it('registers its auto-discovered learn route cleanly', () => {
    const defs = Object.values(allRouteModules).flatMap((m) => m.default || []);
    const match = defs.find(
      (d) => d.path === 'public-hospital-patient-rights-referral-escalation',
    );
    expect(match).toBeDefined();
    expect(typeof match.load).toBe('function');
  });
});
