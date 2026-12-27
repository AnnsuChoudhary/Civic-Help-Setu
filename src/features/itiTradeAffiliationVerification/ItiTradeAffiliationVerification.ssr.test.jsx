import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { DEFAULT_AS_OF_DATE, ILLUSTRATIVE_ITI_RECORDS, INITIAL_DEMO_REPORTS, REPORT_CATEGORIES } from './catalog.js';
import ItiTradeAffiliationVerification from './ItiTradeAffiliationVerification.jsx';
import ReportDiscrepancyFlow from './ReportDiscrepancyFlow.jsx';
import routeDefs from '../../learn/routes/iti-trade-affiliation-verification.js';

const allRouteModules = import.meta.glob('../../learn/routes/*.js', { eager: true });

describe('ITI trade affiliation verification SSR & route registry', () => {
  it('registers a unique slash-free route in src/learn/routes with zero collisions', () => {
    expect(Array.isArray(routeDefs)).toBe(true);
    expect(routeDefs).toHaveLength(1);
    const [route] = routeDefs;
    expect(route.path).toBe('iti-trade-affiliation-verification');
    expect(route.path.startsWith('/')).toBe(false);
    expect(typeof route.title).toBe('string');
    expect(typeof route.load).toBe('function');

    const allPaths = Object.values(allRouteModules).flatMap((mod) =>
      (mod.default || []).map((entry) => entry.path),
    );
    expect(allPaths.filter((p) => p === route.path)).toHaveLength(1);
    expect(new Set(allPaths).size).toBe(allPaths.length);
  });

  it('renders valid static markup with a single h1 and independent platform disclaimer', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <ItiTradeAffiliationVerification />
      </MemoryRouter>,
    );
    expect((html.match(/<h1\b/g) || []).length).toBe(1);
    expect(html).toContain('Civic Help Setu is an independent civic-information platform');
    expect(html).toContain('affiliation-dgt.skillindiadigital.gov.in');
  });

  it('renders loading and error fallback states cleanly in SSR', () => {
    const loadingHtml = renderToStaticMarkup(
      <MemoryRouter>
        <ItiTradeAffiliationVerification initialLoadState="loading" />
      </MemoryRouter>,
    );
    expect(loadingHtml).toContain('aria-busy="true"');

    const errorHtml = renderToStaticMarkup(
      <MemoryRouter>
        <ItiTradeAffiliationVerification initialLoadState="error" />
      </MemoryRouter>,
    );
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('ITI_SOURCE_UNAVAILABLE');
  });

  it('renders ReportDiscrepancyFlow with non-submission notice and duplicate warning in SSR', () => {
    const html = renderToStaticMarkup(
      <ReportDiscrepancyFlow
        records={ILLUSTRATIVE_ITI_RECORDS}
        existingReports={INITIAL_DEMO_REPORTS}
        draft={{
          recordId: 'iti-mh-pune-fitter',
          instituteCode: 'PR27000209-DEMO',
          categoryId: REPORT_CATEGORIES[0].id,
          observedAt: DEFAULT_AS_OF_DATE,
          summary: '',
          evidenceDescription: '',
          referenceNote: '',
          officialStatus: 'not_submitted_local_draft',
        }}
        onDraftChange={() => {}}
        onAddLocalReport={() => {}}
      />,
    );
    expect(html).toContain('does NOT submit to any government portal');
    expect(html).toContain('Possible duplicate');
    expect(html).toContain('pgportal.gov.in');
  });
});
