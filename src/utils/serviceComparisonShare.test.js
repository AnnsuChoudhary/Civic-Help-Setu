import { describe, expect, it } from 'vitest';
import { encodeServiceComparisonIds, buildServiceComparisonUrl, parseServiceComparisonUrl, removeServiceFromComparisonUrl, getComparisonShareAnnouncement } from './serviceComparisonShare.js';

const ids = ['birth-certificate', 'income-certificate', 'ration-card'];

describe('shareable service comparison', () => {
  it('encodes only known unique stable IDs and caps selections at three', () => {
    expect(encodeServiceComparisonIds(['birth-certificate', 'bad id', 'birth-certificate'], ids)).toEqual(['birth-certificate']);
    expect(encodeServiceComparisonIds(ids, ids)).toHaveLength(3);
    expect(encodeServiceComparisonIds([...ids, 'extra'], [...ids, 'extra'])).toHaveLength(3);
  });

  it('creates a relative link for the actual services directory route', () => {
    const built = buildServiceComparisonUrl(ids, { availableIds: ids });
    expect(built.url).toMatch(/^\/services\?compare=/);
    expect(parseServiceComparisonUrl(built.url, ids).ids).toEqual(ids);
    expect(built.url).not.toMatch(/email|phone|aadhaar/i);
  });

  it('reports removed catalogue records when another person opens an old link', () => {
    const parsed = parseServiceComparisonUrl('/services?compare=birth-certificate,deleted', ids);
    expect(parsed.invalid).toContain('deleted');
    expect(parsed.valid).toBe(false);
  });

  it('preserves the remaining ID while a person edits a comparison link', () => {
    expect(removeServiceFromComparisonUrl('/services?compare=birth-certificate,income-certificate', 'birth-certificate'))
      .toContain('income-certificate');
  });

  it('provides useful accessible feedback when a link cannot be made', () => {
    const result = buildServiceComparisonUrl(['birth-certificate'], { availableIds: ids });
    expect(getComparisonShareAnnouncement(result)).toContain('at least two');
  });
});
