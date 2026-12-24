import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import NotFound from './NotFound.jsx';

const renderPage = () => renderToStaticMarkup(
  <MemoryRouter>
    <LanguageProvider>
      <NotFound />
    </LanguageProvider>
  </MemoryRouter>
);

describe('NotFound page (#4169)', () => {
  it('provides a labelled fallback section and a focusable page heading', () => {
    const html = renderPage();
    expect(html).toContain('aria-labelledby="not-found-title"');
    expect(html).toContain('aria-describedby="not-found-message"');
    expect(html).toContain('id="not-found-title"');
    expect(html).toContain('tabindex="-1"');
    expect(html).toContain('Page not found');
  });

  it('offers clear destinations back to the home page and service directory', () => {
    const html = renderPage();
    expect(html).toContain('href="/"');
    expect(html).toContain('Go to Home');
    expect(html).toContain('href="/services"');
    expect(html).toContain('Browse Services');
  });
});
