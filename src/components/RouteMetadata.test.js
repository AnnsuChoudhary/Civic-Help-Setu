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

  it('uses a generic detail title for a service id rather than exposing the raw slug', () => {
    const metadata = resolveRouteMetadata('/services/pan-card');
    expect(metadata.title).toBe('Service Guide | Civic Help Setu');
    expect(metadata.title).not.toContain('pan-card');
  });

  it('covers the application tracking and assistant routes', () => {
    expect(resolveRouteMetadata('/track').title).toBe('Track an Application | Civic Help Setu');
    expect(resolveRouteMetadata('/assistant').title).toBe('Civic Assistant | Civic Help Setu');
  });

  it('uses the directory metadata for the pathname supplied by the router', () => {
    expect(resolveRouteMetadata('/services').title).toBe('Service Directory | Civic Help Setu');
  });

});