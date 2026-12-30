import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');

describe('secondary link keyboard focus visibility', () => {
  it('applies an explicit focus ring to links inside page content', () => {
    expect(css).toContain('main a:not([role="button"]):focus-visible');
    expect(css).toContain('outline: 3px solid var(--focus-ring, #7dd3fc);');
    expect(css).toContain('outline-offset: 4px;');
  });

  it('keeps the indicator separated from the link text and visible on both themes', () => {
    expect(css).toContain('box-shadow: 0 0 0 2px var(--bg-main, #050505);');
    expect(css).toContain('text-decoration-thickness: 2px;');
  });

  it('uses a system highlight outline in forced-colour mode', () => {
    expect(css).toContain('@media (forced-colors: active)');
    expect(css).toContain('outline: 3px solid Highlight;');
  });
});
