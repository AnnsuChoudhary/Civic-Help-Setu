import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import BrokenOfficialLinkReport from './BrokenOfficialLinkReport';

describe('BrokenOfficialLinkReport', () => {
  it('shows a helpful empty state when no source URLs are recorded', () => {
    const html = renderToStaticMarkup(<BrokenOfficialLinkReport services={[{ id: 'x', name: 'No links' }]} />);
    expect(html).toContain('No official URLs are recorded');
  });

  it('lists official links and clearly labels unreviewed results', () => {
    const html = renderToStaticMarkup(<BrokenOfficialLinkReport services={[{
      id: 'birth',
      name: 'Birth Certificate',
      officialSources: [{ name: 'State portal', url: 'https://example.gov.in' }],
    }]} />);
    expect(html).toContain('Birth Certificate');
    expect(html).toContain('State portal');
    expect(html).toContain('Not checked');
    expect(html).toContain('Recheck');
  });

  it('explains why a browser failure does not prove a portal is broken', () => {
    const html = renderToStaticMarkup(<BrokenOfficialLinkReport services={[]} />);
    expect(html).toContain('CORS or network failure');
    expect(html).toContain('not as a permanently broken portal');
  });
});
