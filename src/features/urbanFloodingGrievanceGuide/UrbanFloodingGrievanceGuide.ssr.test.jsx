import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import UrbanFloodingGrievanceGuide from './UrbanFloodingGrievanceGuide.jsx';

describe('UrbanFloodingGrievanceGuide SSR', () => {
  it('renders statically without window/localStorage with single h1 and independence disclosure', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <UrbanFloodingGrievanceGuide />
      </MemoryRouter>,
    );
    expect((html.match(/<h1/g) || []).length).toBe(1);
    expect(html).toContain('Urban Flooding and Waterlogging Multi-Agency Grievance Guide');
    expect(html).toContain('NOT a government portal');
  });
});
