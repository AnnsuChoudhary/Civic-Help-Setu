// City master-plan zoning change notice and land-use objection preparation explorer (#3196).
// Domain checks are pure functions of the records so they can be read and tested independently.
// Separates approved/current zoning in force from proposed draft zoning modifications,
// checks map projection and coordinate bounds, resolves amended plan versions and corrigenda,
// flags parcel lookup ambiguity, checks objection deadline boundaries, and checks document citations.
import {
  daysBetween,
  formatNumber,
  isIsoDay,
  stateOf,
  val,
} from '../../services/recordWorkspaceService.js';

const CHECKED = '2026-12-19';
/** Online notices older than this are highlighted for re-checking (workspace choice). */
export const FRESH_DAYS = 180;
/** Days before an objection deadline or hearing when urgency is highlighted. */
export const DEADLINE_SOON_DAYS = 3;
/** Maximum absolute coordinate value in Web Mercator (EPSG:3857) in metres. */
export const WEB_MERCATOR_MAX_M = 20037508.342789244;
const EARTH_RADIUS_M = 6378137;
/** Approximate WGS-84 bounds covering Indian territory to catch swapped or out-of-range coordinates. */
export const INDIA_LAT_RANGE = [6.0, 38.0];
export const INDIA_LON_RANGE = [68.0, 98.0];

export const PLAN_STAGES = {
  prior_approved: 'Prior / Currently Approved Master Plan (IN FORCE)',
  proposed_draft: 'Draft Master Plan / Proposed Zoning Change Notice (PROPOSED — NOT IN FORCE)',
  amended_draft: 'Amended Draft / Corrigendum Notice (PROPOSED — NOT IN FORCE)',
  final_notified: 'Final Approved & Notified Master Plan (IN FORCE)',
  superseded: 'Superseded Earlier Plan',
};

export const DRAFT_STAGES = ['proposed_draft', 'amended_draft'];
export const APPROVED_STAGES = ['prior_approved', 'final_notified'];

export const SUBMISSION_CHANNELS = {
  online_portal: 'Official authority online objection portal',
  registered_post: 'Registered post / speed post to notified office',
  physical_counter: 'In-person submission counter with stamped receipt',
  official_email: 'Notified official email address',
  multi_channel: 'Multiple submission channels specified in the notice',
};

export const PROJECTION_CRS = {
  wgs84_lonlat: 'WGS-84 geographic coordinates (EPSG:4326, lon/lat degrees)',
  epsg_3857: 'Web Mercator projected metres (EPSG:3857)',
  utm_wgs84: 'UTM on WGS-84 (metres, India zones 42N–47N)',
  local_grid: 'Local survey / map-sheet grid (unprojected or local datum)',
};

export const UTM_INDIA_ZONES = ['42N', '43N', '44N', '45N', '46N', '47N'];

export const LAND_USE_ZONES = {
  residential: 'Residential (R)',
  commercial: 'Commercial (C)',
  mixed_use: 'Mixed Use (MU)',
  industrial: 'Industrial / Manufacturing (I)',
  public_semi_public: 'Public & Semi-Public / Civic Facility (PSP)',
  park_open_space: 'Recreational / Park / Open Space (P)',
  agricultural_green: 'Agricultural / Green Belt / Rural Zone (A/G)',
  transport_road: 'Transportation / Road Widening / Transit Reservation (T)',
  water_floodplain: 'Waterbody / Riverfront / Floodplain Buffer (W)',
  heritage_eco: 'Heritage / Eco-Sensitive / Conservation Zone (E)',
  unclassified: 'Unclassified / Not marked on source sheet',
  other: 'Other specified land-use designation',
};

export const CHANGE_STATUS = {
  proposed_only: 'Proposed in Draft / Change Notice ONLY (prior approved zoning remains in force)',
  amended_in_draft: 'Modified in Amended Draft / Corrigendum (prior approved zoning remains in force)',
  approved_final: 'Approved in Final Notified Plan (now in force)',
  retained_prior: 'Proposal dropped / Prior approved zoning retained',
};

export const EXTRACT_ITEMS = {
  planVersion: 'Plan version and notification reference',
  issuingAuthority: 'Issuing authority',
  affectedZone: 'Affected zone, sector, or ward',
  priorZoning: 'Prior / approved zoning designation',
  proposedZoning: 'Proposed draft zoning or reservation',
  mapLegend: 'Map sheet reference, scale, or legend key',
  hearingDate: 'Public hearing date and venue',
  objectionDeadline: 'Last date for submitting objections',
  submissionProcedure: 'Objection submission channels and address',
  other: 'Other notice provision',
};

export const OBJECTION_GROUNDS = {
  map_sheet_error: 'Map sheet boundary, projection, or parcel plotting mismatch',
  prior_use_mismatch: 'Prior approved zoning or existing lawful use differs from notice',
  reservation_hardship: 'Proposed public reservation or road alignment impact on parcel',
  infrastructure_capacity: 'Road width, drainage, water, or civic infrastructure capacity',
  eco_flood_risk: 'Floodplain, waterbody, wetland, or green-buffer concern',
  notice_procedure_gap: 'Notice clarity, missing map sheet, or short comment window',
  other: 'Other factual land-use observation',
};

export const normKey = (s) => (typeof s === 'string' ? s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() : '');

/**
 * Normalize a parcel / survey / khasra / plot identifier while keeping
 * sub-division separators ("/") intact so 142/1 and 142/2 stay distinct.
 */
export function normalizeParcelId(raw) {
  if (typeof raw !== 'string') return '';
  let s = raw.toLowerCase().trim();
  s = s.replace(/\b(survey|sy|sr|khasra|kh|plot|cts|gat|block|parcel|sheet|no|number)\b\.?/gi, ' ');
  s = s.replace(/\s*\/\s*/g, '/');
  s = s.replace(/[^a-z0-9/]+/g, ' ').trim().replace(/\s+/g, '-');
  s = s.replace(/^-+|-+$/g, '');
  return s;
}

