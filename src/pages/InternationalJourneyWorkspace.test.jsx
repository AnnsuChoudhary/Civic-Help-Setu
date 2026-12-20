import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import InternationalJourneyWorkspace from './InternationalJourneyWorkspace';

const guideModules = import.meta.glob('../data/international-journey-guides/*.js', { eager: true });
const guides = Object.values(guideModules).map((module) => module.default).filter(Boolean);

describe('InternationalJourneyWorkspace', () => {
  it.each(guides)('renders the $title guide, official sources and checklist', (guide) => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={[`/international-journey/${guide.id}`]}>
        <Routes>
          <Route path="/international-journey/:guideId" element={<InternationalJourneyWorkspace />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(html).toContain(guide.title);
    expect(html).toContain('Preparation checklist');
    expect(html).toContain('Authority and source links');
    expect(html).toContain(guide.sources[0].name);
    expect(html).toContain('role="progressbar"');
  });

  it('shows a safe not-found state for an unknown guide identifier', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/international-journey/not-a-guide']}>
        <Routes>
          <Route path="/international-journey/:guideId" element={<InternationalJourneyWorkspace />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(html).toContain('Guide not found');
    expect(html).toContain('Browse international services');
  });
});
