import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import GroundwaterExtractionPermissionGuide from './GroundwaterExtractionPermissionGuide.jsx';

describe('GroundwaterExtractionPermissionGuide SSR', () => {
  it('renders cleanly on the server with one h1 and non-affiliation notice', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <GroundwaterExtractionPermissionGuide />
      </MemoryRouter>,
    );
    expect((html.match(/<h1/g) || []).length).toBe(1);
    expect(html).toContain('Groundwater Extraction Permission and Borewell Compliance Guide');
    expect(html).toContain('Independent informational platform');
    expect(html).not.toContain('dangerouslySetInnerHTML');
  });
});
