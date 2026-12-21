import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import FooterFeedbackLink from './FooterFeedbackLink';

describe('FooterFeedbackLink', () => {
  it('uses the existing structured feedback route', () => {
    const html = renderToStaticMarkup(<MemoryRouter><FooterFeedbackLink /></MemoryRouter>);
    expect(html).toContain('href="/structured-feedback"');
    expect(html).toContain('Share feedback');
  });

  it('has an accessible name and hides the decorative icon', () => {
    const html = renderToStaticMarkup(<MemoryRouter><FooterFeedbackLink /></MemoryRouter>);
    expect(html).toContain('aria-label="Share feedback about Civic Help Setu"');
    expect(html).toContain('aria-hidden="true"');
  });

  it('does not invent a mailto destination', () => {
    const html = renderToStaticMarkup(<MemoryRouter><FooterFeedbackLink /></MemoryRouter>);
    expect(html).not.toContain('mailto:');
  });
});


describe('footer feedback route stability', () => {
  it('uses a same-origin client-side route rather than an external URL', () => {
    const html = renderToStaticMarkup(<MemoryRouter><FooterFeedbackLink /></MemoryRouter>);
    expect(html).toContain('href="/structured-feedback"');
    expect(html).not.toContain('target="_blank"');
    expect(html).not.toContain('http://');
    expect(html).not.toContain('https://');
  });

  it('keeps visible text available when the decorative icon is ignored', () => {
    const html = renderToStaticMarkup(<MemoryRouter><FooterFeedbackLink /></MemoryRouter>);
    expect(html).toContain('<span>Share feedback</span>');
    expect(html).toContain('aria-hidden="true"');
  });
});
