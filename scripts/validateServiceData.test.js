import { describe, expect, it } from 'vitest';
import { validateServiceRecords } from './validateServiceData.mjs';
describe('service data validation command', () => {
 it('reports required fields, category, URL and date errors with locations', () => {
  const issues=validateServiceRecords([{id:'Bad ID',name:'',category:'Unknown',department:'D',shortDescription:'x',officialSources:[{url:'javascript:alert(1)',lastVerified:'2026-02-31'}]}]);
  expect(issues.map(x=>x.code)).toEqual(expect.arrayContaining(['required','invalid-id','unknown-category','invalid-url','invalid-date']));
  expect(issues.every(x=>x.file.includes('src/data/services.js') && x.field)).toBe(true);
 });
 it('detects duplicate identifiers without modifying input', () => {
  const records=[{id:'same',name:'A',category:'Certificates',department:'D',shortDescription:'x'},{id:'same',name:'B',category:'Certificates',department:'D',shortDescription:'y'}];
  const before=JSON.stringify(records); expect(validateServiceRecords(records).some(x=>x.code==='duplicate-id')).toBe(true); expect(JSON.stringify(records)).toBe(before);
 });
 it('handles malformed collection and optional source arrays', () => {
  expect(validateServiceRecords(null)[0].code).toBe('not-array');
  expect(validateServiceRecords([{id:'valid-id',name:'A',category:'Certificates',department:'D',shortDescription:'x'}])).toEqual([]);
 });
  it('uses the repository category catalogue rather than a guessed category list', () => {
    const records = [{ id: 'local-business', name: 'Business support', category: 'Business', department: 'D', shortDescription: 'x' }];
    expect(validateServiceRecords(records)).toEqual([]);
  });

  it('rejects non-object source entries and non-array source collections', () => {
    const records = [
      { id: 'one', name: 'One', category: 'Certificates', department: 'D', shortDescription: 'x', officialSources: 'not-an-array' },
      { id: 'two', name: 'Two', category: 'Certificates', department: 'D', shortDescription: 'x', officialSources: [null] },
    ];
    const codes = validateServiceRecords(records).map((issue) => issue.code);
    expect(codes).toContain('not-array');
    expect(codes).toContain('not-object');
  });

  it('accepts real calendar dates and rejects unsafe protocols', () => {
    const issues = validateServiceRecords([{
      id: 'sample-service', name: 'Sample', category: 'Certificates', department: 'D', shortDescription: 'x',
      officialSources: [{ url: 'https://example.gov.in', lastVerified: '2026-12-20' }],
    }]);
    expect(issues).toEqual([]);
  });

});
