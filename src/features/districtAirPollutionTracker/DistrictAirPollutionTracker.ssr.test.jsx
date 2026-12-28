import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import DistrictAirPollutionTracker from './DistrictAirPollutionTracker.jsx';
import routeDefs from '../../learn/routes/district-air-pollution-industrial-complaint-tracker.js';

const allRouteModules = import.meta.glob('../../learn/routes/*.js', { eager: true });

describe('districtAirPollutionTracker SSR & route registry', () => {
  it('registers a unique slash-free route with no collisions in src/learn/routes', () => {
    expect(Array.isArray(routeDefs)).toBe(true);
    expect(routeDefs).toHaveLength(1);
    const [route] = routeDefs;
    expect(route.path).toBe('district-air-pollution-industrial-complaint-tracker');
    expect(route.path.startsWith('/')).toBe(false);
    expect(typeof route.title).toBe('string');
    expect(typeof route.load).toBe('function');

    const allPaths = Object.values(allRouteModules).flatMap((mod) =>
      (mod.default || []).map((entry) => entry.path),
    );
    expect(allPaths.filter((p) => p === route.path)).toHaveLength(1);
  });

  it('renders valid static markup with a single h1, disclaimer, and verified source URLs', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <DistrictAirPollutionTracker />
      </MemoryRouter>,
    );
    expect((html.match(/<h1\b/g) || []).length).toBe(1);
    expect(html).toContain('District Air Pollution Industrial Complaint');
    expect(html).toContain('not a government submission portal');
    expect(html).toContain('https://www.mpcb.gov.in/');
    expect(html).toContain('2026-12-27');
  });

  it('renders routing, draft, sources tabs and loading/error states cleanly via SSR', () => {
    const routingHtml = renderToStaticMarkup(
      <MemoryRouter>
        <DistrictAirPollutionTracker initialTab="routing" />
      </MemoryRouter>,
    );
    expect(routingHtml).toContain('Never trespass or enter industrial premises');
    expect(routingHtml).toContain('Identify the Right Regulator');

    const draftHtml = renderToStaticMarkup(
      <MemoryRouter>
        <DistrictAirPollutionTracker initialTab="draft" />
      </MemoryRouter>,
    );
    expect(draftHtml).toContain('local_draft_unverified');
    expect(draftHtml).toContain('Privacy Controls for Complainants');

    const sourcesHtml = renderToStaticMarkup(
      <MemoryRouter>
        <DistrictAirPollutionTracker initialTab="sources" />
      </MemoryRouter>,
    );
    expect(sourcesHtml).toContain('https://cpcb.gov.in/');
    expect(sourcesHtml).toContain('https://caqm.nic.in/');
    expect(sourcesHtml).toContain('OCEMS');

    const loadingHtml = renderToStaticMarkup(
      <MemoryRouter>
        <DistrictAirPollutionTracker initialLoadState="loading" />
      </MemoryRouter>,
    );
    expect(loadingHtml).toContain('aria-busy="true"');

    const errorHtml = renderToStaticMarkup(
      <MemoryRouter>
        <DistrictAirPollutionTracker initialLoadState="error" />
      </MemoryRouter>,
    );
    expect(errorHtml).toContain('SOURCE_UNAVAILABLE');
  });
});
