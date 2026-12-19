// Biomedical-waste treatment facility authorization and public inspection-order explorer (#3200).
// Domain checks are pure functions of the records so they can be read and tested independently.
// Preserves exact source wording and effective dates, keeps same-name facilities distinct,
// separates paper authorization status from actual operating performance, and never stores or
// exports patient, hospital waste manifest, or sensitive operational records.
import { daysBetween, isIsoDay, stateOf, val } from '../../services/recordWorkspaceService.js';

const CHECKED = '2026-12-19';
/** Online SPCB records older than this are flagged for re-checking (workspace choice). */
export const FRESH_DAYS = 180;
/** Days before expiry when an authorization renewal check is highlighted. */
export const EXPIRY_SOON_DAYS = 30;

export const FACILITY_TYPE = {
  cbwtf: 'Common Bio-Medical Waste Treatment Facility (CBWTF)',
  captive: 'Captive treatment facility at a healthcare institution',
  other: 'Other authorized biomedical-waste handling facility',
};

export const AUTH_STATUS = {
  granted: 'Granted (active authorization on paper)',
  renewed: 'Renewed authorization',
  amended: 'Amended or modified authorization',
  suspended: 'Suspended authorization',
  refused: 'Refused, rejected, or cancelled',
  unverified: 'Copy not yet checked against an official SPCB record',
  unavailable: 'Not available: searched and could not find',
};

export const ORDER_KIND = {
  inspection: 'Inspection report or inspection direction',
  showCause: 'Show-cause notice',
  corrective: 'Corrective-action direction or compliance report',
  closure: 'Closure direction or suspension order',
  revocation: 'Revocation or lifting of closure order',
  stay: 'Appeal or court/tribunal stay order',
  appealDecision: 'Final appeal or tribunal decision',
};

export const AUTHORITY = {
  spcb: 'State Pollution Control Board (SPCB) or Pollution Control Committee (PCC)',
  cpcb: 'Central Pollution Control Board (CPCB)',
  appellate: 'Appellate Authority under the BMWM Rules, 2016',
  ngt: 'National Green Tribunal (NGT)',
  court: 'High Court or Supreme Court',
  facility: 'Facility operator (compliance submission)',
};

export const EXTRACTION_SOURCE = {
  exact: 'Copied verbatim from selectable official text',
  ocr: 'OCR or typed from a scanned page (may contain reading errors)',
  summary: 'Your own summary, not the original wording',
};

export const CATEGORIES = {
  catYellow: 'Yellow (anatomical, soiled, chemical, discarded medicines, lab waste)',
  catRed: 'Red (contaminated recyclable plastics and tubing)',
  catWhite: 'White (translucent: sharps including metals)',
  catBlue: 'Blue (glassware and metallic body implants)',
};

export const CORRECTION_KIND = {
  wrongIdentity: 'Wrong facility name, district, code, or merged same-name facility',
  outdatedDoc: 'Outdated authorization, missing renewal, or superseded order shown as current',
  missingOrder: 'Inspection direction, closure order, or stay order missing from public portal',
  ocrMismatch: 'Scanned PDF / OCR text differs from readable copy or is unreadable',
  other: 'Other public-record discrepancy',
};

export const CORRECTION_RECIPIENT = {
  spcb: 'State Pollution Control Board / PCC',
  cpcb: 'Central Pollution Control Board',
  pio: 'Public Information Officer (RTI Act, 2005)',
  appellate: 'Appellate Authority',
};

const STATE_WORD = { blank: 'left blank', unreadable: 'unreadable', unknown: 'not entered' };

// Sensitive operational/patient patterns that must never be exposed in public facility packets.
const SENSITIVE_CONTENT_RE = /\b(patient\s*(name|id|record|ward|bed|mrn|uhid)|uhid|ipd\s*no|opd\s*no|waste\s*manifest|manifest\s*(no|number|id|log)|bar[\s-]*code\s*(manifest|bag|scan)|ward\s*bed|case\s*sheet|discharge\s*summary)\b/i;

export const key = (s) => (typeof s === 'string' ? s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() : '');

function byDateAsc(primary, secondary) {
  return (a, b) => {
    const da = val(a, primary) || (secondary ? val(a, secondary) : '') || '';
    const db = val(b, primary) || (secondary ? val(b, secondary) : '') || '';
    if (da === db) return a.id.localeCompare(b.id, 'en', { numeric: true });
    return da < db ? -1 : 1;
  };
}

function docDate(r) {
  return val(r, 'issuedOn') || val(r, 'effectiveFrom') || val(r, 'validFrom') || '';
}

function categoryStateLabel(r, fieldId) {
  const st = stateOf(r, fieldId);
  if (st !== 'value') return STATE_WORD[st] || st;
  return val(r, fieldId) === 'yes' ? 'Yes' : 'No';
}

/** Snapshot of the four Schedule-I colour-coded categories for one authorization record. */
export function categorySnapshot(auth) {
  const snap = {};
  for (const fieldId of Object.keys(CATEGORIES)) {
    snap[fieldId] = categoryStateLabel(auth, fieldId);
  }
  return snap;
}

/** Compare permitted waste categories between an earlier and a later authorization version. */
export function diffCategories(earlier, later) {
  const prev = categorySnapshot(earlier);
  const next = categorySnapshot(later);
  const changes = [];
  for (const [fieldId, label] of Object.entries(CATEGORIES)) {
    if (prev[fieldId] !== next[fieldId]) {
      changes.push(`${label}: ${prev[fieldId]} -> ${next[fieldId]}`);
    }
  }
  return changes;
}

function checkOcrAndConfidence(record, label, unreadableFields) {
  const out = [];
  const src = val(record, 'extractionSource');
  if (src === 'summary') {
    out.push({
      id: `${record.id}-summary`,
      level: 'note',
      recordIds: [record.id],
      text: `${label} uses your own summary rather than copied source wording. The original SPCB document decides; copy the exact operative wording before relying on it.`,
    });
  } else if (src === 'ocr' && val(record, 'ocrChecked') !== 'yes') {
    out.push({
      id: `${record.id}-ocr`,
      level: 'note',
      recordIds: [record.id],
      text: `${label} was extracted by OCR or typed from a scanned page and has not yet been checked by a second person. Scanned orders often misread dates, authorization numbers, and category marks.`,
    });
  }
  const unreadable = unreadableFields.filter((f) => stateOf(record, f) === 'unreadable');
  if (unreadable.length) {
    out.push({
      id: `${record.id}-unreadable`,
      level: 'gap',
      recordIds: [record.id],
      text: `${label} has unreadable scanned or OCR fields (${unreadable.join(', ')}). Request a clearer public copy from the SPCB before treating those figures as settled.`,
    });
  }
  return out;
}

