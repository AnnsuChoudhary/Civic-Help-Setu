import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('./Checklist.accessibility.css', import.meta.url), 'utf8');

describe('document requirement checkbox alignment', () => {
  it('uses a shrinkable text column between the checkbox and status', () => {
    expect(css).toContain('grid-template-columns: auto minmax(0, 1fr) auto;');
    expect(css).toContain('.cl-root .cl-text');
    expect(css).toContain('min-width: 0;');
  });

  it('keeps the checkbox glyph anchored to the first grid column', () => {
    expect(css).toContain('.cl-root .cl-box');
    expect(css).toContain('grid-column: 1;');
    expect(css).toContain('align-self: start;');
  });

  it('moves the status below the wrapped label on narrow screens', () => {
    expect(css).toContain('@media (max-width: 560px)');
    expect(css).toContain('grid-template-columns: auto minmax(0, 1fr);');
    expect(css).toContain('grid-row: 2;');
  });

  it('allows long requirement text and status labels to wrap without clipping', () => {
    expect(css).toContain('white-space: normal;');
    expect(css).toContain('overflow-wrap: anywhere;');
  });
});
