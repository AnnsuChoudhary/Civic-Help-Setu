import { describe, expect, it } from 'vitest';
import { shouldShowBackToTop } from './BackToTop';

describe('shouldShowBackToTop', () => {
  it('shows the control after the visitor has scrolled on a service detail page', () => {
    expect(shouldShowBackToTop('/services/pan-card', 301)).toBe(true);
  });

  it('does not show before the useful scroll threshold', () => {
    expect(shouldShowBackToTop('/services/pan-card', 300)).toBe(false);
    expect(shouldShowBackToTop('/services/pan-card', 0)).toBe(false);
  });

  it('shows on any route once the visitor has scrolled far enough', () => {
    expect(shouldShowBackToTop('/services', 900)).toBe(true);
    expect(shouldShowBackToTop('/eligibility', 900)).toBe(true);
    expect(shouldShowBackToTop('/privacy', 900)).toBe(true);
  });

  it('handles trailing slashes on service detail routes', () => {
    expect(shouldShowBackToTop('/services/pan-card/', 500)).toBe(true);
  });

  it('avoids showing the control on short account flows', () => {
    expect(shouldShowBackToTop('/login', 900)).toBe(false);
    expect(shouldShowBackToTop('/signup', 900)).toBe(false);
    expect(shouldShowBackToTop('/verify-email', 900)).toBe(false);
  });

  it('accepts a numeric scroll position supplied by the browser', () => {
    expect(shouldShowBackToTop('/services/example', '450')).toBe(true);
    expect(shouldShowBackToTop('/services/example', 'not-a-number')).toBe(false);
  });

  it('does not show for negative or non-scroll positions', () => {
    expect(shouldShowBackToTop('/services/example', -1)).toBe(false);
    expect(shouldShowBackToTop('/services/example', null)).toBe(false);
  });

  it('allows nested content pages when they are long enough', () => {
    expect(shouldShowBackToTop('/services/example/feedback', 900)).toBe(true);
    expect(shouldShowBackToTop('/privacy/data-controls', 900)).toBe(true);
  });


  it('supports service identifiers containing hyphens and numbers', () => {
    expect(shouldShowBackToTop('/services/birth-certificate-2026', 450)).toBe(true);
  });

  it('requires the visitor to pass the threshold, not merely reach it', () => {
    expect(shouldShowBackToTop('/services/example', 299)).toBe(false);
    expect(shouldShowBackToTop('/services/example', 300)).toBe(false);
    expect(shouldShowBackToTop('/services/example', 301)).toBe(true);
  });

  it('does not display for a missing service identifier', () => {
    expect(shouldShowBackToTop('/services', 1000)).toBe(false);
    expect(shouldShowBackToTop('/services//', 1000)).toBe(false);
  });


  it('rejects infinite scroll positions instead of showing a permanent control', () => {
    expect(shouldShowBackToTop('/services/example', Infinity)).toBe(false);
    expect(shouldShowBackToTop('/services/example', NaN)).toBe(false);
  });

});