function checkFreshness(record, label, today) {
  const seen = val(record, 'checkedOn');
  const age = seen ? daysBetween(seen, today) : null;
  if (age === null || age <= FRESH_DAYS) return [];
  return [{
    id: `${record.id}-fresh`,
    level: 'check',
    recordIds: [record.id],
    text: `You last checked ${label} online ${age} days ago. Look again on the SPCB portal for renewals, amendments, or newer inspection orders.`,
    calculation: [`${today} - ${seen} = ${age} days (re-check after ${FRESH_DAYS})`],
  }];
}

/** Disambiguate same-name facilities and flag unlinked records. */
export function facilityIdentityFindings(facilities, auths, orders, corrections) {
  const out = [];
  const byName = new Map();
  const byKey = new Map();

  for (const f of facilities) {
    const fk = key(val(f, 'facilityKey'));
    if (fk) {
      if (!byKey.has(fk)) byKey.set(fk, []);
      byKey.get(fk).push(f);
    }
    const fn = key(val(f, 'facilityName'));
    if (fn && fk) {
      if (!byName.has(fn)) byName.set(fn, new Map());
      byName.get(fn).set(fk, f);
    }
  }

  for (const keysMap of byName.values()) {
    if (keysMap.size < 2) continue;
    const list = [...keysMap.values()];
    const details = list.map((f) => {
      const district = val(f, 'district') || 'district not entered';
      const code = val(f, 'facilityCode') || 'code not entered';
      return `${val(f, 'facilityKey')}: ${val(f, 'facilityName')} (${district}, SPCB ID: ${code})`;
    });
    out.push({
      id: `${list[0].id}-samename`,
      level: 'note',
      recordIds: list.map((f) => f.id),
      text: `${keysMap.size} distinct facility keys share the name "${val(list[0], 'facilityName')}". They are kept separate by facility key, district, and SPCB ID; never merge records across facilities based on name alone.`,
      calculation: details,
    });
  }

  for (const list of byKey.values()) {
    if (list.length < 2) continue;
    const codes = new Set(list.map((f) => key(val(f, 'facilityCode'))).filter(Boolean));
    const districts = new Set(list.map((f) => key(val(f, 'district'))).filter(Boolean));
    if (codes.size > 1 || districts.size > 1) {
      out.push({
        id: `${list[0].id}-identity-conflict`,
        level: 'check',
        recordIds: list.map((f) => f.id),
        text: `Entries under facility key "${val(list[0], 'facilityKey')}" list different districts or SPCB IDs. Two separate facilities may have been placed under one key; confirm and split them or file a record-correction request.`,
      });
    }
  }

  const validKeys = new Set(byKey.keys());
  for (const r of [...auths, ...orders, ...corrections]) {
    const fk = key(val(r, 'facilityKey'));
    if (!fk || !validKeys.has(fk)) {
      out.push({
        id: `${r.id}-orphan-facility`,
        level: 'gap',
        recordIds: [r.id],
        text: `Record "${r.id}" names facility key "${val(r, 'facilityKey') || '(missing)'}", which does not match any facility entry. Add the facility entry with its district and SPCB ID so records stay linked.`,
      });
    }
  }
  return out;
}

