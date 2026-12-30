import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import CompetitiveExamAccommodationNavigator from './CompetitiveExamAccommodationNavigator.jsx';

const allRouteModules = import.meta.glob('../../learn/routes/*.js', {
  eager: true,
});

function renderStatic(props = {}) {
  return renderToStaticMarkup(
    <MemoryRouter>
      <CompetitiveExamAccommodationNavigator {...props} />
    </MemoryRouter>,
  );
}

describe('CompetitiveExamAccommodationNavigator SSR & route discovery (#6939)', () => {
  it('registers its unique auto-discovered route under LearnRoutes', () => {
    const defs = Object.values(allRouteModules).flatMap(
      (mod) => mod.default || [],
    );
    const match = defs.find(
      (d) =>
        d.path ===
        'competitive-exam-accommodation-disability-support-navigator',
    );
    expect(match).toBeTruthy();
    expect(typeof match.load).toBe('function');
  });

  it('renders valid static markup with single h1, disclaimers, and official HTTPS links', () => {
    const html = renderStatic();
    expect((html.match(/<h1/g) || []).length).toBe(1);
    expect(html).toContain(
      'Competitive Examination Accommodation and Disability Support Navigator',
    );
    expect(html).toContain(
      'Information &amp; Navigation Aid Only — Not a Government Service or Approval',
    );
    expect(html).toContain('Urgent Exam-Day Access or Safety Barrier');
    expect(html).toContain('https://depwd.gov.in/');
    expect(html).toContain('Rule version:');
  });

  it('renders sources tab showing stale, incomplete, conflicting, and unavailable flags', () => {
    const html = renderStatic({ initialTab: 'sources' });
    expect(html).toContain('Stale (&gt;180 days)');
    expect(html).toContain('Incomplete');
    expect(html).toContain('Conflicting');
    expect(html).toContain('Unavailable');
  });

  it('renders offline, loading, error, tracker, and escalation cross-links safely in SSR', () => {
    expect(renderStatic({ simulateOffline: true })).toContain(
      'You are currently offline',
    );
    expect(renderStatic({ initialLoadState: 'loading' })).toContain(
      'Loading accommodation navigator',
    );
    expect(renderStatic({ simulateLoadError: true })).toContain(
      'Could not load accommodation catalog',
    );

    const trackerHtml = renderStatic({ initialTab: 'tracker' });
    expect(trackerHtml).toContain('Privacy-Safe Local Preparation Tracker');
    expect(trackerHtml).toContain('Source Correction Report Draft');

    const escalationHtml = renderStatic({ initialTab: 'escalation' });
    expect(escalationHtml).toContain(
      'href="/learn/rti-application-transfer-first-appeal-checklist"',
    );
    expect(escalationHtml).toContain(
      'href="/learn/disability-certification-camp-directory"',
    );
    expect(escalationHtml).toContain('https://nalsa.gov.in/');
  });
});
