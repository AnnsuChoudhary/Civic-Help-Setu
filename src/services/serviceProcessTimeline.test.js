import { describe, expect, it } from 'vitest';
import { buildServiceProcessTimeline, getTimelineProgress } from './serviceProcessTimeline.js';
describe('plain-language service process timeline',()=>{
 it('maps only recorded steps and retains original wording',()=>{const timeline=buildServiceProcessTimeline({id:'x',name:'X',steps:[{title:'Prepare documents',description:'Check checklist'},{title:'Submit application',description:'Use official portal'}]});expect(timeline.stages.find(s=>s.id==='prepare').items[0].title).toBe('Prepare documents');expect(timeline.stages.find(s=>s.id==='follow-up').status).toBe('not-recorded');});
 it('labels missing stages rather than fabricating steps',()=>{const timeline=buildServiceProcessTimeline({id:'x',steps:[]});expect(timeline.notices.length).toBe(4);expect(timeline.stages.every(s=>s.status==='not-recorded')).toBe(true);});
 it('reports coverage and missing service data safely',()=>{expect(getTimelineProgress(buildServiceProcessTimeline(null)).percent).toBe(0);expect(buildServiceProcessTimeline(null).notices[0]).toContain('unavailable');});
});
