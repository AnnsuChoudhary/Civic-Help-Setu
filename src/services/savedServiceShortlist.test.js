import { describe, expect, it } from 'vitest';
import { addServiceToShortlist, readServiceShortlist, writeServiceShortlist, updateShortlistNote, removeShortlistService, SHORTLIST_STORAGE_KEY } from './savedServiceShortlist.js';
const memoryStorage=()=>{const map=new Map();return {getItem:key=>map.get(key)||null,setItem:(key,value)=>map.set(key,value),removeItem:key=>map.delete(key)};};
describe('saved service shortlist',()=>{
 it('adds, deduplicates, removes and clears temporary service entries',()=>{let entries=[];entries=addServiceToShortlist(entries,{id:'a',name:'A'}).entries;expect(addServiceToShortlist(entries,{id:'a',name:'A'}).entries).toHaveLength(1);expect(removeShortlistService(entries,'a')).toEqual([]);});
 it('persists only a bounded safe subset and reads it back',()=>{const storage=memoryStorage();const result=writeServiceShortlist([{id:'a',name:'A',note:'Check official deadline'}],storage);expect(result.success).toBe(true);expect(readServiceShortlist(storage)[0].note).toBe('Check official deadline');expect(storage.getItem(SHORTLIST_STORAGE_KEY)).toBeTruthy();});
 it('rejects personal identifiers in notes and handles storage failures',()=>{expect(updateShortlistNote([{id:'a'}],'a','Call me at 9876543210').success).toBe(false);const broken={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}};expect(readServiceShortlist(broken)).toEqual([]);expect(writeServiceShortlist([],broken).success).toBe(false);});
  it('redacts sensitive notes already present in legacy browser storage', () => {
    const storage = memoryStorage();
    storage.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify([{ id: 'a', name: 'A', note: 'Call 9876543210' }]));
    expect(readServiceShortlist(storage)[0].note).toBe('');
  });

});
