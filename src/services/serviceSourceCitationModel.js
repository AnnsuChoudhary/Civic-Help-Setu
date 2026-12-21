const list = (value) => Array.isArray(value) ? value : [];
const validUrl = (value) => { try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol); } catch { return false; } };
const SECTIONS = [
  { id: 'eligibility', label: 'Eligibility', fields: ['eligibility'] },
  { id: 'documents', label: 'Documents', fields: ['documents', 'documentRequirements'] },
  { id: 'benefits', label: 'Benefits and fees', fields: ['benefits', 'fees', 'feeDetails'] },
  { id: 'process', label: 'Application process', fields: ['steps', 'processingTime', 'applicationUrl', 'officialPortal'] },
];
export function buildServiceSourceCitationModel(service) {
  if (!service || typeof service !== 'object') return { serviceName: '', sections: [], sourceCount: 0, missingCount: 0 };
  const sources = list(service.officialSources).map((source, index) => ({
    id: `source-${index + 1}`, name: String(source?.name || source?.title || `Official source ${index + 1}`),
    url: validUrl(source?.url) ? source.url : null, verified: source?.verified === true,
    lastVerified: source?.lastVerified || null, status: validUrl(source?.url) ? 'available' : 'missing-url',
  }));
  const sections = SECTIONS.map((section) => {
    const populated = section.fields.some((field) => {
      const value = service[field]; return Array.isArray(value) ? value.length > 0 : Boolean(value);
    });
    return { ...section, populated, sources: populated ? sources.filter((source) => source.url) : [],
      citationStatus: !populated ? 'not-applicable' : sources.some((source) => source.url) ? 'linked' : 'missing-reference' };
  });
  return { serviceId: service.id || null, serviceName: service.name || 'Service', sections, sources,
    sourceCount: sources.filter((source) => source.url).length,
    missingCount: sources.filter((source) => !source.url).length,
    notice: 'Source links identify supporting public references; they do not independently certify that every field is current.' };
}
export function getCitationForSection(model, sectionId) {
  return model?.sections?.find((section) => section.id === sectionId) || null;
}
export function getCitationAccessibilityLabel(section, source) {
  return `${section?.label || 'Service information'} supported by ${source?.name || 'official source'}`;
}
