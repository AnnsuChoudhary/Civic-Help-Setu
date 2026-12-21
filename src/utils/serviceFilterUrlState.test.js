import { describe, expect, it } from 'vitest';
import { sanitizeServiceFilterParams, writeServiceFilterUrl, readServiceFilterUrl, getFilterAnnouncement, areFilterStatesEqual } from './serviceFilterUrlState.js';

const catalogue = { categories: ['Certificates'], departments: ['Revenue'], states: ['Uttar Pradesh'], districts: ['Ghaziabad'] };

describe('service filter URL state', () => {
  it('uses the same supported values as the live directory filter parser', () => {
    const params = sanitizeServiceFilterParams('?cat=Certificates&mode=Hybrid&diff=Hard&fee=Paid&speed=Fast&sort=verified-desc', catalogue);
    expect(params.get('cat')).toBe('Certificates');
    expect(params.get('mode')).toBe('Hybrid');
    expect(params.get('fee')).toBe('Paid');
    expect(params.get('sort')).toBe('verified-desc');
    expect(params.has('unknown')).toBe(false);
  });

  it('rejects unknown catalogue values and unsupported URL parameters', () => {
    const params = sanitizeServiceFilterParams('?cat=Unknown&dept=Unknown&compare=abc&debug=true', catalogue);
    expect(params.toString()).toBe('');
  });

  it('uses the directory personal-data checks and bounds free text', () => {
    expect(sanitizeServiceFilterParams('?q=9876543210', catalogue).has('q')).toBe(false);
    expect(sanitizeServiceFilterParams('?q=' + 'a'.repeat(200), catalogue).get('q')).toHaveLength(100);
  });

  it('patches filters without dropping unrelated supported filters', () => {
    const query = writeServiceFilterUrl('?cat=Certificates&state=Uttar+Pradesh', { dept: 'Revenue' }, catalogue);
    expect(new URLSearchParams(query).get('cat')).toBe('Certificates');
    expect(new URLSearchParams(query).get('dept')).toBe('Revenue');
    expect(new URLSearchParams(query).get('state')).toBe('Uttar Pradesh');
  });

  it('reads state and produces accessible announcements for browser navigation', () => {
    expect(readServiceFilterUrl({ search: '?cat=Certificates' }, catalogue).cat).toBe('Certificates');
    expect(getFilterAnnouncement({ cat: 'Certificates' })).toContain('Filters updated');
    expect(getFilterAnnouncement({})).toBe('All service filters cleared.');
    expect(areFilterStatesEqual('cat=A&dept=B', 'dept=B&cat=A')).toBe(true);
  });
});
