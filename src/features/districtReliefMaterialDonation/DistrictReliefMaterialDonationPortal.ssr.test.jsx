import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import DistrictReliefMaterialDonationPortal from './DistrictReliefMaterialDonationPortal.jsx';
import routeDefs from '../../learn/routes/district-relief-material-donation-portal.js';

const allRouteModules = import.meta.glob('../../learn/routes/*.js', { eager: true });

describe('district relief material donation portal SSR & route registry', () => {
  it('registers a unique slash-free route with no collisions in src/learn/routes', () => {
    expect(Array.isArray(routeDefs)).toBe(true);
    expect(routeDefs).toHaveLength(1);
    const [route] = routeDefs;
    expect(route.path).toBe('district-relief-material-donation-portal');
    expect(route.path.startsWith('/')).toBe(false);
    expect(typeof route.title).toBe('string');
    expect(typeof route.load).toBe('function');

    const allPaths = Object.values(allRouteModules).flatMap((mod) =>
      (mod.default || []).map((entry) => entry.path),
    );
    expect(allPaths.filter((p) => p === route.path)).toHaveLength(1);
  });

  it('renders valid static markup with a single h1 and independent disclaimer', () => {
    const html = renderToStaticMarkup(<DistrictReliefMaterialDonationPortal />);
    expect((html.match(/<h1\b/g) || []).length).toBe(1);
    expect(html).toContain('Civic Help Setu is an independent civic-information platform');
    expect(html).toContain('Authorized Collection Points');
  });
});
