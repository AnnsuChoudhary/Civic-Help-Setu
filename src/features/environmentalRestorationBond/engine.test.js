import { describe, expect, it } from 'vitest';
import { DOCUMENTS } from './catalog.js';
import {
  buildExport, CATALOG, ingestBundle, officialUrl, releaseLabel, selectDocuments,
  sourceHealth, validDate, validTimestamp, validateBundle,
} from './engine.js';

const copy = () => structuredClone(CATALOG);
const NOW = '2026-12-29T12:00:00.000Z';

describe('environmental restoration source contracts', () => {
  it('validates the curated catalog and retains source context in exports', () => {
    expect(validateBundle(CATALOG)).toEqual({ valid: true, errors: [] });
    const result = buildExport(CATALOG, { state: 'Telangana' }, NOW, new Set(DOCUMENTS.map(d => d.id)));
    expect(result.records).toHaveLength(3);
    expect(result.records.every(d => d.source.url && d.source.lastVerifiedAt && d.provenance === 'curated source reference')).toBe(true);
    expect(result.disclaimer).toContain('do not establish release');
    expect(validateBundle(result).valid).toBe(true);
    expect(ingestBundle(CATALOG, result).valid).toBe(true);
    const filtered = buildExport(CATALOG, { type: 'recommendation', state: 'Telangana' }, NOW);
    expect(filtered.records).toHaveLength(1);
    expect(filtered.documents).toHaveLength(3);
    expect(validateBundle(filtered).valid).toBe(true);
  });

  it('rejects malformed dates, unsafe sources and future checks', () => {
    expect(validDate('2025-02-29')).toBe(false);
    expect(validDate('2024-02-29')).toBe(true);
    expect(validTimestamp('2026-02-30T00:00:00Z')).toBe(false);
    expect(officialUrl('https://environmentclearance.nic.in.evil.test/')).toBe('');
    expect(officialUrl('https://user@environmentclearance.nic.in/')).toBe('');
    expect(officialUrl('https://environmentclearance.nic.in/?token=secret')).toBe('');
    expect(sourceHealth({ ...CATALOG.sources[0], lastVerifiedAt: '2030-01-01T00:00:00Z' }, NOW).state).toBe('missing');
  });

  it('distinguishes stale, missing and failed source access', () => {
    const source = CATALOG.sources[0];
    expect(sourceHealth(source, NOW).state).toBe('dated');
    expect(sourceHealth(source, '2027-06-01T00:00:00Z').state).toBe('stale');
    expect(sourceHealth({ ...source, url: '' }, NOW).state).toBe('missing');
    expect(sourceHealth(source, NOW, { state: 'unavailable' }).state).toBe('unavailable');
    expect(sourceHealth(source, NOW, { state: 'changed' }).state).toBe('changed');
  });

  it('rejects broken links, cross-project links, branching versions and invalid periods', () => {
    const missing = copy();
    missing.documents[0].sourceId = 'missing-source';
    expect(validateBundle(missing).valid).toBe(false);
    const cross = copy();
    cross.documents[0].relatedIds = ['coal-monitoring'];
    expect(validateBundle(cross).valid).toBe(false);
    const period = copy();
    period.documents[0].effectiveFrom = '2026-05-01';
    period.documents[0].effectiveTo = '2026-04-01';
    expect(validateBundle(period).valid).toBe(false);
    const branch = copy();
    branch.documents.push({ ...branch.documents[0], id: 'revision-one', version: 2, supersedesId: branch.documents[0].id });
    branch.documents.push({ ...branch.documents[0], id: 'revision-two', version: 2, supersedesId: branch.documents[0].id });
    expect(validateBundle(branch).valid).toBe(false);
  });

  it('deduplicates identical imports and preserves earlier versions', () => {
    expect(ingestBundle(CATALOG, copy()).bundle.documents).toHaveLength(DOCUMENTS.length);
    const conflict = copy();
    conflict.documents[0].summary = 'Changed without a new version';
    expect(ingestBundle(CATALOG, conflict).valid).toBe(false);
    const update = copy();
    update.documents.push({ ...update.documents[0], id: 'new-condition', version: 2, supersedesId: update.documents[0].id });
    const result = ingestBundle(CATALOG, update);
    expect(result.valid).toBe(true);
    expect(result.bundle.documents).toHaveLength(DOCUMENTS.length + 1);
  });

  it('never converts a recommendation or imported release into an official release', () => {
    const imported = { id: 'unverified-release', projectId: 'tn-4045', type: 'release-order' };
    const trusted = new Set(DOCUMENTS.map(d => d.id));
    expect(releaseLabel([...DOCUMENTS, imported], 'tn-4045', trusted)).toContain('No authority release order');
    expect(releaseLabel(DOCUMENTS, 'tg-godavarikhani', trusted)).toContain('No authority release order');
    expect(selectDocuments(CATALOG, { state: 'Tamil Nadu', type: 'recommendation' })).toHaveLength(1);
  });
});
