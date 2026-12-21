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
});
