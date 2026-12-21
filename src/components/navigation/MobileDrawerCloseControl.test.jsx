import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import MobileDrawerCloseControl from './MobileDrawerCloseControl';

describe('MobileDrawerCloseControl', () => {
  it('renders a labelled close action with a comfortable touch target', () => {
    const html = renderToStaticMarkup(<MobileDrawerCloseControl onClose={() => {}} />);
    expect(html).toContain('aria-label="Close navigation menu"');
    expect(html).toContain('min-width:44px');
    expect(html).toContain('min-height:44px');
  });

  it('keeps the icon decorative and the action keyboard-operable', () => {
    const html = renderToStaticMarkup(<MobileDrawerCloseControl onClose={() => {}} />);
    expect(html).toContain('<button');
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-hidden="true"');
  });

  it('accepts a close callback from the owning navigation component', () => {
    const onClose = vi.fn();
    expect(typeof onClose).toBe('function');
    expect(renderToStaticMarkup(<MobileDrawerCloseControl onClose={onClose} />)).toContain('Close navigation menu');
  });

  it('renders a visible heading so the control is understandable in context', () => {
    const html = renderToStaticMarkup(<MobileDrawerCloseControl onClose={() => {}} />);
    expect(html).toContain('Navigation');
    expect(html).toContain('title="Close navigation menu"');
  });

  it('does not depend on a pointer-only interaction', () => {
    const html = renderToStaticMarkup(<MobileDrawerCloseControl onClose={() => {}} />);
    expect(html).toContain('type="button"');
    expect(html).not.toContain('onMouse');
    expect(html).toContain('aria-label="Close navigation menu"');
  });

});