/** Check individual authorizations, renewal chains, validity timelines, and category changes. */
export function authorizationFindings(facilities, auths, today) {
  const out = [];
  const authLabel = (a) => `authorization ${val(a, 'authNumber') || val(a, 'versionLabel') || a.id} of ${val(a, 'facilityKey')}`;

  for (const a of auths) {
    const label = authLabel(a);
    const status = val(a, 'authStatus');
    if (status === 'unavailable') {
      out.push({
        id: `${a.id}-unavailable`,
        level: 'gap',
        recordIds: [a.id],
        text: `Published authorization for ${val(a, 'facilityKey')} was not found online. That is a gap in available records, not proof that none exists; check the SPCB office or file an RTI / correction request.`,
      });
      continue;
    }
    if (status === 'unverified') {
      out.push({
        id: `${a.id}-unverified`,
        level: 'note',
        recordIds: [a.id],
        text: `${label.replace(/^./, (c) => c.toUpperCase())} has not been verified against an official SPCB copy. Obtain the signed SPCB authorization before relying on its categories or dates.`,
      });
    }
    if (!val(a, 'authNumber')) {
      out.push({
        id: `${a.id}-no-number`,
        level: 'gap',
        recordIds: [a.id],
        text: `${label.replace(/^./, (c) => c.toUpperCase())} has no authorization number entered.`,
      });
    }
    if (!val(a, 'sourceWording')) {
      out.push({
        id: `${a.id}-no-wording`,
        level: 'note',
        recordIds: [a.id],
        text: `${label.replace(/^./, (c) => c.toUpperCase())} has no exact source wording copied. Copy the exact conditions and category text from the order so nothing is lost.`,
      });
    }
    out.push(...checkOcrAndConfidence(a, label.replace(/^./, (c) => c.toUpperCase()), ['authNumber', 'issuedOn', 'validFrom', 'validTo', ...Object.keys(CATEGORIES)]));
    out.push(...checkFreshness(a, label, today));

    const vFrom = val(a, 'validFrom');
    const vTo = val(a, 'validTo');
    if (vFrom && vTo && vTo < vFrom) {
      out.push({
        id: `${a.id}-bad-dates`,
        level: 'check',
        recordIds: [a.id],
        text: `${label.replace(/^./, (c) => c.toUpperCase())} has a validity end date (${vTo}) earlier than its start date (${vFrom}). Re-check the dates against the scanned order.`,
        calculation: [`${vTo} < ${vFrom}`],
      });
    } else if (['granted', 'renewed', 'amended'].includes(status)) {
      if (!vTo) {
        out.push({
          id: `${a.id}-no-validto`,
          level: 'gap',
          recordIds: [a.id],
          text: `${label.replace(/^./, (c) => c.toUpperCase())} has no validity end date entered.`,
        });
      } else {
        const left = daysBetween(today, vTo);
        if (left < 0) {
          out.push({
            id: `${a.id}-expired`,
            level: 'check',
            recordIds: [a.id],
            text: `The validity period in ${label} ended ${Math.abs(left)} day${Math.abs(left) === 1 ? '' : 's'} ago (${vTo}). Check whether a renewal authorization or a pending renewal status was published.`,
            calculation: [`${vTo} - ${today} = ${left} days`],
          });
        } else if (left <= EXPIRY_SOON_DAYS) {
          out.push({
            id: `${a.id}-expiring`,
            level: 'check',
            recordIds: [a.id],
            text: `The validity period in ${label} ends in ${left} day${left === 1 ? '' : 's'} (${vTo}). Look for a renewal application or updated order.`,
            calculation: [`${vTo} - ${today} = ${left} days`],
          });
        } else {
          out.push({
            id: `${a.id}-valid`,
            level: 'note',
            recordIds: [a.id],
            text: `${label.replace(/^./, (c) => c.toUpperCase())} states validity until ${vTo} (${left} days remaining on paper).`,
            calculation: [`${vTo} - ${today} = ${left} days`],
          });
        }
      }
    }
  }

  // Version history, renewals, and category changes grouped per facilityKey
  const byFacility = new Map();
  for (const a of auths.filter((x) => val(x, 'authStatus') !== 'unavailable')) {
    const fk = key(val(a, 'facilityKey'));
    if (!fk) continue;
    if (!byFacility.has(fk)) byFacility.set(fk, []);
    byFacility.get(fk).push(a);
  }

  for (const list of byFacility.values()) {
    if (list.length < 2) continue;
    const undated = list.filter((a) => !docDate(a));
    const sorted = [...list].sort(byDateAsc('issuedOn', 'validFrom'));
    const fName = val(sorted[0], 'facilityKey');
    if (undated.length) {
      out.push({
        id: `${sorted[0].id}-history-undated`,
        level: 'gap',
        recordIds: sorted.map((a) => a.id),
        text: `${sorted.length} authorization versions are entered for ${fName}, but ${undated.length} lack an issue or effective date, so the latest version cannot be established from dates alone.`,
      });
      continue;
    }

    const latest = sorted[sorted.length - 1];
    out.push({
      id: `${latest.id}-history`,
      level: 'note',
      recordIds: sorted.map((a) => a.id),
      text: `${sorted.length} authorization versions are recorded for ${fName}. The latest dated version (${val(latest, 'versionLabel') || val(latest, 'authNumber') || latest.id}, dated ${docDate(latest)}) is treated as current on paper while earlier versions are preserved in history.`,
      calculation: sorted.map((a) => `${docDate(a)}: ${val(a, 'versionLabel') || val(a, 'authNumber') || a.id} (${AUTH_STATUS[val(a, 'authStatus')] || val(a, 'authStatus')}, valid ${val(a, 'validFrom') || '?'} to ${val(a, 'validTo') || '?'})`),
    });

    for (let i = 1; i < sorted.length; i += 1) {
      const prev = sorted[i - 1];
      const next = sorted[i];
      const prevEnd = val(prev, 'validTo');
      const nextStart = val(next, 'validFrom');
      if (prevEnd && nextStart) {
        const diff = daysBetween(prevEnd, nextStart);
        if (diff > 1) {
          out.push({
            id: `${next.id}-renewal-gap`,
            level: 'check',
            recordIds: [prev.id, next.id],
            text: `Between ${val(prev, 'versionLabel') || val(prev, 'authNumber') || prev.id} (ended ${prevEnd}) and ${val(next, 'versionLabel') || val(next, 'authNumber') || next.id} (started ${nextStart}) for ${fName}, there is a gap of ${diff - 1} day${diff - 1 === 1 ? '' : 's'}. Check whether an interim extension or bridging order exists.`,
            calculation: [`${nextStart} - ${prevEnd} - 1 = ${diff - 1} uncovered days`],
          });
        } else {
          out.push({
            id: `${next.id}-renewal-continuous`,
            level: 'note',
            recordIds: [prev.id, next.id],
            text: `Renewal ${val(next, 'versionLabel') || val(next, 'authNumber') || next.id} follows ${val(prev, 'versionLabel') || val(prev, 'authNumber') || prev.id} without a date gap (${prevEnd} -> ${nextStart}).`,
            calculation: [`${nextStart} - ${prevEnd} = ${diff} days`],
          });
        }
      }

      const catChanges = diffCategories(prev, next);
      if (catChanges.length) {
        out.push({
          id: `${next.id}-category-change`,
          level: 'check',
          recordIds: [prev.id, next.id],
          text: `Permitted biomedical-waste categories changed between ${val(prev, 'versionLabel') || val(prev, 'authNumber') || prev.id} and ${val(next, 'versionLabel') || val(next, 'authNumber') || next.id} for ${fName}. Check the exact conditions in the latest authorization.`,
          calculation: catChanges,
        });
      }
    }
  }

  // Also ensure every facility record has at least a note if no authorization has been added yet.
  for (const f of facilities) {
    const fk = key(val(f, 'facilityKey'));
    if (!auths.some((a) => key(val(a, 'facilityKey')) === fk)) {
      out.push({
        id: `${f.id}-no-auth`,
        level: 'gap',
        recordIds: [f.id],
        text: `No authorization record is entered yet for ${val(f, 'facilityKey')} (${val(f, 'facilityName')}). Search the SPCB public authorization register and add it or mark it as not available.`,
      });
    }
  }

  return out;
}

