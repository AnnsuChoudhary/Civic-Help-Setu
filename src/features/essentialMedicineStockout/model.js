export const SCHEMA_VERSION = 1;
export const STATES = { delhi:'Delhi', 'tamil-nadu':'Tamil Nadu', other:'Other state or UT' };
export const CATEGORIES = { unavailable:'Medicine unavailable at counter', partial:'Part of quantity unavailable', unclear:'Availability unclear', source:'Source or classification correction' };
export const EVIDENCE = { receipt:'Receipt, if available', notice:'Displayed stock notice', slip:'Dated counter acknowledgement, if offered' };
export const CHECKS = {
  list:'Check the applicable published list and facility formulary separately',
  counter:'Ask the pharmacy whether the prescribed item is available',
  note:'Note the date and the counter response privately',
  officer:'Ask the facility helpdesk about its grievance channel',
  clinician:'Contact the prescribing clinician for any treatment decision',
};
export const SOURCES = [
  { id:'nhm-free-drugs', version:1, schemaVersion:1, jurisdiction:'national', authority:'National Health Mission, MoHFW',
    title:'Free Drugs & Diagnostics Service Initiative', url:'https://www.nhm.gov.in/index1.php?lang=1&level=2&lid=192&sublinkid=1218',
    publishedOn:null, verifiedOn:'2026-08-09', refreshDays:90, status:'unverified', kind:'policy',
    note:'Indexed national programme context. The page could not be opened during review. Check state implementation and facility lists separately.' },
  { id:'nhm-drugs-guidelines', version:1, schemaVersion:1, jurisdiction:'national', authority:'National Health Mission, MoHFW',
    title:'Operational Guidelines for Free Drugs Service Initiative', url:'https://nhm.gov.in/images/pdf/NHM/NHM-Guidelines/Free_Drugs_Service_Intitiative.pdf',
    publishedOn:null, verifiedOn:'2026-08-09', refreshDays:180, status:'historical', kind:'guidance',
    note:'Historical operational guidance describes facility and district grievance routes. It does not confirm a local contact or deadline.' },
  { id:'delhi-grievance', version:1, schemaVersion:1, jurisdiction:'delhi', authority:'Delhi Department of Health and Family Welfare',
    title:'Health Department Grievance Cell', url:'https://health.delhi.gov.in/health/grievance-cell',
    publishedOn:null, verifiedOn:'2026-08-09', refreshDays:30, status:'reference', kind:'channel',
    note:'The page identifies the State Health Agency grievance cell. Confirm whether it handles the facility and issue before using this route.' },
  { id:'delhi-dghs', version:1, schemaVersion:1, jurisdiction:'delhi', authority:'Directorate General of Health Services, Delhi',
    title:'Directorate General of Health Services', url:'https://health.delhi.gov.in/health/directorate-general-health-services',
    publishedOn:null, verifiedOn:'2026-08-09', refreshDays:90, status:'reference', kind:'procurement',
    note:'Describes departmental and procurement functions. This page is not a stock lookup or complaint submission form.' },
  { id:'tn-grievance-guide', version:1, schemaVersion:1, jurisdiction:'tamil-nadu', authority:'National Health Mission, Tamil Nadu',
    title:'Guidelines for Establishing Grievance Redressal and Health Help Line', url:'https://nhm.tn.gov.in/wp-content/uploads/2026/Guidelines/Grievance%20Redressal/Grievance%20Redressal.pdf',
    publishedOn:null, verifiedOn:'2026-08-09', refreshDays:90, status:'historical', kind:'guidance',
    note:'Historical guidance describes facility help desks. Current contact details and availability are unverified.' },
  { id:'mmc-charter', version:1, schemaVersion:1, jurisdiction:'tamil-nadu', authority:'Madras Medical College',
    title:'Madras Medical College Citizen Charter', url:'https://mmc.tn.gov.in/en/aboutus/citizen-charter/',
    publishedOn:null, verifiedOn:'2026-08-09', refreshDays:60, status:'unverified', kind:'channel',
    note:'The indexed charter describes written grievances at the RMO office. The page could not be opened during review. Confirm applicability at the facility.' },
  { id:'delhi-pgms', version:1, schemaVersion:1, jurisdiction:'delhi', authority:'Government of NCT of Delhi',
    title:'Public Grievance Redress and Monitoring System', url:'https://pgms.delhi.gov.in/',
    publishedOn:null, verifiedOn:'2026-08-09', refreshDays:30, status:'unverified', kind:'channel',
    note:'The indexed portal describes Delhi government service grievances. The page could not be opened during review. Confirm the hospital is under Delhi administration.' },
  { id:'tn-cm-helpline', version:1, schemaVersion:1, jurisdiction:'tamil-nadu', authority:'Tamil Nadu e-Governance Agency',
    title:'Tamil Nadu CM Helpline grievance portal', url:'https://cmhelpline.tnega.org/portal/en/home',
    publishedOn:null, verifiedOn:'2026-08-09', refreshDays:30, status:'reference', kind:'channel',
    note:'The state helpline describes routing government service grievances to departments. Confirm the facility is under state administration before submitting externally.' },
];
export const STATUSES = ['reference','historical','unverified','conflicting','unavailable','retired'];
export function validDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
}
export function validateSource(s) {
  const hosts = ['www.nhm.gov.in','nhm.gov.in','health.delhi.gov.in','nhm.tn.gov.in','mmc.tn.gov.in','pgms.delhi.gov.in','cmhelpline.tnega.org'];
  try {
    const url = new URL(s.url);
    const seed=SOURCES.find(r => r.id === s.id);
    const safeText=v => typeof v === 'string' && v.length > 0 && v.length <= 300 && !/[<>@\n\r]|\d{7,}/.test(v);
    return Boolean(seed && s.jurisdiction === seed.jurisdiction && s.authority === seed.authority &&
      url.hostname === new URL(seed.url).hostname && (!url.search || url.search === new URL(seed.url).search) && !url.hash &&
      /^[a-z0-9][a-z0-9-]{0,79}$/.test(s.id) && s.schemaVersion === 1 &&
      Number.isSafeInteger(s.version) && s.version > 0 && ['national','delhi','tamil-nadu'].includes(s.jurisdiction) &&
      safeText(s.title) && typeof s.authority === 'string' && s.authority.length > 0 &&
      url.protocol === 'https:' && hosts.includes(url.hostname) && !url.username && !url.password && !url.port &&
      (s.publishedOn === null || validDate(s.publishedOn)) && validDate(s.verifiedOn) &&
      (!s.publishedOn || s.publishedOn <= s.verifiedOn) && Number.isInteger(s.refreshDays) && s.refreshDays >= 1 && s.refreshDays <= 365 &&
      STATUSES.includes(s.status) && s.kind === seed.kind && safeText(s.note));
  } catch { return false; }
}
export function freshness(s,today = new Date().toISOString().slice(0,10)) {
  if (!validateSource(s) || !validDate(today) || s.verifiedOn > today) return 'unverified';
  if (['conflicting','unavailable','retired','unverified'].includes(s.status)) return s.status;
  if ((Date.parse(today)-Date.parse(s.verifiedOn))/86400000 > s.refreshDays) return 'stale';
  return s.status;
}
export function searchSources(sources = SOURCES,{ query='',state='',kind='' } = {}) {
  const terms=String(query).toLowerCase().trim().split(/\s+/).filter(Boolean);
  return sources.filter(validateSource).filter(s => (!state || s.jurisdiction === 'national' || s.jurisdiction === state) &&
    (!kind || s.kind === kind) && terms.every(t => [s.id,s.title,s.authority,s.jurisdiction,s.kind,s.note].join(' ').toLowerCase().includes(t)))
    .sort((a,b) => a.id.localeCompare(b.id));
}
export function mergeSources(base,updates) {
  const map=new Map(base.map(s => [s.id,s]));
  for (const s of updates.filter(validateSource)) {
    const old=map.get(s.id);
    if (old && (old.jurisdiction !== s.jurisdiction || old.authority !== s.authority)) continue;
    if (!old || s.version > old.version) map.set(s.id,s);
  }
  return [...map.values()];
}
export function cleanDraft(input = {}) {
  const known=(obj,k) => typeof k === 'string' && Object.hasOwn(obj,k);
  return {
    state:known(STATES,input.state) ? input.state : '',
    category:known(CATEGORIES,input.category) ? input.category : '',
    date:validDate(input.date) ? input.date : '',
    checks:Object.keys(CHECKS).filter(k => Array.isArray(input.checks) && input.checks.includes(k)),
    evidence:Object.keys(EVIDENCE).filter(k => Array.isArray(input.evidence) && input.evidence.includes(k)),
  };
}
export function buildSummary(input,sources = SOURCES,today = new Date().toISOString().slice(0,10)) {
  const d=cleanDraft(input);
  return ['Medicine availability enquiry — '+today,'Resident observation, unverified. No clinical or eligibility decision.',
    'State: '+(STATES[d.state] || 'Not selected'),'Category: '+(CATEGORIES[d.category] || 'Not selected'),
    'Observation date: '+(d.date || 'Not provided'),'Evidence inventory: '+(d.evidence.map(k => EVIDENCE[k]).join(', ') || 'None selected'),
    'Checklist',...Object.entries(CHECKS).map(([k,v]) => (d.checks.includes(k)?'[x] ':'[ ] ')+v),
    'Official references',...searchSources(sources,{ state:d.state }).map(s =>
      s.title+' | '+s.authority+' | '+s.jurisdiction+' | published '+(s.publishedOn || 'unknown')+
      ' | checked '+s.verifiedOn+' | '+freshness(s,today)+' | '+s.url),
    'Consult the prescribing clinician for treatment decisions. This summary has not been submitted.'].join('\n');
}
