import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import DisclosurePortal from './DisclosurePortal.jsx';
import routeDefs from '../../learn/routes/public-building-energy-retrofit-grant-disclosure.js';

const allRouteModules = import.meta.glob('../../learn/routes/*.js', { eager: true });

describe('DisclosurePortal SSR & route registration (#5607)', () => {
  it('registers a unique auto-discovered /learn route without path collisions', () => {
    expect(routeDefs).toHaveLength(1);
    expect(routeDefs[0].path).toBe('public-building-energy-retrofit-grant-disclosure');
    expect(typeof routeDefs[0].load).toBe('function');

    const allPaths = Object.values(allRouteModules).flatMap((m) => m.default || []).map((d) => d.path);
    expect(allPaths.filter((p) => p === routeDefs[0].path)).toHaveLength(1);
  });

  it('renders cleanly in SSR with a single h1 and out-of-scope notice', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <DisclosurePortal referenceDate="2026-12-28" />
      </MemoryRouter>,
    );
    expect((html.match(/<h1/g) || []).length).toBe(1);
    expect(html).toContain('Public Building Energy Retrofit Grants');
    expect(html).toContain('automatic grant approval');
  });
});
