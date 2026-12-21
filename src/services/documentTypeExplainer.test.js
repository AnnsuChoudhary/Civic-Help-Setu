import { describe, expect, it } from 'vitest';
import { explainDocumentRequirement, getDocumentExplainersForService, getDocumentTypeCatalogue } from './documentTypeExplainer.js';

describe('document type explainer', () => {
  it('classifies common document families with service-specific cautions', () => {
    const item = explainDocumentRequirement('Income Certificate');
    expect(item.id).toBe('income');
    expect(item.caution).toContain('vary');
  });

  it('keeps unknown requirements unclassified instead of guessing', () => {
    expect(explainDocumentRequirement('Local form XYZ').status).toBe('unclassified');
    expect(explainDocumentRequirement('').status).toBe('unknown');
  });

  it('maps a service checklist without changing the original requirements', () => {
    const service = { documents: ['Aadhaar identity proof', 'School marksheet'] };
    expect(getDocumentExplainersForService(service)).toHaveLength(2);
    expect(service.documents).toEqual(['Aadhaar identity proof', 'School marksheet']);
    expect(getDocumentTypeCatalogue().length).toBeGreaterThan(4);
  });

  it('handles structured document checklist entries and preserves their source object', () => {
    const original = { name: 'Income Certificate', mandatory: true };
    const [item] = getDocumentExplainersForService({ documents: [original] });
    expect(item.requirement).toBe('Income Certificate');
    expect(item.original).toBe(original);
    expect(item.status).toBe('general-guidance');
  });
});
