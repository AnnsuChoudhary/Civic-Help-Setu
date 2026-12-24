import { evaluateSourceFreshness, isIsoDate, isOfficialGovUrl, scanSensitiveConsultationInput,
  submitHumanReviewItem } from '../../services/environmentalConsultationService';

export const crzTabs = { en: 'CRZ & fishing', hi: 'सीआरज़ेड और मत्स्य', ta: 'கடற்கரை மற்றும் மீன்பிடி', bn: 'উপকূল ও মৎস্য' };
export const verified = '2026-12-23';
export const national = [
  { title: 'MoEFCC · CRZ Notification 2019 · G.S.R. 37(E)', date: '2019-01-18',
    url: 'https://tnsczma.tn.gov.in/assets/images/2019crz-english.pdf' },
  { title: 'MoEFCC · Gazette amendment S.O. 5495(E) · see paragraph 7 changes', date: '2022-11-24',
    url: 'https://egazette.gov.in/WriteReadData/2022/240560.pdf' }
];
export const regions = {
  Maharashtra: {
    authority: 'Maharashtra Coastal Zone Management Authority',
    districts: ['Raigad', 'Ratnagiri'],
    plan: { title: 'MoEFCC · five-district CZMP approval', date: '2023-08-25',
      url: 'https://mczma.gov.in/sites/default/files/MoEFCC%20CZMP%20Approval%20Letter%2025082023_3.pdf' },
    maps: 'https://mczma.gov.in/',
    hearings: { Raigad: { title: 'MPCB · draft plan hearing (historical)', date: '2020-03-11',
      url: 'https://mpcb.gov.in/index.php/en/node/5534' } }
  },
  Kerala: {
    authority: 'Kerala Coastal Zone Management Authority',
    districts: ['Ernakulam', 'Alappuzha'],
    plan: { title: 'Kerala DoECC · CZMP approval date recorded in the state procedure', date: '2024-10-16',
      url: 'https://envt.kerala.gov.in/wp-content/uploads/2025/02/SoP-CRZ-NOTIFICATION-2019-DOECC.pdf' },
    maps: 'https://www.keralaczma.gov.in/index.php/zone-maps/coastal-zone-maps-2019'
  }
};

function safeSource(url) {
  if (!isOfficialGovUrl(url)) return false;
  const parsed = new URL(url);
  return !parsed.username && !parsed.password;
}

export function lookup(state, district, data = regions) {
  const region = Object.hasOwn(data, state) && data[state];
  if (!region || !Array.isArray(region.districts)) return { error: 'missing' };
  if (!district || region.districts.filter(d => d === district).length > 1) return { error: 'ambiguous' };
  if (!region.districts.includes(district) || !safeSource(region.maps) || !region.plan || !region.authority) return { error: 'missing' };
  const sources = [...national, region.hearings?.[district], region.plan].filter(Boolean);
  if (sources.some(s => !safeSource(s.url) || !s.title || !isIsoDate(s.date) ||
      new Date(s.date).toISOString().slice(0, 10) !== s.date)) return { error: 'missing' };
  sources.sort((a, b) => a.date.localeCompare(b.date));
  return { state, district, authority: region.authority, maps: region.maps, sources, checked: verified,
    validity: { approval: region.plan.date, end: null, commentDeadline: null },
    version: JSON.stringify([state, district, verified, region.authority, region.maps, sources]) };
}

export function freshness(record, now = new Date()) {
  return evaluateSourceFreshness(record.checked, now).freshness;
}

export const blank = { category: 'access', stage: 'collect', evidence: '', observation: '', request: '', notes: '',
  checks: [], uncertainty: 'unknown' };

export function safeDraft(d) {
  return ['access', 'livelihood'].includes(d?.category) &&
    ['collect', 'compare', 'draft', 'follow'].includes(d.stage) &&
    ['unknown', 'ambiguous', 'failed', 'conflict', 'compared'].includes(d.uncertainty) &&
    Array.isArray(d.checks) && d.checks.length <= 3 && d.checks.every(i => [0, 1, 2].includes(i)) &&
    ['observation', 'request', 'notes', 'evidence'].every(k => typeof d[k] === 'string' && d[k].length <= 800 &&
      !scanSensitiveConsultationInput(d[k]).blocked && !/biometric|fingerprint|(?:\d[ -]*){10}/i.test(d[k]));
}

export function restore(text, record) {
  const { schema, state, district, version, draft } = JSON.parse(text);
  if (schema !== 1 || state !== record.state || district !== record.district || !safeDraft(draft)) throw Error();
  const changed = version !== record.version;
  const clean = Object.fromEntries(Object.keys(blank).map(k => [k, draft[k]]));
  return { changed, draft: changed ? { ...clean, checks: [], stage: 'compare', uncertainty: 'unknown' } : clean };
}

export function queue(record, type, storage) {
  const reasons = { incomplete_record: 'Check location and matching map sheet', correction: 'Check district plan reference',
    source_conflict: 'Compare amendment and conflicting official sources' };
  if (!Object.hasOwn(reasons, type) || !record.sources) return { ok: false };
  return submitHumanReviewItem({
    jurisdictionCode: 'CRZ-' + record.state + '-' + record.district,
    targetType: type, impactDomain: 'livelihood', officialSourceUrl: record.sources.at(-1).url,
    summary: record.district + ' · ' + reasons[type] + ' · ' + record.checked
  }, storage);
}
