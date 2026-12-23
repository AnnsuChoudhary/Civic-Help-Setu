// Municipal house-number assignment and official address-correction service navigator (#3197).
// Domain checks are pure functions of the records so they can be read and tested independently.
// Distinguishes postal addresses, property tax / revenue identifiers, and municipal house numbers;
// models local-body variations, ward boundary / delimitation transitions, address normalization,
// duplicate numbering detection, application/inspection status transitions, source freshness/expiry,
// and privacy-safe summaries that never expose private home geolocation or identity documents.
import {
  daysBetween,
  findPersonalIdentifiers,
  formatNumber,
  isIsoDay,
  stateOf,
  val,
} from '../../services/recordWorkspaceService.js';

const CHECKED = '2026-12-23';
/** Online municipal circulars or portal checks older than this are flagged for re-checking. */
export const FRESH_DAYS = 180;
/** Default SLA warning threshold when local body notice omits a statutory days count. */
export const DEFAULT_SLA_DAYS = 30;
/** Approximate WGS-84 bounds covering Indian territory to flag accidental home geolocation. */
export const INDIA_LAT_RANGE = [6.0, 38.0];
export const INDIA_LON_RANGE = [68.0, 98.0];

export const LOCAL_BODY_TYPES = {
  municipal_corp: 'Municipal Corporation (Nagar Nigam / Mahanagar Palika)',
  municipality: 'Municipal Council / Municipality / Nagar Palika / Nagar Panchayat',
  cantonment: 'Cantonment Board / Special Township Authority',
  gram_panchayat: 'Gram Panchayat / Rural Local Body',
  development_handoff: 'Development Authority layout awaiting municipal handover',
  other: 'Other statutory local body',
};

export const APPLICATION_ROUTES = {
  state_ulb_portal: 'Official State Urban Local Body (ULB) / e-Nagarpalika portal',
  municipal_ward_counter: 'Zonal or Ward Office Revenue / Assessment counter (with diary receipt)',
  joint_property_assessment: 'Combined Property-Tax Assessment & House-Number Allotment workflow',
  panchayat_secretary: 'Gram Panchayat Secretary / Block Property Register counter',
  grievance_redressal: 'Notified municipal citizen charter / public grievance portal',
  other: 'Other channel printed in local-body circular',
};

export const PROPERTY_ID_KINDS = {
  ptid_assessment: 'Property Tax ID / PTIN / UPIC / Municipal Assessment No.',
  khata_holding: 'Khata / Holding / Ward-Plot Assessment Number',
  survey_khasra: 'Revenue Survey / Khasra / CTS / Plot Number',
  allotment_no: 'Housing Board / Development Authority Allotment Number',
  none_yet: 'No separate property or revenue identifier recorded yet',
};

export const NUMBERING_STATUSES = {
  assigned_verified: 'Assigned and confirmed in official municipal register',
  provisional: 'Provisional / temporary number pending final ward register entry',
  missing_unassigned: 'No official municipal house number assigned yet',
  duplicate_conflict: 'Duplicate house number conflict on same street or block',
  renumbered_delimitation: 'Affected by ward delimitation or municipal renumbering',
  street_mismatch: 'House number exists, but street name / locality entry differs',
  unverified: 'Copied from secondary note; not yet checked against municipal register',
};

export const REQUEST_KINDS = {
  new_assignment: 'New municipal house / door number assignment',
  street_correction: 'Street-name, locality spelling, or lane correction',
  duplicate_resolution: 'Duplicate house-number resolution / disambiguation',
  ward_reassignment: 'Ward transfer / renumbering after boundary delimitation',
  missing_register_entry: 'Restore or enter missing number in municipal assessment roll',
};

export const APPLICATION_STAGES = {
  drafting: 'Preparing checklist & references (not yet submitted)',
  submitted: 'Application submitted (awaiting diary / acknowledgement number)',
  ack_received: 'Acknowledgement / diary reference issued',
  field_inspection_scheduled: 'Site verification / field inspection scheduled',
  field_inspection_done: 'Field inspection completed; awaiting committee/officer order',
  objection_or_deficiency: 'Deficiency memo or boundary/document clarification raised',
  approved_allotted: 'Approved / house number or correction order issued',
  rejected_or_closed: 'Closed, returned, or declined (check written order)',
  unverified: 'Oral update only (no written reference recorded)',
};

/** Valid administrative transitions between application tracking stages. */
export const ALLOWED_APPLICATION_TRANSITIONS = {
  drafting: ['submitted'],
  submitted: ['ack_received', 'objection_or_deficiency', 'rejected_or_closed'],
  ack_received: ['field_inspection_scheduled', 'field_inspection_done', 'objection_or_deficiency', 'approved_allotted', 'rejected_or_closed'],
  field_inspection_scheduled: ['field_inspection_done', 'objection_or_deficiency', 'rejected_or_closed'],
  field_inspection_done: ['approved_allotted', 'objection_or_deficiency', 'rejected_or_closed'],
  objection_or_deficiency: ['submitted', 'ack_received', 'field_inspection_scheduled', 'field_inspection_done', 'approved_allotted', 'rejected_or_closed'],
  approved_allotted: [],
  rejected_or_closed: ['submitted'],
  unverified: ['submitted', 'ack_received', 'field_inspection_scheduled'],
};

export const VERIFICATION_STATES = {
  official_portal_verified: 'Verified on official municipal portal or gazette',
  counter_receipt_held: 'Supported by stamped counter / inspection memo held by applicant',
  unverified_oral: 'Oral counter statement only (not yet verified in writing)',
  conflicting_status: 'Portal, receipt, and ward register show conflicting details',
};

export const NOTICE_KINDS = {
  ward_delimitation: 'Ward boundary delimitation or municipal limit extension notice',
  street_renaming: 'Official street naming or renaming council resolution / gazette',
  renumbering_drive: 'Ward or block door-number renumbering notification',
  application_sop: 'House-number assignment procedure, citizen charter, or fee schedule',
  other: 'Other local-body public notice',
};

const OFFICIAL_PROVENANCE = ['municipalPortal', 'gazetteNotice', 'wardReceipt'];

