import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import EwasteProducerTakebackNavigator from './EwasteProducerTakebackNavigator.jsx';
import routeDefs from '../../learn/routes/ewaste-producer-takeback-navigator.js';

const allRouteModules = import.meta.glob('../../learn/routes/*.js', { eager: true });

describe('ewasteTakebackNavigator SSR & route registry', () => {
  it('registers a unique slash-free route with no collisions in src/learn/routes', () => {
    expect(Array.isArray(routeDefs)).toBe(true);
    expect(routeDefs).toHaveLength(1);
    const [route] = routeDefs;
    expect(route.path).toBe('ewaste-producer-takeback-navigator');
    expect(route.path.startsWith('/')).toBe(false);
    expect(typeof route.title).toBe('string');
    expect(typeof route.load).toBe('function');

    const allPaths = Object.values(allRouteModules).flatMap((mod) =>
      (mod.default || []).map((entry) => entry.path),
    );
    expect(allPaths.filter((p) => p === route.path)).toHaveLength(1);
  });

  it('renders valid static markup with a single h1, disclaimer, and official URLs', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <EwasteProducerTakebackNavigator />
      </MemoryRouter>,
    );
    expect((html.match(/<h1\b/g) || []).length).toBe(1);
    expect(html).toContain('Public E-Waste Producer Take-Back Obligation');
    expect(html).toContain('NOT a government submission portal');
    expect(html).toContain('https://eprewastecpcb.in/');
    expect(html).toContain('https://cpcb.nic.in/e-waste/');
  });

  it('renders every tab and loading/error/empty state cleanly via SSR', () => {
    for (const tab of ['navigator', 'routes', 'receipt', 'report', 'sources', 'glossary']) {
      const html = renderToStaticMarkup(
        <MemoryRouter>
          <EwasteProducerTakebackNavigator initialTab={tab} />
        </MemoryRouter>,
      );
      expect(html).toContain('role="tablist"');
      expect(html).toContain(`id="etn-panel-${tab}"`);
    }

    const staleHtml = renderToStaticMarkup(
      <MemoryRouter>
        <EwasteProducerTakebackNavigator initialTab="routes" />
      </MemoryRouter>,
    );
    expect(staleHtml).toContain('[STALE]');
    expect(staleHtml).toContain('[OFFLINE]');
    expect(staleHtml).toContain('[CONFLICT]');
    expect(staleHtml).toContain('[OLD]');

    const loadingHtml = renderToStaticMarkup(
      <MemoryRouter>
        <EwasteProducerTakebackNavigator initialTab="routes" initialState="loading" />
      </MemoryRouter>,
    );
    expect(loadingHtml).toContain('aria-busy="true"');

    const errorHtml = renderToStaticMarkup(
      <MemoryRouter>
        <EwasteProducerTakebackNavigator initialTab="routes" initialState="error" />
      </MemoryRouter>,
    );
    expect(errorHtml).toContain('role="alert"');

    const emptyHtml = renderToStaticMarkup(
      <MemoryRouter>
        <EwasteProducerTakebackNavigator initialTab="routes" routesData={[]} />
      </MemoryRouter>,
    );
    expect(emptyHtml).toContain('No matching collection route entries');
  });
});
