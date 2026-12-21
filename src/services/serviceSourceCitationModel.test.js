import { describe, expect, it } from 'vitest';
import { buildServiceSourceCitationModel, getCitationForSection, getCitationAccessibilityLabel } from './serviceSourceCitationModel.js';
describe('service source citation model',()=>{
 it('links populated service sections to available official references',()=>{const model=buildServiceSourceCitationModel({id:'x',name:'X',eligibility:['Adults'],officialSources:[{name:'Department',url:'https://example.gov.in',verified:true}]});expect(getCitationForSection(model,'eligibility').citationStatus).toBe('linked');expect(model.sourceCount).toBe(1);});
 it('reports missing references without inventing links',()=>{const model=buildServiceSourceCitationModel({name:'X',documents:['Proof'],officialSources:[{name:'Broken',url:'javascript:alert(1)'}]});expect(model.sourceCount).toBe(0);expect(getCitationForSection(model,'documents').citationStatus).toBe('missing-reference');});
 it('provides accessible source labels and empty state',()=>{expect(getCitationAccessibilityLabel({label:'Eligibility'},{name:'Official notice'})).toContain('Eligibility supported by Official notice');expect(buildServiceSourceCitationModel(null).sections).toEqual([]);});
});
