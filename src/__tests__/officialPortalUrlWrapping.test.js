import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');

describe('official portal URL wrapping', () => {
  it('allows long HTTP and HTTPS links to wrap within content panels', () => {
    expect(css).toContain('main a[href^="http"]');
    expect(css).toContain('overflow-wrap: anywhere;');
    expect(css).toContain('word-break: break-word;');
    expect(css).toContain('max-width: 100%;');
  });

  it('keeps links inline and selectable instead of clipping or hiding them', () => {
    expect(css).toContain('display: inline;');
    expect(css).toContain('white-space: normal;');
    expect(css).not.toContain('main a[href^="http"] {\n  overflow: hidden;');
  });

  it('allows common text containers to shrink inside grid and flex panels', () => {
    expect(css).toContain('main :where(p, li, dd, dt, span, strong)');
    expect(css).toContain('min-width: 0;');
  });
});
