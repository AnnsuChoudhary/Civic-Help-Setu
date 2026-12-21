import { describe, expect, it } from 'vitest';
import { getApplicationChannelDirectory, searchApplicationChannels, getChannelDirectorySummary } from './applicationChannelDirectory.js';
describe('application channel directory',()=>{
 const services=[{id:'a',name:'A',type:'Online / Offline',officialSources:[{url:'https://example.gov.in'}]},{id:'b',name:'B',type:'Assisted service'},{id:'c',name:'C'}];
 it('groups only recorded channels and keeps unknown data explicit',()=>{const groups=getApplicationChannelDirectory(services);expect(groups.find(g=>g.id==='online').count).toBe(1);expect(groups.find(g=>g.id==='unknown').count).toBe(1);});
 it('preserves official links and does not infer channel availability',()=>{const groups=getApplicationChannelDirectory(services);expect(groups.find(g=>g.id==='online').services[0].officialLinks[0].url).toBe('https://example.gov.in');expect(groups.find(g=>g.id==='unknown').services[0].recordedChannel).toBeNull();});
 it('supports searching and summary counts',()=>{const groups=getApplicationChannelDirectory(services);expect(searchApplicationChannels(groups,'B').some(g=>g.services.some(s=>s.id==='b'))).toBe(true);expect(getChannelDirectorySummary(groups).missingChannel).toBe(1);});
 it('counts unique service records when a hybrid service appears in two channels', () => {
   const groups = getApplicationChannelDirectory([{ id: 'hybrid', name: 'Hybrid', type: 'Online / Offline' }]);
   const summary = getChannelDirectorySummary(groups);
   expect(summary.totalServices).toBe(1);
   expect(summary.channelAssignments).toBe(2);
 });

});
