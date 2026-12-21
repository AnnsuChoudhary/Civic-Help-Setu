import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import ServiceUpdateHistoryPanel, { normalizeServiceUpdateHistory } from './ServiceUpdateHistoryPanel';

describe('normalizeServiceUpdateHistory', () => {
  it('normalizes explicit updates and defaults the actor to maintainer', () => {
    const entries = normalizeServiceUpdateHistory({ updateHistory: [
      { date: '2026-12-01', summary: 'Updated the service description', changedFields: ['shortDescription'] },
    ] });
    expect(entries).toHaveLength(1);
    expect(entries[0].actorType).toBe('maintainer');
    expect(entries[0].changedFields).toEqual(['shortDescription']);
  });

  it('keeps government source updates distinct from maintainer edits', () => {
    const entries = normalizeServiceUpdateHistory({ updateHistory: [
      { date: '2026-11-01', summary: 'Source notice changed', actorType: 'government' },
      { date: '2026-12-01', summary: 'Typo corrected' },
    ] });
    expect(entries[0].summary).toBe('Typo corrected');
    expect(entries[0].actorType).toBe('maintainer');
    expect(entries[1].actorType).toBe('government');
  });

  it('drops empty records and unsafe source links', () => {
    const entries = normalizeServiceUpdateHistory({ updateHistory: [
      {},
      { summary: 'Unsafe source', sourceUrl: 'javascript:alert(1)' },
    ] });
    expect(entries).toHaveLength(1);
    expect(entries[0].sourceUrl).toBe('');
  });
});

describe('ServiceUpdateHistoryPanel', () => {
  it('renders update type, changed fields and source link', () => {
    const html = renderToStaticMarkup(<ServiceUpdateHistoryPanel service={{
      updateHistory: [{
        id: 'change-1',
        date: '2026-12-01',
        summary: 'Updated document guidance',
        actorType: 'maintainer',
        changedFields: ['documents', 'steps'],
        sourceUrl: 'https://example.gov.in',
        sourceName: 'Department portal',
      }],
    }} />);
    expect(html).toContain('Service record update history');
    expect(html).toContain('Maintainer record update');
    expect(html).toContain('documents, steps');
    expect(html).toContain('Department portal');
  });

  it('renders nothing when update metadata is absent', () => {
    expect(renderToStaticMarkup(<ServiceUpdateHistoryPanel service={{ id: 'no-history' }} />)).toBe('');
  });
});