/** Check inspection directions, corrective actions, closure orders, and appeal/stay chains. */
export function orderFindings(facilities, auths, orders, today) {
  const out = [];
  const orderLabel = (o) => `${(ORDER_KIND[val(o, 'orderKind')] || 'Order').toLowerCase()} ${val(o, 'orderRef') || o.id} (${val(o, 'facilityKey')})`;

  for (const o of orders) {
    const label = orderLabel(o);
    out.push(...checkOcrAndConfidence(o, label.replace(/^./, (c) => c.toUpperCase()), ['orderRef', 'issuedOn', 'effectiveFrom', 'stayUntil', 'deadlineOn']));
    out.push(...checkFreshness(o, label, today));

    const fk = key(val(o, 'facilityKey'));
    const linkedAuth = key(val(o, 'linkedAuthNumber'));
    if (linkedAuth) {
      const hasAuth = auths.some((a) => key(val(a, 'facilityKey')) === fk && key(val(a, 'authNumber')) === linkedAuth);
      if (!hasAuth) {
        out.push({
          id: `${o.id}-missing-auth-link`,
          level: 'gap',
          recordIds: [o.id],
          text: `${label.replace(/^./, (c) => c.toUpperCase())} cites authorization number "${val(o, 'linkedAuthNumber')}", which is not in your authorization records for ${val(o, 'facilityKey')}. Add that authorization version to see its categories and validity.`,
        });
      }
    }

    const targetRef = key(val(o, 'targetOrderRef'));
    if (targetRef) {
      const hasTarget = orders.some((x) => x.id !== o.id && key(val(x, 'facilityKey')) === fk && key(val(x, 'orderRef')) === targetRef);
      if (!hasTarget) {
        out.push({
          id: `${o.id}-missing-target-order`,
          level: 'gap',
          recordIds: [o.id],
          text: `${label.replace(/^./, (c) => c.toUpperCase())} refers to order "${val(o, 'targetOrderRef')}", which is not in your list yet. Add the underlying order so both can be read together.`,
        });
      }
    }

    if (val(o, 'orderKind') === 'corrective' && val(o, 'authority') === 'facility') {
      out.push({
        id: `${o.id}-facility-compliance`,
        level: 'note',
        recordIds: [o.id],
        text: `${label.replace(/^./, (c) => c.toUpperCase())} was submitted by the facility operator. A facility's compliance report is its own statement, not SPCB verification of actual operating performance.`,
      });
    }

    const deadline = val(o, 'deadlineOn');
    if (deadline && ['inspection', 'showCause', 'corrective'].includes(val(o, 'orderKind'))) {
      const left = daysBetween(today, deadline);
      out.push({
        id: `${o.id}-deadline`,
        level: left <= 7 ? 'check' : 'note',
        recordIds: [o.id],
        text: left < 0
          ? `The compliance deadline in ${label} (${deadline}) passed ${Math.abs(left)} day${Math.abs(left) === 1 ? '' : 's'} ago. Check whether SPCB published a follow-up inspection report or further direction.`
          : `Compliance deadline in ${label}: ${deadline} (${left} day${left === 1 ? '' : 's'} remaining).`,
        calculation: [`${deadline} - ${today} = ${left} days`],
      });
    }
  }

  // Link base orders (inspection, showCause, closure) to stay, revocation, and appealDecision orders.
  for (const base of orders.filter((o) => ['inspection', 'showCause', 'closure'].includes(val(o, 'orderKind')))) {
    const fk = key(val(base, 'facilityKey'));
    const ref = key(val(base, 'orderRef'));
    if (!ref) continue;
    const related = orders
      .filter((x) => x.id !== base.id && key(val(x, 'facilityKey')) === fk && key(val(x, 'targetOrderRef')) === ref)
      .sort(byDateAsc('effectiveFrom', 'issuedOn'));

    if (!related.length) continue;

    const stays = related.filter((x) => val(x, 'orderKind') === 'stay');
    const revocations = related.filter((x) => val(x, 'orderKind') === 'revocation');
    const decisions = related.filter((x) => val(x, 'orderKind') === 'appealDecision');

    const baseDate = docDate(base);
    for (const st of stays) {
      const stayDate = docDate(st);
      if (!baseDate || !stayDate) {
        out.push({
          id: `${st.id}-stay-undated`,
          level: 'gap',
          recordIds: [base.id, st.id],
          text: `Stay order ${val(st, 'orderRef') || st.id} refers to ${orderLabel(base)}, but one of them lacks an issue or effective date, so their sequence cannot be verified from dates alone.`,
        });
        continue;
      }
      const afterDecision = decisions.find((d) => docDate(d) && docDate(d) >= stayDate);
      if (afterDecision) {
        out.push({
          id: `${st.id}-stay-decided`,
          level: 'note',
          recordIds: [base.id, st.id, afterDecision.id],
          text: `${orderLabel(base).replace(/^./, (c) => c.toUpperCase())} (dated ${baseDate}) was stayed by ${val(st, 'orderRef') || st.id} (${stayDate}), followed by final appeal order ${val(afterDecision, 'orderRef') || afterDecision.id} (${docDate(afterDecision)}). Read the final appeal order for the current legal position.`,
          calculation: [
            `Base order: ${baseDate} (${val(base, 'orderRef')})`,
            `Stay order: ${stayDate} (${val(st, 'orderRef') || st.id})`,
            `Final order: ${docDate(afterDecision)} (${val(afterDecision, 'orderRef') || afterDecision.id})`,
          ],
        });
        continue;
      }

      const until = val(st, 'stayUntil');
      const untilLeft = until ? daysBetween(today, until) : null;
      if (untilLeft !== null && untilLeft < 0) {
        out.push({
          id: `${st.id}-stay-expired`,
          level: 'check',
          recordIds: [base.id, st.id],
          text: `Stay order ${val(st, 'orderRef') || st.id} on ${orderLabel(base)} had a stay-until date of ${until} (${Math.abs(untilLeft)} day${Math.abs(untilLeft) === 1 ? '' : 's'} ago). Check whether the stay was extended or the underlying order is back in effect.`,
          calculation: [`${until} - ${today} = ${untilLeft} days`],
        });
      } else {
        out.push({
          id: `${st.id}-stay-active`,
          level: 'note',
          recordIds: [base.id, st.id],
          text: `${orderLabel(base).replace(/^./, (c) => c.toUpperCase())} (dated ${baseDate}) is linked to stay order ${val(st, 'orderRef') || st.id} (dated ${stayDate}${until ? `, until ${until}` : ', until further orders'}). Both the original direction and the stay wording are preserved; a stay pauses enforcement on paper without resolving underlying field compliance.`,
          calculation: [
            `Base order: ${baseDate} (${val(base, 'orderRef')})`,
            `Stay order: ${stayDate} (${val(st, 'orderRef') || st.id})${until ? `, stay until ${until}` : ''}`,
          ],
        });
      }
    }

    for (const rev of revocations) {
      out.push({
        id: `${rev.id}-revoked`,
        level: 'note',
        recordIds: [base.id, rev.id],
        text: `${orderLabel(base).replace(/^./, (c) => c.toUpperCase())} is linked to revocation order ${val(rev, 'orderRef') || rev.id} (dated ${docDate(rev) || 'date not entered'}). Keep both documents together in the version history.`,
      });
    }
  }

  return out;
}

/** Keep authorization status on paper separate from actual operating performance. */
export function performanceDistinctionFindings(facilities, auths, orders) {
  const out = [];
  for (const f of facilities) {
    const fk = key(val(f, 'facilityKey'));
    const fAuths = auths.filter((a) => key(val(a, 'facilityKey')) === fk && ['granted', 'renewed', 'amended'].includes(val(a, 'authStatus')));
    if (!fAuths.length) continue;
    const fOrders = orders.filter((o) => key(val(o, 'facilityKey')) === fk && ['inspection', 'showCause', 'closure'].includes(val(o, 'orderKind')));
    if (fOrders.length) {
      out.push({
        id: `${f.id}-status-vs-performance`,
        level: 'check',
        recordIds: [f.id, ...fAuths.map((a) => a.id), ...fOrders.map((o) => o.id)],
        text: `${val(f, 'facilityKey')} (${val(f, 'facilityName')}) has an authorization record alongside ${fOrders.length} inspection, show-cause, or closure order${fOrders.length === 1 ? '' : 's'}. Paper authorization status does not establish actual operating performance; read the inspection and follow-up orders together.`,
      });
    } else {
      out.push({
        id: `${f.id}-paper-only`,
        level: 'note',
        recordIds: [f.id, ...fAuths.map((a) => a.id)],
        text: `For ${val(f, 'facilityKey')} (${val(f, 'facilityName')}), an authorization record shows permitted categories and validity on paper, not actual day-to-day operating performance or emissions. No inspection or closure orders are entered here, which means none were added yet, not that none were issued.`,
      });
    }
  }
  return out;
}

