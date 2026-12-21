import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');

describe('muted text and secondary action contrast tokens', () => {
  it('defines stronger secondary and muted text values for dark mode', () => {
    expect(css).toContain('--text-secondary: #b4b4bd;');
    expect(css).toContain('--text-tertiary: #a1a1aa;');
    expect(css).toContain('--text-muted: #b4b4bd;');
  });

  it('defines stronger secondary and muted text values for light mode', () => {
    expect(css).toContain('--text-secondary: #45454f;');
    expect(css).toContain('--text-tertiary: #52525b;');
    expect(css).toContain('--text-muted: #45454f;');
  });

  it('uses a dedicated interactive border token in both themes', () => {
    expect(css).toContain('--border-interactive: rgba(255, 255, 255, 0.28);');
    expect(css).toContain('--border-interactive: rgba(0, 0, 0, 0.3);');
  });

  it('provides a visible keyboard focus indicator for secondary buttons', () => {
    expect(css).toContain('.btn-secondary:focus-visible,');
    expect(css).toContain('outline: 3px solid var(--accent-main);');
    expect(css).toContain('outline-offset: 3px;');
  });

  it('keeps disabled secondary buttons distinct without hover lift', () => {
    expect(css).toContain('.btn-secondary:disabled,');
    expect(css).toContain('cursor: not-allowed;');
    expect(css).toContain('transform: none;');
  });

  it('keeps the primary text token separate from muted supporting text', () => {
    expect(css).toContain('--text-primary: #ffffff;');
    expect(css).toContain('--text-secondary: #b4b4bd;');
    expect(css).toContain('--text-muted: #b4b4bd;');
  });

  it('does not communicate disabled state with colour alone', () => {
    expect(css).toContain('.btn-secondary:disabled,');
    expect(css).toContain('cursor: not-allowed;');
    expect(css).toContain('opacity: 0.8;');
  });

  it('preserves the accent-based keyboard focus indicator', () => {
    expect(css).toContain('outline: 3px solid var(--accent-main);');
    expect(css).toContain('outline-offset: 3px;');
  });

});