/**
 * Minimal test to verify test infrastructure works.
 */
import { describe, it, expect } from 'vitest';

describe('Minimal test', () => {
  it('basic assertion passes', () => {
    expect(1 + 1).toBe(2);
  });
  
  it('basic string match works', () => {
    const title = 'Income Certificate';
    expect(title).toContain('Income');
  });
});