/** Split a normalized parcel ID into its full form and parent parcel stem (before first "/"). */
export function parseParcelParts(raw) {
  const full = normalizeParcelId(raw);
  if (!full) return { full: '', parent: '', hasSubdivision: false };
  const idx = full.indexOf('/');
  return {
    full,
    parent: idx === -1 ? full : full.slice(0, idx),
    hasSubdivision: idx !== -1,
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
 * Convert spherical Web Mercator (EPSG:3857) Easting/Northing in metres
 * to WGS-84 (EPSG:4326) { lat, lon } degrees. Returns null if out of Mercator range.
 */
export function convertWebMercatorToWgs84(x, y) {
  if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  if (Math.abs(x) > WEB_MERCATOR_MAX_M || Math.abs(y) > WEB_MERCATOR_MAX_M) return null;
  const lon = (x / EARTH_RADIUS_M) * (180 / Math.PI);
  const lat = (2 * Math.atan(Math.exp(y / EARTH_RADIUS_M)) - Math.PI / 2) * (180 / Math.PI);
  return {
    lat: Number(lat.toFixed(6)),
    lon: Number(lon.toFixed(6)),
  };
}

/**
 * Validate coordinate values against the declared map projection / CRS on a zoning record.
 * Returns { valid, findings } where findings use the workspace finding shape.
 */
export function validateMapProjection(record) {
  const out = [];
  const x = val(record, 'coordXOrLon');
  const y = val(record, 'coordYOrLat');
  const crs = val(record, 'projectionCrs');
  const zone = val(record, 'utmZone');
  const label = val(record, 'parcelId') || val(record, 'affectedZone') || record.id;

  const hasX = x !== null;
  const hasY = y !== null;
  if (hasX !== hasY) {
    out.push({
      id: `${record.id}-partial-coords`,
      level: 'gap',
      recordIds: [record.id],
      text: `Parcel "${label}" has only one of X/Longitude or Y/Latitude entered. Enter both coordinates to verify map placement.`,
    });
    return { valid: false, findings: out };
  }
  if (!hasX && !hasY) return { valid: true, findings: out };

  if (x === 0 && y === 0) {
    out.push({
      id: `${record.id}-zero-coords`,
      level: 'check',
      recordIds: [record.id],
      text: `Parcel "${label}" has placeholder coordinates (0, 0). Replace them with values read from the source map sheet.`,
    });
    return { valid: false, findings: out };
  }

  if (!crs) {
    out.push({
      id: `${record.id}-crs-missing`,
      level: 'gap',
      recordIds: [record.id],
      text: `Parcel "${label}" has coordinates (${formatNumber(x, 4)}, ${formatNumber(y, 4)}) without a declared map projection or CRS. Select WGS-84, Web Mercator, UTM, or Local Grid from the map legend.`,
    });
    return { valid: false, findings: out };
  }

  if (crs === 'wgs84_lonlat') {
    if (Math.abs(x) > 180 || Math.abs(y) > 90) {
      out.push({
        id: `${record.id}-crs-mismatch`,
        level: 'check',
        recordIds: [record.id],
        text: `Parcel "${label}" declares WGS-84 degrees, but (${formatNumber(x, 2)}, ${formatNumber(y, 2)}) exceeds degree limits. These look like projected Web Mercator or UTM metres.`,
        calculation: [`|lon| <= 180, |lat| <= 90; got (${formatNumber(x, 2)}, ${formatNumber(y, 2)})`],
      });
      return { valid: false, findings: out };
    }
    if (x >= INDIA_LAT_RANGE[0] && x <= INDIA_LAT_RANGE[1] && y >= INDIA_LON_RANGE[0] && y <= INDIA_LON_RANGE[1]) {
      out.push({
        id: `${record.id}-coords-swapped`,
        level: 'check',
        recordIds: [record.id],
        text: `Parcel "${label}" has X/Longitude ${formatNumber(x, 4)} and Y/Latitude ${formatNumber(y, 4)}. In WGS-84, longitude in India is 68–98 E and latitude is 6–38 N; check whether X and Y were swapped.`,
        calculation: [`Expected lon in [${INDIA_LON_RANGE[0]}, ${INDIA_LON_RANGE[1]}], lat in [${INDIA_LAT_RANGE[0]}, ${INDIA_LAT_RANGE[1]}]`],
      });
      return { valid: false, findings: out };
    }
    if (!inIndiaBounds(y, x)) {
      out.push({
        id: `${record.id}-out-of-bounds`,
        level: 'check',
        recordIds: [record.id],
        text: `Parcel "${label}" WGS-84 coordinates (${formatNumber(y, 4)} N, ${formatNumber(x, 4)} E) fall outside typical India bounds. Verify the map sheet coordinates.`,
      });
      return { valid: false, findings: out };
    }
    return { valid: true, findings: out };
  }

  if (crs === 'epsg_3857') {
    if (Math.abs(x) <= 180 && Math.abs(y) <= 90) {
      out.push({
        id: `${record.id}-crs-mismatch`,
        level: 'check',
        recordIds: [record.id],
        text: `Parcel "${label}" declares Web Mercator (EPSG:3857) metres, but (${formatNumber(x, 4)}, ${formatNumber(y, 4)}) looks like geographic degrees. Switch the projection to WGS-84 or enter projected metres.`,
      });
      return { valid: false, findings: out };
    }
    const wgs = convertWebMercatorToWgs84(x, y);
    if (!wgs) {
      out.push({
        id: `${record.id}-mercator-range`,
        level: 'check',
        recordIds: [record.id],
        text: `Parcel "${label}" coordinates exceed Web Mercator (EPSG:3857) world bounds (+/- 20,037,508 m).`,
      });
      return { valid: false, findings: out };
    }
    if (!inIndiaBounds(wgs.lat, wgs.lon)) {
      out.push({
        id: `${record.id}-out-of-bounds`,
        level: 'check',
        recordIds: [record.id],
        text: `Parcel "${label}" Web Mercator coordinates convert to ${wgs.lat} N, ${wgs.lon} E, outside typical India bounds. Verify Easting/Northing order.`,
        calculation: [`EPSG:3857 (${formatNumber(x, 1)}, ${formatNumber(y, 1)}) -> WGS-84 (${wgs.lat} N, ${wgs.lon} E)`],
      });
      return { valid: false, findings: out };
    }
    return { valid: true, findings: out };
  }

  if (crs === 'utm_wgs84') {
    if (Math.abs(x) <= 180 && Math.abs(y) <= 90) {
      out.push({
        id: `${record.id}-crs-mismatch`,
        level: 'check',
        recordIds: [record.id],
        text: `Parcel "${label}" declares UTM metres, but (${formatNumber(x, 4)}, ${formatNumber(y, 4)}) looks like latitude/longitude degrees.`,
      });
      return { valid: false, findings: out };
    }
    if (!zone || !UTM_INDIA_ZONES.includes(zone)) {
      out.push({
        id: `${record.id}-utm-zone`,
        level: 'gap',
        recordIds: [record.id],
        text: `Parcel "${label}" uses UTM coordinates without an India UTM zone (42N–47N). Select the UTM zone from the map sheet collar.`,
      });
      return { valid: false, findings: out };
    }
    if (x < 100000 || x > 900000 || y < 0 || y > 10000000) {
      out.push({
        id: `${record.id}-utm-bounds`,
        level: 'check',
        recordIds: [record.id],
        text: `Parcel "${label}" UTM coordinates (${formatNumber(x, 1)} E, ${formatNumber(y, 1)} N in ${zone}) fall outside normal UTM Easting (100,000–900,000 m) or Northing (0–10,000,000 m) limits.`,
      });
      return { valid: false, findings: out };
    }
    return { valid: true, findings: out };
  }

  if (crs === 'local_grid') {
    out.push({
      id: `${record.id}-local-grid`,
      level: 'note',
      recordIds: [record.id],
      text: `Parcel "${label}" uses local map-sheet grid coordinates (${formatNumber(x, 2)}, ${formatNumber(y, 2)}). Do not plot local grid coordinates directly on a WGS-84 web map without an authority transformation.`,
    });
    return { valid: true, findings: out };
  }

  return { valid: true, findings: out };
}

/**
 * Find the matching Master Plan / Notice record for a document label or plan key.
 */
export function matchPlanRecord(labelOrKey, planVersions) {
  const k = normKey(labelOrKey);
  if (!k) return null;
  return (
    planVersions.find(
      (p) =>
        normKey(val(p, 'planKey')) === k ||
        normKey(val(p, 'versionLabel')) === k ||
        normKey(val(p, 'planTitle')) === k,
    ) || null
  );
}

/**
 * Resolve chronological plan versions grouped by planKey, keeping prior approved plans
 * separate from proposed/amended draft notices and detecting amended deadlines or conflicts.
 */
export function resolveAmendedPlanVersions(planVersions) {
  const groups = new Map();
  for (const p of planVersions) {
    const pk = normKey(val(p, 'planKey')) || p.id;
    if (!groups.has(pk)) groups.set(pk, []);
    groups.get(pk).push(p);
  }

  const resolved = [];
  for (const [pk, list] of groups.entries()) {
    const priorApproved = list.filter((p) => val(p, 'planStage') === 'prior_approved');
    const finalNotified = list.filter((p) => val(p, 'planStage') === 'final_notified');
    const draftNotices = list.filter((p) => DRAFT_STAGES.includes(val(p, 'planStage')));

    const sortByNotif = (arr) =>
      [...arr].sort((a, b) => {
        const da = val(a, 'notificationDate') || '';
        const db = val(b, 'notificationDate') || '';
        if (da === db) return a.id.localeCompare(b.id, 'en', { numeric: true });
        return da < db ? -1 : 1;
      });

    const undatedDrafts = draftNotices.filter((d) => !val(d, 'notificationDate'));
    const datedDrafts = sortByNotif(draftNotices.filter((d) => val(d, 'notificationDate')));

    let draftConflict = false;
    if (datedDrafts.length > 1) {
      const last = datedDrafts[datedDrafts.length - 1];
      const prev = datedDrafts[datedDrafts.length - 2];
      if (val(last, 'notificationDate') === val(prev, 'notificationDate')) {
        const dlDiff = val(last, 'objectionDeadline') !== val(prev, 'objectionDeadline');
        const hrDiff = val(last, 'hearingDate') !== val(prev, 'hearingDate');
        const znDiff = normKey(val(last, 'affectedZone')) !== normKey(val(prev, 'affectedZone'));
        if (dlDiff || hrDiff || znDiff) draftConflict = true;
      }
    }

    const draftSettled = draftNotices.length <= 1 || (undatedDrafts.length === 0 && !draftConflict);
    const latestDraft = draftSettled && datedDrafts.length ? datedDrafts[datedDrafts.length - 1] : (draftNotices.length === 1 ? draftNotices[0] : null);
    const datedFinals = sortByNotif(finalNotified);
    const latestFinal = datedFinals.length ? datedFinals[datedFinals.length - 1] : null;
    const latestApproved = latestFinal || (sortByNotif(priorApproved).pop() || null);

    resolved.push({
      planKey: val(list[0], 'planKey') || pk,
      list,
      priorApproved,
      finalNotified,
      draftNotices: [...undatedDrafts, ...datedDrafts],
      latestDraft,
      latestFinal,
      latestApproved,
      draftSettled,
      undatedDrafts,
      draftConflict,
    });
  }
  return resolved;
}

/**
 * Evaluate a deadline or hearing date relative to today (and optionally notification date).
 * Explicitly handles today === deadline (left === 0) and 1 day past (left === -1) boundaries.
 */
export function evaluateDeadline(deadlineIso, todayIso, notificationIso = null) {
  if (!isIsoDay(deadlineIso) || !isIsoDay(todayIso)) return null;
  const daysLeft = daysBetween(todayIso, deadlineIso);
  const windowDays = isIsoDay(notificationIso) ? daysBetween(notificationIso, deadlineIso) : null;
  let status = 'open';
  if (daysLeft === 0) status = 'due_today';
  else if (daysLeft < 0) status = 'passed';
  else if (daysLeft <= DEADLINE_SOON_DAYS) status = 'closing_soon';
  return { daysLeft, windowDays, status };
}

function planVersionFindings(planVersions, today) {
  const out = [];
  if (!planVersions.length) {
    out.push({
      id: 'plans-missing',
      level: 'gap',
      text: 'No master plan or change notice version is listed yet. Start by adding the published draft notice (and the prior approved plan if available).',
    });
    return { findings: out, resolvedGroups: [] };
  }

  const resolvedGroups = resolveAmendedPlanVersions(planVersions);

  for (const g of resolvedGroups) {
    const label = g.planKey;
    const latestDraftDate = g.latestDraft ? val(g.latestDraft, 'notificationDate') : null;
    const latestFinalDate = g.latestFinal ? val(g.latestFinal, 'notificationDate') : null;

    if (g.draftNotices.length && !g.latestFinal) {
      out.push({
        id: `${g.planKey}-proposed-status`,
        level: 'note',
        recordIds: g.draftNotices.map((d) => d.id),
        text: `Plan "${label}" currently has only draft/amended change notices and no final notified plan. Proposed zoning changes are NOT yet in force; the prior approved zoning remains applicable until final notification.`,
      });
    } else if (g.latestFinal && g.draftNotices.length) {
      const supersededDraft = !latestDraftDate || !latestFinalDate || latestFinalDate >= latestDraftDate;
      out.push({
        id: `${g.latestFinal.id}-final-status`,
        level: supersededDraft ? 'note' : 'check',
        recordIds: [g.latestFinal.id, ...g.draftNotices.map((d) => d.id)],
        text: supersededDraft
          ? `Plan "${label}" has a final notified plan (${val(g.latestFinal, 'versionLabel')}, dated ${latestFinalDate || 'unknown'}) alongside earlier draft notice(s). Verify which draft proposals were adopted or modified in the final gazette.`
          : `Plan "${label}" has a draft/amended notice dated ${latestDraftDate} that is newer than the final plan dated ${latestFinalDate}. Check whether a fresh modification notice was opened.`,
      });
    }

    if (g.draftNotices.length > 1) {
      const history = g.draftNotices.map(
        (d) =>
          `${val(d, 'versionLabel') || d.id} (notified ${val(d, 'notificationDate') || 'date unknown'}, deadline ${val(d, 'objectionDeadline') || 'not stated'})`,
      );
      if (!g.draftSettled) {
        out.push({
          id: `${g.planKey}-version-conflict`,
          level: 'gap',
          recordIds: g.draftNotices.map((d) => d.id),
          text: `Plan "${label}" has ${g.draftNotices.length} draft or amended versions whose notification dates are missing or conflict on the same day. Confirm with ${val(g.draftNotices[0], 'issuingAuthority') || 'the issuing authority'} which notice governs.`,
          calculation: history,
        });
      } else {
        out.push({
          id: `${g.latestDraft.id}-amended-version`,
          level: 'note',
          recordIds: g.draftNotices.map((d) => d.id),
          text: `Plan "${label}" has ${g.draftNotices.length} draft/amended notices. The latest version "${val(g.latestDraft, 'versionLabel')}" (notified ${latestDraftDate}) is used for active deadlines and procedures; keep all prior versions.`,
          calculation: history,
        });

        const deadlines = new Set(g.draftNotices.map((d) => val(d, 'objectionDeadline')).filter(Boolean));
        if (deadlines.size > 1) {
          out.push({
            id: `${g.latestDraft.id}-deadline-amended`,
            level: 'note',
            recordIds: g.draftNotices.map((d) => d.id),
            text: `The objection deadline for "${label}" changed across amended plan versions. Latest notified deadline: ${val(g.latestDraft, 'objectionDeadline') || 'not stated'}.`,
            calculation: history,
          });
        }
      }
    }

    // Deadline and hearing boundary checks on the active draft (or sole draft)
    const activeNotice = g.latestDraft;
    if (activeNotice && g.draftSettled) {
      const notif = val(activeNotice, 'notificationDate');
      const dl = val(activeNotice, 'objectionDeadline');
      const hearing = val(activeNotice, 'hearingDate');
      const chan = val(activeNotice, 'submissionChannel');
      const chanDetails = val(activeNotice, 'submissionDetails');

      if (!chan && !chanDetails) {
        out.push({
          id: `${activeNotice.id}-channel-missing`,
          level: 'gap',
          recordIds: [activeNotice.id],
          text: `Notice "${val(activeNotice, 'versionLabel')}" (${label}) does not state how or where objections are submitted. Copy the submission channel and office/portal address from the notice.`,
        });
      }

      if (dl) {
        const ev = evaluateDeadline(dl, today, notif);
        const calc = [`${dl} - ${today} = ${ev.daysLeft} day(s)`];
        if (ev.windowDays !== null) calc.push(`Notified window (${dl} - ${notif}) = ${ev.windowDays} days`);

        if (ev.windowDays !== null && ev.windowDays < 0) {
          out.push({
            id: `${activeNotice.id}-date-order`,
            level: 'check',
            recordIds: [activeNotice.id],
            text: `Notice "${val(activeNotice, 'versionLabel')}" lists an objection deadline (${dl}) earlier than its notification date (${notif}). Check for a typing error or missing year.`,
            calculation: calc,
          });
        }

        if (ev.status === 'due_today') {
          out.push({
            id: `${activeNotice.id}-deadline`,
            level: 'check',
            recordIds: [activeNotice.id],
            text: `Today (${today}) is the last date for objections in "${val(activeNotice, 'versionLabel')}" (${label}). Verify counter closing hours or online portal cut-off time and keep a dated receipt.`,
            calculation: calc,
          });
        } else if (ev.status === 'closing_soon') {
          out.push({
            id: `${activeNotice.id}-deadline`,
            level: 'check',
            recordIds: [activeNotice.id],
            text: `Closing soon: ${ev.daysLeft} day${ev.daysLeft === 1 ? '' : 's'} left until the objection deadline (${dl}) in "${val(activeNotice, 'versionLabel')}" (${label}).`,
            calculation: calc,
          });
        } else if (ev.status === 'open') {
          out.push({
            id: `${activeNotice.id}-deadline`,
            level: 'note',
            recordIds: [activeNotice.id],
            text: `${ev.daysLeft} days remaining until the objection deadline (${dl}) in "${val(activeNotice, 'versionLabel')}" (${label}).`,
            calculation: calc,
          });
        } else {
          out.push({
            id: `${activeNotice.id}-deadline`,
            level: 'check',
            recordIds: [activeNotice.id],
            text: `The notified objection deadline (${dl}) in "${val(activeNotice, 'versionLabel')}" (${label}) passed ${Math.abs(ev.daysLeft)} day${Math.abs(ev.daysLeft) === 1 ? '' : 's'} ago. Check whether a corrigendum extended the window or whether oral hearing submissions remain open.`,
            calculation: calc,
          });
        }
      } else {
        out.push({
          id: `${activeNotice.id}-deadline-missing`,
          level: 'gap',
          recordIds: [activeNotice.id],
          text: `Draft notice "${val(activeNotice, 'versionLabel')}" (${label}) has no objection deadline entered. Copy the last date or statutory period from the notice.`,
        });
      }

      if (hearing) {
        const hev = evaluateDeadline(hearing, today, notif);
        const hCalc = [`${hearing} - ${today} = ${hev.daysLeft} day(s)`];
        out.push({
          id: `${activeNotice.id}-hearing`,
          level: hev.status === 'due_today' || hev.status === 'closing_soon' ? 'check' : 'note',
          recordIds: [activeNotice.id],
          text:
            hev.daysLeft === 0
              ? `The public hearing for "${val(activeNotice, 'versionLabel')}" (${label}) is today (${hearing})${val(activeNotice, 'hearingVenue') ? ` at ${val(activeNotice, 'hearingVenue')}` : ''}.`
              : hev.daysLeft > 0
                ? `The public hearing for "${val(activeNotice, 'versionLabel')}" (${label}) is on ${hearing} (${hev.daysLeft} day${hev.daysLeft === 1 ? '' : 's'} from today).`
                : `The public hearing date (${hearing}) in "${val(activeNotice, 'versionLabel')}" (${label}) has passed. Look for the authority's hearing minutes or committee recommendations.`,
          calculation: hCalc,
        });
      }
    }
  }

  for (const p of planVersions) {
    const seen = val(p, 'checkedOn');
    const age = seen ? daysBetween(seen, today) : null;
    if (age !== null && age > FRESH_DAYS) {
      out.push({
        id: `${p.id}-fresh`,
        level: 'check',
        recordIds: [p.id],
        text: `You last checked "${val(p, 'versionLabel') || val(p, 'planTitle')}" online ${age} days ago. Re-check the authority portal for corrigenda, extension notices, or final approval.`,
        calculation: [`${today} - ${seen} = ${age} days (re-check after ${FRESH_DAYS})`],
      });
    }
  }

  return { findings: out, resolvedGroups };
}

/**
 * Check parcel lookup ambiguity (cross-sheet collisions, parent vs sub-division ambiguity,
 * duplicate parcel+sheet conflicts, missing map sheet references, and unmatched objection lookups).
 */
export function parcelLookupFindings(zoningChanges, objections) {
  const out = [];
  const byParcelFull = new Map();
  const byParcelParent = new Map();
  const byParcelAndSheet = new Map();

  for (const z of zoningChanges) {
    const rawParcel = val(z, 'parcelId');
    const parts = parseParcelParts(rawParcel);
    const sheet = normKey(val(z, 'mapSheetRef'));

    if (!sheet) {
      out.push({
        id: `${z.id}-sheet-missing`,
        level: 'gap',
        recordIds: [z.id],
        text: `Parcel "${rawParcel || z.id}" has no source map sheet reference. Parcel numbers repeat across sectors and villages; enter the map sheet or plate ID so lookup stays unambiguous.`,
      });
    }

    if (parts.full) {
      if (!byParcelFull.has(parts.full)) byParcelFull.set(parts.full, []);
      byParcelFull.get(parts.full).push(z);

      if (!byParcelParent.has(parts.parent)) byParcelParent.set(parts.parent, []);
      byParcelParent.get(parts.parent).push({ z, parts });

      if (sheet) {
        const psKey = `${parts.full}|${sheet}`;
        if (!byParcelAndSheet.has(psKey)) byParcelAndSheet.set(psKey, []);
        byParcelAndSheet.get(psKey).push(z);
      }
    }
  }

  // 1. Same full parcel ID appearing on multiple distinct map sheets or zones
  for (const list of byParcelFull.values()) {
    if (list.length < 2) continue;
    const sheets = new Set(list.map((z) => normKey(val(z, 'mapSheetRef'))).filter(Boolean));
    const zones = new Set(list.map((z) => normKey(val(z, 'affectedZone'))).filter(Boolean));
    if (sheets.size > 1 || zones.size > 1) {
      out.push({
        id: `${list[0].id}-parcel-ambiguous-sheet`,
        level: 'check',
        recordIds: list.map((z) => z.id),
        text: `Parcel "${val(list[0], 'parcelId')}" appears across ${Math.max(sheets.size, zones.size)} different map sheets or zones. Confirm the exact village, sector, and map sheet before relying on a zoning comparison.`,
        calculation: list.map(
          (z) => `${val(z, 'parcelId')} in ${val(z, 'affectedZone') || '?'} (Sheet: ${val(z, 'mapSheetRef') || 'missing'})`,
        ),
      });
    }
  }

  // 2. Parent parcel mixed with sub-divisions (e.g. "142" alongside "142/1", "142/2")
  for (const [parent, entries] of byParcelParent.entries()) {
    const fullSet = new Set(entries.map((e) => e.parts.full));
    if (fullSet.has(parent) && fullSet.size > 1) {
      const subNames = [...fullSet].filter((f) => f !== parent);
      out.push({
        id: `${entries[0].z.id}-parcel-subdivision`,
        level: 'check',
        recordIds: entries.map((e) => e.z.id),
        text: `Parent parcel "${parent}" is entered alongside sub-divisions (${subNames.join(', ')}). Specify the exact sub-division on the source map sheet so partial reservations are not misread.`,
        calculation: entries.map((e) => `${val(e.z, 'parcelId')} on ${val(e.z, 'mapSheetRef') || 'unknown sheet'}`),
      });
    }
  }

  // 3. Same parcel + same map sheet with conflicting prior/proposed zoning
  for (const list of byParcelAndSheet.values()) {
    if (list.length < 2) continue;
    const combos = new Set(
      list.map((z) => `${val(z, 'priorApprovedZoning')}->${val(z, 'proposedDraftZoning')}`),
    );
    if (combos.size > 1) {
      out.push({
        id: `${list[0].id}-parcel-conflict`,
        level: 'check',
        recordIds: list.map((z) => z.id),
        text: `Multiple zoning entries exist for parcel "${val(list[0], 'parcelId')}" on map sheet "${val(list[0], 'mapSheetRef')}" with different prior or proposed designations. Check which draft version or corrigendum applies.`,
        calculation: list.map(
          (z) => `${val(z, 'versionLabel') || val(z, 'planKey')}: ${LAND_USE_ZONES[val(z, 'priorApprovedZoning')]} -> ${LAND_USE_ZONES[val(z, 'proposedDraftZoning')]}`,
        ),
      });
    }
  }

  // 4. Objection parcel lookup matching and ambiguity checks
  for (const o of objections) {
    const rawParcel = val(o, 'parcelId');
    const objParts = parseParcelParts(rawParcel);
    const objSheet = normKey(val(o, 'mapSheetRef'));
    if (!objSheet) {
      out.push({
        id: `${o.id}-obj-sheet-missing`,
        level: 'gap',
        recordIds: [o.id],
        text: `Objection draft for parcel "${rawParcel || o.id}" does not cite a map sheet reference. Include the official map sheet ID so the authority can locate the parcel.`,
      });
    }
    if (!objParts.full) continue;

    const exactMatches = zoningChanges.filter((z) => {
      const zp = parseParcelParts(val(z, 'parcelId'));
      if (zp.full !== objParts.full) return false;
      if (objSheet && normKey(val(z, 'mapSheetRef'))) {
        return normKey(val(z, 'mapSheetRef')) === objSheet;
      }
      return true;
    });

    if (exactMatches.length === 0) {
      const parentMatches = !objParts.hasSubdivision
        ? (byParcelParent.get(objParts.parent) || []).filter((e) => e.parts.hasSubdivision)
        : [];
      if (parentMatches.length > 0) {
        out.push({
          id: `${o.id}-obj-ambiguous-subdivision`,
          level: 'check',
          recordIds: [o.id, ...parentMatches.map((e) => e.z.id)],
          text: `Objection cites parent parcel "${rawParcel}", while the zoning table lists sub-divisions (${parentMatches.map((e) => val(e.z, 'parcelId')).join(', ')}). Specify the exact sub-division in your objection.`,
        });
      } else {
        out.push({
          id: `${o.id}-obj-unmatched-parcel`,
          level: 'gap',
          recordIds: [o.id],
          text: `Objection references parcel "${rawParcel}"${objSheet ? ` on sheet "${val(o, 'mapSheetRef')}"` : ''}, which has no matching zoning comparison entry yet. Add the parcel's prior and proposed zoning entry.`,
        });
      }
    } else if (exactMatches.length > 1) {
      const distinctSheets = new Set(exactMatches.map((z) => normKey(val(z, 'mapSheetRef'))).filter(Boolean));
      const distinctZones = new Set(exactMatches.map((z) => normKey(val(z, 'affectedZone'))).filter(Boolean));
      if (distinctSheets.size > 1 || distinctZones.size > 1 || !objSheet) {
        out.push({
          id: `${o.id}-obj-ambiguous-lookup`,
          level: 'check',
          recordIds: [o.id, ...exactMatches.map((z) => z.id)],
          text: `Objection parcel "${rawParcel}" matches ${exactMatches.length} zoning entries across different sheets or zones. Add the exact map sheet reference on the objection to disambiguate it.`,
          calculation: exactMatches.map((z) => `${val(z, 'parcelId')} (${val(z, 'affectedZone')}, Sheet: ${val(z, 'mapSheetRef') || 'missing'})`),
        });
      }
    }
  }

  return out;
}

function zoningComparisonFindings(zoningChanges, planVersions, resolvedGroups = []) {
  const out = [];
  const crsByPlan = new Map();

  for (const z of zoningChanges) {
    const pk = normKey(val(z, 'planKey'));
    const group = resolvedGroups.find((g) => normKey(g.planKey) === pk);
    const plan = matchPlanRecord(val(z, 'planKey'), planVersions);
    const prior = val(z, 'priorApprovedZoning');
    const proposed = val(z, 'proposedDraftZoning');
    const status = val(z, 'changeStatus');
    const parcel = val(z, 'parcelId') || z.id;
    const onlyDraftActive = Boolean(
      group && !group.latestFinal && group.draftNotices.length > 0,
    );

    if (!plan) {
      out.push({
        id: `${z.id}-plan-missing`,
        level: 'gap',
        recordIds: [z.id],
        text: `Zoning comparison for parcel "${parcel}" references plan key "${val(z, 'planKey')}", which is not in your master plan versions list.`,
      });
    } else if (status === 'approved_final' && onlyDraftActive) {
      const refDraft = group.latestDraft || group.draftNotices[0];
      out.push({
        id: `${z.id}-status-stage-mismatch`,
        level: 'check',
        recordIds: [z.id, refDraft.id],
        text: `Parcel "${parcel}" is marked "Approved in Final Notified Plan", but linked plan "${val(refDraft, 'versionLabel')}" is still a draft notice. Proposed zoning is not in force until final statutory notification.`,
      });
    }

    if (prior && proposed && prior !== proposed) {
      const isApproved = status === 'approved_final' && !onlyDraftActive;
      const statusLabel = isApproved ? 'Approved change' : 'PROPOSED change (not yet in force)';
      out.push({
        id: `${z.id}-zoning-diff`,
        level: isApproved ? 'note' : 'check',
        recordIds: [z.id],
        text: `${statusLabel} for parcel "${parcel}" (Sheet: ${val(z, 'mapSheetRef') || 'not entered'}): prior approved "${LAND_USE_ZONES[prior]}" vs. draft "${LAND_USE_ZONES[proposed]}". Cite: ${val(z, 'sourceCitation') || 'source citation missing'}.`,
        calculation: [
          `Prior approved (in force): ${LAND_USE_ZONES[prior]}${val(z, 'priorZoningDetail') ? ` — ${val(z, 'priorZoningDetail')}` : ''}`,
          `Proposed draft: ${LAND_USE_ZONES[proposed]}${val(z, 'proposedZoningDetail') ? ` — ${val(z, 'proposedZoningDetail')}` : ''}`,
        ],
      });
    } else if (prior && proposed && prior === proposed && status !== 'retained_prior') {
      out.push({
        id: `${z.id}-zoning-same`,
        level: 'note',
        recordIds: [z.id],
        text: `Parcel "${parcel}" shows the same broad category (${LAND_USE_ZONES[prior]}) in both prior and draft columns; check sub-zone, FAR, or reservation wording in the notice details.`,
      });
    }

    const proj = validateMapProjection(z);
    out.push(...proj.findings);

    const crs = val(z, 'projectionCrs');
    if (pk && crs) {
      if (!crsByPlan.has(pk)) crsByPlan.set(pk, new Set());
      crsByPlan.get(pk).add(crs);
    }
  }

  for (const [pk, crsSet] of crsByPlan.entries()) {
    if (crsSet.size > 1) {
      out.push({
        id: `${pk.replace(/\s+/g, '-')}-mixed-crs`,
        level: 'check',
        recordIds: zoningChanges.filter((z) => normKey(val(z, 'planKey')) === pk).map((z) => z.id),
        text: `Plan "${pk}" mixes multiple coordinate projections (${[...crsSet].map((c) => PROJECTION_CRS[c] || c).join('; ')}). Reproject coordinates to a single CRS before overlaying parcels.`,
      });
    }
  }

  return out;
}

function citationAndObjectionFindings(extracts, planVersions, resolvedGroups, objections) {
  const out = [];

  for (const x of extracts) {
    const doc = matchPlanRecord(val(x, 'docLabel'), planVersions);
    const itemLabel = EXTRACT_ITEMS[val(x, 'item')] || 'Extract';
    const page = val(x, 'page');
    const where = `${itemLabel} (${val(x, 'docLabel') || 'document not named'}${page !== null ? `, p. ${formatNumber(page)}` : ''})`;

    if (!doc) {
      out.push({
        id: `${x.id}-doc`,
        level: 'gap',
        recordIds: [x.id],
        text: `${where}: no master plan or notice entry matches that title, plan key, or version label. Add the document or match its label so the citation can be verified.`,
      });
    }
    if (page === null) {
      out.push({
        id: `${x.id}-page`,
        level: 'gap',
        recordIds: [x.id],
        text: `${where} has no page or map-sheet serial number${stateOf(x, 'page') === 'unreadable' ? ' (marked unreadable)' : ''}. Add the page or sheet number so anyone reviewing the objection can locate the original text.`,
      });
    } else if (doc && val(doc, 'totalPages') !== null && page > val(doc, 'totalPages')) {
      out.push({
        id: `${x.id}-page`,
        level: 'check',
        recordIds: [x.id, doc.id],
        text: `${where} cites a page beyond the document's total pages. Check the page number.`,
        calculation: [`Page cited ${formatNumber(page)} > ${formatNumber(val(doc, 'totalPages'))} pages`],
      });
    }

    const conf = val(x, 'confidence');
    if (conf === 'summary') {
      out.push({
        id: `${x.id}-summary`,
        level: 'note',
        recordIds: [x.id],
        text: `${where} is marked as your own summary. The published notice and map sheet always decide; verify the original wording before filing an objection.`,
      });
    } else if (conf === 'typed' && val(x, 'reviewed') !== 'yes') {
      out.push({
        id: `${x.id}-typed`,
        level: 'note',
        recordIds: [x.id],
        text: `${where} was typed from a scan or map legend and has not been checked by a second person.`,
      });
    }
  }

  for (const o of objections) {
    const pk = normKey(val(o, 'planKey'));
    const group = resolvedGroups.find((g) => normKey(g.planKey) === pk);
    const parcel = val(o, 'parcelId') || o.id;

    if (!group) {
      out.push({
        id: `${o.id}-plan-missing`,
        level: 'gap',
        recordIds: [o.id],
        text: `Objection draft for parcel "${parcel}" references plan key "${val(o, 'planKey')}", which is not in your master plan versions list.`,
      });
    }

    if (!val(o, 'supportingCitation')) {
      out.push({
        id: `${o.id}-citation-missing`,
        level: 'gap',
        recordIds: [o.id],
        text: `Objection draft for parcel "${parcel}" has no supporting official citation. Cite the notice page, gazette reference, or prior approved plan sheet so the objection stays factual.`,
      });
    }

    const sent = val(o, 'submittedOn');
    const active = group && group.draftSettled ? group.latestDraft : null;
    const deadline = active ? val(active, 'objectionDeadline') : null;
    if (sent && deadline) {
      const diff = daysBetween(sent, deadline);
      if (diff < 0) {
        out.push({
          id: `${o.id}-submitted-late`,
          level: 'check',
          recordIds: [o.id, active.id],
          text: `Objection for parcel "${parcel}" was submitted on ${sent}, ${Math.abs(diff)} day${Math.abs(diff) === 1 ? '' : 's'} after the notified deadline (${deadline}). Check whether a corrigendum extended the deadline.`,
          calculation: [`${deadline} - ${sent} = ${diff} days`],
        });
      } else if (diff === 0) {
        out.push({
          id: `${o.id}-submitted-boundary`,
          level: 'note',
          recordIds: [o.id, active.id],
          text: `Objection for parcel "${parcel}" was submitted on the exact notified deadline (${deadline}). Retain the timestamped receipt or portal acknowledgement.`,
          calculation: [`${deadline} - ${sent} = 0 days`],
        });
      } else {
        out.push({
          id: `${o.id}-submitted-timely`,
          level: 'note',
          recordIds: [o.id, active.id],
          text: `Objection for parcel "${parcel}" was submitted on ${sent}, ${diff} day${diff === 1 ? '' : 's'} before the notified deadline (${deadline}).`,
          calculation: [`${deadline} - ${sent} = ${diff} days`],
        });
      }
    }
  }

  return out;
}

export function analyseMasterPlan(records, ctx = {}) {
  const today = isIsoDay(ctx.today) ? ctx.today : CHECKED;
  const of = (t) => records.filter((r) => r.type === t);
  const planVersions = of('planVersion');
  const zoningChanges = of('zoningChange');
  const extracts = of('noticeExtract');
  const objections = of('objectionDraft');

  const { findings: planFindings, resolvedGroups } = planVersionFindings(planVersions, today);

  return [
    ...planFindings,
    ...zoningComparisonFindings(zoningChanges, planVersions, resolvedGroups),
    ...parcelLookupFindings(zoningChanges, objections),
    ...citationAndObjectionFindings(extracts, planVersions, resolvedGroups, objections),
  ];
}

export function routeMasterPlan(a = {}) {
  const processes = {
    zoning_notice: [
      'Master-plan zoning change notice and public objections',
      'Draft master plans, zonal plans, and zoning modification notices are handled under the applicable State Town & Country Planning or Urban Development Act. Objections and suggestions go to the planning authority named in the notice before the notified deadline.',
    ],
    cadastral_demarcation: [
      'Separate legal process: Cadastral demarcation / boundary survey',
      'Survey boundary measurement (paimaish / hadbandi / FMB / TSLR demarcation) is handled by the Revenue or Survey and Land Records department, not through a draft master-plan zoning objection.',
    ],
    land_acquisition: [
      'Separate legal process: Land acquisition and compensation',
      'Compulsory land acquisition, Section 11/19 notifications, and compensation awards follow the RFCTLARR Act, 2013 or sectoral acquisition Acts before the Land Acquisition Collector, which is separate from master-plan zoning objections.',
    ],
  };

  const [title, text] = processes[a.processKind] || [
    'Legal process not settled yet',
    'Check the statutory section printed at the top of your notice to confirm whether it is a draft master-plan zoning notice, a cadastral demarcation notice, or a land-acquisition notice.',
  ];
  let uncertain = !processes[a.processKind];
  const reasons = [];

  if (a.planStatus === 'draft_open') {
    reasons.push('While a plan is at the draft/modification notice stage, proposed zoning is not yet in force; submit factual objections with map sheet and parcel citations before the notified deadline.');
  } else if (a.planStatus === 'final_notified') {
    reasons.push('Once a master plan is finally notified, the draft objection window is usually closed; check the gazette notification for revision or statutory modification provisions.');
  } else {
    uncertain = true;
  }

  const goals = {
    compare_zoning: 'Record the prior approved zoning and proposed draft zoning separately with the map sheet reference and coordinate projection.',
    prepare_objection: 'Draft a factual objection citing the plan version, affected zone, map sheet reference, parcel identifier, and notified submission channel.',
    check_hearing: 'Enter each original notice and corrigendum with its notification date so amended deadlines and hearing dates appear in chronological order.',
  };
  if (goals[a.goal]) reasons.push(goals[a.goal]);
  else uncertain = true;

  return { title, text, reasons, uncertain };
}

export default {
  slug: 'master-plan-zoning-objection-explorer',
  issue: 3196,
  title: 'City master-plan zoning change notice and land-use objection explorer',
  summary: 'Organise official draft and approved master-plan versions, issuing authority, affected zone, notification and hearing dates, compare prior approved zoning against proposed draft land-use with map sheet and projection references, check objection deadline boundaries, and prepare factual parcel-referenced objections.',
  jurisdiction: 'India. Master plans, zonal development plans, and public objection procedures are governed by each State\'s Town & Country Planning or Urban Development Act (and central Acts such as the Delhi Development Act, 1957). Cadastral demarcation and land acquisition under the RFCTLARR Act, 2013 are separate legal processes. Local bylaws and State timelines were not checked.',
  reviewNote: 'A qualified urban planner or lawyer has not reviewed this workspace. Proposed zoning in a draft master plan or modification notice is NOT legally in force until final statutory notification. Check the exact gazette or authority notice for submission rules and deadlines.',
  intro: [
    'Keep the prior approved master plan (currently in force) separate from draft zoning change notices and corrigenda (proposed only). Add each notice version with its issuing authority, affected zone, notification date, hearing date, objection deadline, and submission channels.',
    'Compare prior vs. proposed land-use designations with the source map sheet reference and coordinate projection, then prepare a factual objection referencing map sheet and parcel identifiers. Do not enter personal phone numbers, email addresses, Aadhaar, PAN, or bank details.',
  ],
  persistence: 'device',
  evidence: true,
  evidenceNote: 'Photos of a public notice board or a published map sheet can be attached. Hidden metadata such as GPS location is removed automatically.',
  findingsNote: 'Worked out only from the notices, map coordinates, parcel comparisons, and objection drafts you entered. Verify every figure against the published gazette and official map sheet.',
  provenance: [
    { id: 'authorityPortal', label: 'Planning / Development Authority official website or GIS portal' },
    { id: 'gazette', label: 'Official Gazette / Public Notice / Corrigendum' },
    { id: 'officeCopy', label: 'Certified or inspected copy from the Authority / Municipal office' },
    { id: 'own', label: 'Your own preparation note or draft' },
  ],
  questionsTitle: 'Confirm which process applies to your notice',
  questionsNote: 'Master-plan zoning notices differ from cadastral boundary demarcation and land acquisition. Your answers stay on this page only.',
  questions: [
    {
      id: 'processKind',
      text: 'What kind of official notice are you reading?',
      options: [
        { id: 'zoning_notice', label: 'Draft master plan, zonal plan, or proposed zoning / reservation change notice' },
        { id: 'cadastral_demarcation', label: 'Cadastral boundary survey, measurement (paimaish), or revenue demarcation notice' },
        { id: 'land_acquisition', label: 'Land acquisition notice or compensation award (e.g., RFCTLARR Act Section 11/19)' },
        { id: 'unsure', label: 'Not sure' },
      ],
    },
    {
      id: 'planStatus',
      text: 'What stage is the master plan at?',
      options: [
        { id: 'draft_open', label: 'Draft plan or proposed modification notice inviting public objections' },
        { id: 'final_notified', label: 'Final approved master plan already notified in the gazette' },
        { id: 'unsure', label: 'Not sure' },
      ],
    },
    {
      id: 'goal',
      text: 'What do you want to prepare?',
      options: [
        { id: 'compare_zoning', label: 'Compare prior approved zoning with proposed draft zoning and map sheets' },
        { id: 'prepare_objection', label: 'Prepare a factual objection referencing map sheet and parcel identifiers' },
        { id: 'check_hearing', label: 'Track amended plan versions, hearing dates, and objection deadlines' },
        { id: 'unsure', label: 'Not sure' },
      ],
    },
  ],
  route: routeMasterPlan,
  sections: [
    {
      id: 'objectionWorksheet',
      title: 'Factual objection preparation checklist',
      paragraphs: [
        'Authorities evaluate objections against the published draft map and notice text. Keep every objection factual, concise, and anchored to official identifiers rather than personal speculation.',
      ],
      items: [
        'Plan version, gazette/notice reference, issuing authority, and notification date',
        'Affected zone, sector, or ward name exactly as printed in the notice',
        'Source map sheet / plate reference and coordinate projection (if coordinates are cited)',
        'Exact parcel / survey / khasra / plot identifier including any sub-division (e.g. 142/1)',
        'Prior approved zoning in force vs. proposed draft zoning or reservation (kept clearly separate)',
        'Factual grounds (e.g., map plotting error, existing sanctioned use, infrastructure or floodplain constraint)',
        'Specific modification requested and exact submission channel + deadline from the notice',
      ],
    },
  ],
  sources: [
    {
      id: 'mohua',
      label: 'Ministry of Housing and Urban Affairs (MoHUA)',
      url: 'https://mohua.gov.in/',
      checkedOn: CHECKED,
      covers: 'Publishes the Urban and Regional Development Plans Formulation and Implementation (URDPFI) Guidelines and AMRUT GIS-based Master Plan formulation frameworks.',
    },
    {
      id: 'tcpo',
      label: 'Town and Country Planning Organisation (TCPO)',
      url: 'https://tcpo.gov.in/',
      checkedOn: CHECKED,
      covers: 'Apex technical body under MoHUA providing GIS master-plan formulation standards, land-use classification norms, and model urban planning guidance.',
    },
    {
      id: 'code',
      label: 'India Code',
      url: 'https://indiacode.gov.in/',
      checkedOn: CHECKED,
      covers: 'Official database of Central and State Acts, including Town & Country Planning / Development Authority Acts and the separate RFCTLARR Act, 2013 for land acquisition.',
    },
    {
      id: 'lgd',
      label: 'Local Government Directory (LGD)',
      url: 'https://lgdirectory.gov.in/',
      checkedOn: CHECKED,
      covers: 'Official directory of urban local bodies, municipalities, and ward codes to disambiguate local jurisdiction names.',
    },
    {
      id: 'cpgrams',
      label: 'CPGRAMS public grievance portal',
      url: 'https://pgportal.gov.in/',
      checkedOn: CHECKED,
      covers: 'Central public grievance portal for central planning bodies (such as DDA under MoHUA); State development authorities use State portals and statutory objection counters.',
    },
    {
      id: 'nalsa',
      label: 'National Legal Services Authority (NALSA)',
      url: 'https://nalsa.gov.in/',
      checkedOn: CHECKED,
      covers: 'Free legal aid through State and District Legal Services Authorities (helpline 15100).',
    },
  ],
  steps: [
    {
      title: 'Confirm the legal process and plan version',
      what: 'Check the statutory section at the top of the notice to confirm it is a master-plan zoning notice (not cadastral demarcation or land acquisition), and note the plan version, issuing authority, affected zone, and notification date.',
      who: 'Urban Development Authority / Municipal Planning Authority',
      sources: ['mohua', 'code'],
    },
    {
      title: 'Check for corrigenda and amended versions',
      what: 'Search the authority website and gazette for any corrigendum, addendum, or revised draft notice that extends the objection deadline or modifies the hearing date.',
      who: 'Issuing planning authority',
      sources: ['tcpo', 'lgd'],
    },
    {
      title: 'Compare prior approved vs. proposed draft zoning on the source map',
      what: 'Locate your parcel or survey number (including sub-division) on both the prior approved plan and the draft map sheet, noting the map sheet ID and coordinate projection.',
      sources: ['tcpo', 'mohua'],
    },
    {
      title: 'Verify submission channels and deadline from the actual notice',
      what: 'Read the exact submission mode (online portal, registered post, physical counter, or official email), office address, and last date/time printed in the notice.',
      who: 'Authority or officer named in the public notice',
      sources: ['mohua'],
    },
    {
      title: 'Prepare and submit a factual objection with acknowledgement',
      what: 'Write a factual objection citing map sheet and parcel identifiers, attach supporting copies without sensitive personal identifiers, submit via the notified channel before the deadline, and retain the receipt or diary number.',
      who: 'Authority counter / portal / hearing officer named in the notice',
      sources: ['cpgrams', 'nalsa'],
    },
  ],
  checklists: [
    {
      id: 'documents',
      title: 'Documents and map references to gather',
      items: [
        'Published draft master-plan notice and gazette notification with date',
        'Any corrigenda or time-extension notices',
        'Prior approved master-plan land-use map sheet (for comparison)',
        'Draft master-plan map sheet and legend showing proposed zoning or reservation',
        'Parcel / survey / khasra / plot identifier and sub-division record',
        'Copy of your submitted factual objection and dated acknowledgement receipt',
      ],
    },
    {
      id: 'privacy',
      title: 'Before printing or sharing your objection packet',
      items: [
        'Proposed draft zoning is clearly distinguished from prior approved zoning in force',
        'Map sheet reference and exact parcel identifier (with sub-division) are stated',
        'No phone numbers, email addresses, Aadhaar, PAN, or bank details appear in shared notes',
      ],
    },
  ],
  glossary: [
    { term: 'Draft Master Plan', also: 'प्रारूप महायोजना', meaning: 'A proposed long-term land-use and infrastructure plan published for public inspection and objections; not yet in legal force.' },
    { term: 'Prior / Approved Zoning', also: 'स्वीकृत भू-उपयोग', meaning: 'The currently notified land-use designation in force until a new or amended plan is finally notified.' },
    { term: 'Land-Use Reservation', also: 'आरक्षण', meaning: 'Earmarking land in a master plan for a public purpose such as a road, park, school, or utility.' },
    { term: 'Corrigendum', also: 'शुद्धिपत्र', meaning: 'An official correction notice modifying dates, map sheets, or schedules of an earlier draft notice.' },
    { term: 'Map Projection / CRS', also: 'मानचित्र प्रक्षेपण', meaning: 'The coordinate reference system (e.g., WGS-84 degrees, Web Mercator EPSG:3857, or UTM metres) used to locate points on a map sheet.' },
    { term: 'Cadastral Demarcation', also: 'सीमांकन', meaning: 'On-ground revenue boundary measurement of a plot, separate from master-plan land-use zoning.' },
  ],
  recordTypes: [
    {
      id: 'planVersion',
      label: 'Plan or change notice version',
      plural: 'plan and change notice versions',
      description: 'Add the prior approved plan and each draft notice or corrigendum separately so dates, zones, and deadlines stay clear.',
      provenance: ['authorityPortal', 'gazette', 'officeCopy', 'own'],
      compare: true,
      compareNote: 'Compare two plan versions or notices field by field. A draft notice does not replace an approved plan until final notification.',
      dates: [
        { field: 'notificationDate', label: 'Plan or notice notified' },
        { field: 'hearingDate', label: 'Public hearing date' },
        { field: 'objectionDeadline', label: 'Last date for objections' },
      ],
      summary: (r) => `${val(r, 'versionLabel') || val(r, 'planTitle') || r.id} (${val(r, 'planKey') || '?'})`,
      fields: [
        { id: 'planKey', label: 'Plan key (links zones and objections)', kind: 'ref', required: true, maxLength: 60, help: 'Use the same key (e.g. MP-2041-Z7) across related notices, parcels, and objections.' },
        { id: 'planTitle', label: 'Plan or notice title as printed', kind: 'text', required: true, maxLength: 200 },
        { id: 'versionLabel', label: 'Version or amendment label', kind: 'text', required: true, maxLength: 80, help: 'For example "Approved MP-2021", "Draft MP-2041 v1", or "Corrigendum 1".' },
        { id: 'planStage', label: 'Legal stage of this document', kind: 'select', required: true, options: Object.entries(PLAN_STAGES).map(([id, label]) => ({ id, label })) },
        { id: 'issuingAuthority', label: 'Issuing authority', kind: 'text', required: true, maxLength: 160 },
        { id: 'affectedZone', label: 'Affected zone, sector, or ward', kind: 'text', required: true, maxLength: 120 },
        { id: 'gazetteRef', label: 'Gazette or public notice reference number', kind: 'ref', maxLength: 100, states: ['unknown', 'blank', 'unreadable'] },
        { id: 'notificationDate', label: 'Notification or publication date', kind: 'date', states: ['unknown', 'blank', 'unreadable'] },
        { id: 'hearingDate', label: 'Public hearing date (if notified)', kind: 'date', states: ['na', 'unknown', 'blank', 'unreadable'] },
        { id: 'hearingVenue', label: 'Hearing venue or online link note', kind: 'text', maxLength: 200, states: ['na', 'unknown', 'blank'] },
        { id: 'objectionDeadline', label: 'Last date for objections', kind: 'date', states: ['na', 'unknown', 'blank', 'unreadable'] },
        { id: 'submissionChannel', label: 'Objection submission channel in notice', kind: 'select', states: ['na', 'unknown'], options: Object.entries(SUBMISSION_CHANNELS).map(([id, label]) => ({ id, label })) },
        { id: 'submissionDetails', label: 'Submission address, portal, or rules from notice', kind: 'longtext', maxLength: 600, states: ['na', 'unknown', 'blank'] },
        { id: 'mapSheetRef', label: 'Primary source map sheet or plate reference', kind: 'ref', maxLength: 100, states: ['na', 'unknown', 'unreadable'] },
        { id: 'projectionCrs', label: 'Map coordinate projection / CRS on sheet', kind: 'select', states: ['na', 'unknown'], options: Object.entries(PROJECTION_CRS).map(([id, label]) => ({ id, label })) },
        { id: 'totalPages', label: 'Total pages in document', kind: 'number', min: 1, max: 20000, states: ['unknown'] },
        { id: 'sourceUrl', label: 'Official notice or portal URL', kind: 'text', maxLength: 200, states: ['na', 'unknown'] },
        { id: 'checkedOn', label: 'When you last checked this online', kind: 'date', help: 'Choose "Not applicable" for a paper copy.', states: ['na', 'unknown'] },
      ],
    },
    {
      id: 'zoningChange',
      label: 'Zoning change comparison',
      plural: 'zoning change comparisons',
      description: 'Compare prior approved zoning against proposed draft zoning for a parcel or zone, with map sheet and projection details.',
      provenance: ['authorityPortal', 'gazette', 'officeCopy', 'own'],
      compare: true,
      compareNote: 'Compare two zoning entries side by side. Prior approved zoning remains in force until final notification.',
      dates: [{ field: 'effectiveOrNoticeDate', label: 'Notice or map date for zoning entry' }],
      summary: (r) => `Parcel ${val(r, 'parcelId') || '?'} (${val(r, 'affectedZone') || '?'}) — ${LAND_USE_ZONES[val(r, 'priorApprovedZoning')] || '?'} -> ${LAND_USE_ZONES[val(r, 'proposedDraftZoning')] || '?'}`,
      fields: [
        { id: 'planKey', label: 'Plan key', kind: 'ref', required: true, maxLength: 60 },
        { id: 'versionLabel', label: 'Draft or plan version label', kind: 'text', maxLength: 80, states: ['unknown'] },
        { id: 'affectedZone', label: 'Affected zone, sector, or ward', kind: 'text', required: true, maxLength: 120 },
        { id: 'parcelId', label: 'Parcel / Survey / Khasra / Plot ID', kind: 'ref', required: true, maxLength: 80, help: 'Include any sub-division, e.g. "Survey No. 142/1".' },
        { id: 'mapSheetRef', label: 'Source map sheet or plate reference', kind: 'ref', maxLength: 80, states: ['unknown', 'blank', 'unreadable'] },
        { id: 'mapGridCell', label: 'Map grid cell or legend item', kind: 'text', maxLength: 60, states: ['na', 'unknown'] },
        { id: 'projectionCrs', label: 'Map coordinate projection / CRS', kind: 'select', states: ['na', 'unknown'], options: Object.entries(PROJECTION_CRS).map(([id, label]) => ({ id, label })) },
        { id: 'utmZone', label: 'UTM zone (if UTM selected)', kind: 'select', states: ['na', 'unknown'], options: UTM_INDIA_ZONES.map((z) => ({ id: z, label: `UTM Zone ${z}` })) },
        { id: 'coordXOrLon', label: 'X / Easting / Longitude', kind: 'number', min: -20050000, max: 20050000, states: ['na', 'unknown'] },
        { id: 'coordYOrLat', label: 'Y / Northing / Latitude', kind: 'number', min: -20050000, max: 20050000, states: ['na', 'unknown'] },
        { id: 'priorApprovedZoning', label: 'Prior approved / current zoning (IN FORCE)', kind: 'select', required: true, options: Object.entries(LAND_USE_ZONES).map(([id, label]) => ({ id, label })) },
        { id: 'priorZoningDetail', label: 'Prior zoning wording, sub-zone, or FAR', kind: 'text', maxLength: 200, states: ['unknown', 'blank', 'unreadable'] },
        { id: 'proposedDraftZoning', label: 'Proposed draft zoning or reservation (PROPOSED)', kind: 'select', required: true, options: Object.entries(LAND_USE_ZONES).map(([id, label]) => ({ id, label })) },
        { id: 'proposedZoningDetail', label: 'Proposed zoning or reservation wording from notice', kind: 'text', maxLength: 200, states: ['unknown', 'blank', 'unreadable'] },
        { id: 'changeStatus', label: 'Legal status of this change', kind: 'select', required: true, options: Object.entries(CHANGE_STATUS).map(([id, label]) => ({ id, label })) },
        { id: 'effectiveOrNoticeDate', label: 'Date of notice or map sheet', kind: 'date', states: ['unknown'] },
        { id: 'sourceCitation', label: 'Source notice page, item no., and map citation', kind: 'text', required: true, maxLength: 200 },
      ],
    },
    {
      id: 'noticeExtract',
      label: 'Notice or map-legend citation',
      plural: 'notice and map-legend citations',
      description: 'Copy exact wording and page/sheet citations from a published notice, corrigendum, or map legend.',
      provenance: ['authorityPortal', 'gazette', 'officeCopy', 'own'],
      dates: [{ field: 'dateValue', label: 'Date in notice extract' }],
      summary: (r) => `${EXTRACT_ITEMS[val(r, 'item')] || 'Extract'}, ${val(r, 'docLabel') || '?'} p. ${val(r, 'page') !== null ? formatNumber(val(r, 'page')) : '?'}`,
      fields: [
        { id: 'docLabel', label: 'Document (plan key, title, or version label)', kind: 'text', required: true, maxLength: 200 },
        { id: 'item', label: 'What this extract states', kind: 'select', required: true, options: Object.entries(EXTRACT_ITEMS).map(([id, label]) => ({ id, label })) },
        { id: 'page', label: 'Page or map-sheet serial number', kind: 'number', min: 1, max: 20000, states: ['unknown', 'unreadable'] },
        { id: 'words', label: 'Original wording copied from document', kind: 'longtext', states: ['unknown', 'unreadable'] },
        { id: 'dateValue', label: 'Date stated in extract (if any)', kind: 'date', states: ['na', 'unknown', 'unreadable'] },
        { id: 'confidence', label: 'How it was taken', kind: 'select', required: true, options: [
          { id: 'exact', label: 'Copied verbatim from selectable official text' },
          { id: 'typed', label: 'Typed from a scanned page or map legend; may contain errors' },
          { id: 'summary', label: 'Your own summary, not the original words' },
        ] },
        { id: 'reviewed', label: 'Checked against original page by a second person', kind: 'yesno', states: ['unknown'] },
      ],
    },
    {
      id: 'objectionDraft',
      label: 'Factual objection draft',
      plural: 'factual objection drafts',
      description: 'Prepare a factual objection referencing map sheet and parcel identifiers, and track submission before the deadline.',
      provenance: ['own', 'officeCopy', 'authorityPortal'],
      dates: [{ field: 'submittedOn', label: 'Objection submitted' }],
      summary: (r) => `Objection for ${val(r, 'parcelId') || '?'} (${val(r, 'planKey') || '?'})`,
      fields: [
        { id: 'planKey', label: 'Plan key', kind: 'ref', required: true, maxLength: 60 },
        { id: 'parcelId', label: 'Parcel / Survey / Khasra / Plot ID', kind: 'ref', required: true, maxLength: 80 },
        { id: 'mapSheetRef', label: 'Source map sheet reference', kind: 'ref', maxLength: 80, states: ['unknown', 'blank'] },
        { id: 'groundCategory', label: 'Factual ground category', kind: 'select', required: true, options: Object.entries(OBJECTION_GROUNDS).map(([id, label]) => ({ id, label })) },
        { id: 'factualGrounds', label: 'Factual objection statement (map sheet, parcel, prior vs. proposed)', kind: 'longtext', required: true },
        { id: 'requestedChange', label: 'Specific modification requested', kind: 'text', required: true, maxLength: 300 },
        { id: 'supportingCitation', label: 'Supporting official document or map citation', kind: 'text', maxLength: 200, states: ['unknown', 'na'] },
        { id: 'chosenChannel', label: 'Submission channel from notice', kind: 'select', states: ['unknown', 'na'], options: Object.entries(SUBMISSION_CHANNELS).map(([id, label]) => ({ id, label })) },
        { id: 'submittedOn', label: 'Date submitted (choose Not applicable while drafting)', kind: 'date', states: ['na', 'unknown'] },
        { id: 'acknowledgementRef', label: 'Receipt or diary acknowledgement reference', kind: 'ref', maxLength: 100, states: ['na', 'unknown'] },
        { id: 'privateNote', label: 'Private reminder (left out of printed packet)', kind: 'longtext', private: true, states: ['na', 'unknown'] },
      ],
    },
  ],
  analyse: analyseMasterPlan,
  example: {
    title: 'an invented draft master plan with a corrigendum extending the objection deadline, a proposed park-to-road reservation change on Survey 142/1, and a factual objection draft',
    today: CHECKED,
    records: [
      {
        type: 'planVersion',
        provenance: 'gazette',
        values: {
          planKey: 'MP-2041-Z7',
          planTitle: 'Example City Master Plan 2041 — Zone 7 Modification Notice',
          versionLabel: 'Approved MP-2021',
          planStage: 'prior_approved',
          issuingAuthority: 'Example Urban Development Authority (EUDA)',
          affectedZone: 'Zone 7 — North Riverfront Sector',
          gazetteRef: 'EUDA/MP/2021/14',
          notificationDate: '2021-03-10',
          hearingDate: { state: 'na' },
          hearingVenue: { state: 'na' },
          objectionDeadline: { state: 'na' },
          submissionChannel: { state: 'na' },
          submissionDetails: { state: 'na' },
          mapSheetRef: 'SHEET-Z7-2021-04',
          projectionCrs: 'wgs84_lonlat',
          totalPages: '120',
          sourceUrl: 'https://mohua.gov.in/',
          checkedOn: '2026-12-01',
        },
      },
      {
        type: 'planVersion',
        provenance: 'gazette',
        values: {
          planKey: 'MP-2041-Z7',
          planTitle: 'Example City Master Plan 2041 — Zone 7 Draft Modification',
          versionLabel: 'Draft MP-2041 v1',
          planStage: 'proposed_draft',
          issuingAuthority: 'Example Urban Development Authority (EUDA)',
          affectedZone: 'Zone 7 — North Riverfront Sector',
          gazetteRef: 'EUDA/MP2041/DR-88',
          notificationDate: '2026-10-15',
          hearingDate: '2026-12-28',
          hearingVenue: 'EUDA Planning Hall, Civic Centre Block B',
          objectionDeadline: '2026-12-10',
          submissionChannel: 'multi_channel',
          submissionDetails: 'Online via EUDA Draft Plan Portal or by registered post / counter receipt at Chief Town Planner Office, Room 204.',
          mapSheetRef: 'DRAFT-SHEET-Z7-04',
          projectionCrs: 'wgs84_lonlat',
          totalPages: '64',
          sourceUrl: 'https://tcpo.gov.in/',
          checkedOn: '2026-12-05',
        },
      },
      {
        type: 'planVersion',
        provenance: 'gazette',
        values: {
          planKey: 'MP-2041-Z7',
          planTitle: 'Example City Master Plan 2041 — Zone 7 Extension Corrigendum',
          versionLabel: 'Corrigendum 1',
          planStage: 'amended_draft',
          issuingAuthority: 'Example Urban Development Authority (EUDA)',
          affectedZone: 'Zone 7 — North Riverfront Sector',
          gazetteRef: 'EUDA/MP2041/CORR-12',
          notificationDate: '2026-12-02',
          hearingDate: '2026-12-28',
          hearingVenue: 'EUDA Planning Hall, Civic Centre Block B',
          objectionDeadline: '2026-12-21',
          submissionChannel: 'multi_channel',
          submissionDetails: 'Extends written objection deadline to 2026-12-21 via EUDA Draft Plan Portal or Chief Town Planner counter.',
          mapSheetRef: 'DRAFT-SHEET-Z7-04',
          projectionCrs: 'wgs84_lonlat',
          totalPages: '4',
          sourceUrl: 'https://tcpo.gov.in/',
          checkedOn: '2026-12-15',
        },
      },
      {
        type: 'zoningChange',
        provenance: 'authorityPortal',
        values: {
          planKey: 'MP-2041-Z7',
          versionLabel: 'Draft MP-2041 v1',
          affectedZone: 'Zone 7 — North Riverfront Sector',
          parcelId: 'Survey No. 142/1',
          mapSheetRef: 'DRAFT-SHEET-Z7-04',
          mapGridCell: 'Grid C-4',
          projectionCrs: 'wgs84_lonlat',
          utmZone: { state: 'na' },
          coordXOrLon: '77.2167',
          coordYOrLat: '28.6315',
          priorApprovedZoning: 'park_open_space',
          priorZoningDetail: 'Neighbourhood Park & Storm-Water Buffer (Approved MP-2021 Sheet 04)',
          proposedDraftZoning: 'transport_road',
          proposedZoningDetail: 'Proposed 24 m Link Road Reservation across eastern edge',
          changeStatus: 'proposed_only',
          effectiveOrNoticeDate: '2026-10-15',
          sourceCitation: 'Draft Modification Schedule p. 18, Item 7.4; Map Sheet DRAFT-SHEET-Z7-04',
        },
      },
      {
        type: 'noticeExtract',
        provenance: 'gazette',
        values: {
          docLabel: 'Corrigendum 1',
          item: 'objectionDeadline',
          page: '2',
          words: 'Written objections and suggestions referencing map sheet and survey/plot numbers may be submitted up to 2026-12-21.',
          dateValue: '2026-12-21',
          confidence: 'exact',
          reviewed: 'yes',
        },
      },
      {
        type: 'objectionDraft',
        provenance: 'own',
        values: {
          planKey: 'MP-2041-Z7',
          parcelId: 'Survey No. 142/1',
          mapSheetRef: 'DRAFT-SHEET-Z7-04',
          groundCategory: 'eco_flood_risk',
          factualGrounds: 'On Map Sheet DRAFT-SHEET-Z7-04 (Grid C-4), Survey No. 142/1 is proposed for a 24 m link road reservation, replacing the approved Neighbourhood Park and storm-water buffer shown on SHEET-Z7-2021-04.',
          requestedChange: 'Retain Survey No. 142/1 under Park & Open Space / storm-water buffer as in Approved MP-2021.',
          supportingCitation: 'Approved MP-2021 Sheet SHEET-Z7-2021-04; Draft Schedule p. 18, Item 7.4',
          chosenChannel: 'online_portal',
          submittedOn: { state: 'na' },
          acknowledgementRef: { state: 'na' },
          privateNote: { state: 'na' },
        },
      },
    ],
  },
};
