import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import SafetyMapPortal from './SafetyMapPortal.jsx';
import routeDefs from '../../learn/routes/school-transport-route-safety-map.js';

const allRouteModules = import.meta.glob('../../learn/routes/*.js', { eager: true });

describe('SafetyMapPortal SSR & route registration (#5608)', () => {
  it('registers a unique auto-discovered /learn route without path collisions', () => {
    expect(routeDefs).toHaveLength(1);
    expect(routeDefs[0].path).toBe('school-transport-route-safety-map');
    expect(typeof routeDefs[0].load).toBe('function');

    const allPaths = Object.values(allRouteModules)
      .flatMap((m) => m.default || [])
      .map((d) => d.path);
    expect(allPaths.filter((p) => p === routeDefs[0].path)).toHaveLength(1);
  });

  it('renders cleanly in SSR with one h1, student privacy guarantee, and out-of-scope notice', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <SafetyMapPortal referenceDate="2026-12-28" />
      </MemoryRouter>,
    );
    expect((html.match(/<h1/g) || []).length).toBe(1);
    expect(html).toContain('Public School Transport Route Safety');
    expect(html).toContain('Zero Student-Level Location Policy');
    expect(html).toContain('automatic approval');
  });
});
