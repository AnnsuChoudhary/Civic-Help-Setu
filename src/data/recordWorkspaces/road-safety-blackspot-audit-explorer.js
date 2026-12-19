// Road-safety blackspot audit recommendation and remedial-work completion explorer (#3198).
// Domain checks are pure functions of the records so they can be read and tested independently.
// Separates officially published engineering audit records from the community observation channel,
// tracks junction identity, map geometry, road-owner handovers, remedial work-stage transitions,
// competent-authority post-work reviews, and suppresses personal crash victim information.
import {
  daysBetween,
  findPersonalIdentifiers,
  formatMoney,
  formatNumber,
  isIsoDay,
  val,
} from '../../services/recordWorkspaceService.js';

const CHECKED = '2026-12-19';
/** Online authority records older than this are highlighted for re-checking (workspace choice). */
export const FRESH_DAYS = 180;
/** Distance threshold (metres) below which two distinct blackspot keys may refer to the same junction. */
export const DUPLICATE_PROXIMITY_METERS = 250;
/** Distance threshold (metres) above which a linked community observation is flagged as far from the junction. */
export const OBSERVATION_MAX_DISTANCE_METERS = 1000;
/** Approximate WGS-84 bounds covering Indian territory for catching swapped or mistyped coordinates. */
export const INDIA_LAT_RANGE = [6.0, 38.0];
export const INDIA_LON_RANGE = [68.0, 98.0];

export const ROAD_CLASSES = {
  nh: 'National Highway (NH)',
  sh: 'State Highway (SH)',
  mdr: 'Major District Road (MDR)',
  urban: 'Urban arterial or municipal road',
  rural: 'Rural or other public road',
  other: 'Other public carriageway',
};

export const GEOMETRY_KINDS = {
  point: 'Point junction (single intersection coordinates)',
  corridor: 'Linear corridor or blackspot stretch (start and end)',
  polygon: 'Multi-arm junction box or influence zone',
};

export const ROAD_OWNERS = {
  nhai: 'National Highways Authority of India (NHAI)',
  morth_ro: 'MoRTH Regional Office / State NH Wing',
  nhidcl: 'NHIDCL',
  state_pwd: 'State Public Works Department (PWD) / R&B',
  municipal: 'Municipal Corporation / Urban Development Authority',
  rural_eng: 'Rural Engineering / Panchayat Raj Department',
  cantonment: 'Cantonment Board / Port / Special Authority',
  other: 'Other road-owning agency',
};

export const MEASURE_CATEGORIES = {
  geometric_redesign: 'Junction geometric redesign, channelization, or roundabout',
  pedestrian_crossing: 'Raised pedestrian crossing, refuge island, or footpath',
  speed_calming: 'Rumble strips, speed table, or speed-limit signage',
  signage_marking: 'Retro-reflective signage, lane markings, or hazard delineators',
  lighting_visibility: 'High-mast lighting, solar blinkers, or sightline clearance',
  crash_barrier: 'W-beam crash barrier, median closure, or parapet',
  drainage_surface: 'Surface friction treatment or storm-water drainage repair',
  other: 'Other road-safety engineering measure',
};

export const RECOMMENDATION_PRIORITIES = {
  immediate: 'Immediate / short-term low-cost measure',
  short_term: 'Short-term engineering measure',
  medium_term: 'Medium-term civil improvement',
  long_term: 'Long-term structural redesign or grade separation',
};

export const WORK_STAGES = {
  recommended_only: 'Audit recommendation published (not yet sanctioned)',
  sanctioned: 'Administrative or financial sanction issued',
  tendered: 'Tender floated / bids invited',
  awarded: 'Work order / LoA awarded',
  in_progress: 'Remedial work in progress on site',
  physically_completed: 'Remedial work physically completed',
  halted_or_dropped: 'Work halted, deferred, or dropped',
  unverified: 'Mentioned without sanction or work-order reference',
};

export const WORK_STAGE_ORDER = [
  'recommended_only',
  'sanctioned',
  'tendered',
  'awarded',
  'in_progress',
  'physically_completed',
];

/** Expected forward or administrative transitions between work stages. */
export const ALLOWED_WORK_TRANSITIONS = {
  recommended_only: ['sanctioned', 'halted_or_dropped'],
  sanctioned: ['tendered', 'awarded', 'halted_or_dropped'],
  tendered: ['awarded', 'halted_or_dropped'],
  awarded: ['in_progress', 'physically_completed', 'halted_or_dropped'],
  in_progress: ['physically_completed', 'halted_or_dropped'],
  physically_completed: [],
  halted_or_dropped: ['sanctioned', 'tendered'],
  unverified: ['sanctioned', 'tendered', 'awarded'],
};

export const REVIEW_AUTHORITIES = {
  morth: 'Ministry of Road Transport and Highways (MoRTH)',
  nhai_safety: 'NHAI Safety / Independent Engineer audit cell',
  state_pwd_audit: 'State PWD Road Safety Cell',
  state_rsc: 'State Road Safety Council / Lead Agency',
  district_rsc: 'District Road Safety Committee (DRSC)',
  empanelled_auditor: 'Empanelled IIT / IRC certified Road Safety Auditor',
  other_authority: 'Other competent authority',
  contractor_self: 'Contractor or unverified third party (not a competent authority)',
};

export const COMPETENT_REVIEW_AUTHORITIES = [
  'morth',
  'nhai_safety',
  'state_pwd_audit',
  'state_rsc',
  'district_rsc',
  'empanelled_auditor',
  'other_authority',
];

export const POST_REVIEW_OUTCOMES = {
  verified_effective: 'Published evidence confirms remedial engineering completed as audited',
  partially_effective_further_work: 'Published review notes partial compliance or further work needed',
  not_yet_verified: 'Review initiated; authority evidence not yet published',
  insufficient_evidence: 'Published note lacks measurable verification details',
};

export const OBSERVATION_KINDS = {
  missing_signage: 'Missing or obscured traffic signs or markings',
  broken_barrier: 'Damaged crash barrier, median opening, or bollard',
  unlit_junction: 'Non-working junction lighting or poor night visibility',
  waterlogging_skid: 'Waterlogging, gravel, or uneven pavement surface',
  encroachment_sightline: 'Sightline obstruction or pedestrian path blockage',
  work_incomplete_mismatch: 'On-ground condition differs from published work status',
  other: 'Other road condition observation',
};

export const OFFICIAL_PROVENANCE = ['auditNotification', 'roadAuthorityPortal', 'tenderPortal', 'rtiReply'];
export const COMMUNITY_PROVENANCE = ['communityReport', 'localSurvey'];

const EARTH_RADIUS_M = 6371000;