/** Track correction requests for wrong facility identity or outdated public documents. */
export function correctionFindings(corrections, today) {
  return corrections.map((c) => {
    const kind = CORRECTION_KIND[val(c, 'issueKind')] || 'Public-record correction';
    const sent = val(c, 'sentOn');
    const reply = val(c, 'replyOn');
    if (!sent) {
      return {
        id: `${c.id}-correction-draft`,
        level: 'note',
        recordIds: [c.id],
        text: `Correction request for ${val(c, 'facilityKey')} (${kind}) is prepared but not yet recorded as sent.`,
      };
    }
    if (reply) {
      return {
        id: `${c.id}-correction-replied`,
        level: 'note',
        recordIds: [c.id],
        text: `A reply to the correction request for ${val(c, 'facilityKey')} (${kind}) was received ${daysBetween(sent, reply)} days after sending on ${sent}.`,
        calculation: [`${reply} - ${sent} = ${daysBetween(sent, reply)} days`],
      };
    }
    const elapsed = daysBetween(sent, today);
    return {
      id: `${c.id}-correction-pending`,
      level: elapsed > 30 ? 'check' : 'note',
      recordIds: [c.id],
      text: `Correction request for ${val(c, 'facilityKey')} (${kind}) was sent on ${sent} with no reply recorded yet (${elapsed} days elapsed).`,
      calculation: [`${today} - ${sent} = ${elapsed} days`],
    };
  });
}

/** Flag patient identifiers, hospital waste manifests, or sensitive operational records if typed. */
export function sensitiveContentFindings(records) {
  const out = [];
  for (const r of records) {
    for (const [fieldId, entry] of Object.entries(r.values || {})) {
      if (!entry || entry.state !== 'value' || typeof entry.value !== 'string') continue;
      const m = SENSITIVE_CONTENT_RE.exec(entry.value);
      if (m) {
        out.push({
          id: `${r.id}-${fieldId}-sensitive`,
          level: 'check',
          recordIds: [r.id],
          text: `Field "${fieldId}" in record ${r.id} mentions "${m[0]}". Never enter or export patient records, hospital waste manifests, barcode logs, or internal operational records; keep only public SPCB authorization and order text.`,
        });
      }
    }
  }
  return out;
}

export function analyseBiomedicalWaste(records, ctx = {}) {
  const today = isIsoDay(ctx.today) ? ctx.today : CHECKED;
  const of = (t) => records.filter((r) => r.type === t);
  const facilities = of('facility');
  const auths = of('authorization');
  const orders = of('order');
  const corrections = of('correction');

  const out = [];
  if (!facilities.length) {
    out.push({
      id: 'facility-missing',
      level: 'gap',
      text: 'No facility entry yet. Start by adding the treatment facility with its district, SPCB ID, and a distinct facility key.',
    });
  }

  return [
    ...out,
    ...sensitiveContentFindings(records),
    ...facilityIdentityFindings(facilities, auths, orders, corrections),
    ...authorizationFindings(facilities, auths, today),
    ...orderFindings(facilities, auths, orders, today),
    ...performanceDistinctionFindings(facilities, auths, orders),
    ...correctionFindings(corrections, today),
  ];
}

const catStates = ['unknown', 'blank', 'na', 'unreadable'];
const dateStates = ['unknown', 'blank', 'unreadable', 'na'];
const freshField = {
  id: 'checkedOn',
  label: 'When you last looked at this online',
  kind: 'date',
  help: 'Choose "Not applicable" for a paper copy.',
  states: ['na', 'unknown'],
};

