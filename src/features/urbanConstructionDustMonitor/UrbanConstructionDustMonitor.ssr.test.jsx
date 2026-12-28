import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import UrbanConstructionDustMonitor from './UrbanConstructionDustMonitor.jsx';
import routeDefs from '../../learn/routes/urban-construction-dust-mitigation-monitor.js';

const allRouteModules = import.meta.glob('../../learn/routes/*.js', { eager: true });

describe('urbanConstructionDustMonitor SSR & route registry', () => {
  it('registers a unique slash-free route with no collisions in src/learn/routes', () => {
    expect(Array.isArray(routeDefs)).toBe(true);
    expect(routeDefs).toHaveLength(1);
    const [route] = routeDefs;
    expect(route.path).toBe('urban-construction-dust-mitigation-monitor');
    expect(route.path.startsWith('/')).toBe(false);
    expect(typeof route.title).toBe('string');
    expect(typeof route.load).toBe('function');

    const allPaths = Object.values(allRouteModules).flatMap((mod) =>
      (mod.default || []).map((entry) => entry.path),
    );
    expect(allPaths.filter((p) => p === route.path)).toHaveLength(1);
  });

  it('renders accessible static markup with a single h1, disclaimer, and verified official URL', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <UrbanConstructionDustMonitor />
      </MemoryRouter>,
    );
    expect((html.match(/<h1\b/g) || []).length).toBe(1);
    expect(html).toContain('Urban Construction Dust Mitigation');
    expect(html).toContain('not a government filing or enforcement portal');
    expect(html).toContain('illustrative_demo');
    expect(html).toContain('https://mcdonline.nic.in/obps');
  });
});
