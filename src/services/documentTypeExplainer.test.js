import { describe, expect, it } from 'vitest';
import { explainDocumentRequirement, getDocumentExplainersForService, getDocumentTypeCatalogue } from './documentTypeExplainer.js';
describe('document type explainer',()=>{
 it('classifies common document families with service-specific cautions',()=>{const item=explainDocumentRequirement('Income Certificate');expect(item.id).toBe('income');expect(item.caution).toContain('vary');});
 it('keeps unknown requirements unclassified instead of guessing',()=>{expect(explainDocumentRequirement('Local form XYZ').status).toBe('unclassified');expect(explainDocumentRequirement('').status).toBe('unknown');});
 it('maps a service checklist without altering its requirements',()=>{const service={documents:['Aadhaar identity proof','School marksheet']};expect(getDocumentExplainersForService(service)).toHaveLength(2);expect(getDocumentTypeCatalogue().length).toBeGreaterThan(4);});
 it('supports structured checklist entries without rendering raw objects', () => {
   const items = getDocumentExplainersForService({ documents: [{ name: 'Income Certificate', mandatory: true }, { title: 'Custom local form' }] });
   expect(items[0].requirement).toBe('Income Certificate');
   expect(items[0].id).toBe('income');
   expect(items[1].status).toBe('unclassified');
 });

});
