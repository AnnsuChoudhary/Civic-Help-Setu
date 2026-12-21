import { describe, expect, it } from 'vitest';
import { explainDocumentRequirement, getDocumentExplainersForService, getDocumentTypeCatalogue } from './documentTypeExplainer.js';
describe('document type explainer',()=>{
 it('classifies common document families with service-specific cautions',()=>{const item=explainDocumentRequirement('Income Certificate');expect(item.id).toBe('income');expect(item.caution).toContain('vary');});
 it('keeps unknown requirements unclassified instead of guessing',()=>{expect(explainDocumentRequirement('Local form XYZ').status).toBe('unclassified');expect(explainDocumentRequirement('').status).toBe('unknown');});
 it('maps a service checklist without altering its requirements',()=>{const service={documents:['Aadhaar identity proof','School marksheet']};expect(getDocumentExplainersForService(service)).toHaveLength(2);expect(getDocumentTypeCatalogue().length).toBeGreaterThan(4);});
});
