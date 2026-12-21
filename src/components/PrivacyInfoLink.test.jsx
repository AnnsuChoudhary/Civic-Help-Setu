import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import PrivacyInfoLink from './PrivacyInfoLink';

describe('PrivacyInfoLink', () => {
  it('points to the existing privacy route', () => {
    const html = renderToStaticMarkup(<MemoryRouter><PrivacyInfoLink /></MemoryRouter>);
    expect(html).toContain('href="/privacy"');
    expect(html).toContain('Privacy information');
  });

  it('describes controls available from the privacy area', () => {
    const html = renderToStaticMarkup(<MemoryRouter><PrivacyInfoLink /></MemoryRouter>);
    expect(html).toContain('consent options');
    expect(html).toContain('data export');
    expect(html).toContain('data-management controls');
  });

  it('does not make an unsupported no-data-collection promise', () => {
    const html = renderToStaticMarkup(<MemoryRouter><PrivacyInfoLink /></MemoryRouter>);
    expect(html).not.toContain('we collect no data');
    expect(html).not.toContain('zero data collection');
  });
});


describe('privacy link presentation', () => {
  it('keeps the explanatory copy concise and associated with the link', () => {
    const html = renderToStaticMarkup(<MemoryRouter><PrivacyInfoLink /></MemoryRouter>);
    expect(html).toContain('footer-privacy-summary');
    expect(html).toContain('before using personal features');
  });

  it('does not route visitors to an unverified external privacy page', () => {
    const html = renderToStaticMarkup(<MemoryRouter><PrivacyInfoLink /></MemoryRouter>);
    expect(html).not.toContain('target="_blank"');
    expect(html).not.toContain('http://');
    expect(html).not.toContain('https://');
  });
});
