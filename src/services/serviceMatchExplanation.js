const normalize = (value) => (typeof value === 'string' ? value.toLowerCase().replace(/\s+/g, ' ').trim() : '');

const fieldsForService = (service) => [
  { label: 'service title', value: service?.name },
  { label: 'category', value: service?.category },
  { label: 'department', value: service?.department },
  { label: 'description', value: service?.shortDescription || service?.description },
  { label: 'eligibility information', value: Array.isArray(service?.eligibility) ? service.eligibility.join(' ') : '' },
  { label: 'required documents', value: Array.isArray(service?.documents) ? service.documents.join(' ') : '' },
];

/**
 * Explain a directory result using only fields that actually matched the
 * visitor's search text. This is a text-match explanation, not a ranking
 * guarantee, recommendation or eligibility assessment.
 */
export function buildServiceMatchExplanation(service, query) {
  const cleanQuery = normalize(query);
  if (!cleanQuery) return null;
  const terms = [...new Set(cleanQuery.split(/\s+/).filter((term) => term.length > 1))];
  if (!terms.length) return null;

  const matches = fieldsForService(service)
    .map((field) => ({
      label: field.label,
      matchedTerms: terms.filter((term) => normalize(field.value).includes(term)),
    }))
    .filter((field) => field.matchedTerms.length > 0);

  if (!matches.length) return null;
  return {
    summary: matches.length === 1
      ? `Matched ${matches[0].label}`
      : `Matched ${matches.length} service details`,
    matches,
    matchedTerms: [...new Set(matches.flatMap((field) => field.matchedTerms))],
  };
}

export function getServiceMatchExplanationText(service, query) {
  const result = buildServiceMatchExplanation(service, query);
  if (!result) return '';
  return `${result.summary}: ${result.matches.map((field) => field.label).join(', ')}.`;
}

export function getSearchMatchLabels(service, query) {
  return buildServiceMatchExplanation(service, query)?.matches.map((field) => field.label) || [];
}
