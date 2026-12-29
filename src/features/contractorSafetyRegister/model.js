import { INDIAN_STATES_AND_UTS } from '../../data/jurisdictions.js';
import { istDay, parseDay } from '../../services/issue2356ScholarshipAlertService.js';
import { authorities } from './catalog.js';

export const kinds = {
  incident: 'Published incident',
  'corrective-action': 'Corrective action',
  inspection: 'Inspection update',
  violation: 'Authority-published violation',
  'repeat-violation': 'Authority-published repeat violation',
  closure: 'Published closure',
};
export const recordStates = ['current', 'withdrawn', 'conflicting', 'incomplete'];
export const categories = ['site-access', 'fall-protection', 'equipment', 'excavation', 'traffic', 'other'];
export const categoryLabels = {
  'site-access': 'Site access and barriers', 'fall-protection': 'Work at height',
  equipment: 'Equipment or machinery', excavation: 'Excavation',
  traffic: 'Traffic near works', other: 'Other visible concern',
};
export const measures = {
  'not-stated': 'Not stated in the record', isolation: 'Restrict access',
  repair: 'Repair or replacement', reinspection: 'Reinspection',
  training: 'Training or briefing', 'traffic-control': 'Traffic controls', other: 'Other published action',
};
export const reportStates = ['pending', 'published', 'rejected'];
export const flagReasons = {
  broken: 'Source link unavailable', changed: 'Source changed', conflict: 'Conflicting record',
};
export const today = () => istDay(new Date());
const code = v => typeof v === 'string' && /^[A-Z0-9][A-Z0-9/_-]{1,31}$/.test(v) &&
  /\d/.test(v) && !/\d{8}/.test(v) &&
  !/(OTP|PASSWORD|AADHAAR|AADHAR|PAN|PHONE|BANK|TOKEN|SECRET)/i.test(v);
