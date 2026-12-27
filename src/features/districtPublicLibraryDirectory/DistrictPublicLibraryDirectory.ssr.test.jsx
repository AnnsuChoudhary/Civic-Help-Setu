import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import DistrictPublicLibraryDirectory from './DistrictPublicLibraryDirectory.jsx';

describe('DistrictPublicLibraryDirectory SSR', () => {
  it('renders cleanly during server-side rendering without touching window/localStorage', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <DistrictPublicLibraryDirectory />
      </MemoryRouter>,
    );

    expect(html).toContain('District Public Library Membership');
    expect(html).toContain('does NOT submit membership applications');
    expect((html.match(/<h1/g) || []).length).toBe(1);
  });
});
