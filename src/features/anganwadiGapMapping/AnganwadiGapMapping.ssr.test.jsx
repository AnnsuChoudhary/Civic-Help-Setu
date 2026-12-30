import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import AnganwadiGapMapping from './AnganwadiGapMapping.jsx';

function renderSsr(props = {}) {
  return renderToStaticMarkup(
    <MemoryRouter>
      <AnganwadiGapMapping {...props} />
    </MemoryRouter>,
  );
}

describe('AnganwadiGapMapping SSR safety', () => {
  it('renders cleanly in default English mode without browser globals', () => {
    const html = renderSsr();
    expect(html).toContain('Anganwadi Infrastructure &amp; Nutrition Service Gap Mapping');
    expect(html).toContain('not a government service');
    expect(html).toContain('2026.4-saksham-poshan2');
    expect(html).toContain('https://wcd.gov.in/');
  });

  it('renders offline, loading, error, and Hindi modes safely on the server', () => {
    expect(renderSsr({ simulateOffline: true })).toContain('Offline mode:');
    expect(renderSsr({ initialLoadState: 'loading' })).toContain('Loading gap-mapping guide');
    expect(renderSsr({ simulateLoadError: true })).toContain('AGM-LOAD-01');
    expect(renderSsr({ initialLanguage: 'hi' })).toContain('आंगनवाड़ी अवसंरचना');
  });
});
