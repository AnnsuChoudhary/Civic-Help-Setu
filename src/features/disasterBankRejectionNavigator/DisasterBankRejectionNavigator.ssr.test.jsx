import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import DisasterBankRejectionNavigator from './DisasterBankRejectionNavigator.jsx';

function renderStatic(props = {}) {
  return renderToStaticMarkup(
    <MemoryRouter>
      <DisasterBankRejectionNavigator {...props} />
    </MemoryRouter>
  );
}

describe('DisasterBankRejectionNavigator SSR safety (#6485)', () => {
  it('renders valid static markup with a single h1 and no browser-only crashes', () => {
    const html = renderStatic();
    expect((html.match(/<h1/g) || []).length).toBe(1);
    expect(html).toContain('Disaster Compensation Bank Rejection');
    expect(html).toContain('Not a Government Portal');
    expect(html).toContain('https://pfms.nic.in/');
  });

  it('renders sources tab with stale, unavailable, conflicting, and incomplete badges', () => {
    const html = renderStatic({ initialTab: 'sources' });
    expect(html).toContain('Stale (&gt;180 days)');
    expect(html).toContain('Unavailable');
    expect(html).toContain('Conflicting');
    expect(html).toContain('Incomplete');
  });

  it('renders tracker tab, grievance tab, and simulated error state safely in SSR', () => {
    const trackerHtml = renderStatic({ initialTab: 'tracker' });
    expect(trackerHtml).toContain('Grievance &amp; correction reference tracker');
    expect(trackerHtml).toContain('User-entered · Not officially confirmed');

    const grievanceHtml = renderStatic({ initialTab: 'grievance' });
    expect(grievanceHtml).toContain('Escalation &amp; grievance ladder');
    expect(grievanceHtml).toContain('NPCI Mapper / BASE');
    expect(grievanceHtml).toContain('href="/disaster-relief-compensation-guide"');

    const errorHtml = renderStatic({ simulateLoadError: true });
    expect(errorHtml).toContain('Could not load correction guidance');
    expect(errorHtml).toContain('Retry loading catalog');
  });
});
