import { describe, expect, it } from 'vitest';
import { buildMultiServicePreparationPlan, togglePlannerProgress, removePlannerService, getPlannerCompletion } from './multiServicePreparationPlanner.js';
const services=[{id:'a',name:'A',documents:['Identity proof','Photo'],steps:['Submit online'],officialSources:[{url:'https://example.gov.in/a'}]},{id:'b',name:'B',documents:['Identity proof'],steps:[{title:'Visit office',description:'Bring papers'}]}];
describe('multi-service preparation planner',()=>{
 it('deduplicates selected services and identifies shared wording cautiously',()=>{const plan=buildMultiServicePreparationPlan([...services,services[0]]);expect(plan.services).toHaveLength(2);expect(plan.sharedDocuments[0].document).toBe('identity proof');expect(plan.sharedDocuments[0].note).toContain('not guaranteed');});
 it('keeps official links and does not invent a portal',()=>{const plan=buildMultiServicePreparationPlan(services);expect(plan.services[0].sources[0].url).toBe('https://example.gov.in/a');expect(plan.services[1].officialPortal).toBeNull();});
 it('tracks progress and recalculates completion',()=>{let plan=buildMultiServicePreparationPlan(services);plan=togglePlannerProgress(plan,'a','Identity proof');expect(getPlannerCompletion(plan).completed).toBe(1);expect(removePlannerService(plan,'a',services).services).toHaveLength(1);});
 it('rejects unsafe and malformed source URLs in preparation plans', () => {
   const plan = buildMultiServicePreparationPlan([{ id: 'x', name: 'X', officialSources: [
     { url: 'javascript:alert(1)' }, { url: 'not a URL' }, { url: 'https://example.gov.in/apply' },
   ] }]);
   expect(plan.services[0].sources).toHaveLength(1);
   expect(plan.services[0].sources[0].url).toBe('https://example.gov.in/apply');
 });

});
