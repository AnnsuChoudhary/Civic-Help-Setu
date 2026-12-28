import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import PlasticWasteEprGuide from './PlasticWasteEprGuide.jsx';
import routeDefs from '../../learn/routes/plastic-waste-epr-certificate-verification-guide.js';

const allRouteModules = import.meta.glob('../../learn/routes/*.js', { eager: true });

describe('plasticWasteEprGuide SSR & route registry', () => {
  it('registers a unique slash-free route with no collisions in src/learn/routes', () => {
    expect(Array.isArray(routeDefs)).toBe(true);
    expect(routeDefs).toHaveLength(1);
    const [route] = routeDefs;
    expect(route.path).toBe('plastic-waste-epr-certificate-verification-guide');
    expect(route.path.startsWith('/')).toBe(false);
    expect(typeof route.title).toBe('string');
    expect(typeof route.load).toBe('function');

    const allPaths = Object.values(allRouteModules).flatMap((mod) =>
      (mod.default || []).map((entry) => entry.path),
    );
    expect(allPaths.filter((p) => p === route.path)).toHaveLength(1);
  });

  it('renders valid static markup with a single h1, legal disclaimer, and official CPCB portal', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <PlasticWasteEprGuide />
      </MemoryRouter>,
    );
    expect((html.match(/<h1\b/g) || []).length).toBe(1);
    expect(html).toContain('Plastic Waste EPR Certificate Verification Guide');
    expect(html).toContain('Does not certify legal compliance');
    expect(html).toContain('https://epr.cpcb.gov.in/');
  });
});