export default {
  slug: 'biomedical-waste-facility-explorer',
  issue: 3200,
  title: 'Biomedical-waste treatment facility authorization and public inspection-order explorer',
  summary: 'Index State Pollution Control Board biomedical-waste treatment facility authorizations (with permitted Yellow, Red, White, and Blue waste categories and validity periods), link inspection directions, corrective actions, closure orders, and appeal/stay orders with exact source wording and version history, keep same-name facilities apart, separate paper authorization from actual operating performance, and prepare correction requests without exposing patient or hospital manifest records.',
  jurisdiction: 'India. Biomedical-waste treatment facilities require authorization under the Bio-Medical Waste Management Rules, 2016 (as amended) framed under the Environment (Protection) Act, 1986, distinct from general Consent to Establish / Consent to Operate under the Water and Air Acts. State Pollution Control Boards (SPCBs) and Pollution Control Committees (PCCs) publish authorizations and directions; portal formats and disclosure practices vary by State.',
  reviewNote: 'A qualified person has not reviewed this workspace. It organises public SPCB authorization and inspection-order records as entered and preserves source wording and dates; it does not certify facility compliance, assess actual operating performance, or verify scanned PDFs without human review.',
  intro: [
    'General industrial pollution consent explorers cover Consent to Establish or Operate, not biomedical-waste authorization and Schedule-I colour-coded handling categories (Yellow, Red, White, Blue). Add each facility under a distinct key (keeping same-name facilities apart by district and SPCB ID), then add every authorization version, renewal, inspection direction, corrective action, closure order, or stay order with its exact wording and dates.',
    'Do not enter patient names, UHID/MRN numbers, hospital waste manifests, barcode logs, or internal operational records. This workspace stays on your device and exports only public-document records.',
  ],
  persistence: 'device',
  evidence: true,
  evidenceNote: 'Photos of a public notice board or printed SPCB order summary can be attached (hidden EXIF/location data is stripped). Never upload patient records or hospital waste manifests.',
  findingsNote: 'Worked out only from the public-document entries you typed. Paper authorization status does not establish actual operating performance.',
  provenance: [
    { id: 'spcbPortal', label: 'Official SPCB / PCC online authorization or order portal' },
    { id: 'spcbOffice', label: 'Certified or public copy from SPCB / PCC office or RTI reply' },
    { id: 'tribunalPortal', label: 'Appellate Authority, NGT, or Court order portal' },
    { id: 'facilityFiling', label: 'Facility operator public filing or compliance submission' },
    { id: 'own', label: 'Your own note or correction draft' },
  ],
  sections: [
    {
      id: 'distinction',
      title: 'Authorization on paper vs. actual operating performance',
      paragraphs: [
        'An SPCB authorization under the Bio-Medical Waste Management Rules, 2016 shows which waste categories (Yellow, Red, White, Blue) and capacities a facility is permitted to handle on paper during a validity period. It does not by itself show day-to-day emission performance, incinerator temperatures, effluent quality, or waste-collection compliance.',
        'Always read the latest authorization alongside published inspection directions, show-cause notices, corrective-action directions, closure orders, and any stay or appeal orders.',
      ],
      items: [
        'Granted or renewed authorization + no inspection orders entered: means none were found or entered here, not that the facility has had no inspection directions.',
        'Active authorization + open inspection or closure direction: both records are shown together without treating paper validity as compliance.',
        'Stayed closure order: the stay pauses enforcement on paper for the period stated; the underlying inspection or closure wording stays visible in the timeline.',
      ],
    },
    {
      id: 'correctionPath',
      title: 'Correction path for wrong facility identity or outdated documents',
      paragraphs: [
        'If an SPCB portal merges two same-name facilities, displays an expired authorization without the latest renewal or closure order, or publishes an unreadable scan, record a correction request below and send it to the SPCB regional office or Public Information Officer.',
      ],
      items: [
        'Quote the facility key, district, SPCB facility ID, authorization number, and exact order date.',
        'Attach or cite the clearer public record (for example, a newer renewal, closure order, or appellate stay order).',
        'Keep sensitive patient, hospital manifest, and staff records completely out of the request and exported packet.',
      ],
    },
  ],
  sources: [
    {
      id: 'moef',
      label: 'Ministry of Environment, Forest and Climate Change',
      url: 'https://moef.gov.in/',
      checkedOn: CHECKED,
      covers: 'Publishes the Bio-Medical Waste Management Rules, 2016 and amendments, including Schedule-I colour categories (Yellow, Red, White, Blue) and authorization rules.',
    },
    {
      id: 'code',
      label: 'India Code: the Environment (Protection) Act, 1986',
      url: 'https://indiacode.gov.in/',
      checkedOn: CHECKED,
      covers: 'Official database of Indian Acts, including the Environment (Protection) Act, 1986 under which the Bio-Medical Waste Management Rules, 2016 and closure/compliance directions are issued.',
    },
    {
      id: 'ngt',
      label: 'National Green Tribunal',
      url: 'https://greentribunal.gov.in/',
      checkedOn: CHECKED,
      covers: 'Tribunal portal for appeals and applications concerning SPCB directions, closure orders, and environmental stay orders.',
    },
  ],
  steps: [
    {
      title: 'Confirm facility identity first',
      what: 'Record the facility name as printed, district, and SPCB facility ID under a unique facility key so facilities sharing a name in different districts are never merged.',
      who: 'State Pollution Control Board / PCC regional directory',
      sources: ['moef'],
    },
    {
      title: 'Index every authorization version and waste category',
      what: 'Enter each authorization number, issue date, validity start/end dates, permitted categories (Yellow, Red, White, Blue), and exact source wording. Keep earlier versions when a renewal or amendment is published.',
      who: 'State Pollution Control Board / PCC',
      sources: ['moef', 'code'],
    },
    {
      title: 'Link inspection directions, corrective actions, and stay orders',
      what: 'Add every published inspection direction, show-cause notice, closure order, revocation, or court/tribunal stay order referencing the authorization or underlying order number.',
      who: 'SPCB, Appellate Authority, or National Green Tribunal',
      sources: ['code', 'ngt'],
    },
    {
      title: 'Verify OCR text against original scanned pages',
      what: 'Mark scanned or OCR-extracted orders clearly and have a second person check dates, numbers, and category marks against the original scan.',
      sources: ['moef'],
    },
    {
      title: 'Request corrections for wrong identity or outdated portals',
      what: 'Where a public portal shows an outdated authorization, missing stay order, or wrong facility identity, log a correction request to the SPCB or PIO (RTI Act, 2005).',
      who: 'SPCB / PCC or Public Information Officer',
      sources: ['code', 'ngt'],
    },
  ],
  checklists: [
    {
      id: 'publicDocs',
      title: 'Public records to gather',
      items: [
        'Facility entry with district and SPCB facility ID (to separate same-name facilities)',
        'Original and renewed authorization orders with exact Schedule-I category wording',
        'Inspection directions, show-cause notices, and closure or revocation orders',
        'Published appeal or tribunal stay orders with effective and stay-until dates',
        'Any SPCB correction or RTI correspondence and acknowledgement numbers',
      ],
    },
    {
      id: 'privacyGate',
      title: 'Privacy check before sharing the packet',
      items: [
        'No patient names, UHID/MRN numbers, or clinical records are entered anywhere',
        'No hospital waste manifests, barcode logs, or vehicle route logs are included',
        'All OCR extracts were checked against the scanned official copy',
      ],
    },
  ],
  glossary: [
    { term: 'CBWTF', meaning: 'Common Bio-Medical Waste Treatment Facility authorized to collect and treat biomedical waste from multiple healthcare institutions.' },
    { term: 'BMWM Authorization', meaning: 'Authorization granted under the Bio-Medical Waste Management Rules, 2016 specifying permitted waste categories and validity, distinct from general Water/Air Act industrial consent.' },
    { term: 'Yellow category', meaning: 'Human/animal anatomical waste, soiled waste, expired/discarded medicines, chemical waste, and clinical laboratory waste (Schedule I).' },
    { term: 'Red category', meaning: 'Contaminated recyclable waste such as tubing, bottles, IV sets, catheters, and gloves (Schedule I).' },
    { term: 'White (translucent) category', meaning: 'Waste sharps including metals such as needles, syringes with fixed needles, and scalpels (Schedule I).' },
    { term: 'Blue category', meaning: 'Contaminated glassware and metallic body implants (Schedule I).' },
    { term: 'Stay order', meaning: 'An appellate authority, tribunal, or court order temporarily pausing the effect of an inspection direction or closure order.' },
  ],
  recordTypes: [
    {
      id: 'facility',
      label: 'Treatment facility',
      plural: 'treatment facilities',
      description: 'One entry per distinct physical facility. Use a unique facility key so facilities with the same name are kept separate.',
      provenance: ['spcbPortal', 'spcbOffice', 'own'],
      summary: (r) => `${val(r, 'facilityKey') || 'Facility'}: ${val(r, 'facilityName') || r.id}${val(r, 'district') ? ` (${val(r, 'district')})` : ''}`,
      fields: [
        { id: 'facilityKey', label: 'Facility key you choose', kind: 'text', required: true, maxLength: 50, help: 'Unique key such as "CBWTF-North-01" to keep same-name facilities apart.' },
        { id: 'facilityName', label: 'Facility name as printed', kind: 'text', required: true, maxLength: 160 },
        { id: 'facilityType', label: 'Facility type', kind: 'select', required: true, options: Object.entries(FACILITY_TYPE).map(([id, label]) => ({ id, label })) },
        { id: 'spcbName', label: 'State Pollution Control Board / PCC', kind: 'text', maxLength: 120, states: ['unknown'] },
        { id: 'district', label: 'District or city as printed', kind: 'text', maxLength: 120, states: ['unknown', 'unreadable'] },
        { id: 'facilityCode', label: 'SPCB facility ID or site code', kind: 'ref', maxLength: 60, states: ['unknown', 'na', 'unreadable'] },
      ],
    },
    {
      id: 'authorization',
      label: 'SPCB authorization version',
      article: 'an',
      plural: 'SPCB authorization versions',
      description: 'One entry per authorization, renewal, or amendment. Keep earlier versions so category and validity history stays visible.',
      provenance: ['spcbPortal', 'spcbOffice', 'facilityFiling'],
      compare: true,
      compareNote: 'Compare two authorization versions to inspect validity dates and category changes.',
      dates: [
        { field: 'issuedOn', label: 'Authorization issued' },
        { field: 'validFrom', label: 'Authorization valid from' },
        { field: 'validTo', label: 'Authorization valid until' },
      ],
      summary: (r) => `${val(r, 'facilityKey') || '?'}: ${val(r, 'authNumber') || val(r, 'versionLabel') || 'authorization'} (${AUTH_STATUS[val(r, 'authStatus')] || 'status unknown'})`,
      fields: [
        { id: 'facilityKey', label: 'Facility key', kind: 'text', required: true, maxLength: 50 },
        { id: 'authStatus', label: 'Authorization status on paper', kind: 'select', required: true, options: Object.entries(AUTH_STATUS).map(([id, label]) => ({ id, label })) },
        { id: 'authNumber', label: 'Authorization number as printed', kind: 'ref', maxLength: 80, states: ['unknown', 'blank', 'unreadable', 'na'] },
        { id: 'versionLabel', label: 'Version label', kind: 'ref', maxLength: 60, help: 'For example "Auth 2024" or "Renewal 2026".', states: ['unknown', 'na'] },
        { id: 'issuedOn', label: 'Issued on', kind: 'date', states: dateStates },
        { id: 'validFrom', label: 'Valid from', kind: 'date', states: dateStates },
        { id: 'validTo', label: 'Valid until', kind: 'date', states: dateStates },
        { id: 'catYellow', label: 'Yellow waste permitted', kind: 'yesno', states: catStates },
        { id: 'catRed', label: 'Red waste permitted', kind: 'yesno', states: catStates },
        { id: 'catWhite', label: 'White (sharps) waste permitted', kind: 'yesno', states: catStates },
        { id: 'catBlue', label: 'Blue (glassware/implants) waste permitted', kind: 'yesno', states: catStates },
        { id: 'sourceWording', label: 'Exact source wording (categories, capacity, and conditions)', kind: 'longtext', states: ['unknown', 'unreadable'] },
        { id: 'sourcePages', label: 'Page or schedule reference', kind: 'ref', maxLength: 40, states: ['unknown', 'na'] },
        { id: 'extractionSource', label: 'How wording was extracted', kind: 'select', required: true, options: Object.entries(EXTRACTION_SOURCE).map(([id, label]) => ({ id, label })) },
        { id: 'ocrChecked', label: 'Checked against original scan by a second person', kind: 'yesno', states: ['na', 'unknown'] },
        freshField,
      ],
    },
    {
      id: 'order',
      label: 'Inspection, corrective, closure, or stay order',
      plural: 'inspection, corrective, closure, and stay orders',
      description: 'Link inspection directions, show-cause notices, corrective actions, closure orders, revocations, and appeal/stay orders.',
      provenance: ['spcbPortal', 'spcbOffice', 'tribunalPortal', 'facilityFiling'],
      compare: true,
      dates: [
        { field: 'issuedOn', label: 'Order issued' },
        { field: 'effectiveFrom', label: 'Order effective from' },
        { field: 'stayUntil', label: 'Stay valid until' },
        { field: 'deadlineOn', label: 'Compliance deadline' },
      ],
      summary: (r) => `${val(r, 'facilityKey') || '?'}: ${(ORDER_KIND[val(r, 'orderKind')] || 'Order')} ${val(r, 'orderRef') || ''}`.trim(),
      fields: [
        { id: 'facilityKey', label: 'Facility key', kind: 'text', required: true, maxLength: 50 },
        { id: 'orderKind', label: 'Order or direction type', kind: 'select', required: true, options: Object.entries(ORDER_KIND).map(([id, label]) => ({ id, label })) },
        { id: 'orderRef', label: 'Order, direction, or case number', kind: 'ref', maxLength: 80, states: ['unknown', 'unreadable'] },
        { id: 'linkedAuthNumber', label: 'Linked authorization number (if cited)', kind: 'ref', maxLength: 80, states: ['na', 'unknown'] },
        { id: 'targetOrderRef', label: 'Underlying order number (for stay, revocation, appeal, or corrective reply)', kind: 'ref', maxLength: 80, states: ['na', 'unknown'] },
        { id: 'authority', label: 'Issuing authority or submitter', kind: 'select', required: true, options: Object.entries(AUTHORITY).map(([id, label]) => ({ id, label })) },
        { id: 'issuedOn', label: 'Order dated on', kind: 'date', states: dateStates },
        { id: 'effectiveFrom', label: 'Effective from', kind: 'date', states: dateStates },
        { id: 'stayUntil', label: 'Stay valid until (for stay orders)', kind: 'date', states: ['na', 'unknown', 'unreadable'] },
        { id: 'deadlineOn', label: 'Corrective-action or reply deadline', kind: 'date', states: ['na', 'unknown', 'blank', 'unreadable'] },
        { id: 'sourceWording', label: 'Exact operative wording from the order', kind: 'longtext', states: ['unknown', 'unreadable'] },
        { id: 'extractionSource', label: 'How wording was extracted', kind: 'select', required: true, options: Object.entries(EXTRACTION_SOURCE).map(([id, label]) => ({ id, label })) },
        { id: 'ocrChecked', label: 'Checked against original scan by a second person', kind: 'yesno', states: ['na', 'unknown'] },
        freshField,
      ],
    },
    {
      id: 'correction',
      label: 'Record correction request',
      plural: 'record correction requests',
      description: 'Log wrong facility identity, merged same-name records, or outdated SPCB documents to request correction.',
      provenance: ['own', 'spcbOffice'],
      dates: [
        { field: 'sentOn', label: 'Correction request sent' },
        { field: 'replyOn', label: 'Correction reply received' },
      ],
      summary: (r) => `${val(r, 'facilityKey') || '?'}: ${CORRECTION_KIND[val(r, 'issueKind')] || 'Correction request'}`,
      fields: [
        { id: 'facilityKey', label: 'Facility key', kind: 'text', required: true, maxLength: 50 },
        { id: 'issueKind', label: 'Discrepancy in published record', kind: 'select', required: true, options: Object.entries(CORRECTION_KIND).map(([id, label]) => ({ id, label })) },
        { id: 'affectedDocRef', label: 'Authorization or order number concerned', kind: 'ref', maxLength: 80, states: ['unknown', 'na'] },
        { id: 'description', label: 'Neutral description of what the public record shows vs. the document in hand', kind: 'longtext', required: true },
        { id: 'sentTo', label: 'Authority to address', kind: 'select', required: true, options: Object.entries(CORRECTION_RECIPIENT).map(([id, label]) => ({ id, label })) },
        { id: 'sentOn', label: 'Sent on', kind: 'date', states: ['na', 'unknown'] },
        { id: 'acknowledgementRef', label: 'Acknowledgement or RTI diary number', kind: 'ref', maxLength: 60, states: ['na', 'unknown'] },
        { id: 'replyOn', label: 'Reply received on', kind: 'date', states: ['na', 'unknown'] },
        { id: 'privateNote', label: 'Private follow-up note', kind: 'longtext', private: true, help: 'Kept on this page only and excluded from the exported packet.' },
      ],
    },
  ],
  analyse: analyseBiomedicalWaste,
  example: {
    title: 'an invented CBWTF renewal with a category change, a stayed closure direction, and a same-name facility kept separate',
    today: '2026-12-19',
    records: [
      {
        type: 'facility',
        provenance: 'spcbPortal',
        values: {
          facilityKey: 'CBWTF-North-01',
          facilityName: 'Sunrise Bio-Waste Solutions',
          facilityType: 'cbwtf',
          spcbName: 'Example State Pollution Control Board',
          district: 'North Example District',
          facilityCode: 'SPCB-BMW-N-104',
        },
      },
      {
        type: 'facility',
        provenance: 'spcbPortal',
        values: {
          facilityKey: 'CBWTF-South-02',
          facilityName: 'Sunrise Bio-Waste Solutions',
          facilityType: 'cbwtf',
          spcbName: 'Example State Pollution Control Board',
          district: 'South Example District',
          facilityCode: 'SPCB-BMW-S-209',
        },
      },
      {
        type: 'authorization',
        provenance: 'spcbPortal',
        values: {
          facilityKey: 'CBWTF-North-01',
          authStatus: 'granted',
          authNumber: 'SPCB/BMW/2023/104',
          versionLabel: 'Auth 2023',
          issuedOn: '2023-03-20',
          validFrom: '2023-04-01',
          validTo: '2026-03-31',
          catYellow: 'yes',
          catRed: 'yes',
          catWhite: 'yes',
          catBlue: 'no',
          sourceWording: 'Authorized for Yellow, Red, and White biomedical waste categories up to 1,500 kg/day.',
          sourcePages: 'Page 1, Clause 2',
          extractionSource: 'exact',
          ocrChecked: 'yes',
          checkedOn: '2026-11-15',
        },
      },
      {
        type: 'authorization',
        provenance: 'spcbPortal',
        values: {
          facilityKey: 'CBWTF-North-01',
          authStatus: 'renewed',
          authNumber: 'SPCB/BMW/2026/104-R1',
          versionLabel: 'Renewal 2026',
          issuedOn: '2026-04-05',
          validFrom: '2026-04-01',
          validTo: '2029-03-31',
          catYellow: 'yes',
          catRed: 'yes',
          catWhite: 'yes',
          catBlue: 'yes',
          sourceWording: 'Renewal authorization for Yellow, Red, White, and Blue (glassware) categories up to 2,000 kg/day.',
          sourcePages: 'Page 1-2, Schedule I',
          extractionSource: 'ocr',
          ocrChecked: 'no',
          checkedOn: '2026-11-15',
        },
      },
      {
        type: 'order',
        provenance: 'spcbPortal',
        values: {
          facilityKey: 'CBWTF-North-01',
          orderKind: 'closure',
          orderRef: 'SPCB/DIR/2026/88',
          linkedAuthNumber: 'SPCB/BMW/2026/104-R1',
          targetOrderRef: { state: 'na' },
          authority: 'spcb',
          issuedOn: '2026-09-10',
          effectiveFrom: '2026-09-10',
          stayUntil: { state: 'na' },
          deadlineOn: '2026-10-10',
          sourceWording: 'Direction under section 5 of the Environment (Protection) Act, 1986 noting stack monitoring deficiencies during inspection on 2026-08-29.',
          extractionSource: 'exact',
          ocrChecked: 'yes',
          checkedOn: '2026-11-15',
        },
      },
      {
        type: 'order',
        provenance: 'tribunalPortal',
        values: {
          facilityKey: 'CBWTF-North-01',
          orderKind: 'stay',
          orderRef: 'NGT/APP/2026/42',
          linkedAuthNumber: 'SPCB/BMW/2026/104-R1',
          targetOrderRef: 'SPCB/DIR/2026/88',
          authority: 'ngt',
          issuedOn: '2026-09-25',
          effectiveFrom: '2026-09-25',
          stayUntil: '2027-01-15',
          deadlineOn: { state: 'na' },
          sourceWording: 'Interim stay on closure direction SPCB/DIR/2026/88 until next listing on 2027-01-15 subject to joint inspection.',
          extractionSource: 'exact',
          ocrChecked: 'yes',
          checkedOn: '2026-11-15',
        },
      },
      {
        type: 'correction',
        provenance: 'own',
        values: {
          facilityKey: 'CBWTF-South-02',
          issueKind: 'wrongIdentity',
          affectedDocRef: 'SPCB/BMW/2026/104-R1',
          description: 'Public list links North Example District authorization to South Example District facility name; requested separate district listing.',
          sentTo: 'spcb',
          sentOn: '2026-11-01',
          acknowledgementRef: 'SPCB-REQ-2026-310',
          replyOn: { state: 'na' },
        },
      },
    ],
  },
};
