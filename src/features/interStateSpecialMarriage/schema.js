/**
 * @file schema.js
 * @description Domain constants, enumerations, and validation helpers for
 * Issue #6929: Marriage Registration Across State and Special Marriage Procedures.
 */

export const DEFAULT_REFERENCE_DATE = '2026-12-30';
export const AGING_AFTER_DAYS = 90;
export const STALE_AFTER_DAYS = 180;
export const SCHEMA_VERSION = '1.0.0';
export const CATALOG_RULE_VERSION = 'ISSM-2026.12.1';

export const GOVERNANCE_TIERS = Object.freeze({
  CENTRAL: 'central',
  STATE: 'state',
  DISTRICT: 'district',
  LOCAL_BODY: 'local_body',
});

export const GOVERNANCE_TIER_LABELS = Object.freeze({
  central: 'Central Statute / National Directory',
  state: 'State / UT Government Rules & Portal',
  district: 'District Marriage Officer / Registrar',
  local_body: 'Local Body (Municipal / Panchayat / Cantonment)',
});

export const PROCEDURE_TYPES = Object.freeze({
  SMA_CHAPTER_2: 'sma_chapter_2',
  SMA_CHAPTER_3: 'sma_chapter_3',
  HMA_SECTION_8: 'hma_section_8',
  OTHER_STATE_ACT: 'other_state_act',
  FOREIGN_MARRIAGE_AWARENESS: 'foreign_marriage_awareness',
});

export const LOCAL_BODY_TYPES = Object.freeze([
  { id: 'municipal_corporation', label: 'Municipal Corporation / Metro Ward' },
  { id: 'municipality_council', label: 'Municipality / Town Council' },
  { id: 'gram_panchayat', label: 'Gram Panchayat / Rural Block' },
  { id: 'cantonment_board', label: 'Cantonment Board' },
  { id: 'unsure_local_body', label: 'Unsure / Confirm with District Registrar' },
]);

export const RESIDENCY_DURATIONS = Object.freeze([
  {
    id: 'at_least_30_days',
    label: 'At least one party resided 30+ days immediately before notice',
    meetsSmaNoticeThreshold: true,
  },
  {
    id: 'less_than_30_days',
    label: 'Neither party has completed 30 days in this district yet',
    meetsSmaNoticeThreshold: false,
  },
  {
    id: 'unsure_duration',
    label: 'Unsure / need to verify residence proof dates',
    meetsSmaNoticeThreshold: null,
  },
]);

export const DATA_QUALITY_STATUSES = Object.freeze({
  VERIFIED: 'verified',
  AGING: 'aging',
  STALE: 'stale',
  INCOMPLETE: 'incomplete',
  CONFLICTING: 'conflicting',
  UNAVAILABLE: 'unavailable',
});

export const TRACKER_STATUSES = Object.freeze([
  { id: 'preparing_docs', label: 'Preparing Documents (Pre-Filing)' },
  { id: 'notice_submitted', label: 'Notice Submitted (Awaiting Acknowledgement)' },
  { id: 'waiting_30_day_window', label: 'In 30-Day Statutory Notice Window' },
  { id: 'other_district_pending', label: 'Awaiting Other-District Notice Confirmation' },
  { id: 'objection_or_inquiry', label: 'Objection / Officer Inquiry Pending' },
  { id: 'deficiency_returned', label: 'Returned for Deficiency / Correction' },
  { id: 'appointment_scheduled', label: 'Solemnisation / Signing Appointment Set' },
  { id: 'certificate_issued', label: 'Certificate Issued (Locally Noted)' },
  { id: 'refusal_appeal_window', label: 'Refusal Order — Check 30-Day Appeal Window' },
]);

export const CORRECTION_ISSUE_TYPES = Object.freeze([
  { id: 'broken_or_moved_url', label: 'Official link broken or redirected' },
  { id: 'outdated_rule_version', label: 'Rule version, notice rule, or form changed' },
  { id: 'conflicting_district_practice', label: 'Conflicting district/local-body practice reported' },
  { id: 'portal_downtime', label: 'Official portal unavailable / offline' },
  { id: 'jurisdiction_gap', label: 'Missing state/UT or local-body authority mapping' },
  { id: 'translation_or_clarity', label: 'Translation or plain-language clarity issue' },
]);

export const ALLOWED_OFFICIAL_HOSTS = Object.freeze([
  'www.indiacode.nic.in',
  'indiacode.nic.in',
  'services.india.gov.in',
  'igod.gov.in',
  'edistrict.delhigovt.nic.in',
  'revenue.delhi.gov.in',
  'www.igrmaharashtra.gov.in',
  'igrmaharashtra.gov.in',
  'aaplesarkar.mahaonline.gov.in',
  'portal.mcgm.gov.in',
  'kaveri.karnataka.gov.in',
  'tnreginet.gov.in',
  'ksmart.lsgkerala.gov.in',
  'pearl.registration.kerala.gov.in',
  'igrsup.gov.in',
  'enagar.gujarat.gov.in',
  'rgmwb.gov.in',
  'registration.telangana.gov.in',
  'pehchan.raj.nic.in',
  'pgportal.gov.in',
  'rtionline.gov.in',
  'nalsa.gov.in',
  'ecourts.gov.in',
  'digilocker.gov.in',
]);

export function isValidIsoDate(value) {
  if (typeof value !== 'string') return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return false;
  return date.toISOString().slice(0, 10) === value;
}

export function daysBetweenIsoDates(fromIso, toIso) {
  if (!isValidIsoDate(fromIso) || !isValidIsoDate(toIso)) return null;
  const start = new Date(`${fromIso}T00:00:00Z`).getTime();
  const end = new Date(`${toIso}T00:00:00Z`).getTime();
  return Math.floor((end - start) / 86400000);
}
