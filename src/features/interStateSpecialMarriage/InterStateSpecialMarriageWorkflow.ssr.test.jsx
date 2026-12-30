import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import InterStateSpecialMarriageWorkflow from './InterStateSpecialMarriageWorkflow.jsx';

const allRouteModules = import.meta.glob('../../learn/routes/*.js', { eager: true });

function renderStatic(props = {}) {
  return renderToStaticMarkup(
    <MemoryRouter>
      <InterStateSpecialMarriageWorkflow {...props} />
    </MemoryRouter>,
  );
}

describe('InterStateSpecialMarriageWorkflow SSR safety & route discovery (#6929)', () => {
  it('registers its conflict-free auto-discovered route under LearnRoutes', () => {
    const defs = Object.values(allRouteModules).flatMap((mod) => mod.default || []);
    const match = defs.find(
      (d) => d.path === 'inter-state-special-marriage-procedures',
    );
    expect(match).toBeTruthy();
    expect(typeof match.load).toBe('function');
  });

  it('renders valid static markup with single h1, disclaimers, safety notice, and official HTTPS links', () => {
    const html = renderStatic();
    expect((html.match(/<h1/g) || []).length).toBe(1);
    expect(html).toContain('Marriage Registration Across State and Special Marriage Procedures');
    expect(html).toContain('Not a Government Service, Legal Determination, or Emergency System');
    expect(html).toContain('Safety &amp; Confidentiality First');
    expect(html).toContain('https://www.indiacode.nic.in/bitstream/123456789/1387/1/195430.pdf');
    expect(html).toContain('Rule version:');
  });

  it('renders sources tab showing stale, incomplete, conflicting, and unavailable flags', () => {
    const html = renderStatic({ initialTab: 'sources' });
    expect(html).toContain('Stale (&gt;180 days)');
    expect(html).toContain('Incomplete Metadata');
    expect(html).toContain('Conflicting Guidance Flagged');
    expect(html).toContain('Unavailable (Use Offline Fallback)');
  });

  it('renders offline, loading, error, tracker, and escalation cross-links safely in SSR', () => {
    expect(renderStatic({ simulateOffline: true })).toContain('Offline mode:');
    expect(renderStatic({ initialLoadState: 'loading' })).toContain(
      'Loading cross-state marriage guidance',
    );
    expect(renderStatic({ simulateLoadError: true })).toContain(
      'Could not load marriage procedures catalog',
    );

    const trackerHtml = renderStatic({ initialTab: 'tracker' });
    expect(trackerHtml).toContain('Source Correction Report Draft');

    const escalationHtml = renderStatic({ initialTab: 'escalation' });
    expect(escalationHtml).toContain('href="/learn/district-registrar-marriage-workflow"');
    expect(escalationHtml).toContain('href="/learn/marriage-registration-jurisdiction-navigator"');
    expect(escalationHtml).toContain(
      'href="/learn/public-legal-aid-eligibility-lawyer-assignment-tracker"',
    );
    expect(escalationHtml).toContain(
      'href="/learn/rti-application-transfer-first-appeal-checklist"',
    );
    expect(escalationHtml).toContain(
      'href="/learn/district-women-help-desk-referral-directory"',
    );
    expect(escalationHtml).toContain('https://nalsa.gov.in/');
    expect(escalationHtml).toContain('https://pgportal.gov.in/');
    expect(escalationHtml).toContain('https://ecourts.gov.in/');
  });
});
