import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import EssentialMedicineStockOutReporting from './EssentialMedicineStockOutReporting.jsx';

const allRouteModules = import.meta.glob('../../learn/routes/*.js', { eager: true });

describe('EssentialMedicineStockOutReporting SSR & route registration', () => {
  it('renders cleanly on the server without window or localStorage errors', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <EssentialMedicineStockOutReporting />
      </MemoryRouter>,
    );
    expect(html).toContain('Essential Medicine Availability');
    expect(html).toContain('Not a Government Service');
    expect(html).toContain('Clinical &amp; Emergency Boundary');
    expect(html).toContain('Live Counter Stock Status: UNAVAILABLE');
    expect(html).toContain('https://nhm.gov.in/');
  });

  it('registers its auto-discovered learn route cleanly', () => {
    const defs = Object.values(allRouteModules).flatMap((m) => m.default || []);
    const match = defs.find((d) => d.path === 'essential-medicine-stock-out-reporting');
    expect(match).toBeDefined();
    expect(typeof match.load).toBe('function');
  });
});
