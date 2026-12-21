import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import ServiceContentCompletenessDashboard, { assessServiceCompleteness } from './ServiceContentCompletenessDashboard';

describe('assessServiceCompleteness', () => {
  it('counts only fields present in the service record', () => {
    const result = assessServiceCompleteness({
      id: 'sample',
      name: 'Sample service',
      shortDescription: 'Overview',
      eligibility: ['Resident'],
      documents: ['Identity proof'],
      steps: [{ title: 'Apply' }],
      officialSources: [{ url: 'https://example.gov.in' }],
      lastVerified: '2026-11-01',
    });
    expect(result.percent).toBe(100);
    expect(result.missing).toEqual([]);
  });

  it('reports missing fields without inventing service content', () => {
    const result = assessServiceCompleteness({ id: 'empty', name: 'Empty' });
    expect(result.percent).toBe(0);
    expect(result.missing).toContain('Eligibility');
    expect(result.missing).toContain('Official source URL');
  });

  it('does not count unsafe or malformed source URLs as present', () => {
    const result = assessServiceCompleteness({
      id: 'unsafe', name: 'Unsafe',
      officialSources: [{ url: 'javascript:alert(1)' }],
    });
    expect(result.missing).toContain('Official source URL');
  });
});

describe('ServiceContentCompletenessDashboard', () => {
  it('renders transparent completeness guidance and an empty filter state', () => {
    const html = renderToStaticMarkup(<ServiceContentCompletenessDashboard services={[]} />);
    expect(html).toContain('Service content completeness');
    expect(html).toContain('does not prove factual accuracy');
    expect(html).toContain('No service records match this filter');
  });

  it('shows records and the tracked field labels', () => {
    const html = renderToStaticMarkup(<ServiceContentCompletenessDashboard services={[{ id: 'a', name: 'A' }]} />);
    expect(html).toContain('A');
    expect(html).toContain('Application steps');
    expect(html).toContain('Review record');
  });
});
