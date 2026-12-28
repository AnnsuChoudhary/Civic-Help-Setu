// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import FootpathResolutionPage from './FootpathResolutionPage.jsx';

describe('FootpathResolutionPage (#4296)', () => {
  it('renders cleanly during SSR with a single <h1> and non-submission notice', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <FootpathResolutionPage />
      </MemoryRouter>
    );
    expect((html.match(/<h1/g) || []).length).toBe(1);
    expect(html).toContain('Footpath Encroachment &amp; Accessible Walking Route Resolution Planner');
    expect(html).toContain('never submits municipal, PWD, or government complaints');
  });
});
