import { describe, expect, it } from 'vitest';
import { RECORDS, SOURCES } from './catalog.js';
import { cleanDraft, conflicts, health, identity, mergeVersions, officialUrl, priceLabel, search, serviceLabel, summary, validDate, validateRecord, validateSource } from './model.js';

describe('diagnostic price catalog', () => {
  it('validates every bundled source and its linked listings', () => {
    expect(SOURCES.every(validateSource)).toBe(true);
    expect(RECORDS.every(r => validateRecord(r))).toBe(true);
    expect(new Set(RECORDS.map(identity)).size).toBe(RECORDS.length);
  });
  it('rejects invalid dates, unsafe URLs, jurisdictions and missing references', () => {
    expect(validDate('2025-02-29')).toBe(false);
    expect(validDate('2024-02-29')).toBe(true);
    for (const url of ['http://www.aiims.edu/a','https://www.aiims.edu.evil.test/a','https://user@www.aiims.edu/a','https://www.aiims.edu/a?secret=1'])
      expect(officialUrl(url,'aiims-delhi')).toBe(false);
    expect(validateSource({ ...SOURCES[0],jurisdiction:'puducherry' })).toBe(false);
    expect(validateSource({ ...SOURCES[0],status:'verified' })).toBe(false);
    expect(validateRecord({ ...RECORDS[0],sourceId:'missing' })).toBe(false);
    expect(validateRecord({ ...RECORDS[0],price:-1 })).toBe(false);
  });
  it('distinguishes historical, stale, unverified and effective references', () => {
    expect(health(SOURCES[0],'2026-08-10')).toBe('historical');
    expect(health(SOURCES[1],'2027-01-01')).toBe('stale');
    expect(health(SOURCES[0],'2020-01-01')).toBe('unverified');
    const verified = { ...SOURCES[0],status:'verified',publishedOn:'2026-08-01',effectiveFrom:'2026-08-01',effectiveTo:'2026-08-30' };
    expect(health(verified,'2026-08-10')).toBe('dated reference');
    expect(health(verified,'2026-08-31')).toBe('expired');
    const listed = { ...RECORDS[0],serviceAvailability:'listed' };
    expect(serviceLabel(listed,verified,false,'2026-08-10')).toBe('Source lists service for this period');
    expect(serviceLabel(listed,verified,false,'2026-08-31')).toBe('Current availability unknown');
    expect(priceLabel(null)).toBe('Charge unknown');
    expect(validateRecord({ ...listed,price:null })).toBe(true);
  });
  it('combines filters deterministically and flags conflicting same-period prices', () => {
    expect(search(RECORDS,SOURCES,{ query:'vitamin',location:'delhi',test:'vitamin-b12' }).map(r => r.id)).toEqual(['aiims-b12']);
    expect(search(RECORDS,SOURCES,{ location:'delhi',facility:'jipmer-puducherry' })).toEqual([]);
    const duplicate = { ...RECORDS[0],id:'other-b12',price:999 };
    expect([...conflicts([...RECORDS,duplicate],SOURCES)].sort()).toEqual(['aiims-b12','other-b12']);
    expect(conflicts([...RECORDS,{ ...duplicate,availability:'retired' }],SOURCES).size).toBe(0);
  });
  it('keeps latest versions, removes unknown draft data and preserves citations', () => {
    expect(mergeVersions(RECORDS,[{ ...RECORDS[0],version:2,price:123 },RECORDS[0]])[0].price).toBe(123);
    expect(cleanDraft({ filters:{ location:'delhi',query:'private text' },checks:['price','secret'] }))
      .toEqual({ filters:{ location:'delhi',facility:'',test:'',category:'' },checks:['price'],evidence:[] });
    const text=summary([RECORDS[0]],SOURCES,['price'],'2026-08-10',RECORDS,{ reason:'conflict',date:'2026-08-09' });
    expect(text).toContain(SOURCES[0].url);
    expect(text).toContain('Conflicting information');
    expect(text).toContain('published unknown');
  });
});
