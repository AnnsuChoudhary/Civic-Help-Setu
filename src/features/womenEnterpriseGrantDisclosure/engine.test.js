import { describe, expect, it } from 'vitest';
import { catalog, CHECKED } from './catalog';
import { advance, defaults, directory, health, ingest, newPlan, proposalUrl, search, summary, validProposal, validRecord, validatePlan } from './engine';

const row = directory.records[0];
const review = r => ({ id: r.id, version: r.version, revision: 0, publication: 'listed', checked: CHECKED, pending: [] });
const reviews = Object.fromEntries(directory.records.map(r => [r.id, review(r)]));
describe('grant disclosure rules', () => {
  it('validates sources, duplicates and relationships', () => {
    expect(directory.records).toHaveLength(5);
    expect(directory.partial).toBe(false);
    expect(validRecord({ ...catalog[0], source: { ...catalog[0].source, url: 'https://example.org/' } })).toBe(false);
    expect(ingest([catalog[0], catalog[0]]).records).toHaveLength(1);
    expect(ingest([catalog[0], { ...catalog[0], title: 'Conflicting title' }]).records).toHaveLength(0);
    expect(ingest([{ ...catalog[0], related: 'missing-record' }]).partial).toBe(true);
    expect(validRecord({ ...catalog[0], version: 2 })).toBe(false);
  });
  it('separates state and district records, sorts and paginates', () => {
    const result = search(directory.records, { ...defaults, state: 'Kerala', district: 'Ernakulam' }, reviews, CHECKED, 99, 2);
    expect(result.total).toBe(4);
    expect(result.page).toBe(2);
    expect(result.rows.every(r => r.state === 'Kerala')).toBe(true);
    expect(search(directory.records, { ...defaults, state: 'Maharashtra', district: 'Ernakulam' }, reviews, CHECKED).total).toBe(0);
    expect(search(directory.records, { ...defaults, district: 'Ernakulam' }, reviews, CHECKED).total).toBe(0);
    expect(search(directory.records, { ...defaults, query: 'no match' }, reviews, CHECKED).total).toBe(0);
  });
  it('distinguishes stale, historical, conflicting and unavailable reviews', () => {
    expect(health(row, review(row), CHECKED)).toBe('dated');
    expect(health(row, review(row), '2026-12-01')).toBe('stale');
    expect(health(directory.records[1], review(directory.records[1]), CHECKED)).toBe('historical');
    expect(health(row, { ...review(row), pending: ['conflict'] }, CHECKED)).toBe('conflicting');
    expect(health(row, { ...review(row), publication: 'withheld' }, CHECKED)).toBe('conflicting');
    expect(health(row, null, CHECKED)).toBe('unverified');
    expect(health(row, null, '2026-12-01')).toBe('stale');
    expect(health(row, review(row), '2026-07-28')).toBe('conflicting');
  });
  it('validates private milestones, recovery and source-linked exports', () => {
    const plan = { ...newPlan(), recordId: row.id, version: row.version };
    expect(advance(plan, 'release', CHECKED, CHECKED)).toBeNull();
    expect(advance(plan, 'enquiry', '2026-07-30', CHECKED)).toBeNull();
    const next = advance(plan, 'enquiry', CHECKED, CHECKED);
    expect(advance(next, 'review', '2026-07-28', CHECKED)).toBeNull();
    expect(validatePlan(next, directory.records, CHECKED)).toEqual(next);
    expect(validatePlan({ ...next, identity: 'not accepted' }, directory.records, CHECKED)).toBeNull();
    expect(validatePlan({ ...next, version: 99 }, directory.records, CHECKED)).toBeNull();
    expect(summary(next, row, review(row), CHECKED)).toContain(row.source.url);
  });
  it('accepts only clean public authority links', () => {
    expect(proposalUrl('https://www.startupmission.kerala.gov.in/schemes/example', 'ksum'))
      .toBe('https://startupmission.kerala.gov.in/schemes/example');
    for (const url of ['https://example.org/x', 'http://startupmission.kerala.gov.in/x',
      'https://startupmission.kerala.gov.in/x?token=secret', 'https://startupmission.kerala.gov.in/123456789',
      'https://user@startupmission.kerala.gov.in/x']) expect(proposalUrl(url, 'ksum')).toBeNull();
    expect(validProposal({ action: 'propose', issuer: 'ksum', url: 'https://startupmission.kerala.gov.in/schemes/example', name: 'extra' })).toBe(false);
  });
});
