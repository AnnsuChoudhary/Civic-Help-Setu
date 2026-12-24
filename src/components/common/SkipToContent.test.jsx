import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import SkipToContent from './SkipToContent.jsx';

describe('SkipToContent (#4170)', () => {
  it('places a direct main-content skip link before the other skip targets', () => {
    const html = renderToStaticMarkup(<SkipToContent />);
    const mainLink = html.indexOf('href="#main-content"');
    const navigationLink = html.indexOf('href="#site-navigation"');
    const footerLink = html.indexOf('href="#site-footer"');

    expect(mainLink).toBeGreaterThan(-1);
    expect(mainLink).toBeLessThan(navigationLink);
    expect(navigationLink).toBeLessThan(footerLink);
    expect(html).toContain('Skip to Main Content');
  });

  it('keeps the skip links grouped in a labelled navigation region', () => {
    const html = renderToStaticMarkup(<SkipToContent />);
    expect(html).toContain('role="region"');
    expect(html).toContain('aria-label="Accessibility Skip Links"');
    expect(html).toContain('aria-label="Skip targets"');
  });
});
