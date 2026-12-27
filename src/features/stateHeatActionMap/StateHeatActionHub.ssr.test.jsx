import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import StateHeatActionHub from './StateHeatActionHub.jsx';
import routeDefs from '../../learn/routes/state-heat-action-plan-cooling-map.js';

describe('StateHeatActionHub SSR smoke test', () => {
  it('renders valid static markup with a single h1 and no browser-global crashes', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/learn/state-heat-action-plan-cooling-map']}>
        <StateHeatActionHub today="2026-12-27" />
      </MemoryRouter>,
    );
    expect((html.match(/<h1/g) || []).length).toBe(1);
    expect(html).toContain('State Heat Action Plan Ward Measures');
    expect(html).toContain('Non-Real-Time');
  });

  it('registers a valid LearnRoutes entry without a leading slash', async () => {
    expect(routeDefs).toHaveLength(1);
    expect(routeDefs[0].path).toBe('state-heat-action-plan-cooling-map');
    expect(routeDefs[0].path.startsWith('/')).toBe(false);
    expect(routeDefs[0].title).toBeTruthy();
    expect(typeof routeDefs[0].load).toBe('function');
    const mod = await routeDefs[0].load();
    expect(typeof mod.default).toBe('function');
  });
});
