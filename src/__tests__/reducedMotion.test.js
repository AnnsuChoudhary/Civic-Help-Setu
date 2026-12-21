import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');
const reducedMotion = css.match(/@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\n\}/g) || [];

describe('system reduced-motion support', () => {
  it('contains a global preference rule that applies to descendants and pseudo-elements', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('*,\n  *::before,\n  *::after');
  });

  it('removes non-essential animation and transition timing', () => {
    expect(css).toContain('animation-duration: 0.01ms !important;');
    expect(css).toContain('animation-iteration-count: 1 !important;');
    expect(css).toContain('transition-duration: 0.01ms !important;');
    expect(css).toContain('transition-delay: 0ms !important;');
  });

  it('disables smooth scrolling and decorative movement', () => {
    expect(css).toContain('scroll-behavior: auto !important;');
    expect(css).toContain('.animate-fade-in,');
    expect(css).toContain('.glow-blob,');
    expect(css).toContain('transform: none !important;');
  });

  it('keeps hover state styling available without a lift animation', () => {
    expect(css).toContain('.card:hover,');
    expect(css).toContain('.btn-primary:hover,');
    expect(css).toContain('.btn-secondary:hover');
  });

  it('does not remove content or disable form controls', () => {
    expect(css).not.toContain('display: none !important');
    expect(css).not.toContain('visibility: hidden !important');
  });

  it('keeps visible focus and status feedback available', () => {
    expect(css).toContain(':focus-visible');
    expect(css).toContain('outline:');
    expect(css).not.toContain('opacity: 0 !important');
  });

  it('retains the separate user-controlled reduced-motion override', () => {
    expect(css).toContain(':root[data-reduced-motion=\'true\'] *');
    expect(css).toContain('animation-iteration-count: 1 !important;');
  });

  it('does not globally hide or disable interactive content', () => {
    expect(css).not.toContain('pointer-events: none !important');
    expect(css).not.toContain('display: none !important');
  });

});