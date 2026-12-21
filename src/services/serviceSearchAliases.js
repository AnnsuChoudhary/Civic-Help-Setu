const ALIAS_GROUPS = [
  { canonical: 'birth certificate', aliases: ['birth cert', 'birth registration', 'janam praman patra', 'janam certificate'] },
  { canonical: 'death certificate', aliases: ['death cert', 'mrityu praman patra'] },
  { canonical: 'income certificate', aliases: ['income proof certificate', 'aay praman patra'] },
  { canonical: 'caste certificate', aliases: ['jati praman patra', 'community certificate'] },
  { canonical: 'domicile certificate', aliases: ['residence certificate', 'niwas praman patra'] },
  { canonical: 'ration card', aliases: ['food security card', 'pds card'] },
  { canonical: 'disability certificate', aliases: ['divyang certificate', 'udid card', 'disability id'] },
  { canonical: 'driving licence', aliases: ['driving license', 'dl', 'learner licence', 'learner license'] },
  { canonical: 'scholarship', aliases: ['student grant', 'education stipend', 'fee assistance'] },
  { canonical: 'pension', aliases: ['old age pension', 'vridha pension', 'senior citizen pension'] },
  { canonical: 'pan card', aliases: ['permanent account number', 'pan'] },
  { canonical: 'aadhaar', aliases: ['aadhar', 'uidai identity', 'unique identity number'] },
  { canonical: 'income tax return', aliases: ['itr', 'tax return filing', 'income tax filing'] },
  { canonical: 'e shram card', aliases: ['e-shram', 'shram card', 'unorganised worker card'] },
  { canonical: 'pm kisan', aliases: ['pm kisan samman nidhi', 'kisan samman nidhi', 'farmer income support'] },
  { canonical: 'labour card', aliases: ['shramik card', 'construction worker card', 'bocw card'] },
  { canonical: 'marriage certificate', aliases: ['marriage registration', 'vivah praman patra'] },
  { canonical: 'widow pension', aliases: ['nirashrit pension', 'widow welfare pension'] },
  { canonical: 'property mutation', aliases: ['property name transfer', 'khata transfer', 'land record mutation'] },
  { canonical: 'electricity connection', aliases: ['new power connection', 'bijli connection'] },
  { canonical: 'water connection', aliases: ['new water tap', 'jal connection'] },
];
const normalize = (value) => String(value ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/g, ' ');
const aliasIndex = new Map();
for (const group of ALIAS_GROUPS) for (const phrase of [group.canonical, ...group.aliases]) aliasIndex.set(normalize(phrase), group.canonical);
export function canonicalizeServiceSearchTerm(value) { return aliasIndex.get(normalize(value)) || normalize(value); }
export function expandServiceSearchTerms(value) {
  const normalized = normalize(value);
  if (!normalized) return [];

  const expansions = [normalized];
  for (const group of ALIAS_GROUPS) {
    const phrases = [group.canonical, ...group.aliases].map(normalize);
    const matchedPhrase = phrases.find((phrase) =>
      normalized === phrase || normalized.includes(` ${phrase} `) ||
      normalized.startsWith(`${phrase} `) || normalized.endsWith(` ${phrase}`));
    if (!matchedPhrase) continue;
    expansions.push(group.canonical, matchedPhrase);
  }

  // Exact whole-query aliases still resolve even when no phrase scan is needed.
  expansions.push(canonicalizeServiceSearchTerm(normalized));
  return [...new Set(expansions.filter(Boolean))];
}
export function getServiceSearchAliasMatches(service, query) {
  const terms = expandServiceSearchTerms(query);
  if (!terms.length || !service) return [];
  const fields = [service.name, service.shortDescription, service.category, service.department,
    ...(Array.isArray(service.searchKeywords) ? service.searchKeywords : [])].map(normalize);
  return terms.filter((term) => fields.some((field) => field && (field === term || field.includes(term) || term.includes(field))));
}
export function scoreServiceAliasMatch(service, query) {
  const matches = getServiceSearchAliasMatches(service, query);
  if (!matches.length) return 0;
  const exact = matches.some((term) => normalize(service.name) === term);
  return exact ? 1 : Math.max(...matches.map((term) => normalize(service.name).includes(term) ? 0.8 : 0.55));
}
export function getAliasGroups() { return ALIAS_GROUPS.map((group) => ({ canonical: group.canonical, aliases: [...group.aliases] })); }
