import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import GroundwaterExtractionComplianceGuide from './GroundwaterExtractionComplianceGuide.jsx';

describe('GroundwaterExtractionComplianceGuide SSR', () => {
  it('renders cleanly on the server without window or localStorage errors', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <GroundwaterExtractionComplianceGuide />
      </MemoryRouter>
    );
    expect(html).toContain('Groundwater Extraction Permission and Borewell Compliance Guide');
    expect(html).toContain('Information Aid Only');
    expect(html).toContain('Guided Groundwater Permission Pathway Finder');
    expect(html).toContain('not a government agency');
  });
});
