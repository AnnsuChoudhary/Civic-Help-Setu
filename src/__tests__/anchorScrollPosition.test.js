import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');

describe('in-page anchor positioning', () => {
  it('reserves space for the sticky navigation bar on the root scroll container', () => {
    expect(css).toContain('scroll-padding-block-start: var(--sticky-header-height, 5rem);');
  });

  it('gives main content anchors a small visual breathing space', () => {
    expect(css).toContain(':where(main [id])');
    expect(css).toContain('scroll-margin-block-start: 0.75rem;');
  });

  it('does not double-count the old guide-specific five-rem offset', () => {
    expect(css).toContain('[id^="guide-"] {\n  scroll-margin-top: 0.75rem;\n}');
  });
});
