import { describe, expect, it } from 'vitest';
import { SOURCES } from './catalog.js';
import { classifyNotice, cleanDraft, diffVersions, makeSummary, mergeSources, officialUrl, searchSources,
  sourceHealth, sourceIdentity, validDate, validateSource } from './model.js';

describe('fee regulation sources', () => {
  it('validates provenance and isolates state and district scope', () => {
    expect(SOURCES.every(validateSource)).toBe(true);
    expect(officialUrl('https://gov.in.example.org')).toBe(false);
    expect(validDate('2026-02-30')).toBe(false);
    expect(validateSource({ ...SOURCES[0],jurisdiction:'IN-MH' })).toBe(false);
    expect(validateSource({ ...SOURCES[0],verifiedOn:'2010-01-01' })).toBe(false);
    expect(validateSource({ ...SOURCES[0],level:'district',district:'' })).toBe(false);
    expect(searchSources(SOURCES,{ jurisdiction:'IN-UP',query:'Maharashtra' })).toEqual([]);
  });
  it('flags stale, future and expired sources and merges versions idempotently', () => {
    const s = SOURCES[0];
    expect(sourceHealth(s,'2027-08-10')).toBe('stale');
    expect(sourceHealth(s,'2026-01-01')).toBe('unverified');
    expect(sourceHealth({ ...s,effectiveTo:'2026-08-01' },'2026-08-09')).toBe('expired');
    expect(mergeSources([s],[s,{ ...s,version:2 }])[0].version).toBe(2);
    expect(sourceIdentity(s)).toBe(sourceIdentity({ ...s,version:2 }));
    expect(diffVersions(s,{ ...s,version:2 })).toEqual([{ field:'version',before:1,after:2 }]);
  });
  it('compares only matching scopes with decimal amounts and never finds illegality', () => {
    const input = { jurisdiction:'IN-UP',schoolType:'unaided',head:'tuition',noticeAmount:'100.10',receiptAmount:'100.30',sameScope:true };
    expect(classifyNotice(input)).toMatchObject({ state:'higher',difference:0.2 });
    expect(classifyNotice({ ...input,sameScope:false }).state).toBe('unconfirmed');
    expect(classifyNotice({ ...input,receiptAmount:'-1' }).state).toBe('unconfirmed');
    expect(classifyNotice({ ...input,jurisdiction:'IN-XX' }).state).toBe('incomplete');
    expect(makeSummary(input,SOURCES,'2026-08-09')).toContain(SOURCES[0].url);
    expect(makeSummary(input,SOURCES,'2026-08-09')).toContain('No legal finding');
  });
  it('persists only allowlisted selections', () => {
    expect(cleanDraft({ jurisdiction:'IN-TN',schoolType:'aided',head:'tuition',checks:['receipt','bad'],name:'private',receiptAmount:'123' }))
      .toEqual({ jurisdiction:'IN-TN',schoolType:'aided',head:'tuition',checks:['receipt'] });
  });
});

describe('overlapping fee orders', () => {
  it('flags overlapping periods only within the same jurisdiction and scope', async () => {
    const { overlappingOrders } = await import('./model.js');
    const a = { ...SOURCES[0],kind:'fee-order',effectiveFrom:'2026-04-01',effectiveTo:'2027-03-31' };
    const b = { ...a,id:'second-order',effectiveFrom:'2026-09-01' };
    expect([...overlappingOrders([a,b])].sort()).toEqual([a.id,b.id].sort());
    expect(overlappingOrders([a,{ ...b,jurisdiction:'IN-MH' }]).size).toBe(0);
  });
});
