import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import BiodiversityPbrDirectory from './BiodiversityPbrDirectory.jsx';
import routeDefs from '../../learn/routes/biodiversity-management-committee-pbr-directory.js';

const allRouteModules = import.meta.glob('../../learn/routes/*.js', { eager: true });

describe('biodiversityPbrDirectory SSR & route registry', () => {
  it('registers a unique slash-free route with no collisions in src/learn/routes', () => {
    expect(Array.isArray(routeDefs)).toBe(true);
    expect(routeDefs).toHaveLength(1);
    const [route] = routeDefs;
    expect(route.path).toBe('biodiversity-management-committee-pbr-directory');
    expect(route.path.startsWith('/')).toBe(false);
    expect(typeof route.title).toBe('string');
    expect(typeof route.load).toBe('function');

    const allPaths = Object.values(allRouteModules).flatMap((mod) =>
      (mod.default || []).map((entry) => entry.path),
    );
    expect(allPaths.filter((p) => p === route.path)).toHaveLength(1);
  });

  it('renders valid static markup with a single h1 and official disclaimer', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <BiodiversityPbrDirectory />
      </MemoryRouter>,
    );
    expect((html.match(/<h1\b/g) || []).length).toBe(1);
    expect(html).toContain('District Biodiversity Management Committee');
    expect(html).toContain('not a government submission portal');
    expect(html).toContain('https://www.nbaindia.nic.in/');
  });
});
