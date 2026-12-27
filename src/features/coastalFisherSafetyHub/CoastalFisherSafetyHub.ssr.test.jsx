import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import CoastalFisherSafetyHub from './CoastalFisherSafetyHub.jsx';

describe('CoastalFisherSafetyHub SSR', () => {
  it('renders cleanly on the server without window/localStorage access', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <CoastalFisherSafetyHub />
      </MemoryRouter>
    );
    expect(html).toContain('Coastal Fisher Safety Alert');
    expect(html).toContain('https://incois.gov.in/');
    expect(html).toContain('does NOT generate independent weather');
    expect((html.match(/<h1/g) || []).length).toBe(1);
  });

  it('renders unavailable error fallback cleanly in SSR mode', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <CoastalFisherSafetyHub initialFeedUnavailable />
      </MemoryRouter>
    );
    expect(html).toContain('Official Alert Feed Currently Unavailable');
    expect(html).toContain('https://sachet.ndma.gov.in/');
  });
});
