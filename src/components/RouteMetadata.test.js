import { describe, expect, it } from 'vitest';
import { resolveRouteMetadata } from './RouteMetadata';

describe('route metadata', () => {
  it.each([
    ['/', 'Civic Help Setu | Clear Civic Service Guidance'],
    ['/services', 'Service Directory | Civic Help Setu'],
    ['/eligibility', 'Eligibility Checker | Civic Help Setu'],
    ['/acronyms', 'Civic Dictionary | Civic Help Setu'],
    ['/privacy', 'Privacy Information | Civic Help Setu'],
    ['/structured-feedback', 'Share Feedback | Civic Help Setu'],
  ])('provides a distinct title for %s', (path, title) => {
    expect(resolveRouteMetadata(path).title).toBe(title);
  });

  it('normalizes trailing slashes before matching', () => {
    expect(resolveRouteMetadata('/services/').title).toBe('Service Directory | Civic Help Setu');
  });

  it('uses a generic but meaningful title for an unlisted route', () => {
    const metadata = resolveRouteMetadata('/future-route');
    expect(metadata.title).toContain('Civic Help Setu');
    expect(metadata.description.length).toBeGreaterThan(40);
  });

  it('provides a concise description for each supported page', () => {
    ['/','/services','/eligibility','/acronyms','/privacy'].forEach((path) => {
      const { description } = resolveRouteMetadata(path);
      expect(description.length).toBeGreaterThan(40);
      expect(description.length).toBeLessThan(180);
    });
  });
});
