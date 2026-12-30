export const JURISDICTIONS = { central:'Central government', delhi:'Delhi government', 'tamil-nadu':'Tamil Nadu government' };
export const FACILITIES = {
  'aiims-delhi':{ name:'AIIMS New Delhi', jurisdiction:'central' },
  'delhi-state':{ name:'Delhi government hospitals', jurisdiction:'delhi' },
  'rgggh-chennai':{ name:'Rajiv Gandhi Government General Hospital, Chennai', jurisdiction:'tamil-nadu' },
};
export const TYPES = { booking:'Appointment', token:'Token process', schedule:'Department schedule', accessibility:'Accessibility', grievance:'Grievance' };
export const DEPARTMENTS = { general:'General OPD', surgery:'Surgery', medicine:'General Medicine', other:'Other / not specified' };
export const ISSUES = { unclear:'Unclear appointment information', token:'Token process question', schedule:'Schedule discrepancy',
  access:'Accessibility information gap', source:'Source correction' };
export const CHECKS = { facility:'Confirm the hospital and department', channel:'Check the official booking or walk-in channel',
  schedule:'Confirm the current department schedule and holiday changes', access:'Ask about accessibility support if needed',
  complaint:'Locate the hospital grievance channel if the issue remains unresolved' };
export const EVIDENCE = { notice:'Public schedule notice', response:'Written enquiry response', receipt:'Redacted appointment acknowledgement' };
export const STATUSES = ['reference','historical','unverified','conflicting','unavailable','retired'];
export const SOURCES = [
  { id:'aiims-booking',schemaVersion:1,version:1,facility:'aiims-delhi',jurisdiction:'central',authority:'AIIMS New Delhi',
    title:'Online OPD appointment',type:'booking',department:'other',
    url:'https://www.aiims.edu/index.php/en/2015-01-23-06-34-59/2021-02-02-05-28-34',
    destination:'https://ors.gov.in/',publishedOn:null,updatedOn:'2023-05-06',checkedOn:'2026-08-09',refreshDays:30,status:'historical',
    detail:'AIIMS links to ORS for appointments. Participation and available slots must be confirmed on the official portal.' },
  { id:'aiims-surgery',schemaVersion:1,version:1,facility:'aiims-delhi',jurisdiction:'central',authority:'AIIMS New Delhi',
    title:'Surgery OPD workflow',type:'schedule',department:'surgery',
    url:'https://www.aiims.edu/index.php/en/opd-workflow_surg',destination:null,publishedOn:null,updatedOn:'2025-06-06',
    checkedOn:'2026-08-09',refreshDays:30,status:'historical',
    detail:'The page lists morning registration from 8 to 11 am and afternoon clinic registration from 1:30 to 2:30 pm. Units and clinics differ. Confirm before travelling.' },
  { id:'aiims-grievance',schemaVersion:1,version:1,facility:'aiims-delhi',jurisdiction:'central',authority:'AIIMS New Delhi',
    title:'AIIMS complaints and grievances',type:'grievance',department:'other',
    url:'https://www.aiims.edu/index.php/en/component/content/article?id=233',destination:null,publishedOn:null,updatedOn:null,
    checkedOn:'2026-08-09',refreshDays:60,status:'unverified',
    detail:'The indexed page refers to the Duty Officer in the Control Room. The page could not be opened during review. Confirm at the hospital.' },
  { id:'delhi-registration',schemaVersion:1,version:1,facility:'delhi-state',jurisdiction:'delhi',authority:'Delhi Department of Health and Family Welfare',
    title:'Online OPD registration',type:'booking',department:'other',
    url:'https://health.delhi.gov.in/health/online-opd-registration',destination:null,publishedOn:'2022-11-25',updatedOn:null,
    checkedOn:'2026-08-09',refreshDays:30,status:'historical',
    detail:'The department page links to Delhi State Health Mission. Confirm the current registration route and participating hospital.' },
  { id:'aiims-access',schemaVersion:1,version:1,facility:'aiims-delhi',jurisdiction:'central',authority:'AIIMS New Delhi',
    title:'AIIMS citizen charter and enquiry information',type:'accessibility',department:'other',
    url:'https://aiims.edu/index.php/en/citizen-charter?id=114',destination:null,publishedOn:null,updatedOn:null,
    checkedOn:'2026-08-09',refreshDays:60,status:'unverified',
    detail:'The charter describes OPD enquiry desks and social guides. Confirm current accessibility arrangements with the facility.' },
  { id:'rgggh-charter',schemaVersion:1,version:1,facility:'rgggh-chennai',jurisdiction:'tamil-nadu',authority:'Madras Medical College',
    title:'Madras Medical College citizen charter',type:'grievance',department:'other',
    url:'https://mmc.tn.gov.in/en/aboutus/citizen-charter/',destination:null,publishedOn:null,updatedOn:null,
    checkedOn:'2026-08-09',refreshDays:60,status:'unverified',
    detail:'The indexed charter describes written grievances at the RMO office for the institution and affiliates. Confirm applicability at the hospital.' },
  { id:'rgggh-tele',schemaVersion:1,version:1,facility:'rgggh-chennai',jurisdiction:'tamil-nadu',authority:'Madras Medical College',
    title:'Rajiv Gandhi hospital teleconsultation schedule',type:'schedule',department:'other',
    url:'https://mmc.tn.gov.in/en/teaching-hospitals/telemedicine/',destination:null,publishedOn:null,updatedOn:null,
    checkedOn:'2026-08-09',refreshDays:30,status:'unverified',
    detail:'The indexed page lists department-specific teleconsultation days. The page could not be opened during review. Confirm directly; this is not an in-person OPD schedule.' },
  { id:'aiims-walk-in',schemaVersion:1,version:1,facility:'aiims-delhi',jurisdiction:'central',authority:'AIIMS New Delhi',
    title:'Walk-in OPD registration memorandum',type:'token',department:'other',
    url:'https://www.aiims.edu/images/pdf/notice/director2-14-12-24.pdf',destination:null,publishedOn:null,updatedOn:null,
    checkedOn:'2026-08-09',refreshDays:30,status:'historical',
    detail:'A March 2024 memorandum describes the walk-in registration process and exception counters. Confirm current token and exception arrangements with the hospital.' },
  { id:'delhi-grievance',schemaVersion:1,version:1,facility:'delhi-state',jurisdiction:'delhi',authority:'Government of NCT of Delhi',
    title:'Delhi Public Grievance Redress and Monitoring System',type:'grievance',department:'other',
    url:'https://pgms.delhi.gov.in/',destination:null,publishedOn:null,updatedOn:null,
    checkedOn:'2026-08-09',refreshDays:30,status:'unverified',
    detail:'The indexed portal covers Delhi government departments. The live page could not be opened during review. Confirm hospital administration before using it.' },
  { id:'tn-grievance',schemaVersion:1,version:1,facility:'rgggh-chennai',jurisdiction:'tamil-nadu',authority:'Tamil Nadu e-Governance Agency',
    title:'Tamil Nadu CM Helpline grievance portal',type:'grievance',department:'other',
    url:'https://cmhelpline.tnega.org/portal/en/home',destination:null,publishedOn:null,updatedOn:null,
    checkedOn:'2026-08-09',refreshDays:30,status:'reference',
    detail:'The state portal describes routing government service grievances to departments. Confirm applicability to the hospital before submitting externally.' },
];
export function validDate(d) {
  return typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) &&
    new Date(d).toISOString().slice(0,10) === d;
}
export function validateSource(s) {
  try {
    const seed=SOURCES.find(x => x.id === s.id);
    const safe=v => typeof v === 'string' && v.length > 0 && v.length <= 400 && !/[<>@\n\r]|\d{7,}/.test(v);
    const url=new URL(s.url);
    return Boolean(seed && s.schemaVersion === 1 && Number.isSafeInteger(s.version) && s.version > 0 &&
      Object.hasOwn(FACILITIES,s.facility) && FACILITIES[s.facility].jurisdiction === s.jurisdiction &&
      s.facility === seed.facility && s.jurisdiction === seed.jurisdiction && s.authority === seed.authority &&
      s.type === seed.type && s.department === seed.department && s.destination === seed.destination &&
      url.protocol === 'https:' && url.hostname === new URL(seed.url).hostname && !url.username && !url.password && !url.port &&
      !url.hash && (!url.search || url.search === new URL(seed.url).search) && safe(s.title) && safe(s.detail) &&
      (s.publishedOn === null || validDate(s.publishedOn)) && (s.updatedOn === null || validDate(s.updatedOn)) &&
      validDate(s.checkedOn) && (!s.publishedOn || s.publishedOn <= s.checkedOn) && (!s.updatedOn || s.updatedOn <= s.checkedOn) &&
      (!s.publishedOn || !s.updatedOn || s.publishedOn <= s.updatedOn) &&
      Number.isInteger(s.refreshDays) && s.refreshDays >= 1 && s.refreshDays <= 365 && STATUSES.includes(s.status));
  } catch { return false; }
}
export function freshness(s,today=new Date().toISOString().slice(0,10)) {
  if (!validateSource(s) || !validDate(today) || s.checkedOn > today) return 'unverified';
  if (['unverified','conflicting','unavailable','retired'].includes(s.status)) return s.status;
  if ((Date.parse(today)-Date.parse(s.checkedOn))/86400000 > s.refreshDays) return 'stale';
  return s.status;
}
export function mergeSources(updates=[]) {
  const map=new Map(SOURCES.map(s => [s.id,s]));
  for (const s of updates.filter(validateSource)) if (s.version > map.get(s.id).version) map.set(s.id,s);
  return [...map.values()];
}
export function searchSources(sources=SOURCES,{ query='',jurisdiction='',facility='',type='',department='' } = {}) {
  const terms=String(query).toLowerCase().trim().split(/\s+/).filter(Boolean);
  return sources.filter(validateSource).filter(s => (!jurisdiction || s.jurisdiction === jurisdiction) &&
    (!facility || s.facility === facility) && (!type || s.type === type) && (!department || s.department === department || s.department === 'other') &&
    terms.every(t => [s.id,s.title,s.authority,s.jurisdiction,FACILITIES[s.facility].name,DEPARTMENTS[s.department],TYPES[s.type],s.detail].join(' ').toLowerCase().includes(t)))
    .sort((a,b) => a.id.localeCompare(b.id));
}
const known=(obj,k) => typeof k === 'string' && Object.hasOwn(obj,k);
export function cleanDraft(d={}) {
  return { jurisdiction:known(JURISDICTIONS,d.jurisdiction) ? d.jurisdiction : '',
    facility:known(FACILITIES,d.facility) && (!d.jurisdiction || FACILITIES[d.facility].jurisdiction === d.jurisdiction) ? d.facility : '',
    department:known(DEPARTMENTS,d.department) ? d.department : '', category:known(ISSUES,d.category) ? d.category : '',
    date:validDate(d.date) ? d.date : '',
    checks:Object.keys(CHECKS).filter(k => Array.isArray(d.checks) && d.checks.includes(k)),
    evidence:Object.keys(EVIDENCE).filter(k => Array.isArray(d.evidence) && d.evidence.includes(k)) };
}
export function buildSummary(draft,sources=SOURCES,today=new Date().toISOString().slice(0,10)) {
  const d=cleanDraft(draft);
  const refs=searchSources(sources,{ jurisdiction:d.jurisdiction,facility:d.facility });
  return ['Hospital appointment enquiry — '+today,'Resident observation, unverified. No appointment or complaint has been submitted.',
    'Jurisdiction: '+(JURISDICTIONS[d.jurisdiction] || 'Not selected'),'Facility: '+(FACILITIES[d.facility]?.name || 'Not selected'),
    'Department: '+(DEPARTMENTS[d.department] || 'Not selected'),'Issue: '+(ISSUES[d.category] || 'Not selected'),
    'Observation date: '+(d.date || 'Not provided'),'Evidence inventory: '+(d.evidence.map(k => EVIDENCE[k]).join(', ') || 'None selected'),
    'Checklist',...Object.entries(CHECKS).map(([k,v]) => (d.checks.includes(k) ? '[x] ' : '[ ] ')+v),
    'Official references',...refs.map(s => [s.title,s.authority,JURISDICTIONS[s.jurisdiction],
      'published '+(s.publishedOn || 'unknown'),'checked '+s.checkedOn,freshness(s,today),s.url].join(' | '))].join('\n');
}