// Patterns that indicate personal crash victim or individual involvement information
// that must never appear in a public road-safety explorer summary.
const VICTIM_PII_RE = /\b(victim\s*(name|id|details?)|deceased\s*(name|person|driver|rider|pedestrian)|injured\s*(name|person|patient)|next\s*of\s*kin|father\s*name|mother\s*name|spouse\s*name|fir\s*(no|number|#)|mlc\s*(no|number|#)|post[\s-]*mortem\s*(no|number|report)|pmr\s*(no|number)|uhid|ipd\s*(no|number)|opd\s*(no|number)|patient\s*(id|name|ward)|driving\s*licen[cs]e\s*(no|number)?|dl\s*(no|number))\b/i;
const VEHICLE_PLATE_RE = /\b[A-Z]{2}[\s-]?\d{1,2}[\s-]?[A-Z]{1,3}[\s-]?\d{4}\b/;

export const normKey = (s) => (typeof s === 'string' ? s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() : '');

/** Spherical Haversine distance in metres between two WGS-84 coordinate pairs. */
export function haversineMeters(lat1, lon1, lat2, lon2) {
  if (![lat1, lon1, lat2, lon2].every((n) => typeof n === 'number' && Number.isFinite(n))) return null;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

/** Return matched privacy-sensitive categories if a text contains crash victim or personal identifiers. */
export function detectVictimPii(text) {
  if (typeof text !== 'string' || !text.trim()) return [];
  const hits = new Set(findPersonalIdentifiers(text));
  if (VICTIM_PII_RE.test(text)) hits.add('victim_record');
  if (VEHICLE_PLATE_RE.test(text)) hits.add('vehicle_plate');
  return [...hits];
}

/** Redact text containing personal crash victim details for safe public display. */
export function suppressVictimInfo(text) {
  if (typeof text !== 'string' || !text.trim()) return text;
  const hits = detectVictimPii(text);
  if (hits.length === 0) return text;
  return '[SUPPRESSED: contains personal crash victim or vehicle-identifying detail]';
}

function checkFreshness(record, label, today) {
  const seen = val(record, 'checkedOn');
  const age = seen ? daysBetween(seen, today) : null;
  if (age === null || age <= FRESH_DAYS) return [];
  return [{
    id: `${record.id}-fresh`,
    level: 'check',
    recordIds: [record.id],
    text: `You last checked ${label} online ${age} days ago. Look again on the authority portal for revised work status or post-work audit uploads.`,
    calculation: [`${today} - ${seen} = ${age} days (re-check after ${FRESH_DAYS})`],
  }];
}

function coordsOf(record, latField = 'latitude', lonField = 'longitude') {
  const lat = val(record, latField);
  const lon = val(record, lonField);
  return {
    lat,
    lon,
    hasLat: lat !== null,
    hasLon: lon !== null,
    complete: lat !== null && lon !== null,
  };
}

function inIndiaBounds(lat, lon) {
  return (
    lat >= INDIA_LAT_RANGE[0] &&
    lat <= INDIA_LAT_RANGE[1] &&
    lon >= INDIA_LON_RANGE[0] &&
    lon <= INDIA_LON_RANGE[1]
  );
}

/**
 * Check duplicate blackspot keys, same-name/district junctions split across keys,
 * spatially overlapping coordinates (<= DUPLICATE_PROXIMITY_METERS), and orphan records.
 */
export function duplicateJunctionFindings(blackspots, childRecords) {
  const out = [];
  const byKey = new Map();
  const byNameDistrict = new Map();

  for (const b of blackspots) {
    const bk = normKey(val(b, 'blackspotKey'));
    if (bk) {
      if (!byKey.has(bk)) byKey.set(bk, []);
      byKey.get(bk).push(b);
    }
    const nameKey = `${normKey(val(b, 'junctionName'))}::${normKey(val(b, 'districtState'))}`;
    if (normKey(val(b, 'junctionName')) && normKey(val(b, 'districtState')) && bk) {
      if (!byNameDistrict.has(nameKey)) byNameDistrict.set(nameKey, new Map());
      byNameDistrict.get(nameKey).set(bk, b);
    }
  }

  for (const list of byKey.values()) {
    if (list.length < 2) continue;
    const names = new Set(list.map((b) => normKey(val(b, 'junctionName'))).filter(Boolean));
    const districts = new Set(list.map((b) => normKey(val(b, 'districtState'))).filter(Boolean));
    const codes = new Set(list.map((b) => normKey(val(b, 'blackspotCode'))).filter(Boolean));
    const diffCoords = [];
    const base = coordsOf(list[0]);
    for (let i = 1; i < list.length; i += 1) {
      const next = coordsOf(list[i]);
      if (base.complete && next.complete) {
        const d = haversineMeters(base.lat, base.lon, next.lat, next.lon);
        if (d > DUPLICATE_PROXIMITY_METERS) diffCoords.push(`${list[i].id}: ${d} m apart`);
      }
    }
    if (names.size > 1 || districts.size > 1 || codes.size > 1 || diffCoords.length > 0) {
      out.push({
        id: `${list[0].id}-duplicate-key-conflict`,
        level: 'check',
        recordIds: list.map((b) => b.id),
        text: `Multiple blackspot entries share key "${val(list[0], 'blackspotKey')}" with different junction names, districts, official IDs, or coordinates. Split distinct junctions under separate keys before linking work orders.`,
        calculation: diffCoords.length ? diffCoords : list.map((b) => `${b.id}: ${val(b, 'junctionName')} (${val(b, 'districtState')})`),
      });
    } else {
      out.push({
        id: `${list[0].id}-duplicate-key`,
        level: 'note',
        recordIds: list.map((b) => b.id),
        text: `${list.length} assessment entries share blackspot key "${val(list[0], 'blackspotKey')}". Confirm whether one is a newer re-audit revision so junction counts are not doubled.`,
      });
    }
  }

  for (const keysMap of byNameDistrict.values()) {
    if (keysMap.size < 2) continue;
    const entries = [...keysMap.values()];
    out.push({
      id: `${entries[0].id}-duplicate-name`,
      level: 'check',
      recordIds: entries.map((b) => b.id),
      text: `${keysMap.size} separate blackspot keys name "${val(entries[0], 'junctionName')}" in ${val(entries[0], 'districtState')}. Confirm whether an agency re-numbered the same junction across audits.`,
      calculation: entries.map((b) => `${val(b, 'blackspotKey')} (${val(b, 'blackspotCode') || 'no official ID'}, ${val(b, 'issuingAgency')})`),
    });
  }

  // Same official blackspotCode used across distinct blackspot keys
  const byOfficialCode = new Map();
  for (const b of blackspots) {
    const code = normKey(val(b, 'blackspotCode'));
    const bk = normKey(val(b, 'blackspotKey'));
    if (!code || !bk) continue;
    if (!byOfficialCode.has(code)) byOfficialCode.set(code, new Map());
    byOfficialCode.get(code).set(bk, b);
  }
  for (const keysMap of byOfficialCode.values()) {
    if (keysMap.size < 2) continue;
    const entries = [...keysMap.values()];
    out.push({
      id: `${entries[0].id}-duplicate-code`,
      level: 'check',
      recordIds: entries.map((b) => b.id),
      text: `${keysMap.size} separate blackspot keys share official blackspot ID "${val(entries[0], 'blackspotCode')}". Consolidate duplicate entries for the same junction.`,
      calculation: entries.map((b) => `${val(b, 'blackspotKey')}: ${val(b, 'junctionName')}`),
    });
  }

  // Spatial proximity check across distinct blackspot keys
  const uniqueByKey = [...byKey.values()].map((list) => list[0]);
  for (let i = 0; i < uniqueByKey.length; i += 1) {
    const a = uniqueByKey[i];
    const ca = coordsOf(a);
    if (!ca.complete) continue;
    for (let j = i + 1; j < uniqueByKey.length; j += 1) {
      const b = uniqueByKey[j];
      const cb = coordsOf(b);
      if (!cb.complete) continue;
      const dist = haversineMeters(ca.lat, ca.lon, cb.lat, cb.lon);
      if (dist !== null && dist <= DUPLICATE_PROXIMITY_METERS) {
        out.push({
          id: `${a.id}-${b.id}-spatial-duplicate`,
          level: 'check',
          recordIds: [a.id, b.id],
          text: `Blackspot "${val(a, 'blackspotKey')}" and "${val(b, 'blackspotKey')}" are ${dist} m apart (within ${DUPLICATE_PROXIMITY_METERS} m). They may represent overlapping audits of the same junction.`,
          calculation: [`Haversine(${ca.lat}, ${ca.lon} -> ${cb.lat}, ${cb.lon}) = ${dist} m <= ${DUPLICATE_PROXIMITY_METERS} m`],
        });
      }
    }
  }

  const validKeys = new Set(byKey.keys());
  for (const r of childRecords) {
    const bk = normKey(val(r, 'blackspotKey'));
    if (!bk || !validKeys.has(bk)) {
      out.push({
        id: `${r.id}-orphan-blackspot`,
        level: 'gap',
        recordIds: [r.id],
        text: `Record "${r.id}" references blackspot key "${val(r, 'blackspotKey') || '(missing)'}", which does not match any published blackspot entry. Add the blackspot assessment record so links stay clear.`,
      });
    }
  }

  return out;
}

/**
 * Validate blackspot map geometry (point, corridor, polygon), India bounds sanity,
 * corridor start/end chord calculations, and spatial alignment of community observations.
 */
export function geometryFindings(blackspots, observations) {
  const out = [];
  const primaryByKey = new Map();

  for (const b of blackspots) {
    const bk = normKey(val(b, 'blackspotKey'));
    const label = `${val(b, 'junctionName') || val(b, 'blackspotKey') || b.id}`;
    const c = coordsOf(b);
    const kind = val(b, 'geometryKind');

    if (c.hasLat !== c.hasLon) {
      out.push({
        id: `${b.id}-partial-coords`,
        level: 'gap',
        recordIds: [b.id],
        text: `Blackspot "${label}" has only one of latitude or longitude entered. Enter both coordinates to locate the junction on a map.`,
      });
    } else if (!c.complete) {
      out.push({
        id: `${b.id}-missing-coords`,
        level: 'gap',
        recordIds: [b.id],
        text: `Blackspot "${label}" has no map coordinates entered (chainage or landmark alone may not resolve the exact junction).`,
      });
    } else {
      if (c.lat === 0 && c.lon === 0) {
        out.push({
          id: `${b.id}-zero-coords`,
          level: 'check',
          recordIds: [b.id],
          text: `Blackspot "${label}" has coordinates (0, 0), which looks like a placeholder rather than a surveyed junction.`,
        });
      } else if (!inIndiaBounds(c.lat, c.lon)) {
        out.push({
          id: `${b.id}-bounds-coords`,
          level: 'check',
          recordIds: [b.id],
          text: `Coordinates (${c.lat}, ${c.lon}) for "${label}" fall outside typical India bounds (${INDIA_LAT_RANGE[0]}..${INDIA_LAT_RANGE[1]} N, ${INDIA_LON_RANGE[0]}..${INDIA_LON_RANGE[1]} E). Check whether latitude and longitude were swapped.`,
          calculation: [`lat=${c.lat}, lon=${c.lon}`],
        });
      }

      if (kind === 'corridor') {
        const end = coordsOf(b, 'endLatitude', 'endLongitude');
        if (!end.complete) {
          out.push({
            id: `${b.id}-corridor-no-end`,
            level: 'gap',
            recordIds: [b.id],
            text: `Blackspot "${label}" is marked as a linear corridor, but end coordinates are missing.`,
          });
        } else {
          if (!inIndiaBounds(end.lat, end.lon)) {
            out.push({
              id: `${b.id}-corridor-end-bounds`,
              level: 'check',
              recordIds: [b.id],
              text: `Corridor end coordinates (${end.lat}, ${end.lon}) for "${label}" fall outside typical India bounds. Check for swapped digits.`,
            });
          }
          const chord = haversineMeters(c.lat, c.lon, end.lat, end.lon);
          const declaredLen = val(b, 'radiusOrLengthMeters');
          if (chord === 0) {
            out.push({
              id: `${b.id}-corridor-zero-length`,
              level: 'check',
              recordIds: [b.id],
              text: `Corridor start and end coordinates for "${label}" are identical (0 m length). Enter distinct endpoints or change geometry type to point.`,
            });
          } else {
            const calc = [`Start (${c.lat}, ${c.lon}) to End (${end.lat}, ${end.lon}) = ${chord} m`];
            if (declaredLen !== null && Math.abs(chord - declaredLen) > Math.max(250, declaredLen * 0.5)) {
              calc.push(`Declared length = ${declaredLen} m; straight-line difference = ${Math.abs(chord - declaredLen)} m`);
              out.push({
                id: `${b.id}-corridor-length-mismatch`,
                level: 'check',
                recordIds: [b.id],
                text: `Published corridor length (${formatNumber(declaredLen)} m) for "${label}" differs substantially from the straight-line coordinate span (${formatNumber(chord)} m). Verify chainage endpoints.`,
                calculation: calc,
              });
            } else {
              out.push({
                id: `${b.id}-corridor-span`,
                level: 'note',
                recordIds: [b.id],
                text: `Corridor geometry for "${label}" spans ${formatNumber(chord)} m straight-line between published endpoints.`,
                calculation: calc,
              });
            }
          }
        }
      } else if (kind === 'polygon' && val(b, 'radiusOrLengthMeters') === null) {
        out.push({
          id: `${b.id}-polygon-no-radius`,
          level: 'gap',
          recordIds: [b.id],
          text: `Blackspot "${label}" uses multi-arm polygon geometry without an influence radius or perimeter length.`,
        });
      }

      if (bk && !primaryByKey.has(bk)) primaryByKey.set(bk, { record: b, coords: c });
    }
  }

  for (const obs of observations) {
    const bk = normKey(val(obs, 'blackspotKey'));
    const oc = coordsOf(obs);
    if (oc.hasLat !== oc.hasLon) {
      out.push({
        id: `${obs.id}-obs-partial-coords`,
        level: 'gap',
        recordIds: [obs.id],
        text: `Community observation ${obs.id} has only one of latitude or longitude entered.`,
      });
      continue;
    }
    if (!oc.complete) continue;
    if (!inIndiaBounds(oc.lat, oc.lon)) {
      out.push({
        id: `${obs.id}-obs-bounds`,
        level: 'check',
        recordIds: [obs.id],
        text: `Community observation ${obs.id} has coordinates (${oc.lat}, ${oc.lon}) outside typical India bounds.`,
      });
    }
    const target = primaryByKey.get(bk);
    if (target) {
      const dist = haversineMeters(target.coords.lat, target.coords.lon, oc.lat, oc.lon);
      const allowedRadius = Math.max(OBSERVATION_MAX_DISTANCE_METERS, val(target.record, 'radiusOrLengthMeters') || 0);
      if (dist !== null && dist > allowedRadius) {
        out.push({
          id: `${obs.id}-obs-far`,
          level: 'check',
          recordIds: [target.record.id, obs.id],
          text: `Community observation ${obs.id} is located ${formatNumber(dist)} m from the indexed junction coordinates of "${val(target.record, 'blackspotKey')}" (outside ${formatNumber(allowedRadius)} m). Confirm whether it belongs to an adjacent stretch.`,
          calculation: [`Haversine = ${dist} m > ${allowedRadius} m`],
        });
      }
    }
  }

  return out;
}

/**
 * Track road-owning agency handovers per blackspotKey, detect missing effective dates,
 * and flag open work orders issued by an earlier road owner.
 */
export function roadOwnerFindings(blackspots, recommendations, workOrders) {
  const out = [];
  const byKey = new Map();

  const pushOwner = (record, dateField) => {
    const bk = normKey(val(record, 'blackspotKey'));
    const owner = val(record, 'roadOwner');
    if (!bk || !owner) return;
    if (!byKey.has(bk)) byKey.set(bk, []);
    byKey.get(bk).push({
      record,
      owner,
      effectiveOn: val(record, dateField) || val(record, 'auditDate') || val(record, 'sanctionedOn') || '',
      hasExplicitDate: Boolean(val(record, dateField)),
    });
  };

  blackspots.forEach((b) => pushOwner(b, 'ownerEffectiveOn'));
  recommendations.forEach((r) => pushOwner(r, 'ownerEffectiveOn'));
  workOrders.forEach((w) => pushOwner(w, 'sanctionedOn'));

  for (const [bk, items] of byKey.entries()) {
    const distinctOwners = new Set(items.map((x) => x.owner));
    if (distinctOwners.size <= 1) continue;

    const missingDates = items.filter((x) => !x.effectiveOn);
    if (missingDates.length > 0) {
      out.push({
        id: `${items[0].record.id}-owner-undated`,
        level: 'check',
        recordIds: items.map((x) => x.record.id),
        text: `Records for blackspot "${val(items[0].record, 'blackspotKey')}" list ${distinctOwners.size} different road owners (${[...distinctOwners].map((o) => ROAD_OWNERS[o] || o).join('; ')}), but ${missingDates.length} record${missingDates.length === 1 ? '' : 's'} lack an effective or sanction date to establish jurisdiction handover.`,
      });
      continue;
    }

    const sorted = [...items].sort((a, b) => (a.effectiveOn === b.effectiveOn ? a.record.id.localeCompare(b.record.id, 'en', { numeric: true }) : a.effectiveOn < b.effectiveOn ? -1 : 1));
    const current = sorted[sorted.length - 1];
    const chain = [];
    for (const item of sorted) {
      if (chain.length === 0 || chain[chain.length - 1].owner !== item.owner) {
        chain.push(item);
      }
    }

    // Same-date conflict check
    const sameDateDifferentOwners = new Map();
    for (const item of sorted) {
      if (!sameDateDifferentOwners.has(item.effectiveOn)) sameDateDifferentOwners.set(item.effectiveOn, new Set());
      sameDateDifferentOwners.get(item.effectiveOn).add(item.owner);
    }
    const ambiguousDate = [...sameDateDifferentOwners.entries()].find(([, owners]) => owners.size > 1);
    if (ambiguousDate) {
      out.push({
        id: `${current.record.id}-owner-same-date`,
        level: 'check',
        recordIds: sorted.map((x) => x.record.id),
        text: `Different road owners are recorded for "${val(current.record, 'blackspotKey')}" on the same date (${ambiguousDate[0]}). Confirm the formal handover notification to clarify current responsibility.`,
      });
    } else if (chain.length > 1) {
      out.push({
        id: `${current.record.id}-owner-handover`,
        level: 'note',
        recordIds: sorted.map((x) => x.record.id),
        text: `Road ownership for "${val(current.record, 'blackspotKey')}" changed across dated records; current recorded road owner is ${ROAD_OWNERS[current.owner] || current.owner} (from ${current.effectiveOn}).`,
        calculation: chain.map((c) => `${c.effectiveOn}: ${ROAD_OWNERS[c.owner] || c.owner}`),
      });
    }

    // Flag open work orders belonging to a previous road owner
    const openStages = new Set(['recommended_only', 'sanctioned', 'tendered', 'awarded', 'in_progress', 'unverified']);
    const mineOpen = workOrders.filter((w) => normKey(val(w, 'blackspotKey')) === bk && openStages.has(val(w, 'workStage')) && val(w, 'roadOwner') && val(w, 'roadOwner') !== current.owner);
    for (const w of mineOpen) {
      out.push({
        id: `${w.id}-owner-open-work`,
        level: 'check',
        recordIds: [w.id, current.record.id],
        text: `Work order ${val(w, 'workRef') || w.id} (${WORK_STAGES[val(w, 'workStage')] || val(w, 'workStage')}) lists ${ROAD_OWNERS[val(w, 'roadOwner')] || val(w, 'roadOwner')}, whereas the latest recorded owner of "${val(w, 'blackspotKey')}" is ${ROAD_OWNERS[current.owner] || current.owner}. Confirm whether responsibility or sanction was transferred.`,
      });
    }
  }

  return out;
}

/**
 * Validate remedial work-stage references, date order, stage transitions (skips/regressions),
 * overdue target dates, and unacted audit recommendations.
 */
export function workStageFindings(blackspots, recommendations, workOrders, today) {
  const out = [];

  for (const b of blackspots) {
    if (!OFFICIAL_PROVENANCE.includes(b.provenance)) {
      out.push({
        id: `${b.id}-unofficial-blackspot`,
        level: 'check',
        recordIds: [b.id],
        text: `Blackspot "${val(b, 'junctionName') || b.id}" is marked "${b.provenance}" rather than an official audit or authority portal. Check it against a published road-safety audit record.`,
      });
    }
    if (!val(b, 'auditDate')) {
      out.push({
        id: `${b.id}-no-audit-date`,
        level: 'gap',
        recordIds: [b.id],
        text: `Blackspot "${val(b, 'junctionName') || b.id}" has no audit publication date entered.`,
      });
    }
    out.push(...checkFreshness(b, `blackspot ${val(b, 'blackspotKey') || b.id}`, today));
  }

  // Track which recommendations have a linked work order
  const workByBlackspotAndRec = new Map();
  for (const w of workOrders) {
    const bk = normKey(val(w, 'blackspotKey'));
    const rc = normKey(val(w, 'linkedRecCode'));
    const mapKey = `${bk}::${rc}`;
    if (!workByBlackspotAndRec.has(mapKey)) workByBlackspotAndRec.set(mapKey, []);
    workByBlackspotAndRec.get(mapKey).push(w);
  }

  for (const rec of recommendations) {
    const bk = normKey(val(rec, 'blackspotKey'));
    const rc = normKey(val(rec, 'recCode'));
    if (!OFFICIAL_PROVENANCE.includes(rec.provenance)) {
      out.push({
        id: `${rec.id}-unofficial-rec`,
        level: 'check',
        recordIds: [rec.id],
        text: `Recommendation ${val(rec, 'recCode') || rec.id} does not cite an official audit or RTI reply. Confirm it against the published engineering audit.`,
      });
    }
    const matching = workByBlackspotAndRec.get(`${bk}::${rc}`) || [];
    if (matching.length === 0) {
      out.push({
        id: `${rec.id}-unacted-rec`,
        level: 'gap',
        recordIds: [rec.id],
        text: `Audit recommendation ${val(rec, 'recCode') || rec.id} (${MEASURE_CATEGORIES[val(rec, 'measureCategory')] || 'engineering measure'}) for ${val(rec, 'blackspotKey')} has no linked sanction or work order entered yet.`,
      });
    }
  }

  const stageRank = Object.fromEntries(WORK_STAGE_ORDER.map((s, idx) => [s, idx]));

  for (const w of workOrders) {
    const stage = val(w, 'workStage');
    const ref = val(w, 'workRef');
    const label = ref || w.id;

    if (!OFFICIAL_PROVENANCE.includes(w.provenance)) {
      out.push({
        id: `${w.id}-unofficial-work`,
        level: 'check',
        recordIds: [w.id],
        text: `Remedial work entry ${label} is not backed by an official tender portal, road authority register, or RTI reply.`,
      });
    }

    if (['sanctioned', 'tendered', 'awarded', 'in_progress', 'physically_completed'].includes(stage) && !ref) {
      out.push({
        id: `${w.id}-missing-work-ref`,
        level: 'gap',
        recordIds: [w.id],
        text: `Work entry ${w.id} for ${val(w, 'blackspotKey')} is marked "${WORK_STAGES[stage] || stage}" without a sanction, tender, or work-order reference.`,
      });
    }

    if (stage === 'physically_completed') {
      const completedOn = val(w, 'completedOn');
      const evidenceRef = val(w, 'completionEvidenceRef');
      if (!completedOn || !evidenceRef) {
        out.push({
          id: `${w.id}-missing-completion-evidence`,
          level: 'gap',
          recordIds: [w.id],
          text: `Work ${label} is marked physically completed, but ${!completedOn && !evidenceRef ? 'both the completion date and completion evidence reference are missing' : !completedOn ? 'the completion date is missing' : 'the completion evidence reference is missing'}. Completion cannot be treated as documented without published evidence.`,
        });
      }
    }

    // Chronological stage dates check
    const datePairs = [
      ['sanctionedOn', 'Sanctioned'],
      ['tenderPublishedOn', 'Tender published'],
      ['awardedOn', 'Awarded'],
      ['workStartedOn', 'Started'],
      ['completedOn', 'Completed'],
    ].map(([f, l]) => ({ field: f, label: l, date: val(w, f) })).filter((x) => x.date);

    for (let i = 1; i < datePairs.length; i += 1) {
      if (datePairs[i].date < datePairs[i - 1].date) {
        out.push({
          id: `${w.id}-date-order-${datePairs[i].field}`,
          level: 'check',
          recordIds: [w.id],
          text: `In work ${label}, "${datePairs[i].label}" (${datePairs[i].date}) is earlier than "${datePairs[i - 1].label}" (${datePairs[i - 1].date}). Check the work-order timeline.`,
          calculation: [`${datePairs[i].date} < ${datePairs[i - 1].date}`],
        });
      }
    }

    const target = val(w, 'targetCompletionOn');
    if (target && isIsoDay(today) && target < today && !['physically_completed', 'halted_or_dropped'].includes(stage)) {
      const lateDays = daysBetween(target, today);
      out.push({
        id: `${w.id}-overdue`,
        level: 'check',
        recordIds: [w.id],
        text: `Work ${label} (${WORK_STAGES[stage] || stage}) passed its target completion date (${target}) ${lateDays} day${lateDays === 1 ? '' : 's'} ago.`,
        calculation: [`${today} - ${target} = ${lateDays} days past target`],
      });
    }

    out.push(...checkFreshness(w, `work ${label}`, today));
  }

  // Work-stage transition checks when multiple work-order status records exist for the same blackspot & recommendation
  for (const list of workByBlackspotAndRec.values()) {
    if (list.length < 2) continue;
    const dated = list
      .map((w) => ({
        w,
        on: val(w, 'stageUpdatedOn') || val(w, 'completedOn') || val(w, 'workStartedOn') || val(w, 'awardedOn') || val(w, 'tenderPublishedOn') || val(w, 'sanctionedOn') || '',
      }))
      .sort((a, b) => (a.on === b.on ? a.w.id.localeCompare(b.w.id, 'en', { numeric: true }) : a.on < b.on ? -1 : 1));

    const undated = dated.filter((x) => !x.on);
    if (undated.length) {
      out.push({
        id: `${list[0].id}-transition-undated`,
        level: 'gap',
        recordIds: list.map((w) => w.id),
        text: `${list.length} stage entries exist for ${val(list[0], 'blackspotKey')}, but ${undated.length} lack stage or milestone dates to order the transition sequence.`,
      });
      continue;
    }

    for (let i = 1; i < dated.length; i += 1) {
      const prev = dated[i - 1].w;
      const next = dated[i].w;
      const fromStage = val(prev, 'workStage');
      const toStage = val(next, 'workStage');
      if (!fromStage || !toStage || fromStage === toStage) continue;
      const allowed = ALLOWED_WORK_TRANSITIONS[fromStage] || [];
      const fromRank = stageRank[fromStage];
      const toRank = stageRank[toStage];

      if (!allowed.includes(toStage)) {
        const isRegression = fromRank !== undefined && toRank !== undefined && toRank < fromRank;
        out.push({
          id: `${next.id}-invalid-transition`,
          level: 'check',
          recordIds: [prev.id, next.id],
          text: isRegression
            ? `Work stage for ${val(next, 'workRef') || next.id} moved backward from "${WORK_STAGES[fromStage]}" (${dated[i - 1].on}) to "${WORK_STAGES[toStage]}" (${dated[i].on}). Record whether the earlier tender or work order was cancelled or re-issued.`
            : `Work stage for ${val(next, 'workRef') || next.id} jumped from "${WORK_STAGES[fromStage]}" (${dated[i - 1].on}) directly to "${WORK_STAGES[toStage]}" (${dated[i].on}), skipping intermediate stages.`,
          calculation: [`${fromStage} (${dated[i - 1].on}) -> ${toStage} (${dated[i].on})`],
        });
      } else {
        out.push({
          id: `${next.id}-valid-transition`,
          level: 'note',
          recordIds: [prev.id, next.id],
          text: `Work stage transitioned cleanly from "${WORK_STAGES[fromStage]}" (${dated[i - 1].on}) to "${WORK_STAGES[toStage]}" (${dated[i].on}).`,
          calculation: [`${fromStage} -> ${toStage}`],
        });
      }
    }
  }

  return out;
}

/**
 * Determine whether a blackspot has a qualifying post-work review status.
 * Status is 'reviewed' ONLY when a competent authority publishes dated evidence
 * for a physically completed remedial work that itself carries completion evidence.
 */
export function postWorkReviewStatus(blackspot, workOrders, reviews) {
  const bk = normKey(val(blackspot, 'blackspotKey'));
  const mineWorks = workOrders.filter((w) => normKey(val(w, 'blackspotKey')) === bk);
  const completedWithEvidence = mineWorks.filter(
    (w) =>
      val(w, 'workStage') === 'physically_completed' &&
      Boolean(val(w, 'completedOn')) &&
      Boolean(val(w, 'completionEvidenceRef')) &&
      OFFICIAL_PROVENANCE.includes(w.provenance),
  );

  const mineReviews = reviews.filter((r) => normKey(val(r, 'blackspotKey')) === bk);
  const qualifying = mineReviews.filter((r) => {
    const auth = val(r, 'reviewAuthority');
    const outcome = val(r, 'reviewOutcome');
    const date = val(r, 'reviewDate');
    const evidenceRef = val(r, 'publishedEvidenceRef');
    if (!OFFICIAL_PROVENANCE.includes(r.provenance)) return false;
    if (!COMPETENT_REVIEW_AUTHORITIES.includes(auth)) return false;
    if (!date || !evidenceRef) return false;
    if (!['verified_effective', 'partially_effective_further_work'].includes(outcome)) return false;
    if (completedWithEvidence.length === 0) return false;
    // Check linkedWorkRef if supplied, otherwise require reviewDate >= at least one completed work date
    const linkedRef = normKey(val(r, 'linkedWorkRef'));
    if (linkedRef) {
      const targetWork = completedWithEvidence.find((w) => normKey(val(w, 'workRef')) === linkedRef);
      if (!targetWork) return false;
      if (date < val(targetWork, 'completedOn')) return false;
    } else if (!completedWithEvidence.some((w) => date >= val(w, 'completedOn'))) {
      return false;
    }
    return true;
  });

  if (qualifying.length > 0) {
    const latest = [...qualifying].sort((a, b) => (val(a, 'reviewDate') < val(b, 'reviewDate') ? 1 : -1))[0];
    return {
      status: 'reviewed',
      label: POST_REVIEW_OUTCOMES[val(latest, 'reviewOutcome')] || 'Post-work review published by competent authority',
      review: latest,
    };
  }

  return {
    status: 'not_published',
    label: 'Post-work review not established (requires competent-authority published evidence after documented completion)',
    review: null,
  };
}

/**
 * Evaluate post-work review records and enforce strict authority-evidence gating.
 */
export function postWorkReviewFindings(blackspots, workOrders, reviews, today) {
  const out = [];

  for (const r of reviews) {
    const bk = normKey(val(r, 'blackspotKey'));
    const auth = val(r, 'reviewAuthority');
    const reviewDate = val(r, 'reviewDate');
    const evidenceRef = val(r, 'publishedEvidenceRef');
    const outcome = val(r, 'reviewOutcome');
    const label = val(r, 'authorityName') || r.id;

    if (!OFFICIAL_PROVENANCE.includes(r.provenance)) {
      out.push({
        id: `${r.id}-review-unofficial`,
        level: 'check',
        recordIds: [r.id],
        text: `Post-work review entry from "${label}" uses non-official provenance (${r.provenance}). Post-work review status is withheld until published by a competent authority.`,
      });
    }
    if (!COMPETENT_REVIEW_AUTHORITIES.includes(auth)) {
      out.push({
        id: `${r.id}-review-incompetent-authority`,
        level: 'check',
        recordIds: [r.id],
        text: `Post-work review entry "${label}" names a contractor or unverified third party rather than a competent road-safety authority. Post-work review status is not granted.`,
      });
    }
    if (!evidenceRef || !reviewDate) {
      out.push({
        id: `${r.id}-review-missing-evidence`,
        level: 'gap',
        recordIds: [r.id],
        text: `Post-work review entry "${label}" is missing ${!evidenceRef && !reviewDate ? 'both the review date and published evidence reference' : !evidenceRef ? 'a published evidence reference' : 'a review date'}. Post-work review status cannot be shown without published authority evidence.`,
      });
    }

    const linkedRef = normKey(val(r, 'linkedWorkRef'));
    const matchingWork = workOrders.find(
      (w) => normKey(val(w, 'blackspotKey')) === bk && (!linkedRef || normKey(val(w, 'workRef')) === linkedRef),
    );
    if (!matchingWork) {
      out.push({
        id: `${r.id}-review-no-work`,
        level: 'gap',
        recordIds: [r.id],
        text: `Post-work review "${label}" does not match a completed remedial work order for ${val(r, 'blackspotKey')}.`,
      });
    } else if (val(matchingWork, 'workStage') !== 'physically_completed' || !val(matchingWork, 'completionEvidenceRef')) {
      out.push({
        id: `${r.id}-review-before-completion`,
        level: 'check',
        recordIds: [r.id, matchingWork.id],
        text: `Post-work review "${label}" cannot certify completion while work ${val(matchingWork, 'workRef') || matchingWork.id} is at stage "${WORK_STAGES[val(matchingWork, 'workStage')] || val(matchingWork, 'workStage')}" or lacks completion evidence.`,
      });
    } else if (reviewDate && val(matchingWork, 'completedOn') && reviewDate < val(matchingWork, 'completedOn')) {
      out.push({
        id: `${r.id}-review-predates-work`,
        level: 'check',
        recordIds: [r.id, matchingWork.id],
        text: `Post-work review date (${reviewDate}) is earlier than the recorded work completion date (${val(matchingWork, 'completedOn')}). Post-work review status is withheld until the dates are reconciled.`,
        calculation: [`${reviewDate} < ${val(matchingWork, 'completedOn')}`],
      });
    }

    if (outcome === 'not_yet_verified' || outcome === 'insufficient_evidence') {
      out.push({
        id: `${r.id}-review-unsettled`,
        level: 'note',
        recordIds: [r.id],
        text: `Post-work review "${label}" is recorded as "${POST_REVIEW_OUTCOMES[outcome]}".`,
      });
    }

    out.push(...checkFreshness(r, `post-work review ${r.id}`, today));
  }

  for (const b of blackspots) {
    const status = postWorkReviewStatus(b, workOrders, reviews);
    out.push({
      id: `${b.id}-post-work-status`,
      level: status.status === 'reviewed' ? 'note' : 'gap',
      recordIds: status.review ? [b.id, status.review.id] : [b.id],
      text: `Blackspot "${val(b, 'junctionName') || val(b, 'blackspotKey')}": ${status.label}.`,
    });
  }

  return out;
}

/**
 * Keep the community observation channel strictly separated from engineering audit findings
 * and surface completion-vs-observation mismatches neutrally.
 */
export function communityChannelFindings(blackspots, workOrders, observations) {
  const out = [];
  if (observations.length === 0) return out;

  out.push({
    id: 'community-channel-separation',
    level: 'note',
    recordIds: observations.map((o) => o.id),
    text: `${observations.length} community observation${observations.length === 1 ? ' is' : 's are'} recorded in the separate community channel. Community observations are not engineering safety audits and do not change official work-stage or post-work review status.`,
  });

  for (const obs of observations) {
    if (!COMMUNITY_PROVENANCE.includes(obs.provenance)) {
      out.push({
        id: `${obs.id}-obs-provenance`,
        level: 'check',
        recordIds: [obs.id],
        text: `Community observation ${obs.id} should carry community provenance rather than official audit provenance.`,
      });
    }
    const bk = normKey(val(obs, 'blackspotKey'));
    const obsDate = val(obs, 'observedOn');
    const mismatch = val(obs, 'matchesClaimedWork') === 'no' || val(obs, 'observationKind') === 'work_incomplete_mismatch';
    const completedWorks = workOrders.filter(
      (w) => normKey(val(w, 'blackspotKey')) === bk && val(w, 'workStage') === 'physically_completed',
    );
    if (mismatch && completedWorks.length > 0) {
      const latestCompleted = completedWorks.find((w) => val(w, 'completedOn')) || completedWorks[0];
      const compDate = val(latestCompleted, 'completedOn');
      const timing = obsDate && compDate && obsDate >= compDate
        ? `on ${obsDate} (after recorded completion ${compDate})`
        : obsDate || 'without a date';
      out.push({
        id: `${obs.id}-obs-vs-completion`,
        level: 'check',
        recordIds: [obs.id, latestCompleted.id],
        text: `Community observation ${obs.id} (${timing}) reports on-ground conditions differing from completed work ${val(latestCompleted, 'workRef') || latestCompleted.id}. This remains a separate community report for follow-up, not an engineering audit finding.`,
      });
    }
  }

  return out;
}

/** Detect any personal crash victim or individual-identifying details across all records. */
export function privacyFindings(records) {
  const out = [];
  for (const r of records) {
    const flaggedFields = [];
    for (const [fieldId, entry] of Object.entries(r.values || {})) {
      if (fieldId === 'privateNote') continue;
      if (!entry || entry.state !== 'value' || typeof entry.value !== 'string') continue;
      const hits = detectVictimPii(entry.value);
      if (hits.length > 0) flaggedFields.push(`${fieldId} (${hits.join(', ')})`);
    }
    if (flaggedFields.length > 0) {
      out.push({
        id: `${r.id}-victim-pii-suppressed`,
        level: 'check',
        recordIds: [r.id],
        text: `Record ${r.id} contains potential personal crash victim or vehicle-identifying text in: ${flaggedFields.join('; ')}. Remove personal details; public summaries automatically suppress these fields.`,
      });
    }
  }
  return out;
}

/**
 * Build a privacy-safe public summary separating Engineering Audits & Remedial Works
 * from Community Observations, and suppressing any personal crash victim information.
 */
export function buildPublicSummary(records, { today = CHECKED } = {}) {
  const blackspots = records.filter((r) => r.type === 'blackspot');
  const recommendations = records.filter((r) => r.type === 'recommendation');
  const workOrders = records.filter((r) => r.type === 'workOrder');
  const reviews = records.filter((r) => r.type === 'postWorkReview');
  const observations = records.filter((r) => r.type === 'communityObservation');

  const lines = [];
  lines.push(`ROAD-SAFETY BLACKSPOT PUBLIC SUMMARY (${today})`);
  lines.push('CHANNEL 1: OFFICIAL ENGINEERING AUDITS & REMEDIAL ACTIONS');
  if (blackspots.length === 0) {
    lines.push('No published blackspot assessments entered.');
  } else {
    for (const b of blackspots) {
      const status = postWorkReviewStatus(b, workOrders, reviews);
      const bk = normKey(val(b, 'blackspotKey'));
      const recs = recommendations.filter((r) => normKey(val(r, 'blackspotKey')) === bk);
      const works = workOrders.filter((w) => normKey(val(w, 'blackspotKey')) === bk);
      const c = coordsOf(b);
      lines.push(`- [${val(b, 'blackspotKey')}] ${suppressVictimInfo(val(b, 'junctionName'))} (${val(b, 'districtState')})`);
      lines.push(`  Audit date: ${val(b, 'auditDate') || 'not known'} | Agency: ${suppressVictimInfo(val(b, 'issuingAgency'))} | Road owner: ${ROAD_OWNERS[val(b, 'roadOwner')] || 'not known'}`);
      lines.push(`  Geometry: ${GEOMETRY_KINDS[val(b, 'geometryKind')] || 'not specified'}${c.complete ? ` (${c.lat}, ${c.lon})` : ''}`);
      lines.push(`  Published risk factors: ${suppressVictimInfo(val(b, 'riskFactors'))}`);
      lines.push(`  Recommendations (${recs.length}): ${recs.map((r) => `${val(r, 'recCode')}: ${suppressVictimInfo(val(r, 'description'))}`).join(' | ') || 'none entered'}`);
      lines.push(`  Remedial works (${works.length}): ${works.map((w) => `${val(w, 'workRef') || w.id} [${WORK_STAGES[val(w, 'workStage')] || val(w, 'workStage')}]${val(w, 'sanctionedAmount') !== null ? ` (${formatMoney(val(w, 'sanctionedAmount'))})` : ''}`).join(' | ') || 'none entered'}`);
      lines.push(`  Post-work review status: ${status.label}`);
    }
  }

  lines.push('');
  lines.push('CHANNEL 2: COMMUNITY OBSERVATIONS (UNVERIFIED CITIZEN INPUT — NOT AN ENGINEERING AUDIT)');
  if (observations.length === 0) {
    lines.push('No community observations entered.');
  } else {
    for (const o of observations) {
      lines.push(`- [${val(o, 'blackspotKey')}] ${val(o, 'observedOn') || 'date not known'} (${OBSERVATION_KINDS[val(o, 'observationKind')] || 'observation'}): ${suppressVictimInfo(val(o, 'observationText'))}`);
    }
  }
  return lines.join('\n');
}

/** Run all domain checks for the blackspot audit & remedial-work explorer. */
export function analyseBlackspotExplorer(records, { today = CHECKED } = {}) {
  const blackspots = records.filter((r) => r.type === 'blackspot');
  const recommendations = records.filter((r) => r.type === 'recommendation');
  const workOrders = records.filter((r) => r.type === 'workOrder');
  const reviews = records.filter((r) => r.type === 'postWorkReview');
  const observations = records.filter((r) => r.type === 'communityObservation');

  return [
    ...privacyFindings(records),
    ...duplicateJunctionFindings(blackspots, [...recommendations, ...workOrders, ...reviews, ...observations]),
    ...geometryFindings(blackspots, observations),
    ...roadOwnerFindings(blackspots, recommendations, workOrders),
    ...workStageFindings(blackspots, recommendations, workOrders, today),
    ...postWorkReviewFindings(blackspots, workOrders, reviews, today),
    ...communityChannelFindings(blackspots, workOrders, observations),
  ];
}

export default {
  slug: 'road-safety-blackspot-audit-explorer',
  issue: 3198,
  title: 'Road-safety blackspot audit recommendation and remedial-work completion explorer',
  summary: 'Track officially published blackspot assessments, engineering audit recommendations, road-owning agency handovers, sanction and work-order stages, and authority post-work reviews, with a separate channel for community observations and crash-victim privacy protection.',
  jurisdiction: 'All-India framework under MoRTH road-safety blackspot protocols and the Motor Vehicles Act, 1988 (section 198A). Road ownership and engineering standards vary across NHAI, State PWD, and municipal authorities.',
  reviewNote: 'This explorer has not yet been reviewed by a road-safety engineer or legal-aid practitioner. It organises public records and community observations side by side; it does not certify junction safety or decide fault.',
  persistence: 'device',
  evidence: true,
  evidenceNote: 'Attach non-personal site photos of junction signage, barriers, or completed road geometry (hidden GPS/EXIF metadata is stripped automatically). Never upload crash-scene photos showing people or number plates.',
  exportNote: 'Private notes are omitted, and any crash-victim or vehicle-identifying text is flagged for removal. Engineering audit records and community observations remain clearly labelled as separate channels.',
  intro: [
    'Road-safety blackspot studies identify recurring crash junctions, but residents rarely have one place to trace the recommended engineering fix, the agency that owns the road, the work order, and whether a competent authority ever verified the work after completion.',
    'This workspace separates official engineering audits, work orders, and authority post-work reviews from community observations, while blocking or suppressing personal crash victim details.',
  ],
  sources: [
    {
      id: 'morth',
      label: 'Ministry of Road Transport and Highways (MoRTH)',
      url: 'https://morth.nic.in/',
      checkedOn: CHECKED,
      covers: 'National road-safety blackspot identification criteria, Road Safety Audit guidelines, and engineering rectification circulars.',
    },
    {
      id: 'nhai',
      label: 'National Highways Authority of India (NHAI)',
      url: 'https://nhai.gov.in/',
      checkedOn: CHECKED,
      covers: 'National Highway blackspot rectification status, Project Implementation Units (PIUs), and safety corridor works.',
    },
    {
      id: 'parivahan',
      label: 'Parivahan Sewa / eDAR-iRAD portal (MoRTH)',
      url: 'https://parivahan.gov.in/',
      checkedOn: CHECKED,
      covers: 'National transport and aggregate road-safety reporting frameworks under MoRTH.',
    },
    {
      id: 'eprocure',
      label: 'Central Public Procurement Portal (eProcure)',
      url: 'https://eprocure.gov.in/',
      checkedOn: CHECKED,
      covers: 'Published tenders, technical bids, and work-order awards for highway and municipal safety works.',
    },
    {
      id: 'indiacode',
      label: 'India Code',
      url: 'https://indiacode.gov.in/',
      checkedOn: CHECKED,
      covers: 'Motor Vehicles Act, 1988 (section 198A on road design and maintenance standards) and Right to Information Act, 2005.',
    },
    {
      id: 'cpgrams',
      label: 'CPGRAMS Public Grievance Portal',
      url: 'https://pgportal.gov.in/',
      checkedOn: CHECKED,
      covers: 'Centralized public grievance submission for National Highway and central road-owning agencies.',
    },
  ],
  provenance: [
    { id: 'auditNotification', label: 'Official road-safety audit or MoRTH/IRC blackspot notification' },
    { id: 'roadAuthorityPortal', label: 'Road-owning authority portal or work register (NHAI / PWD / Municipal)' },
    { id: 'tenderPortal', label: 'Government e-Procurement / tender award portal' },
    { id: 'rtiReply', label: 'Written reply under the Right to Information Act, 2005' },
    { id: 'secondaryCopy', label: 'Unverified note or secondary copy (not yet checked against official portal)' },
    { id: 'communityReport', label: 'Community observation channel (resident/commuter note — not an engineering audit)' },
    { id: 'localSurvey', label: 'Local field walkability/signage check (community channel — not an engineering audit)' },
  ],
  sections: [
    {
      id: 'channels',
      title: 'Keeping engineering audits separate from community observations',
      paragraphs: [
        'Official blackspot audits, engineering recommendations, sanctioned work orders, and post-work reviews come from designated road authorities or certified Road Safety Auditors. Community observations help residents document broken signage, unlit corners, or incomplete site conditions, but they are never treated as engineering audit findings or post-work verification.',
        'To protect privacy, enter aggregate risk factors and infrastructure descriptions only. Never type victim names, FIR/MLC numbers, hospital IDs, vehicle registration plates, phone numbers, or Aadhaar/PAN details.',
      ],
    },
  ],
  glossary: [
    { term: 'Road-safety blackspot', meaning: 'A junction or short road stretch (typically around 500 m under MoRTH criteria) identified from multi-year aggregate crash data for engineering audit and rectification.' },
    { term: 'Road-owning agency', meaning: 'The authority legally responsible for designing, maintaining, and contracting works on that stretch (such as NHAI, State PWD, or a Municipal Corporation).' },
    { term: 'Sanction / work reference', meaning: 'The administrative sanction, tender ID, or work-order / Letter of Acceptance (LoA) number authorising expenditure on a specific engineering fix.' },
    { term: 'Post-work review', meaning: 'A post-remediation inspection or Stage-4 Road Safety Audit published with evidence by a competent authority after civil works finish.' },
  ],
  questionsTitle: 'Which authority or follow-up route may apply',
  questions: [
    {
      id: 'roadAgency',
      text: 'Which agency appears to own the road at this blackspot?',
      options: [
        { id: 'nhai_morth', label: 'National Highway (NHAI / MoRTH / NHIDCL)' },
        { id: 'state_pwd', label: 'State Highway or Major District Road (State PWD / R&B)' },
        { id: 'municipal', label: 'City street or urban arterial (Municipal Corporation / Development Authority)' },
        { id: 'unsure', label: 'Not sure (ownership unclear or recently transferred)' },
      ],
    },
    {
      id: 'auditStage',
      text: 'What does the public record currently show?',
      options: [
        { id: 'no_audit_published', label: 'Blackspot is listed, but engineering audit recommendations are not public' },
        { id: 'audit_without_work', label: 'Recommendations exist, but no sanction or work order is visible' },
        { id: 'work_stalled_or_overdue', label: 'Work order exists, but work is stalled, overdue, or differs on site' },
        { id: 'completed_no_post_review', label: 'Work is marked completed, but no competent authority published a post-work review' },
        { id: 'unsure', label: 'Not sure' },
      ],
    },
    {
      id: 'purpose',
      text: 'What are you preparing this record packet for?',
      options: [
        { id: 'track_status', label: 'Comparing audit recommendations against published work orders' },
        { id: 'rti_request', label: 'Requesting the audit report, work order, or completion certificate under RTI' },
        { id: 'grievance_escalation', label: 'Submitting a neutral status follow-up to the road owner or District Road Safety Committee' },
        { id: 'unsure', label: 'Not sure' },
      ],
    },
  ],
  route: (answers = {}) => {
    const { roadAgency, auditStage, purpose } = answers;
    const anyUnsure =
      !roadAgency || roadAgency === 'unsure' ||
      !auditStage || auditStage === 'unsure' ||
      !purpose || purpose === 'unsure';

    if (anyUnsure) {
      return {
        title: 'Confirm road ownership and published audit stage first',
        text: 'Start by checking the highway milestone or municipal road register to identify the current road-owning division, then request copies of the blackspot audit recommendations and work-order reference.',
        reasons: ['One or more answers are missing or "not sure".'],
        uncertain: true,
      };
    }

    const ownerText = {
      nhai_morth: 'the NHAI Project Implementation Unit (PIU) or MoRTH Regional Office (and CPGRAMS for central highway escalations)',
      state_pwd: 'the State PWD / Road & Buildings Executive Engineer and State Road Safety Cell',
      municipal: 'the Municipal Corporation Engineering / Traffic Cell and District Road Safety Committee',
    }[roadAgency];

    const stageText = {
      no_audit_published: 'Request the published blackspot identification note and Stage-1/Stage-3 Road Safety Audit recommendations from the PIO of the road-owning agency.',
      audit_without_work: 'Ask the road-owning agency whether administrative sanction or tender preparation is pending for each unacted recommendation code.',
      work_stalled_or_overdue: 'Attach the work-order reference, target completion date, and any separate community observations when asking for revised completion schedules.',
      completed_no_post_review: 'Ask the District Road Safety Committee or empanelled audit cell whether a post-remediation inspection memo or Stage-4 audit has been published.',
    }[auditStage];

    const purposeText = {
      track_status: 'Use the packet chronology and calculation notes to check every recommendation against its work order.',
      rti_request: 'Cite the blackspot code, audit date, and sanction/work reference in an RTI application under the RTI Act, 2005; omit all personal crash victim details.',
      grievance_escalation: 'Send the neutral packet (keeping community observations clearly separated from official audit citations) to the authority.',
    }[purpose];

    return {
      title: `Approach ${ownerText}`,
      text: `${stageText} ${purposeText}`,
      reasons: [
        `Road agency selected: ${roadAgency}`,
        `Audit stage selected: ${auditStage}`,
        `Packet purpose: ${purpose}`,
      ],
      uncertain: false,
    };
  },
  steps: [
    {
      title: 'Confirm the blackspot ID, coordinates, and current road owner',
      what: 'Record the official junction name, blackspot code, geometry coordinates, audit date, issuing agency, and effective date of the current road-owning division.',
      who: 'NHAI PIU, MoRTH Regional Office, State PWD, or Municipal Engineering Division',
      sources: ['morth', 'nhai'],
    },
    {
      title: 'Link each audit recommendation to a sanction or work-order reference',
      what: 'List each engineering recommendation code separately and check eProcure or State tender portals for sanction orders, tender IDs, and completion evidence.',
      who: 'Public Information Officer (RTI Act, 2005) or Procurement Cell',
      sources: ['eprocure', 'indiacode'],
    },
    {
      title: 'Check whether a competent authority published a post-work review',
      what: 'Treat post-work review as established only when a competent road-safety authority publishes dated verification evidence after physical completion.',
      who: 'District Road Safety Committee / State Road Safety Council',
      sources: ['morth', 'parivahan'],
    },
    {
      title: 'Log community observations separately and strip personal details',
      what: 'Keep resident observations in the separate community channel, remove all victim or vehicle identifiers, and submit follow-ups via CPGRAMS or State grievance portals.',
      who: 'CPGRAMS / State Grievance Portal',
      sources: ['cpgrams', 'indiacode'],
    },
  ],
  checklists: [
    {
      id: 'auditPapers',
      title: 'Public records to collect (without personal crash victim data)',
      items: [
        'Published blackspot list or notification showing junction code, coordinates, and audit date',
        'Engineering audit recommendation summary with measure codes and responsible road owner',
        'Sanction order, tender ID, or work-order reference from eProcure or authority portal',
        'Published completion certificate or joint measurement/as-built reference',
        'Competent-authority post-work review memo or Stage-4 audit (if published)',
      ],
    },
  ],
  recordTypes: [
    {
      id: 'blackspot',
      label: 'Published blackspot assessment',
      plural: 'published blackspot assessments',
      description: 'Official blackspot location, map geometry, audit date, issuing agency, published risk factors, and road owner.',
      provenance: ['auditNotification', 'roadAuthorityPortal', 'rtiReply', 'secondaryCopy'],
      dates: [
        { field: 'auditDate', label: 'Blackspot audit published' },
        { field: 'ownerEffectiveOn', label: 'Road owner effective' },
      ],
      compare: true,
      compareNote: 'Compare two audit versions or ownership revisions of a junction side by side.',
      summary: (r) => `${val(r, 'blackspotKey') || '?'}: ${val(r, 'junctionName') || 'Blackspot'}`,
      fields: [
        { id: 'blackspotKey', label: 'Blackspot key', kind: 'ref', required: true, maxLength: 40, help: 'Your short unique key for this junction (e.g. BS-NH48-01), used to link recommendations and works.' },
        { id: 'junctionName', label: 'Junction or blackspot name', kind: 'text', required: true, maxLength: 140 },
        { id: 'blackspotCode', label: 'Official blackspot ID / code', kind: 'ref', maxLength: 60, states: ['unknown', 'blank', 'na'] },
        { id: 'roadClass', label: 'Road classification', kind: 'select', options: Object.entries(ROAD_CLASSES).map(([id, label]) => ({ id, label })) },
        { id: 'districtState', label: 'District and State/UT', kind: 'text', required: true, maxLength: 120 },
        { id: 'chainageLandmark', label: 'Chainage / km stone or landmark', kind: 'text', maxLength: 140, states: ['unknown', 'blank'] },
        { id: 'geometryKind', label: 'Map geometry type', kind: 'select', states: ['unknown'], options: Object.entries(GEOMETRY_KINDS).map(([id, label]) => ({ id, label })) },
        { id: 'latitude', label: 'Centre / start latitude (decimal)', kind: 'number', min: -90, max: 90, states: ['unknown', 'blank', 'unreadable'] },
        { id: 'longitude', label: 'Centre / start longitude (decimal)', kind: 'number', min: -180, max: 180, states: ['unknown', 'blank', 'unreadable'] },
        { id: 'endLatitude', label: 'Corridor end latitude (if corridor)', kind: 'number', min: -90, max: 90, states: ['na', 'unknown', 'blank'] },
        { id: 'endLongitude', label: 'Corridor end longitude (if corridor)', kind: 'number', min: -180, max: 180, states: ['na', 'unknown', 'blank'] },
        { id: 'radiusOrLengthMeters', label: 'Corridor length or influence radius', kind: 'number', min: 1, max: 50000, unit: 'm', states: ['unknown', 'na', 'blank'] },
        { id: 'auditDate', label: 'Audit publication date', kind: 'date', states: ['unknown', 'blank', 'unreadable'] },
        { id: 'issuingAgency', label: 'Audit issuing agency', kind: 'text', required: true, maxLength: 140 },
        { id: 'auditRef', label: 'Audit report or notification reference', kind: 'ref', maxLength: 80, states: ['unknown', 'blank'] },
        { id: 'riskFactors', label: 'Published engineering risk factors', kind: 'longtext', required: true, help: 'Copy published infrastructure and traffic risk factors only. Omit names, vehicle plates, and FIR/hospital IDs.' },
        { id: 'publishedWindow', label: 'Aggregate study window (years only)', kind: 'text', maxLength: 100, states: ['unknown', 'blank', 'na'] },
        { id: 'roadOwner', label: 'Responsible road-owning agency', kind: 'select', options: Object.entries(ROAD_OWNERS).map(([id, label]) => ({ id, label })) },
        { id: 'ownerDivision', label: 'Specific PIU / PWD division / municipal zone', kind: 'text', maxLength: 140, states: ['unknown', 'blank'] },
        { id: 'ownerEffectiveOn', label: 'Road owner effective date', kind: 'date', states: ['unknown', 'na'] },
        { id: 'sourceUrl', label: 'Published portal URL or citation', kind: 'text', maxLength: 300, states: ['unknown', 'blank'] },
        { id: 'checkedOn', label: 'Checked online on', kind: 'date', states: ['unknown', 'na'] },
        { id: 'privateNote', label: 'Private note', kind: 'longtext', private: true, help: 'Kept on this page only and left out of the packet.' },
      ],
    },
    {
      id: 'recommendation',
      label: 'Engineering audit recommendation',
      plural: 'engineering audit recommendations',
      description: 'Specific engineering changes recommended by an official audit and the road owner assigned.',
      provenance: ['auditNotification', 'roadAuthorityPortal', 'rtiReply', 'secondaryCopy'],
      dates: [{ field: 'ownerEffectiveOn', label: 'Recommendation / road-owner effective' }],
      summary: (r) => `${val(r, 'blackspotKey') || '?'}: ${val(r, 'recCode') || 'Recommendation'}`,
      fields: [
        { id: 'blackspotKey', label: 'Blackspot key', kind: 'ref', required: true, maxLength: 40 },
        { id: 'recCode', label: 'Recommendation code', kind: 'ref', required: true, maxLength: 40 },
        { id: 'measureCategory', label: 'Engineering measure category', kind: 'select', options: Object.entries(MEASURE_CATEGORIES).map(([id, label]) => ({ id, label })) },
        { id: 'description', label: 'Recommended engineering change', kind: 'longtext', required: true },
        { id: 'priority', label: 'Audit priority', kind: 'select', states: ['unknown', 'blank'], options: Object.entries(RECOMMENDATION_PRIORITIES).map(([id, label]) => ({ id, label })) },
        { id: 'roadOwner', label: 'Assigned road-owning agency', kind: 'select', options: Object.entries(ROAD_OWNERS).map(([id, label]) => ({ id, label })) },
        { id: 'ownerDivision', label: 'Assigned division / PIU', kind: 'text', maxLength: 140, states: ['unknown', 'blank'] },
        { id: 'ownerEffectiveOn', label: 'Assignment or handover effective date', kind: 'date', states: ['unknown', 'na'] },
        { id: 'handoverNote', label: 'Road-owner transfer reference (if changed)', kind: 'text', maxLength: 200, states: ['na', 'unknown', 'blank'] },
        { id: 'sourcePage', label: 'Audit report page / clause', kind: 'text', maxLength: 80, states: ['unknown', 'blank'] },
      ],
    },
    {
      id: 'workOrder',
      label: 'Sanction and remedial work record',
      plural: 'sanction and remedial work records',
      description: 'Official sanction, tender, work order, stage transitions, and completion evidence.',
      provenance: ['tenderPortal', 'roadAuthorityPortal', 'rtiReply', 'secondaryCopy'],
      dates: [
        { field: 'sanctionedOn', label: 'Work sanctioned' },
        { field: 'awardedOn', label: 'Work order awarded' },
        { field: 'targetCompletionOn', label: 'Target completion' },
        { field: 'completedOn', label: 'Remedial work completed' },
      ],
      compare: true,
      compareNote: 'Compare two work-order stage records side by side.',
      summary: (r) => `${val(r, 'blackspotKey') || '?'}: ${val(r, 'workRef') || WORK_STAGES[val(r, 'workStage')] || 'Work record'}`,
      fields: [
        { id: 'blackspotKey', label: 'Blackspot key', kind: 'ref', required: true, maxLength: 40 },
        { id: 'linkedRecCode', label: 'Linked recommendation code', kind: 'ref', maxLength: 40, states: ['unknown', 'na', 'blank'] },
        { id: 'workRef', label: 'Sanction, tender, or work-order reference', kind: 'ref', maxLength: 80, states: ['unknown', 'blank', 'na'] },
        { id: 'workStage', label: 'Remedial work stage', kind: 'select', options: Object.entries(WORK_STAGES).map(([id, label]) => ({ id, label })) },
        { id: 'roadOwner', label: 'Executing road-owning agency', kind: 'select', options: Object.entries(ROAD_OWNERS).map(([id, label]) => ({ id, label })) },
        { id: 'sanctionedAmount', label: 'Sanctioned or awarded cost', kind: 'money', states: ['unknown', 'blank', 'na'] },
        { id: 'sanctionedOn', label: 'Sanctioned on', kind: 'date', states: ['unknown', 'blank', 'na'] },
        { id: 'tenderPublishedOn', label: 'Tender published on', kind: 'date', states: ['unknown', 'blank', 'na'] },
        { id: 'awardedOn', label: 'Work order awarded on', kind: 'date', states: ['unknown', 'blank', 'na'] },
        { id: 'workStartedOn', label: 'Work started on', kind: 'date', states: ['unknown', 'blank', 'na'] },
        { id: 'targetCompletionOn', label: 'Target completion date', kind: 'date', states: ['unknown', 'blank', 'na'] },
        { id: 'completedOn', label: 'Actual completion date', kind: 'date', states: ['unknown', 'blank', 'na'] },
        { id: 'stageUpdatedOn', label: 'Stage status date (for stage tracking)', kind: 'date', states: ['unknown', 'na'] },
        { id: 'completionEvidenceRef', label: 'Completion evidence reference', kind: 'text', maxLength: 200, states: ['na', 'unknown', 'blank'], help: 'Completion certificate, joint inspection memo, or as-built drawing reference.' },
        { id: 'sourceUrl', label: 'Portal URL or order citation', kind: 'text', maxLength: 300, states: ['unknown', 'blank'] },
        { id: 'checkedOn', label: 'Checked online on', kind: 'date', states: ['unknown', 'na'] },
      ],
    },
    {
      id: 'postWorkReview',
      label: 'Post-work review record',
      plural: 'post-work review records',
      description: 'Post-remediation review published by a competent road-safety authority with verifiable evidence.',
      provenance: ['roadAuthorityPortal', 'auditNotification', 'rtiReply', 'secondaryCopy', 'communityReport'],
      dates: [{ field: 'reviewDate', label: 'Post-work review published' }],
      summary: (r) => `${val(r, 'blackspotKey') || '?'}: Review by ${val(r, 'authorityName') || 'authority'}`,
      fields: [
        { id: 'blackspotKey', label: 'Blackspot key', kind: 'ref', required: true, maxLength: 40 },
        { id: 'linkedWorkRef', label: 'Linked work-order reference', kind: 'ref', maxLength: 80, states: ['unknown', 'blank'] },
        { id: 'reviewAuthority', label: 'Reviewing authority category', kind: 'select', options: Object.entries(REVIEW_AUTHORITIES).map(([id, label]) => ({ id, label })) },
        { id: 'authorityName', label: 'Reviewing authority name', kind: 'text', required: true, maxLength: 140 },
        { id: 'reviewDate', label: 'Review publication date', kind: 'date', states: ['unknown', 'blank', 'unreadable'] },
        { id: 'publishedEvidenceRef', label: 'Published review evidence reference', kind: 'ref', maxLength: 160, states: ['unknown', 'blank', 'unreadable'] },
        { id: 'reviewOutcome', label: 'Published review outcome', kind: 'select', options: Object.entries(POST_REVIEW_OUTCOMES).map(([id, label]) => ({ id, label })) },
        { id: 'evidenceSummary', label: 'Published post-work review findings', kind: 'longtext', states: ['unknown', 'blank'] },
        { id: 'observationWindow', label: 'Post-work observation period', kind: 'text', maxLength: 100, states: ['unknown', 'blank', 'na'] },
        { id: 'checkedOn', label: 'Checked online on', kind: 'date', states: ['unknown', 'na'] },
      ],
    },
    {
      id: 'communityObservation',
      label: 'Community observation (separate channel)',
      plural: 'community observations (separate channel)',
      description: 'Resident or commuter observations of site conditions. Kept strictly separate from engineering audits.',
      provenance: ['communityReport', 'localSurvey'],
      dates: [{ field: 'observedOn', label: 'Community observation recorded' }],
      summary: (r) => `${val(r, 'blackspotKey') || '?'}: ${OBSERVATION_KINDS[val(r, 'observationKind')] || 'Community observation'}`,
      fields: [
        { id: 'blackspotKey', label: 'Blackspot key', kind: 'ref', required: true, maxLength: 40 },
        { id: 'observedOn', label: 'Observed on', kind: 'date', states: ['unknown'] },
        { id: 'observationKind', label: 'Condition observed', kind: 'select', options: Object.entries(OBSERVATION_KINDS).map(([id, label]) => ({ id, label })) },
        { id: 'matchesClaimedWork', label: 'Does site condition match claimed completion?', kind: 'select', states: ['unknown', 'na'], options: [
          { id: 'yes', label: 'Appears to match' },
          { id: 'partial', label: 'Partially matches' },
          { id: 'no', label: 'Differs from published status' },
          { id: 'not_applicable', label: 'Not applicable (work not marked complete)' },
        ] },
        { id: 'latitude', label: 'Observation latitude (optional)', kind: 'number', min: -90, max: 90, states: ['unknown', 'na', 'blank'] },
        { id: 'longitude', label: 'Observation longitude (optional)', kind: 'number', min: -180, max: 180, states: ['unknown', 'na', 'blank'] },
        { id: 'observationText', label: 'Non-personal description of road condition', kind: 'longtext', required: true, help: 'Describe signage, lighting, barriers, or carriageway condition only. Never enter victim names, vehicle numbers, or FIR details.' },
        { id: 'privateNote', label: 'Private note', kind: 'longtext', private: true, help: 'Kept on this page only and left out of the packet.' },
      ],
    },
  ],
  analyse: analyseBlackspotExplorer,
  example: {
    title: 'an invented highway blackspot showing a road-owner handover, one completed work with authority post-work review, one unacted recommendation, and a separate community observation',
    today: CHECKED,
    records: [
      {
        type: 'blackspot',
        provenance: 'auditNotification',
        values: {
          blackspotKey: 'BS-EX-01',
          junctionName: 'Example Ring Road / NH-48 Crossing',
          blackspotCode: 'BS-EX-2024-11',
          roadClass: 'nh',
          districtState: 'Sample District, Example State',
          chainageLandmark: 'km 14.200 to km 14.650',
          geometryKind: 'corridor',
          latitude: '28.4595',
          longitude: '77.0266',
          endLatitude: '28.4631',
          endLongitude: '77.0290',
          radiusOrLengthMeters: '450',
          auditDate: '2024-06-10',
          issuingAgency: 'Example Road Safety Audit Cell (MoRTH / IRC Empanelled)',
          auditRef: 'RSA-EX-2024-11',
          riskFactors: 'Missing pedestrian refuge island, unlit slip-road merge, faded lane markings, and unprotected median gap along 450 m stretch.',
          publishedWindow: '2021-2023 aggregate blackspot review',
          roadOwner: 'state_pwd',
          ownerDivision: 'Example PWD Highway Division II',
          ownerEffectiveOn: '2024-06-10',
          sourceUrl: 'https://morth.nic.in/',
          checkedOn: '2026-11-25',
        },
      },
      {
        type: 'recommendation',
        provenance: 'auditNotification',
        values: {
          blackspotKey: 'BS-EX-01',
          recCode: 'REC-01',
          measureCategory: 'pedestrian_crossing',
          description: 'Construct raised pedestrian refuge island, high-mast LED lighting, and thermoplastics lane markings.',
          priority: 'immediate',
          roadOwner: 'nhai',
          ownerDivision: 'NHAI PIU Example Corridor',
          ownerEffectiveOn: '2025-01-15',
          handoverNote: 'Stretch transferred from State PWD to NHAI vide Gazette Notification EX-2025-04.',
          sourcePage: 'Audit Report p. 12, Item 4.1',
        },
      },
      {
        type: 'recommendation',
        provenance: 'auditNotification',
        values: {
          blackspotKey: 'BS-EX-01',
          recCode: 'REC-02',
          measureCategory: 'crash_barrier',
          description: 'Install 200 m W-beam median crash barrier and close unsafe informal median cut.',
          priority: 'short_term',
          roadOwner: 'nhai',
          ownerDivision: 'NHAI PIU Example Corridor',
          ownerEffectiveOn: '2025-01-15',
          handoverNote: 'Transferred with REC-01 under EX-2025-04.',
          sourcePage: 'Audit Report p. 14, Item 4.3',
        },
      },
      {
        type: 'workOrder',
        provenance: 'tenderPortal',
        values: {
          blackspotKey: 'BS-EX-01',
          linkedRecCode: 'REC-01',
          workRef: 'NHAI/PIU-EX/WO-2025-09',
          workStage: 'physically_completed',
          roadOwner: 'nhai',
          sanctionedAmount: '24,50,000.00',
          sanctionedOn: '2025-03-01',
          tenderPublishedOn: '2025-03-20',
          awardedOn: '2025-04-18',
          workStartedOn: '2025-05-05',
          targetCompletionOn: '2025-09-30',
          completedOn: '2025-09-22',
          stageUpdatedOn: '2025-09-22',
          completionEvidenceRef: 'Joint Completion Certificate JCC-EX-2025-44',
          sourceUrl: 'https://eprocure.gov.in/',
          checkedOn: '2026-11-25',
        },
      },
      {
        type: 'postWorkReview',
        provenance: 'roadAuthorityPortal',
        values: {
          blackspotKey: 'BS-EX-01',
          linkedWorkRef: 'NHAI/PIU-EX/WO-2025-09',
          reviewAuthority: 'nhai_safety',
          authorityName: 'NHAI Safety Cell / Independent Engineer (Example Zone)',
          reviewDate: '2026-03-18',
          publishedEvidenceRef: 'RSA-STAGE4-EX-2026-02',
          reviewOutcome: 'verified_effective',
          evidenceSummary: 'Stage-4 post-construction inspection verified pedestrian refuge geometry, retro-reflective signage, and 24-lux junction illumination.',
          observationWindow: '6 months post-completion (Oct 2025 - Mar 2026)',
          checkedOn: '2026-11-25',
        },
      },
      {
        type: 'communityObservation',
        provenance: 'communityReport',
        values: {
          blackspotKey: 'BS-EX-01',
          observedOn: '2026-10-12',
          observationKind: 'broken_barrier',
          matchesClaimedWork: 'not_applicable',
          latitude: '28.4602',
          longitude: '77.0271',
          observationText: 'Informal gap in central median near north slip road remains open without W-beam barrier.',
        },
      },
    ],
  },
};
