import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');

describe('shared page layout tokens', () => {
  it('defines a single content width and responsive page gutter', () => {
    expect(css).toContain('--page-max-width: 1200px;');
    expect(css).toContain('--page-gutter: clamp(1rem, 4vw, 2rem);');
    expect(css).toContain('max-width: var(--page-max-width, var(--max-w-content));');
    expect(css).toContain('padding-inline: var(--page-gutter);');
  });

  it('uses a fluid vertical rhythm and shared grid gap', () => {
    expect(css).toContain('--section-space-y: clamp(3rem, 6vw, 6rem);');
    expect(css).toContain('--content-gap: clamp(1rem, 2.5vw, 2rem);');
    expect(css).toContain('padding-block: var(--section-space-y);');
    expect(css).toContain('gap: var(--content-gap);');
  });

  it('keeps grid children shrinkable to avoid horizontal overflow', () => {
    expect(css).toContain('repeat(2, minmax(0, 1fr))');
    expect(css).toContain('repeat(3, minmax(0, 1fr))');
    expect(css).toContain('repeat(4, minmax(0, 1fr))');
  });

  it('retains existing responsive grid breakpoints', () => {
    expect(css).toContain('@media (max-width: 992px)');
    expect(css).toContain('@media (max-width: 768px)');
  });

  it('uses logical padding properties for writing-mode-safe page gutters', () => {
    expect(css).toContain('padding-inline: var(--page-gutter);');
    expect(css).toContain('padding-block: var(--section-space-y);');
  });

  it('preserves the legacy content-width token as a fallback', () => {
    expect(css).toContain('--max-w-content: 1200px;');
    expect(css).toContain('var(--page-max-width, var(--max-w-content))');
  });

  it('does not introduce a fixed page width', () => {
    expect(css).not.toContain('width: 1200px;');
    expect(css).not.toContain('min-width: 1200px;');
  });


  it('keeps the shared section rhythm at the mobile breakpoint', () => {
    expect(css).toContain('@media (max-width: 768px)');
    expect(css).toContain('.section { padding-block: var(--section-space-y); }');
    expect(css).not.toContain('.section { padding: 4rem 0; }');
  });

});