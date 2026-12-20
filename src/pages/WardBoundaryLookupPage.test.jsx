import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import WardBoundaryLookupPage from './WardBoundaryLookupPage';

describe('WardBoundaryLookupPage', () => {
  it('shows fixture-only verification guidance', () => {
    const html = renderToStaticMarkup(<WardBoundaryLookupPage />);
    expect(html).toContain('Find a likely municipal ward');
    expect(html).toContain('Illustrative fixtures only');
    expect(html).toContain('North Test Locality');
  });
});