// Sensitive identity / credential / home geolocation patterns that must not appear in public packets.
const SENSITIVE_ID_WORDS_RE =
  /\b(voter\s*id|epic\s*(no|number|#)|passport\s*(no|number|#)|driving\s*licen[cs]e\s*(no|number|#)|dl\s*(no|number)|ration\s*card\s*(no|number|#)|otp|password|passcode|pin\s*number|secret\s*key|cvv|biometric)\b/i;
const COORD_PAIR_RE = /(-?\d{1,2}\.\d{4,})\s*[,;\s]\s*(-?\d{1,3}\.\d{4,})/g;
const GEO_HINT_RE = /\b(lat(?:itude)?|lng|lon(?:gitude)?|gps|plus\s*code|geo\s*tag|coordinates?)\b\s*[:=]?/i;

export const normKey = (s) => (typeof s === 'string' ? s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() : '');

function byDateAsc(field) {
  return (a, b) => {
    const da = val(a, field) || '';
    const db = val(b, field) || '';
    if (da === db) return a.id.localeCompare(b.id, 'en', { numeric: true });
    if (!da) return -1;
    if (!db) return 1;
    return da < db ? -1 : 1;
  };
}

/**
 * Normalize street, lane, sector, or locality labels for consistent matching
 * across municipal and postal spellings (e.g. "M.G. Rd." vs "M G Road", "Ln. 4" -> "lane 4").
 */
export function normalizeAddressText(raw) {
  if (typeof raw !== 'string') return '';
  let s = raw.toLowerCase().trim();
  const replacements = [
    [/\brd\.?\b/g, 'road'],
    [/\bst\.?\b/g, 'street'],
    [/\bln\.?\b/g, 'lane'],
    [/\bave\.?\b/g, 'avenue'],
    [/\bblvd\.?\b/g, 'boulevard'],
    [/\bsec\.?\b/g, 'sector'],
    [/\bcol\.?\b/g, 'colony'],
    [/\bngr\.?\b/g, 'nagar'],
    [/\bextn\.?\b/g, 'extension'],
    [/\bblk\.?\b/g, 'block'],
    [/\bopp\.?\b/g, 'opposite'],
    [/\bnr\.?\b/g, 'near'],
    [/\bmk?t\.?\b/g, 'market'],
    [/\bno\.?\b/g, ''],
  ];
  for (const [pattern, replacement] of replacements) {
    s = s.replace(pattern, replacement);
  }
  return s.replace(/[^a-z0-9]+/g, ' ').trim();
}

/**
 * Normalize a municipal house / door number while keeping sub-division separators ("/")
 * and tenement/wing letters intact so "14", "14/A", and "14/2" stay distinct.
 */
export function normalizeHouseNumber(raw) {
  if (typeof raw !== 'string') return '';
  let s = raw.toLowerCase().trim();
  s = s.replace(/\b(house|h\.?\s*no\.?|door|d\.?\s*no\.?|premises|mc\s*no\.?|ward\s*no\.?|flat|plot|no\.?|number)\b/gi, ' ');
  s = s.replace(/\s*\/\s*/g, '/');
  s = s.replace(/\s*-\s*/g, '-');
  s = s.replace(/[^a-z0-9/-]+/g, ' ').trim().replace(/\s+/g, '-');
  s = s.replace(/^[-/]+|[-/]+$/g, '');
  return s;
}

/** Split a normalized house number into its full form and parent stem (before "/" or "-"). */
export function parseHouseNumberParts(raw) {
  const full = normalizeHouseNumber(raw);
  if (!full) return { full: '', parent: '', hasSubUnit: false };
  const slashIdx = full.indexOf('/');
  const dashIdx = full.indexOf('-');
  const cut = [slashIdx, dashIdx].filter((i) => i !== -1);
  const idx = cut.length ? Math.min(...cut) : -1;
  return {
    full,
    parent: idx === -1 ? full : full.slice(0, idx),
    hasSubUnit: idx !== -1,
  };
}

/** Check whether a postal 6-digit Indian PIN code is formatted validly. */
export function isValidPinCode(raw) {
  if (typeof raw !== 'string') return false;
  return /^[1-9]\d{5}$/.test(raw.trim());
}

/**
 * Resolve which local-body / ward boundary record applies on a specific ISO day.
 * Returns null if no boundary rule covers that date.
 */
export function wardOnDate(rules, wardOrBodyName, day) {
  if (!isIsoDay(day)) return null;
  const target = normKey(wardOrBodyName);
  return (
    rules
      .filter((w) => {
        const wn = normKey(val(w, 'wardName'));
        const lb = normKey(val(w, 'localBodyName'));
        return wn === target || lb === target;
      })
      .filter((w) => {
        const from = val(w, 'validFrom');
        const to = val(w, 'validTo');
        return (!from || from <= day) && (!to || day <= to);
      })
      .sort(byDateAsc('validFrom'))
      .pop() || null
  );
}

/**
 * Detect home GPS coordinates or identity-document references that must not appear
 * in public residential submissions or exported packets.
 */
export function detectSensitiveHomeExposure(text) {
  if (typeof text !== 'string' || !text.trim()) return [];
  const findings = new Set(findPersonalIdentifiers(text));
  if (SENSITIVE_ID_WORDS_RE.test(text)) findings.add('identity_document_ref');
  if (GEO_HINT_RE.test(text)) findings.add('home_geolocation');
  for (const match of text.matchAll(COORD_PAIR_RE)) {
    const a = Number(match[1]);
    const b = Number(match[2]);
    const indiaNormal =
      a >= INDIA_LAT_RANGE[0] && a <= INDIA_LAT_RANGE[1] && b >= INDIA_LON_RANGE[0] && b <= INDIA_LON_RANGE[1];
    const indiaSwapped =
      b >= INDIA_LAT_RANGE[0] && b <= INDIA_LAT_RANGE[1] && a >= INDIA_LON_RANGE[0] && a <= INDIA_LON_RANGE[1];
    if (indiaNormal || indiaSwapped) findings.add('home_geolocation');
  }
  return [...findings];
}

/** Mask an exact house/door number so public/aggregate summaries never publish private home addresses. */
export function redactHouseNumberForPublic(houseNo) {
  const norm = normalizeHouseNumber(houseNo);
  if (!norm) return '[NO-HOUSE-NUMBER]';
  return '[HOUSE-NO-REDACTED]';
}

/** Build a non-identifying, ward-level summary safe for troubleshooting or desk review. */
export function buildPrivacySafeSummary(records, { today = CHECKED } = {}) {
  const houseRecords = records.filter((r) => r.type === 'houseNumberRecord');
  const applications = records.filter((r) => r.type === 'addressApplication');
  const lines = [
    `PRIVACY-SAFE MUNICIPAL ADDRESS SUMMARY (${today})`,
    'Residential house numbers, exact home coordinates, identity document references, and private notes are suppressed.',
  ];
  for (const h of houseRecords) {
    lines.push(
      `- [${val(h, 'recordKey') || h.id}] Local body: ${val(h, 'localBodyName') || 'unspecified'} | Ward: ${val(h, 'wardName') || 'unspecified'} | Door no.: ${redactHouseNumberForPublic(val(h, 'houseNumber'))} | Street norm: ${normalizeAddressText(val(h, 'streetName')) || 'unspecified'} | Status: ${NUMBERING_STATUSES[val(h, 'numberingStatus')] || 'unknown'}`,
    );
  }
  for (const app of applications) {
    lines.push(
      `- Application [${val(app, 'applicationRef') || 'no-ref'}] (${val(app, 'recordKey') || '?'}): ${REQUEST_KINDS[val(app, 'requestKind')] || 'request'} | Stage: ${APPLICATION_STAGES[val(app, 'currentStatus')] || 'unknown'} | Verification: ${VERIFICATION_STATES[val(app, 'verificationStatus')] || 'unknown'}`,
    );
  }
  return lines.join('\n');
}

/**
 * Analyse ward boundary and local-body rule records:
 * - boundary changes and delimitation handovers across dates
 * - overlapping or undated boundary periods
 * - expired/superseded ward rules vs active records
 * - house records and applications falling outside the ward period in force
 */
export function wardBoundaryChangeFindings(localBodyRules, houseRecords, applications, today) {
  const out = [];
  if (!localBodyRules.length) {
    out.push({
      id: 'local-body-missing',
      level: 'gap',
      text: 'No local-body and ward rule record is entered yet. Add your Municipal Corporation, Municipality, Cantonment Board, or Gram Panchayat rule record with its LGD code and responsible department.',
    });
    return out;
  }

  const byWard = new Map();
  for (const w of localBodyRules) {
    const key = `${normKey(val(w, 'localBodyName'))}|${normKey(val(w, 'wardName'))}`;
    if (!byWard.has(key)) byWard.set(key, []);
    byWard.get(key).push(w);

    const from = val(w, 'validFrom');
    const to = val(w, 'validTo');
    if (from && to && to < from) {
      out.push({
        id: `${w.id}-boundary-date-order`,
        level: 'check',
        recordIds: [w.id],
        text: `Local-body record "${val(w, 'wardName')}" has an end date (${to}) earlier than its start date (${from}). Check the delimitation notification dates.`,
        calculation: [`validFrom: ${from}`, `validTo: ${to}`],
      });
    } else if (to && to < today) {
      out.push({
        id: `${w.id}-ward-expired`,
        level: 'note',
        recordIds: [w.id],
        text: `Ward boundary "${val(w, 'wardName')}" (${val(w, 'localBodyName')}) ended on ${to} (expired ${daysBetween(to, today)} days ago). Add the successor ward boundary record effective after ${to}.`,
        calculation: [`${today} - ${to} = ${daysBetween(to, today)} days past boundary end`],
      });
    }
    if (!val(w, 'sourceUrl')) {
      out.push({
        id: `${w.id}-unverified-source`,
        level: 'gap',
        recordIds: [w.id],
        text: `Local-body record "${val(w, 'localBodyName')} — ${val(w, 'wardName')}" has no official portal URL or circular citation.`,
      });
    }
  }

  for (const list of byWard.values()) {
    if (list.length < 2) continue;
    const sorted = [...list].sort(byDateAsc('validFrom'));
    const undated = sorted.filter((w) => !val(w, 'validFrom'));
    if (undated.length) {
      out.push({
        id: `${sorted[0].id}-boundary-undated`,
        level: 'gap',
        recordIds: sorted.map((w) => w.id),
        text: `Ward "${val(sorted[0], 'wardName')}" has ${sorted.length} boundary records, but ${undated.length} lack an effective date, so which boundary applies on a given day is not settled.`,
      });
      continue;
    }

    let overlapFound = false;
    for (let i = 0; i < sorted.length - 1; i += 1) {
      const currEnd = val(sorted[i], 'validTo');
      const nextStart = val(sorted[i + 1], 'validFrom');
      if (!currEnd || currEnd >= nextStart) {
        overlapFound = true;
      }
    }

    const latest = sorted[sorted.length - 1];
    out.push({
      id: `${latest.id}-ward-boundary-change`,
      level: overlapFound ? 'check' : 'note',
      recordIds: sorted.map((w) => w.id),
      text: overlapFound
        ? `Ward "${val(latest, 'wardName')}" has ${sorted.length} boundary periods that overlap or leave an open end date alongside a newer delimitation starting ${val(latest, 'validFrom')}. Confirm which LGD ward code applies before submitting a house-number request.`
        : `Ward "${val(latest, 'wardName')}" changed boundaries across ${sorted.length} periods. From ${val(latest, 'validFrom')} the newer boundary (${val(latest, 'lgdCode') || 'code unentered'}) applies; older house numbers may need ward transfer verification.`,
      calculation: sorted.map(
        (w) =>
          `${val(w, 'validFrom')} to ${val(w, 'validTo') || 'present'} — ${val(w, 'localBodyName')} (${val(w, 'lgdCode') || 'no LGD code'})`,
      ),
    });
  }

  for (const h of houseRecords) {
    const ward = val(h, 'wardName');
    const assignedOn = val(h, 'assignedOn');
    const matchingWardRecords = localBodyRules.filter((w) => normKey(val(w, 'wardName')) === normKey(ward));
    if (ward && matchingWardRecords.length === 0) {
      out.push({
        id: `${h.id}-ward-unmatched`,
        level: 'gap',
        recordIds: [h.id],
        text: `House record "${val(h, 'recordKey') || h.id}" names ward "${ward}", which has no matching local-body ward rule entered.`,
      });
    } else if (ward && assignedOn && matchingWardRecords.length > 0 && !wardOnDate(localBodyRules, ward, assignedOn)) {
      out.push({
        id: `${h.id}-outside-ward-period`,
        level: 'check',
        recordIds: [h.id, ...matchingWardRecords.map((w) => w.id)],
        text: `House record "${val(h, 'recordKey') || h.id}" is dated ${assignedOn}, outside the entered boundary period for "${ward}". The property may have moved during ward delimitation or municipal limit expansion.`,
      });
    }
  }

  for (const app of applications) {
    const linked = houseRecords.find((h) => normKey(val(h, 'recordKey')) === normKey(val(app, 'recordKey')));
    const submittedOn = val(app, 'submittedOn');
    if (linked && submittedOn) {
      const ward = val(linked, 'wardName');
      const hasWard = localBodyRules.some((w) => normKey(val(w, 'wardName')) === normKey(ward));
      if (hasWard && !wardOnDate(localBodyRules, ward, submittedOn)) {
        out.push({
          id: `${app.id}-app-outside-ward`,
          level: 'check',
          recordIds: [app.id, linked.id],
          text: `Application ${val(app, 'applicationRef') || app.id} was submitted on ${submittedOn}, outside the active period entered for "${ward}". Confirm whether the ward office changed after delimitation.`,
        });
      }
    }
  }

  return out;
}

/**
 * Detect duplicate house numbers, parent vs sub-unit ambiguity (e.g. 14 vs 14/A),
 * conflicting entries under the same recordKey, and cross-ward duplicates after delimitation.
 */
export function detectDuplicateNumbering(houseRecords) {
  const out = [];
  const byKey = new Map();
  const byStreetAndDoor = new Map();
  const byStreetAndParent = new Map();

  for (const h of houseRecords) {
    const rk = normKey(val(h, 'recordKey'));
    const doorParts = parseHouseNumberParts(val(h, 'houseNumber'));
    const streetNorm = normalizeAddressText(val(h, 'streetName'));
    const bodyNorm = normKey(val(h, 'localBodyName'));
    const wardNorm = normKey(val(h, 'wardName'));

    if (rk) {
      if (!byKey.has(rk)) byKey.set(rk, []);
      byKey.get(rk).push(h);
    }

    if (doorParts.full && streetNorm) {
      const streetGroupKey = `${bodyNorm}|${wardNorm}|${streetNorm}|${doorParts.full}`;
      if (!byStreetAndDoor.has(streetGroupKey)) byStreetAndDoor.set(streetGroupKey, []);
      byStreetAndDoor.get(streetGroupKey).push(h);

      const parentGroupKey = `${bodyNorm}|${wardNorm}|${streetNorm}|${doorParts.parent}`;
      if (!byStreetAndParent.has(parentGroupKey)) byStreetAndParent.set(parentGroupKey, []);
      byStreetAndParent.get(parentGroupKey).push({ h, parts: doorParts });
    }
  }

  // 1. Conflicting records under the same recordKey
  for (const [rk, list] of byKey.entries()) {
    if (list.length < 2) continue;
    const doors = new Set(list.map((h) => normalizeHouseNumber(val(h, 'houseNumber'))).filter(Boolean));
    const streets = new Set(list.map((h) => normalizeAddressText(val(h, 'streetName'))).filter(Boolean));
    if (doors.size > 1 || streets.size > 1) {
      out.push({
        id: `${list[0].id}-key-conflict`,
        level: 'check',
        recordIds: list.map((h) => h.id),
        text: `Record key "${val(list[0], 'recordKey') || rk}" has ${list.length} entries with different house numbers or street names. Keep each distinct premises under its own key or verify which assessment extract supersedes earlier ones.`,
        calculation: list.map(
          (h) => `${h.id}: ${val(h, 'houseNumber') || '?'}, ${val(h, 'streetName') || '?'} (${val(h, 'assignedOn') || 'undated'})`,
        ),
      });
    }
  }

  // 2. Duplicate municipal house number on the same normalized street and ward across different keys/properties
  for (const list of byStreetAndDoor.values()) {
    if (list.length < 2) continue;
    const distinctKeys = new Set(list.map((h) => normKey(val(h, 'recordKey'))).filter(Boolean));
    const distinctProps = new Set(list.map((h) => normKey(val(h, 'propertyIdentifier'))).filter(Boolean));
    if (distinctKeys.size > 1 || distinctProps.size > 1) {
      out.push({
        id: `${list[0].id}-duplicate-house-number`,
        level: 'check',
        recordIds: list.map((h) => h.id),
        text: `Duplicate municipal house number detected on normalized street "${normalizeAddressText(val(list[0], 'streetName'))}" in ${val(list[0], 'wardName') || 'the ward'}. Multiple separate property IDs or keys carry the same normalized door number "${normalizeHouseNumber(val(list[0], 'houseNumber'))}". Request a duplicate-number field inspection and suffix allotment (e.g. /A, /B).`,
        calculation: list.map(
          (h) =>
            `[${val(h, 'recordKey') || h.id}] Door "${val(h, 'houseNumber')}" (norm: "${normalizeHouseNumber(val(h, 'houseNumber'))}") | Prop ID: ${val(h, 'propertyIdentifier') || 'none'}`,
        ),
      });
    }
  }

  // 3. Parent door number alongside sub-units (e.g. "14" alongside "14/A" or "14-1")
  for (const [groupKey, entries] of byStreetAndParent.entries()) {
    const fullSet = new Set(entries.map((e) => e.parts.full));
    const parent = groupKey.split('|').pop();
    if (fullSet.has(parent) && fullSet.size > 1) {
      const subUnits = [...fullSet].filter((f) => f !== parent);
      out.push({
        id: `${entries[0].h.id}-subunit-ambiguity`,
        level: 'check',
        recordIds: entries.map((e) => e.h.id),
        text: `Base door number "${parent}" appears alongside sub-unit numbers (${subUnits.join(', ')}) on "${normalizeAddressText(val(entries[0].h, 'streetName'))}". Confirm with the municipal assessment roll whether the base number was split into sub-numbers or if a suffix was left off one record.`,
        calculation: entries.map((e) => `${val(e.h, 'recordKey') || e.h.id}: ${val(e.h, 'houseNumber')}`),
      });
    }
  }

  return out;
}

/**
 * Explicitly separate postal addresses, property identifiers, and municipal house numbers,
 * and check effective / expiry dates and provenance verification.
 */
export function addressDistinctionAndLifecycleFindings(houseRecords, today) {
  const out = [];
  for (const h of houseRecords) {
    const label = val(h, 'recordKey') || h.id;
    const houseNo = val(h, 'houseNumber');
    const propId = val(h, 'propertyIdentifier');
    const propKind = val(h, 'propertyIdKind');
    const pin = val(h, 'pinCode');
    const status = val(h, 'numberingStatus');
    const assignedOn = val(h, 'assignedOn');
    const validUntil = val(h, 'validUntil');

    if (!houseNo && (propId || pin)) {
      out.push({
        id: `${h.id}-no-door-only-pid`,
        level: 'note',
        recordIds: [h.id],
        text: `Record "${label}" has a ${propId ? `${PROPERTY_ID_KINDS[propKind] || 'property identifier'}` : 'postal PIN'} without an assigned municipal house number. A property tax ID, revenue survey number, or postal PIN is NOT a municipal house number; apply to the municipal assessment/revenue wing for door-number allotment.`,
      });
    }

    if (pin && !isValidPinCode(pin)) {
      out.push({
        id: `${h.id}-pin-invalid`,
        level: 'check',
        recordIds: [h.id],
        text: `Record "${label}" has postal PIN "${pin}", which is not a 6-digit Indian PIN starting with 1–9. Verify the postal PIN on India Post.`,
      });
    }

    if (status === 'assigned_verified' && (!val(h, 'issuingDepartment') || !val(h, 'sourceRef'))) {
      out.push({
        id: `${h.id}-missing-assignment-proof`,
        level: 'gap',
        recordIds: [h.id],
        text: `Record "${label}" is marked assigned and verified, but is missing the issuing municipal department or order/assessment reference.`,
      });
    } else if (status === 'assigned_verified' && !OFFICIAL_PROVENANCE.includes(h.provenance)) {
      out.push({
        id: `${h.id}-unofficial-assigned-provenance`,
        level: 'note',
        recordIds: [h.id],
        text: `Record "${label}" is marked assigned and verified, but comes from a personal or unverified note rather than an official portal, gazette, or stamped ward receipt.`,
      });
    }

    if (stateOf(h, 'houseNumber') === 'unreadable') {
      out.push({
        id: `${h.id}-door-unreadable`,
        level: 'gap',
        recordIds: [h.id],
        text: `The municipal house number on "${label}" is marked unreadable in the document. Ask the ward office for a certified assessment extract.`,
      });
    }

    if (h.provenance === 'secondaryCopy' || status === 'unverified') {
      out.push({
        id: `${h.id}-unverified-record`,
        level: 'note',
        recordIds: [h.id],
        text: `Record "${label}" comes from an unverified note or secondary copy. Check it against the official municipal property/assessment register before relying on it.`,
      });
    }

    if (assignedOn && validUntil && validUntil < assignedOn) {
      out.push({
        id: `${h.id}-date-inverted`,
        level: 'check',
        recordIds: [h.id],
        text: `Record "${label}" shows an expiry/superseded date (${validUntil}) earlier than its assignment date (${assignedOn}).`,
        calculation: [`assignedOn: ${assignedOn}`, `validUntil: ${validUntil}`],
      });
    } else if (validUntil && validUntil < today) {
      out.push({
        id: `${h.id}-record-expired`,
        level: 'check',
        recordIds: [h.id],
        text: `House-number record "${label}" shows a provisional or validity end date (${validUntil}) that expired ${daysBetween(validUntil, today)} day(s) ago. Check for a renewed or final municipal house-number entry.`,
        calculation: [`${today} - ${validUntil} = ${daysBetween(validUntil, today)} days`],
      });
    }
  }
  return out;
}

/**
 * Validate user-held application/inspection references, status transitions,
 * SLA elapsed days, and conflicting portal/receipt records.
 */
export function applicationTrackingFindings(applications, houseRecords, today) {
  const out = [];
  for (const app of applications) {
    const label = val(app, 'applicationRef') || val(app, 'recordKey') || app.id;
    const rk = normKey(val(app, 'recordKey'));
    const linkedHouse = houseRecords.find((h) => normKey(val(h, 'recordKey')) === rk);
    const stage = val(app, 'currentStatus');
    const prevStage = val(app, 'previousStatus');
    const verif = val(app, 'verificationStatus');
    const submittedOn = val(app, 'submittedOn');
    const schedOn = val(app, 'inspectionScheduledOn');
    const doneOn = val(app, 'inspectionCompletedOn');
    const orderOn = val(app, 'decisionOrderDate');
    const slaDays = val(app, 'expectedSlaDays') !== null ? val(app, 'expectedSlaDays') : DEFAULT_SLA_DAYS;

    if (rk && !linkedHouse) {
      out.push({
        id: `${app.id}-orphan-house-record`,
        level: 'gap',
        recordIds: [app.id],
        text: `Application "${label}" links to record key "${val(app, 'recordKey')}", which is not yet entered in Municipal house-number records.`,
      });
    }

    if (prevStage && stage && prevStage !== stage) {
      const allowed = ALLOWED_APPLICATION_TRANSITIONS[prevStage] || [];
      if (!allowed.includes(stage)) {
        out.push({
          id: `${app.id}-invalid-transition`,
          level: 'check',
          recordIds: [app.id],
          text: `Application "${label}" shows status moving from "${APPLICATION_STAGES[prevStage] || prevStage}" to "${APPLICATION_STAGES[stage] || stage}", which skips or reverses expected municipal steps. Confirm whether a fresh application was filed or a deficiency reopened it.`,
        });
      }
    }

    if (['ack_received', 'field_inspection_scheduled', 'field_inspection_done', 'approved_allotted'].includes(stage) && !val(app, 'applicationRef')) {
      out.push({
        id: `${app.id}-missing-app-ref`,
        level: 'gap',
        recordIds: [app.id],
        text: `Application "${label}" is marked "${APPLICATION_STAGES[stage]}" without an application or diary acknowledgement number.`,
      });
    }

    if (['field_inspection_scheduled', 'field_inspection_done'].includes(stage) && !val(app, 'inspectionRef') && !schedOn) {
      out.push({
        id: `${app.id}-missing-inspection-ref`,
        level: 'gap',
        recordIds: [app.id],
        text: `Application "${label}" lists a field inspection stage without an inspection reference or scheduled date. Keep the inspector visit memo or SMS reference (without personal phone numbers).`,
      });
    }

    if (stage === 'approved_allotted' && !val(app, 'outcomeRef')) {
      out.push({
        id: `${app.id}-missing-outcome-ref`,
        level: 'gap',
        recordIds: [app.id],
        text: `Application "${label}" is marked approved/allotted, but has no allotment order or updated municipal register reference.`,
      });
    }

    if (verif === 'conflicting_status') {
      out.push({
        id: `${app.id}-conflicting-status`,
        level: 'check',
        recordIds: [app.id],
        text: `Application "${label}" flags conflicting status between portal, counter receipt, and ward register. Approach the municipal revenue/assessment officer with both printed references.`,
      });
    } else if (verif === 'unverified_oral' || stage === 'unverified') {
      out.push({
        id: `${app.id}-unverified-status`,
        level: 'note',
        recordIds: [app.id],
        text: `Application "${label}" relies on an oral update only. Ask for a stamped diary copy or written deficiency memo so timelines remain documented.`,
      });
    }

    // Date ordering checks
    if (submittedOn && schedOn && schedOn < submittedOn) {
      out.push({
        id: `${app.id}-inspection-before-submit`,
        level: 'check',
        recordIds: [app.id],
        text: `Application "${label}" shows field inspection scheduled (${schedOn}) before submission (${submittedOn}). Check both dates.`,
      });
    }
    if (schedOn && doneOn && doneOn < schedOn) {
      out.push({
        id: `${app.id}-done-before-scheduled`,
        level: 'check',
        recordIds: [app.id],
        text: `Application "${label}" shows inspection completed (${doneOn}) earlier than scheduled (${schedOn}).`,
      });
    }
    if (submittedOn && orderOn && orderOn < submittedOn) {
      out.push({
        id: `${app.id}-order-before-submit`,
        level: 'check',
        recordIds: [app.id],
        text: `Application "${label}" shows order date (${orderOn}) earlier than application submission (${submittedOn}).`,
      });
    }

    // Pending SLA days calculation for open stages
    const openStages = ['submitted', 'ack_received', 'field_inspection_scheduled', 'field_inspection_done', 'objection_or_deficiency'];
    if (submittedOn && openStages.includes(stage)) {
      const elapsed = daysBetween(submittedOn, today);
      if (elapsed !== null && elapsed >= 0) {
        out.push({
          id: `${app.id}-sla-elapsed`,
          level: elapsed > slaDays ? 'check' : 'note',
          recordIds: [app.id],
          text:
            elapsed > slaDays
              ? `Application "${label}" has been pending ${elapsed} days since ${submittedOn}, past the ${formatNumber(slaDays)}-day citizen-charter window entered. Follow up with the ward office or municipal grievance portal quoting your acknowledgement reference.`
              : `Application "${label}" has been pending ${elapsed} days since ${submittedOn} (within the ${formatNumber(slaDays)}-day target entered).`,
          calculation: [`${today} - ${submittedOn} = ${elapsed} days (target: ${formatNumber(slaDays)} days)`],
        });
      }
    }
  }
  return out;
}

function noticeAndFreshnessFindings(notices, allRecords, today) {
  const out = [];
  for (const n of notices) {
    const pub = val(n, 'publicationDate');
    const eff = val(n, 'effectiveDate');
    const exp = val(n, 'expiryDate');
    const label = val(n, 'docLabel') || n.id;

    if (pub && exp && exp < pub) {
      out.push({
        id: `${n.id}-notice-date-order`,
        level: 'check',
        recordIds: [n.id],
        text: `Notice "${label}" shows expiry date (${exp}) earlier than publication date (${pub}).`,
      });
    } else if (exp && exp < today) {
      out.push({
        id: `${n.id}-notice-expired`,
        level: 'check',
        recordIds: [n.id],
        text: `Notice "${label}" expired on ${exp} (${daysBetween(exp, today)} days ago). Check whether a newer municipal circular replaced it.`,
        calculation: [`${today} - ${exp} = ${daysBetween(exp, today)} days`],
      });
    } else if (eff && eff > today) {
      out.push({
        id: `${n.id}-notice-future-effective`,
        level: 'note',
        recordIds: [n.id],
        text: `Notice "${label}" takes effect on ${eff} (${daysBetween(today, eff)} days from ${today}). Current rules apply until then.`,
      });
    }

    if (val(n, 'confidence') === 'summary') {
      out.push({
        id: `${n.id}-notice-summary`,
        level: 'note',
        recordIds: [n.id],
        text: `Notice "${label}" is entered as your own summary. Copy the exact circular text before quoting it to the department.`,
      });
    } else if (val(n, 'confidence') === 'typed' && val(n, 'reviewed') !== 'yes') {
      out.push({
        id: `${n.id}-notice-unreviewed`,
        level: 'note',
        recordIds: [n.id],
        text: `Notice "${label}" was typed from a scan and has not been checked against the original notice by a second person.`,
      });
    }
  }

  for (const r of allRecords) {
    const seen = val(r, 'checkedOn');
    const age = seen ? daysBetween(seen, today) : null;
    if (age !== null && age > FRESH_DAYS) {
      out.push({
        id: `${r.id}-stale`,
        level: 'check',
        recordIds: [r.id],
        text: `Online record "${r.id}" was last checked ${age} days ago (over ${FRESH_DAYS} days). Check the local-body portal again for updated circulars or status changes.`,
        calculation: [`${today} - ${seen} = ${age} days (re-check after ${FRESH_DAYS})`],
      });
    }
  }

  return out;
}

function privacyFindings(records) {
  const out = [];
  for (const r of records) {
    const exposed = new Set();
    for (const [fieldId, entry] of Object.entries(r.values || {})) {
      if (fieldId === 'privateNote' || !entry || entry.state !== 'value' || typeof entry.value !== 'string') continue;
      for (const kind of detectSensitiveHomeExposure(entry.value)) exposed.add(kind);
    }
    if (exposed.size > 0) {
      out.push({
        id: `${r.id}-privacy-exposure`,
        level: 'check',
        recordIds: [r.id],
        text: `Record "${r.id}" appears to contain sensitive home geolocation or identity document references (${[...exposed].join(', ')}). Remove private coordinates and identity document numbers so residential addresses are never exposed or geolocated publicly.`,
      });
    }
  }
  return out;
}

export function analyseAddressNavigator(records, ctx = {}) {
  const today = isIsoDay(ctx.today) ? ctx.today : CHECKED;
  const of = (typeId) => records.filter((r) => r.type === typeId);
  const localBodyRules = of('localBodyRule');
  const houseRecords = of('houseNumberRecord');
  const applications = of('addressApplication');
  const notices = of('streetNoticeExtract');

  return [
    ...privacyFindings(records),
    ...wardBoundaryChangeFindings(localBodyRules, houseRecords, applications, today),
    ...detectDuplicateNumbering(houseRecords),
    ...addressDistinctionAndLifecycleFindings(houseRecords, today),
    ...applicationTrackingFindings(applications, houseRecords, today),
    ...noticeAndFreshnessFindings(notices, records, today),
  ];
}

export function routeMunicipalAddress(answers = {}) {
  const { localBodyType, serviceNeed, applicationChannel } = answers;
  const unsure =
    !localBodyType ||
    localBodyType === 'unsure' ||
    !serviceNeed ||
    serviceNeed === 'unsure' ||
    !applicationChannel ||
    applicationChannel === 'unsure';

  const departmentByBody = {
    municipal_corp: {
      title: 'Municipal Corporation — Property Assessment / Revenue & House-Numbering Wing',
      who: 'Zonal Assistant Commissioner / Revenue & Property Tax Assessment Officer (or Estate / Town Planning numbering cell where notified)',
    },
    municipality: {
      title: 'Municipal Council / Nagar Panchayat — Revenue & Property Assessment Section',
      who: 'Chief Municipal Officer / Executive Officer and Revenue/Tax Superintendent at the Municipal Office',
    },
    cantonment: {
      title: 'Cantonment Board — Revenue, Land & Building Section',
      who: 'Cantonment Executive Officer / Revenue & Assessment Wing under the Cantonments Act, 2006',
    },
    gram_panchayat: {
      title: 'Gram Panchayat — Property Assessment & House Register Office',
      who: 'Gram Panchayat Secretary / Panchayat Development Officer (Form-9/11 or State Rural Property Register)',
    },
    development_handoff: {
      title: 'Check Development Authority vs Municipal Handover Status First',
      who: 'Town & Country Planning / Development Authority (allotment) and Municipal Corporation (post-handover house numbering)',
    },
  };

  if (unsure || !departmentByBody[localBodyType]) {
    return {
      title: 'Confirm your local body, ward boundary, and municipal department first',
      text: 'Look up your municipal body and ward code in the Local Government Directory (LGD), then check with the ward office whether house-number assignment is handled by the Revenue/Assessment wing or Town Planning wing.',
      reasons: ['One or more answers are missing or marked "not sure", so the exact office and filing channel remain unsettled.'],
      uncertain: true,
    };
  }

  const needDetail = {
    new_assignment: 'For new municipal house-number allotment, confirm whether your State issues door numbers through a standalone house-numbering application or alongside first-time property-tax assessment.',
    street_or_address_correction: 'For street-name or locality spelling corrections, attach the municipal council street-naming resolution or gazette extract alongside your property assessment extract.',
    duplicate_resolution: 'For duplicate house numbers on the same street, request a site verification by the ward revenue inspector to allot a clear sub-number (such as /A or /B) or re-index the register.',
    post_delimitation_conflict: 'After ward delimitation or municipal limit expansion, compare the pre-delimitation and post-delimitation ward notifications so your house number transfers cleanly into the new ward roll.',
  }[serviceNeed];

  const routeDetail = {
    state_ulb_portal: 'Apply via your State ULB citizen portal and note the generated application reference for field inspection tracking.',
    municipal_ward_counter: 'Submit the written request with non-sensitive supporting copies at the municipal ward counter and obtain a stamped diary number.',
    joint_property_assessment: 'Follow the joint property-assessment and door-number workflow at the Revenue/Assessment section so both registers stay synchronized.',
  }[applicationChannel];

  const info = departmentByBody[localBodyType];
  return {
    title: info.title,
    text: `${info.who}. ${needDetail} ${routeDetail}`,
    reasons: [
      `Local body category: ${LOCAL_BODY_TYPES[localBodyType]}`,
      `Service need: ${serviceNeed}`,
      `Application channel: ${applicationChannel}`,
    ],
    uncertain: false,
  };
}

export default {
  slug: 'municipal-house-number-address-correction',
  issue: 3197,
  title: 'Municipal house-number assignment and official address-correction service navigator',
  summary:
    'Identify the municipal department and official application route for your local body, distinguish postal addresses, property identifiers, and municipal house numbers, prepare a privacy-safe supporting checklist without uploading identity documents, and track user-held application/inspection references.',
  jurisdiction:
    'India. Municipal house-number assignment, street naming, and property assessment registers are governed by each State’s Municipal Corporation, Municipality, Cantonment, or Panchayati Raj Act and local bylaws. State-specific forms, fees, and SLA timelines were not individually verified.',
  reviewNote:
    'A qualified municipal officer or legal-aid practitioner has not reviewed this workspace. Always confirm exact forms, departmental counters, and ward boundaries on your local body’s official portal or ward office before filing.',
  persistence: 'device',
  evidence: true,
  evidenceNote:
    'Optional photos of a public street-name board, house-number plate, or ward notice board may be inspected here (hidden EXIF/GPS details are removed in memory). Never upload Aadhaar, PAN, Voter ID, or private home location pins.',
  findingsNote:
    'Worked out only from the local-body rules, address records, and application references you entered. Keep your residential numbers and references private unless sharing directly with the municipal office.',
  exportNote:
    'Private notes stay out of the packet. Review the privacy checklist so residential house numbers and private locations are never posted publicly.',
  intro: [
    'Residents often need an official municipal house or door number for electricity/water connections, emergency response access, or property records, or need to fix missing, mismatched, or duplicate house numbers after ward boundary changes.',
    'This workspace separates the three identifiers people often confuse — Postal Address (India Post PIN/delivery), Property Identifier (PTIN/Assessment/Khata/Survey No.), and Municipal House Number — while keeping your entries private on this device unless you choose to save.',
  ],
  provenance: [
    { id: 'municipalPortal', label: 'Official Municipal / State ULB / LGD portal' },
    { id: 'gazetteNotice', label: 'Gazette / Council resolution / Ward delimitation notice' },
    { id: 'wardReceipt', label: 'Stamped ward office receipt / inspection memo / assessment extract' },
    { id: 'secondaryCopy', label: 'Unverified note or secondary copy (needs official check)' },
    { id: 'own', label: 'Your own preparation note' },
  ],
  questionsTitle: 'Find the likely municipal department and official application route',
  questionsNote: 'Your answers stay on this page only and help identify which municipal wing and route usually handle your request.',
  questions: [
    {
      id: 'localBodyType',
      text: 'Which type of local body governs the street or locality?',
      options: [
        { id: 'municipal_corp', label: 'Municipal Corporation (Nagar Nigam / Mahanagar Palika)' },
        { id: 'municipality', label: 'Municipal Council / Municipality / Nagar Palika / Nagar Panchayat' },
        { id: 'cantonment', label: 'Cantonment Board' },
        { id: 'gram_panchayat', label: 'Gram Panchayat (Rural / newly urbanizing fringe)' },
        { id: 'development_handoff', label: 'Development Authority / Housing Board colony awaiting municipal handover' },
        { id: 'unsure', label: 'Not sure' },
      ],
    },
    {
      id: 'serviceNeed',
      text: 'What address or numbering issue are you resolving?',
      options: [
        { id: 'new_assignment', label: 'Assigning a new official house / door number' },
        { id: 'street_or_address_correction', label: 'Correcting a misspelled street name, lane, or locality in municipal records' },
        { id: 'duplicate_resolution', label: 'Resolving duplicate or overlapping house numbers on the same street' },
        { id: 'post_delimitation_conflict', label: 'Updating ward number or door number after ward delimitation / merger' },
        { id: 'unsure', label: 'Not sure' },
      ],
    },
    {
      id: 'applicationChannel',
      text: 'Which official submission channel does your local body publish?',
      options: [
        { id: 'state_ulb_portal', label: 'State Urban Local Body (ULB) / e-Nagarpalika online citizen portal' },
        { id: 'municipal_ward_counter', label: 'Ward / Zonal Revenue or Assessment office counter with diary receipt' },
        { id: 'joint_property_assessment', label: 'Combined Property-Tax assessment + door-number allotment workflow' },
        { id: 'unsure', label: 'Not sure' },
      ],
    },
  ],
  route: routeMunicipalAddress,
  sections: [
    {
      id: 'addressDistinction',
      title: 'Postal address vs. property identifier vs. municipal house number',
      paragraphs: [
        '1. Municipal House / Door Number: Assigned by the local body (Municipal Corporation, Municipality, Cantonment Board, or Gram Panchayat) under State municipal law. It anchors civic registers, emergency routing, and municipal street numbering.',
        '2. Property Identifier (PTIN / UPIC / Assessment / Khata / Survey / Khasra No.): Identifies a tax assessment account or cadastral land parcel. One survey parcel can have multiple municipal door numbers (e.g. 14/A and 14/B), and having a tax or land ID does not automatically mean a street door number was allotted.',
        '3. Postal Address (PIN / DIGIPIN / India Post beat): Used by the Department of Posts for mail delivery. India Post does not assign statutory municipal door numbers, and updating an Aadhaar or postal address does not update the municipal house-number register.',
      ],
    },
    {
      id: 'privacyNotice',
      title: 'Privacy rule: no identity uploads and no public home geolocation',
      paragraphs: [
        'Do not upload Aadhaar, PAN, Voter ID, Passport, or phone/bank details here. Do not paste exact home GPS coordinates or publish residential door-number submissions on public boards; use street/ward summaries when asking general questions.',
      ],
    },
  ],
  glossary: [
    { term: 'Municipal House / Door Number', also: 'भवन / मकान संख्या', meaning: 'The official premises number recorded by the municipal body or panchayat on a street or ward roll.' },
    { term: 'Property Identifier (PTIN / UPIC / Khata)', also: 'संपत्ति पहचान संख्या', meaning: 'The revenue/tax assessment or land-parcel number used for property tax billing or land records; separate from a postal PIN or municipal door number.' },
    { term: 'Postal Address & PIN Code', also: 'डाक पता / पिन कोड', meaning: 'Mail delivery address and 6-digit routing code managed by India Post; does not establish municipal house-number allotment.' },
    { term: 'Ward Delimitation', also: 'वार्ड परिसीमन', meaning: 'Redrawing municipal ward boundaries or upgrading a panchayat to a municipality, which can change ward numbers or trigger renumbering.' },
    { term: 'Duplicate Door Number', also: 'दोहरा मकान नंबर', meaning: 'When two distinct properties or sub-divided tenements on the same street carry the same municipal house number and need field inspection / suffix resolution.' },
  ],
  sources: [
    {
      id: 'lgd',
      label: 'Local Government Directory (LGD)',
      url: 'https://lgdirectory.gov.in/',
      checkedOn: CHECKED,
      covers: 'Official codes and boundary-change directories for Municipal Corporations, Municipalities, Nagar Panchayats, Gram Panchayats, and wards.',
    },
    {
      id: 'mohua',
      label: 'Ministry of Housing and Urban Affairs (MoHUA)',
      url: 'https://mohua.gov.in/',
      checkedOn: CHECKED,
      covers: 'National urban governance frameworks, municipal property/GIS addressing guidance, and urban local body reform circulars.',
    },
    {
      id: 'indiapost',
      label: 'Department of Posts (India Post)',
      url: 'https://www.indiapost.gov.in/',
      checkedOn: CHECKED,
      covers: 'Official PIN code directory and postal addressing standards (distinct from statutory municipal door-number assignment).',
    },
    {
      id: 'code',
      label: 'India Code',
      url: 'https://indiacode.gov.in/',
      checkedOn: CHECKED,
      covers: 'Central and State Municipal Corporation, Municipality, Cantonment, and Panchayati Raj Acts governing street naming and premises numbering.',
    },
    {
      id: 'cpgrams',
      label: 'CPGRAMS Public Grievance Portal',
      url: 'https://pgportal.gov.in/',
      checkedOn: CHECKED,
      covers: 'Public grievance escalation portal (note: State ULBs also operate dedicated State municipal grievance portals).',
    },
  ],
  steps: [
    {
      title: 'Confirm your local body, LGD ward code, and any boundary changes',
      what: 'Verify whether your street sits inside a Municipal Corporation, Municipality, Cantonment Board, Gram Panchayat, or un-handed-over layout, and note any recent ward delimitation dates.',
      who: 'Local Government Directory / Municipal Ward Office',
      sources: ['lgd', 'code'],
    },
    {
      title: 'Separate your Property ID, Postal PIN, and Municipal Door Number',
      what: 'Check existing property tax bills, survey records, and India Post PIN separately so you know whether you need a new municipal door number, a street-name correction, or duplicate-number disambiguation.',
      who: 'Municipal Revenue / Property Assessment Wing',
      sources: ['mohua', 'indiapost'],
    },
    {
      title: 'Assemble supporting records without uploading identity documents',
      what: 'Gather non-sensitive proof references (building plan/occupancy ref, adjacent left/right house numbers on the street, tax assessment ref, or street-naming notice) and keep identity cards offline.',
      who: 'Applicant preparation (do not upload Aadhaar/PAN/Voter ID)',
      sources: ['mohua'],
    },
    {
      title: 'Apply through the official local-body route and track inspection references',
      what: 'File via the State ULB portal or ward counter, record the stamped diary/acknowledgement number, log the field-inspection memo date, and follow up via the official grievance route if SLA days pass.',
      who: 'Ward Revenue Inspector / Municipal Commissioner / Grievance Portal',
      sources: ['code', 'cpgrams'],
    },
  ],
  checklists: [
    {
      id: 'supportingRecords',
      title: 'Supporting records checklist (no identity document upload needed)',
      note: 'Carry originals only when visiting the municipal counter; never upload Aadhaar, PAN, Voter ID, or phone numbers here.',
      items: [
        'Local body name, ward name/number, and LGD ward code (plus prior ward code if delimitation occurred)',
        'Property identifier reference (PTIN / Assessment No. / Khata / Survey or Allotment No., if already allotted)',
        'Approved building plan, completion/occupancy certificate, or existing municipal tax/water receipt reference',
        'Adjacent left and right municipal house numbers on the same street/lane for sequence verification',
        'Published street-naming council resolution or ward delimitation notice (for street-name or ward corrections)',
        'Stamped application acknowledgement / diary reference and field-inspection visit memo',
      ],
    },
    {
      id: 'privacyChecklist',
      title: 'Privacy & non-geolocation check before exporting or printing',
      items: [
        'No Aadhaar, PAN, Voter ID, Passport, phone number, email address, or bank IFSC is typed in any field',
        'No private residential GPS latitude/longitude or home map pin is entered or shared publicly',
        'Private reminders stay in the Private Note field (excluded automatically from printed packets)',
      ],
    },
  ],
  recordTypes: [
    {
      id: 'localBodyRule',
      label: 'Local-body & ward rule',
      plural: 'local-body & ward rules',
      description: 'Record the governing municipality or panchayat, ward boundary effective dates, responsible department, and official application route.',
      provenance: ['municipalPortal', 'gazetteNotice', 'wardReceipt', 'secondaryCopy', 'own'],
      compare: true,
      compareNote: 'Compare old vs. post-delimitation ward rules side by side.',
      dates: [
        { field: 'validFrom', label: 'Ward boundary / rule effective from' },
        { field: 'validTo', label: 'Ward boundary / rule valid until' },
      ],
      summary: (r) => `${val(r, 'localBodyName') || '?'} — ${val(r, 'wardName') || 'Ward'} (${val(r, 'lgdCode') || 'no LGD'})`,
      fields: [
        { id: 'localBodyName', label: 'Local body name', kind: 'text', required: true, maxLength: 140 },
        { id: 'localBodyType', label: 'Local body type', kind: 'select', required: true, options: Object.entries(LOCAL_BODY_TYPES).map(([id, label]) => ({ id, label })) },
        { id: 'stateUt', label: 'State / Union Territory', kind: 'text', required: true, maxLength: 80 },
        { id: 'wardName', label: 'Ward name or number', kind: 'text', required: true, maxLength: 80 },
        { id: 'lgdCode', label: 'LGD body / ward code', kind: 'ref', maxLength: 40, states: ['unknown', 'na'] },
        { id: 'responsibleDepartment', label: 'Responsible municipal department / wing', kind: 'text', required: true, maxLength: 160 },
        { id: 'applicationRoute', label: 'Official application route', kind: 'select', required: true, options: Object.entries(APPLICATION_ROUTES).map(([id, label]) => ({ id, label })) },
        { id: 'circularRef', label: 'Citizen charter, bylaw, or delimitation circular ref', kind: 'ref', maxLength: 100, states: ['unknown', 'blank', 'na'] },
        { id: 'validFrom', label: 'Boundary / rule effective from', kind: 'date', states: ['unknown'] },
        { id: 'validTo', label: 'Boundary / rule valid until (Not applicable if active)', kind: 'date', states: ['na', 'unknown'] },
        { id: 'sourceUrl', label: 'Official local-body or LGD URL', kind: 'text', maxLength: 240, states: ['unknown', 'na'] },
        { id: 'checkedOn', label: 'Checked online on', kind: 'date', states: ['na', 'unknown'] },
      ],
    },
    {
      id: 'houseNumberRecord',
      label: 'Municipal house-number record',
      plural: 'municipal house-number records',
      description: 'Keep postal address, property identifier, and municipal house number clearly distinct. Never enter private home GPS coordinates.',
      provenance: ['municipalPortal', 'wardReceipt', 'gazetteNotice', 'secondaryCopy', 'own'],
      compare: true,
      compareNote: 'Compare two address or house-number records field by field.',
      dates: [
        { field: 'assignedOn', label: 'House number assigned / recorded' },
        { field: 'validUntil', label: 'Provisional / record validity end' },
      ],
      summary: (r) => `${val(r, 'recordKey') || '?'}: Door ${val(r, 'houseNumber') || 'unassigned'}, ${val(r, 'streetName') || 'street?'}`,
      fields: [
        { id: 'recordKey', label: 'Record key (links applications)', kind: 'ref', required: true, maxLength: 40, help: 'Short unique label such as ADDR-W12-01.' },
        { id: 'localBodyName', label: 'Local body name', kind: 'text', required: true, maxLength: 140 },
        { id: 'wardName', label: 'Ward name or number', kind: 'text', required: true, maxLength: 80 },
        { id: 'houseNumber', label: 'Municipal house / door number (if assigned)', kind: 'ref', maxLength: 40, states: ['unknown', 'blank', 'na', 'unreadable'], help: 'Keep sub-divisions like 14/A intact. Leave blank/Not applicable if requesting first-time assignment.' },
        { id: 'streetName', label: 'Street / lane / colony name (municipal register)', kind: 'text', required: true, maxLength: 160 },
        { id: 'adjacentNumbers', label: 'Adjacent street numbers (e.g. between 12 and 16)', kind: 'text', maxLength: 120, states: ['unknown', 'na'] },
        { id: 'postalAddressLine', label: 'Postal delivery locality / post office name', kind: 'text', maxLength: 160, states: ['unknown', 'blank', 'na'] },
        { id: 'pinCode', label: 'India Post 6-digit PIN code', kind: 'ref', maxLength: 12, states: ['unknown', 'blank', 'na'] },
        { id: 'propertyIdKind', label: 'Property identifier type', kind: 'select', required: true, options: Object.entries(PROPERTY_ID_KINDS).map(([id, label]) => ({ id, label })) },
        { id: 'propertyIdentifier', label: 'Property / assessment / survey ID (non-PII)', kind: 'ref', maxLength: 80, states: ['na', 'unknown', 'blank'] },
        { id: 'numberingStatus', label: 'Municipal numbering status', kind: 'select', required: true, options: Object.entries(NUMBERING_STATUSES).map(([id, label]) => ({ id, label })) },
        { id: 'issuingDepartment', label: 'Issuing / holding municipal department', kind: 'text', maxLength: 140, states: ['unknown', 'na'] },
        { id: 'sourceRef', label: 'Assessment extract, allotment order, or register ref', kind: 'ref', maxLength: 100, states: ['unknown', 'blank', 'na'] },
        { id: 'assignedOn', label: 'Assignment or register extract date', kind: 'date', states: ['na', 'unknown', 'unreadable'] },
        { id: 'validUntil', label: 'Provisional expiry or superseded date (if any)', kind: 'date', states: ['na', 'unknown'] },
        { id: 'checkedOn', label: 'Checked online on', kind: 'date', states: ['na', 'unknown'] },
        { id: 'privateNote', label: 'Private note (left out of packet)', kind: 'longtext', private: true, states: ['na', 'unknown'] },
      ],
    },
    {
      id: 'addressApplication',
      label: 'Application & inspection tracker',
      plural: 'application & inspection trackers',
      description: 'Track user-held application/diary references, field inspection dates, status transitions, and SLA deadlines.',
      provenance: ['wardReceipt', 'municipalPortal', 'own', 'secondaryCopy'],
      compare: true,
      compareNote: 'Compare two application status updates side by side.',
      dates: [
        { field: 'submittedOn', label: 'Application submitted' },
        { field: 'inspectionScheduledOn', label: 'Inspection scheduled' },
        { field: 'inspectionCompletedOn', label: 'Inspection completed' },
        { field: 'decisionOrderDate', label: 'Order / allotment issued' },
      ],
      summary: (r) => `${val(r, 'applicationRef') || val(r, 'recordKey') || '?'} — ${APPLICATION_STAGES[val(r, 'currentStatus')] || 'Status'}`,
      fields: [
        { id: 'recordKey', label: 'Linked house-number record key', kind: 'ref', required: true, maxLength: 40 },
        { id: 'requestKind', label: 'Correction or assignment request type', kind: 'select', required: true, options: Object.entries(REQUEST_KINDS).map(([id, label]) => ({ id, label })) },
        { id: 'applicationRef', label: 'User-held application / diary / token reference', kind: 'ref', maxLength: 80, states: ['na', 'unknown', 'blank'] },
        { id: 'inspectionRef', label: 'Field inspection / revenue inspector memo reference', kind: 'ref', maxLength: 80, states: ['na', 'unknown', 'blank'] },
        { id: 'departmentName', label: 'Receiving municipal department / ward office', kind: 'text', required: true, maxLength: 140 },
        { id: 'submissionRoute', label: 'Channel used', kind: 'select', required: true, options: Object.entries(APPLICATION_ROUTES).map(([id, label]) => ({ id, label })) },
        { id: 'previousStatus', label: 'Previous stage (for transition check)', kind: 'select', states: ['na', 'unknown'], options: Object.entries(APPLICATION_STAGES).map(([id, label]) => ({ id, label })) },
        { id: 'currentStatus', label: 'Current application status', kind: 'select', required: true, options: Object.entries(APPLICATION_STAGES).map(([id, label]) => ({ id, label })) },
        { id: 'verificationStatus', label: 'How status is supported', kind: 'select', required: true, options: Object.entries(VERIFICATION_STATES).map(([id, label]) => ({ id, label })) },
        { id: 'submittedOn', label: 'Application submission date', kind: 'date', states: ['na', 'unknown'] },
        { id: 'inspectionScheduledOn', label: 'Field inspection scheduled date', kind: 'date', states: ['na', 'unknown'] },
        { id: 'inspectionCompletedOn', label: 'Field inspection completed date', kind: 'date', states: ['na', 'unknown'] },
        { id: 'expectedSlaDays', label: 'Charter / SLA days stated in receipt', kind: 'number', min: 1, max: 365, unit: 'days', states: ['unknown', 'na'] },
        { id: 'decisionOrderDate', label: 'Final order or allotment date', kind: 'date', states: ['na', 'unknown'] },
        { id: 'outcomeRef', label: 'Allotment order / corrected assessment ref', kind: 'ref', maxLength: 100, states: ['na', 'unknown', 'blank'] },
        { id: 'checkedOn', label: 'Checked online on', kind: 'date', states: ['na', 'unknown'] },
        { id: 'privateNote', label: 'Private note (left out of packet)', kind: 'longtext', private: true, states: ['na', 'unknown'] },
      ],
    },
    {
      id: 'streetNoticeExtract',
      label: 'Street-naming or delimitation notice',
      plural: 'street-naming or delimitation notices',
      description: 'Keep exact wording, publication dates, and effective/expiry dates of municipal street-naming or ward-delimitation circulars.',
      provenance: ['gazetteNotice', 'municipalPortal', 'wardReceipt', 'secondaryCopy'],
      dates: [
        { field: 'publicationDate', label: 'Notice published' },
        { field: 'effectiveDate', label: 'Notice takes effect' },
        { field: 'expiryDate', label: 'Notice expires / superseded' },
      ],
      summary: (r) => `${NOTICE_KINDS[val(r, 'noticeKind')] || 'Notice'}: ${val(r, 'docLabel') || '?'}`,
      fields: [
        { id: 'docLabel', label: 'Circular / gazette / resolution title or ref', kind: 'text', required: true, maxLength: 180 },
        { id: 'noticeKind', label: 'Notice category', kind: 'select', required: true, options: Object.entries(NOTICE_KINDS).map(([id, label]) => ({ id, label })) },
        { id: 'publicationDate', label: 'Publication date', kind: 'date', states: ['unknown', 'unreadable'] },
        { id: 'effectiveDate', label: 'Effective date', kind: 'date', states: ['unknown', 'na'] },
        { id: 'expiryDate', label: 'Expiry or superseded date (if any)', kind: 'date', states: ['na', 'unknown'] },
        { id: 'page', label: 'Page or item number', kind: 'number', min: 1, max: 10000, states: ['unknown', 'unreadable'] },
        { id: 'verbatimText', label: 'Exact wording from circular', kind: 'longtext', states: ['unknown', 'unreadable'] },
        { id: 'confidence', label: 'How it was taken', kind: 'select', required: true, options: [
          { id: 'exact', label: 'Copied verbatim from official digital text' },
          { id: 'typed', label: 'Typed from scanned notice; may contain transcription slips' },
          { id: 'summary', label: 'Your own summary, not original text' },
        ] },
        { id: 'reviewed', label: 'Checked against original notice by a second person', kind: 'yesno', states: ['unknown'] },
        { id: 'checkedOn', label: 'Checked online on', kind: 'date', states: ['na', 'unknown'] },
      ],
    },
  ],
  analyse: analyseAddressNavigator,
  example: {
    title:
      'an invented municipality with a 2026 ward boundary change, a duplicate door number 14 on Link Road, a separate property-ID-only entry, and an open inspection reference',
    today: CHECKED,
    records: [
      {
        type: 'localBodyRule',
        provenance: 'gazetteNotice',
        values: {
          localBodyName: 'Example Municipal Corporation (Test Fixture)',
          localBodyType: 'municipal_corp',
          stateUt: 'Sample State',
          wardName: 'Ward 12 — North Market',
          lgdCode: 'FIXTURE-LGD-W12-OLD',
          responsibleDepartment: 'Zone-2 Property Tax & Door Numbering Cell',
          applicationRoute: 'municipal_ward_counter',
          circularRef: 'EMC/DELIM/2018/04',
          validFrom: '2018-01-01',
          validTo: '2025-12-31',
          sourceUrl: 'https://lgdirectory.gov.in/',
          checkedOn: '2026-12-10',
        },
      },
      {
        type: 'localBodyRule',
        provenance: 'gazetteNotice',
        values: {
          localBodyName: 'Example Municipal Corporation (Test Fixture)',
          localBodyType: 'municipal_corp',
          stateUt: 'Sample State',
          wardName: 'Ward 12 — North Market',
          lgdCode: 'FIXTURE-LGD-W12-2026',
          responsibleDepartment: 'Zone-2 Revenue & Assessment Wing',
          applicationRoute: 'state_ulb_portal',
          circularRef: 'EMC/DELIM/2026/09',
          validFrom: '2026-01-01',
          validTo: { state: 'na' },
          sourceUrl: 'https://lgdirectory.gov.in/',
          checkedOn: '2026-12-15',
        },
      },
      {
        type: 'houseNumberRecord',
        provenance: 'wardReceipt',
        values: {
          recordKey: 'ADDR-EX-01',
          localBodyName: 'Example Municipal Corporation (Test Fixture)',
          wardName: 'Ward 12 — North Market',
          houseNumber: 'H.No. 14',
          streetName: 'Link Rd., Sector 4',
          adjacentNumbers: 'Between 12 and 16',
          postalAddressLine: 'North Market Sub Post Office',
          pinCode: '110001',
          propertyIdKind: 'ptid_assessment',
          propertyIdentifier: 'PTIN-FIXTURE-401',
          numberingStatus: 'duplicate_conflict',
          issuingDepartment: 'Zone-2 Revenue & Assessment Wing',
          sourceRef: 'EMC/ASSESS/2024/118',
          assignedOn: '2024-06-15',
          validUntil: { state: 'na' },
          checkedOn: '2026-12-15',
        },
      },
      {
        type: 'houseNumberRecord',
        provenance: 'municipalPortal',
        values: {
          recordKey: 'ADDR-EX-02',
          localBodyName: 'Example Municipal Corporation (Test Fixture)',
          wardName: 'Ward 12 — North Market',
          houseNumber: 'Door No. 14',
          streetName: 'Link Road Sector 4',
          adjacentNumbers: 'Between 12 and 16',
          postalAddressLine: 'North Market Sub Post Office',
          pinCode: '110001',
          propertyIdKind: 'ptid_assessment',
          propertyIdentifier: 'PTIN-FIXTURE-402',
          numberingStatus: 'duplicate_conflict',
          issuingDepartment: 'Zone-2 Revenue & Assessment Wing',
          sourceRef: 'EMC/ASSESS/2025/209',
          assignedOn: '2026-03-12',
          validUntil: { state: 'na' },
          checkedOn: '2026-12-15',
        },
      },
      {
        type: 'houseNumberRecord',
        provenance: 'own',
        values: {
          recordKey: 'ADDR-EX-03',
          localBodyName: 'Example Municipal Corporation (Test Fixture)',
          wardName: 'Ward 12 — North Market',
          houseNumber: { state: 'na' },
          streetName: 'Canal Lane, Sector 4',
          adjacentNumbers: 'Next to 22/A',
          postalAddressLine: 'North Market Sub Post Office',
          pinCode: '110001',
          propertyIdKind: 'survey_khasra',
          propertyIdentifier: 'SURVEY-FIXTURE-98/2',
          numberingStatus: 'missing_unassigned',
          issuingDepartment: 'Zone-2 Revenue & Assessment Wing',
          sourceRef: { state: 'na' },
          assignedOn: { state: 'na' },
          validUntil: { state: 'na' },
          checkedOn: { state: 'na' },
        },
      },
      {
        type: 'addressApplication',
        provenance: 'wardReceipt',
        values: {
          recordKey: 'ADDR-EX-01',
          requestKind: 'duplicate_resolution',
          applicationRef: 'EMC-DIARY-2026-771',
          inspectionRef: 'INSP-Z2-2026-44',
          departmentName: 'Zone-2 Revenue & Assessment Wing',
          submissionRoute: 'state_ulb_portal',
          previousStatus: 'ack_received',
          currentStatus: 'field_inspection_scheduled',
          verificationStatus: 'counter_receipt_held',
          submittedOn: '2026-11-10',
          inspectionScheduledOn: '2026-12-05',
          inspectionCompletedOn: { state: 'na' },
          expectedSlaDays: '30',
          decisionOrderDate: { state: 'na' },
          outcomeRef: { state: 'na' },
          checkedOn: '2026-12-15',
        },
      },
      {
        type: 'streetNoticeExtract',
        provenance: 'gazetteNotice',
        values: {
          docLabel: 'EMC Delimitation & Renumbering Circular 2026/09',
          noticeKind: 'ward_delimitation',
          publicationDate: '2025-12-10',
          effectiveDate: '2026-01-01',
          expiryDate: { state: 'na' },
          page: '2',
          verbatimText: 'Properties formerly in Ward 12 (2018 roll) transfer to Ward 12 (2026 delimited roll) without altering prior tax obligations; duplicate door numbers require Zone-2 field inspection.',
          confidence: 'exact',
          reviewed: 'yes',
          checkedOn: '2026-12-15',
        },
      },
    ],
  },
};
