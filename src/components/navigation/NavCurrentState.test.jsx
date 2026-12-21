import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import NavCurrentState from './NavCurrentState';

describe('NavCurrentState', () => {
  it('adds a visible current-page label beside the existing marker', () => {
    const html = renderToStaticMarkup(<NavCurrentState />);
    expect(html).toContain('Current');
    expect(html).toContain('nav-drawer-indicator');
  });

  it('keeps the decorative indicator hidden from assistive technology', () => {
    const html = renderToStaticMarkup(<NavCurrentState />);
    expect(html).toContain('aria-hidden="true"');
  });

  it('does not render an interactive control inside the navigation link', () => {
    const html = renderToStaticMarkup(<NavCurrentState />);
    expect(html).not.toContain('<button');
    expect(html).not.toContain('<a ');
  });
});