const place = v => typeof v === 'string' && /^[\p{L}][\p{L} .'-]{0,59}$/u.test(v) &&
  v === v.trim() && !/ {2,}/.test(v) &&
  !/\b(otp|password|aadhaar|aadhar|phone|bank|token|secret)\b/i.test(v);
const exact = (obj, keys) => !!obj && typeof obj === 'object' && !Array.isArray(obj) &&
  Object.keys(obj).sort().join() === [...keys].sort().join();
export function validLocation(loc) {
  return !!loc && INDIAN_STATES_AND_UTS.includes(loc.state) &&
    (loc.district === '' || place(loc.district)) &&
    (loc.municipality === '' || (!!loc.district && place(loc.municipality)));
}
export function jurisdiction(loc) {
  return [loc.state, loc.district, loc.municipality].filter(Boolean).join(' / ');
}
export function sourceLink(raw, authority) {
  try {
    const u = new URL(raw);
    return typeof raw === 'string' && raw.length <= 500 && u.protocol === 'https:' &&
      !u.port && !u.username && !u.password && !u.search && !u.hash &&
      authorities[authority]?.hosts.includes(u.hostname) && !/\d{8,}|@/.test(u.pathname) ? u.href : '';
  } catch { return ''; }
}
const officialKeys = [
  'authority', 'state', 'district', 'municipality', 'documentRef', 'contractRef',
  'contractorRef', 'incidentRef', 'kind', 'category', 'measure', 'sourceUrl', 'published', 'effective',
  'recordState', 'version', 'previousId', 'relatedId', 'confirmed',
];
export function validOfficial(input, day = today()) {
  if (!exact(input, officialKeys) || !validLocation(input) ||
      !Object.hasOwn(authorities, input.authority) ||
      (authorities[input.authority].scope !== 'India' && authorities[input.authority].scope !== input.state) ||
      ![input.documentRef, input.contractRef, input.incidentRef].every(code) ||
      (input.contractorRef !== '' && !code(input.contractorRef)) ||
      !Object.hasOwn(kinds, input.kind) || !categories.includes(input.category) ||
      !Object.hasOwn(measures, input.measure) || !recordStates.includes(input.recordState) ||
      !sourceLink(input.sourceUrl, input.authority) || !parseDay(input.published) || input.published > day ||
      (input.effective !== '' && !parseDay(input.effective)) ||
      !Number.isSafeInteger(input.version) || input.version < 1 || input.version > 100 ||
      (input.version === 1 ? input.previousId !== '' : !validId(input.previousId)) ||
      (input.relatedId !== '' && !validId(input.relatedId)) || input.confirmed !== true) return false;
  if (['corrective-action', 'closure', 'repeat-violation'].includes(input.kind) && !input.relatedId) return false;
  return input.kind !== 'repeat-violation' || !!input.contractorRef;
}
export function validId(id) { return typeof id === 'string' && /^[a-f0-9]{64}$/.test(id); }
export function validPublicRecord(row, day = today()) {
  if (!row || !validId(row.id) || !validId(row.seriesId) || !parseDay(row.checked) ||
      row.checked > day || typeof row.superseded !== 'boolean' ||
      typeof row.verifiedAt !== 'string' || !Number.isFinite(Date.parse(row.verifiedAt)) ||
      new Date(row.verifiedAt).toISOString() !== row.verifiedAt || istDay(row.verifiedAt) !== row.checked) return false;
  const input = { ...row };
  for (const key of ['id', 'seriesId', 'checked', 'verifiedAt', 'superseded']) delete input[key];
  return validOfficial({ ...input, confirmed: true }, day);
}
export function validObservation(input, day = today()) {
  return validObservationDraft(input, day) && !!input.state && !!input.district && !!input.observedOn && input.consent === true;
}
export function validObservationDraft(input, day = today()) {
  return exact(input, ['state', 'district', 'municipality', 'category', 'observedOn', 'consent']) &&
    typeof input.consent === 'boolean' &&
    (input.state === '' ? input.district === '' && input.municipality === '' : validLocation(input)) &&
    categories.includes(input.category) && (input.observedOn === '' || (!!parseDay(input.observedOn) && input.observedOn <= day));
}
export function validPublicReport(row, day = today()) {
  if (row?.type === 'source-flag') {
    return row.status === 'pending' && validId(row.id) && validId(row.recordId) &&
      Object.hasOwn(flagReasons, row.reason) && validLocation(row) && Number.isFinite(Date.parse(row.submittedAt));
  }
  if (!row || !validId(row.id) || !reportStates.includes(row.status) ||
      typeof row.submittedAt !== 'string' || !Number.isFinite(Date.parse(row.submittedAt)) ||
      (row.reviewedAt && !Number.isFinite(Date.parse(row.reviewedAt)))) return false;
  const { state, district, municipality, category, observedOn } = row;
  return validObservation({ state, district, municipality, category, observedOn, consent: true }, day);
}
export function sameScope(a, b) {
  return a.authority === b.authority && a.state === b.state && a.district === b.district &&
    a.municipality === b.municipality && a.contractRef === b.contractRef;
}
export function validRelation(input, related) {
  if (!input.relatedId) return true;
  if (!related || related.authority !== input.authority || related.state !== input.state ||
      related.district !== input.district || related.municipality !== input.municipality) return false;
  if (input.kind === 'repeat-violation') {
    return ['violation', 'repeat-violation'].includes(related.kind) &&
      input.contractorRef === related.contractorRef && input.incidentRef !== related.incidentRef;
  }
  if (!sameScope(input, related)) return false;
  if (['corrective-action', 'closure'].includes(input.kind)) {
    return ['incident', 'violation', 'repeat-violation', 'corrective-action'].includes(related.kind) &&
      input.incidentRef === related.incidentRef;
  }
  return input.incidentRef === related.incidentRef;
}
export function freshness(record, day = today()) {
  if (!parseDay(record.checked) || record.checked > day) return 'Verification date unavailable';
  if (record.superseded) return 'Superseded';
  if (record.recordState !== 'current') return record.recordState;
  if (record.effective && record.effective > day) return 'Not effective yet';
  return Date.parse(day) - Date.parse(record.checked) > 90 * 86400000 ? 'Stale source' : 'Source checked';
}
export function selectRecords(records, filters) {
  const query = (filters.query || '').trim().toLowerCase();
  return records.filter(r => (!filters.state || r.state === filters.state) &&
    (!filters.district || r.district.toLowerCase() === filters.district.trim().toLowerCase()) &&
    (!filters.municipality || r.municipality.toLowerCase() === filters.municipality.trim().toLowerCase()) &&
    (!filters.kind || r.kind === filters.kind) &&
    (!filters.authority || r.authority === filters.authority) &&
    [r.documentRef, r.contractRef, r.contractorRef, r.incidentRef, r.state, r.district,
      r.municipality, kinds[r.kind], authorities[r.authority]?.name].join(' ').toLowerCase().includes(query))
    .sort((a, b) => (filters.sort === 'oldest' ? a.published.localeCompare(b.published) :
      b.published.localeCompare(a.published)) || a.id.localeCompare(b.id));
}
export function observationSummary(o) {
  return [o.observedOn, jurisdiction(o), categoryLabels[o.category], 'Community observation · unverified'].join(' · ');
}
export function officialSummary(r, day = today()) {
  return [
    kinds[r.kind] + ' · ' + freshness(r, day), authorities[r.authority]?.name,
    jurisdiction(r), categoryLabels[r.category], 'Action ' + measures[r.measure],
    'Contract ' + r.contractRef, 'Document ' + r.documentRef,
    'Incident ' + r.incidentRef, r.contractorRef && 'Public contractor reference ' + r.contractorRef,
    'Version ' + r.version, 'Published ' + r.published, 'Verified ' + r.verifiedAt,
    'Effective ' + (r.effective || 'unavailable'), r.sourceUrl,
  ].filter(Boolean).join(' · ');
}
export function emptyOfficial() {
  return {
    authority: 'cpwd', state: '', district: '', municipality: '', documentRef: '',
    contractRef: '', contractorRef: '', incidentRef: '', kind: 'incident', category: 'site-access', measure: 'not-stated', sourceUrl: '',
    published: '', effective: '', recordState: 'current', version: 1, previousId: '',
    relatedId: '', confirmed: false,
  };
}
export function emptyObservation() {
  return { state: '', district: '', municipality: '', category: 'site-access', observedOn: '', consent: false };
}
