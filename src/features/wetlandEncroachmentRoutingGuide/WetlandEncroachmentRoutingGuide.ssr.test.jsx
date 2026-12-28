import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import WetlandEncroachmentRoutingGuide from './WetlandEncroachmentRoutingGuide.jsx';

function renderStatic(props = {}) {
  return renderToStaticMarkup(
    <MemoryRouter>
      <WetlandEncroachmentRoutingGuide {...props} />
    </MemoryRouter>,
  );
}

describe('WetlandEncroachmentRoutingGuide SSR safety (#6482)', () => {
  it('renders valid static markup with single h1 and official HTTPS URLs', () => {
    const html = renderStatic();
    expect((html.match(/<h1/g) || []).length).toBe(1);
    expect(html).toContain('Wetland Encroachment Case Status');
    expect(html).toContain('Not a Government Portal');
    expect(html).toContain('https://indianwetlands.in/');
  });

  it('renders sources tab with stale, unavailable, conflicting, and incomplete badges', () => {
    const html = renderStatic({ initialTab: 'sources' });
    expect(html).toContain('Stale (&gt;180 days)');
    expect(html).toContain('Unavailable');
    expect(html).toContain('Conflicting');
    expect(html).toContain('Incomplete');
  });

  it('renders tracker tab, glossary cross-links, and simulated error state safely in SSR', () => {
    const trackerHtml = renderStatic({ initialTab: 'tracker' });
    expect(trackerHtml).toContain('Privacy-Safe Local Case-Stage Tracker');
    expect(trackerHtml).toContain('User-entered · Not officially confirmed');

    const glossaryHtml = renderStatic({ initialTab: 'glossary' });
    expect(glossaryHtml).toContain('href="/learn/wetland-boundary-notification-hub"');
    expect(glossaryHtml).toContain('href="/community-pond-encroachment"');

    const errorHtml = renderStatic({ simulateLoadError: true });
    expect(errorHtml).toContain('Could not load wetland routing catalog');
    expect(errorHtml).toContain('Retry loading catalog');
  });
});
