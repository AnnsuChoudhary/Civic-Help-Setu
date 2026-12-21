export const ELIGIBILITY_GLOSSARY = [
  { term: 'Applicant', definition: 'The person who submits or is named in an application. The exact applicant may differ by service.', status: 'general', sourceNote: 'Check the service-specific applicant field and official instructions.' },
  { term: 'Domicile', definition: 'A legal connection with a state or territory that may be relevant to residence-based benefits. It is not automatically the same as current address.', status: 'verify', sourceNote: 'Issuing rules and qualifying periods vary by jurisdiction.' },
  { term: 'Income ceiling', definition: 'A maximum income threshold used by a particular programme to assess eligibility.', status: 'verify', sourceNote: 'The relevant authority defines the income period, household unit and accepted proof.' },
  { term: 'Family income', definition: 'Income attributed to a family or household under the definition used by a specific scheme.', status: 'verify', sourceNote: 'Do not assume every scheme uses the same family members or income sources.' },
  { term: 'Category certificate', definition: 'A document issued by a competent authority to record a category or status recognised under a specific rule.', status: 'verify', sourceNote: 'The issuing authority and legal effect depend on the service and jurisdiction.' },
  { term: 'Disability benchmark', definition: 'A threshold or classification defined by the applicable law or programme for a particular benefit.', status: 'verify', sourceNote: 'The percentage, assessment process and eligible conditions must be checked in the cited rule.' },
  { term: 'Dependent', definition: 'A person treated as financially or otherwise dependent under the applicable service rules.', status: 'verify', sourceNote: 'Age, relationship and income conditions differ between programmes.' },
  { term: 'Permanent resident', definition: 'A status defined by the relevant jurisdiction or programme; it should not be inferred from a mailing address.', status: 'verify', sourceNote: 'Confirm the official definition and documentary evidence required.' },
  { term: 'Economically weaker section', definition: 'A category used by specified policies or services with criteria set by the governing rules.', status: 'verify', sourceNote: 'Income, assets, exclusions and certificate rules are jurisdiction-specific.' },
  { term: 'Age limit', definition: 'The minimum or maximum age condition for a service, usually calculated on a specified reference date.', status: 'verify', sourceNote: 'Check whether age is measured on application date, academic year date or another cut-off.' },
];
export function findEligibilityGlossaryTerm(value) {
  const query = String(value ?? '').trim().toLocaleLowerCase();
  if (!query) return null;
  return ELIGIBILITY_GLOSSARY.find((entry) => entry.term.toLocaleLowerCase() === query)
    || ELIGIBILITY_GLOSSARY.find((entry) => entry.term.toLocaleLowerCase().includes(query)) || null;
}
export function getEligibilityTermsForService(service) {
  const corpus = [service?.eligibility, service?.shortDescription, service?.warnings].flat().filter(Boolean).join(' ').toLowerCase();
  return ELIGIBILITY_GLOSSARY.filter((entry) => corpus.includes(entry.term.toLowerCase()));
}
export function glossaryEditorialStatus(entry) {
  return entry?.status === 'verify' ? 'Editorial verification required; confirm against the linked service authority before relying on this definition.' : 'General explanatory wording; service-specific rules take precedence.';
}
