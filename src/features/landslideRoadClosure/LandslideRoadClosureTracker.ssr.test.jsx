import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import LandslideRoadClosureTracker from './LandslideRoadClosureTracker.jsx';
import routeDefs from '../../learn/routes/landslide-road-closure-tracker.js';

const allRouteModules = import.meta.glob('../../learn/routes/*.js', { eager: true });

describe('landslide road closure tracker SSR & route registry', () => {
  it('registers a unique slash-free route with no collisions in src/learn/routes', () => {
    expect(Array.isArray(routeDefs)).toBe(true);
    expect(routeDefs).toHaveLength(1);
    const [route] = routeDefs;
    expect(route.path).toBe('landslide-road-closure-tracker');
    expect(route.path.startsWith('/')).toBe(false);
    expect(typeof route.title).toBe('string');
    expect(typeof route.load).toBe('function');

    const allPaths = Object.values(allRouteModules).flatMap((mod) =>
      (mod.default || []).map((entry) => entry.path),
    );
    expect(allPaths.filter((p) => p === route.path)).toHaveLength(1);
  });

  it('renders valid static markup with a single h1 and independent disclaimer', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <LandslideRoadClosureTracker />
      </MemoryRouter>,
    );
    expect((html.match(/<h1\b/g) || []).length).toBe(1);
    expect(html).toContain('Independent civic-information platform');
    expect(html).toContain('No Live Feed Connected');
  });
});
