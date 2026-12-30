import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import ScholarshipPfmsReconciliation from './ScholarshipPfmsReconciliation.jsx';

const allRouteModules = import.meta.glob('../../learn/routes/*.js', { eager: true });

function renderStatic(props = {}) {
  return renderToStaticMarkup(
    <MemoryRouter>
      <ScholarshipPfmsReconciliation {...props} />
    </MemoryRouter>,
  );
}

describe('ScholarshipPfmsReconciliation SSR safety & route discovery (#6938)', () => {
  it('registers a conflict-free auto-discovered route under LearnRoutes', () => {
    const defs = Object.values(allRouteModules).flatMap((mod) => mod.default || []);
    const matches = defs.filter(
      (d) => d.path === 'scholarship-disbursement-reconciliation-pfms-state',
    );
    expect(matches.length).toBe(1);
    expect(typeof matches[0].load).toBe('function');
  });

  it('renders valid static markup with single h1, disclaimers, rule version, and HTTPS links', () => {
    const html = renderStatic();
    expect((html.match(/<h1/g) || []).length).toBe(1);
    expect(html).toContain('Scholarship Disbursement Reconciliation (PFMS &amp; State Portals)');
    expect(html).toContain('Not a Government Service, Legal Determination, or Guarantee of Outcome');
    expect(html).toContain('Fraud &amp; Personal-Data Safety Warning');
    expect(html).toContain('https://pfms.nic.in/');
    expect(html).toContain('Rule version:');
  });

  it('renders statuses, sources transparency flags, offline, loading, error, and escalation links', () => {
    const statusesHtml = renderStatic({ initialTab: 'statuses' });
    expect(statusesHtml).toContain('PFMS vs. State Portal vs. Bank Status Comparator');
    expect(statusesHtml).toContain('No Records Found');

    const sourcesHtml = renderStatic({ initialTab: 'sources' });
    expect(sourcesHtml).toContain('Stale (&gt;180 days)');
    expect(sourcesHtml).toContain('Incomplete');
    expect(sourcesHtml).toContain('Conflicting');
    expect(sourcesHtml).toContain('Unavailable');

    expect(renderStatic({ simulateOffline: true })).toContain('You are currently offline');
    expect(renderStatic({ initialLoadState: 'loading' })).toContain('Loading scholarship reconciliation guide');
    expect(renderStatic({ simulateLoadError: true })).toContain('Could not load reconciliation catalog');

    const escalationHtml = renderStatic({ initialTab: 'escalation' });
    expect(escalationHtml).toContain('href="/learn/scholarship-bank-account-seeding"');
    expect(escalationHtml).toContain('href="/learn/rti-application-transfer-first-appeal-checklist"');
    expect(escalationHtml).toContain('https://nalsa.gov.in/');
  });
});
