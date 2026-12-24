import { daysBetween, isIsoDay } from './recordWorkspaceService.js';

// State notice index. Dates describe the cited listing, not a determination of fishing permission.
export const noticeIndex = [
  {
    id: 'kerala-2026', state: 'kerala', reference: 'G.O. (P) 13/2026/F&PD',
    issued: '2026-06-06', from: '2026-06-10', to: '2026-07-31',
    scope: 'Trawling in the sea along the Kerala coast',
    source: 'keralaOrders', verification: 'index',
    note: 'The government portal lists these dates. The linked order PDF was unavailable when checked; confirm the full scope and any amendments with the department.',
  },
  {
    id: 'kerala-2025', state: 'kerala', reference: 'B3/128/2025/F&PD',
    issued: '2025-06-10', from: '2025-06-10', to: '2025-07-31',
    scope: 'Trawl ban described in the Kerala portal index',
    source: 'keralaOrders', verification: 'index',
    note: 'Historical index entry. This is a separate season and does not establish the dates for another year.',
  },
];

export const publicContacts = [
  {
    id: 'kerala-control', label: 'Kerala Fisheries Department master control room',
    number: '0471 2960896', source: 'keralaSupport', checkedOn: '2026-07-30',
    validUntil: null,
    note: 'The department page lists this control room. Confirm current availability.',
  },
  {
    id: 'goa-control', label: 'Goa Directorate of Fisheries control room',
    number: '0832 2425263', source: 'goaContact', checkedOn: '2026-07-30',
    validUntil: null,
    note: 'The directorate contact page lists this control room. Confirm current availability.',
  },
  {
    id: 'maritime-sar', label: 'Indian Coast Guard maritime search and rescue',
    number: '1554', source: 'coastGuard', checkedOn: '2026-07-30',
    validUntil: null,
    note: 'The 2020 national maritime search and rescue manual lists this number. Availability today has not been independently confirmed.',
  },
];

export function noticeStatus(notice, today) {
  if (!isIsoDay(today) || !isIsoDay(notice.from) || !isIsoDay(notice.to) || notice.to < notice.from) return 'unknown';
  if (today < notice.from) return 'upcoming';
  if (today > notice.to) return 'historical';
  return 'in listed period';
}

// Replacement must be explicit, later, and for the same state and scope.
// Different dates without a replacement link remain visible for review.
export function resolveNoticeHistory(notices) {
  const replaced = new Set();
  const conflicts = new Set();
  for (const newer of notices) {
    const older = notices.find((n) => n.id === newer.supersedes);
    if (older && older.state === newer.state && older.scope === newer.scope && newer.issued > older.issued) replaced.add(older.id);
  }
  const remaining = notices.filter((n) => !replaced.has(n.id));
  for (let i = 0; i < remaining.length; i += 1) {
    for (const b of remaining.slice(i + 1)) {
      const a = remaining[i];
      if (a.state === b.state && a.scope === b.scope && a.issued.slice(0, 4) === b.issued.slice(0, 4)
        && (a.from !== b.from || a.to !== b.to)) {
        conflicts.add(a.id);
        conflicts.add(b.id);
      }
    }
  }
  return { replaced, conflicts };
}

export function contactStatus(contact, today, maxAge = 90) {
  if (!isIsoDay(today)) return 'unconfirmed';
  if (isIsoDay(contact.validUntil) && today > contact.validUntil) return 'expired';
  const age = daysBetween(contact.checkedOn, today);
  if (age === null || age < 0 || age > maxAge || !isIsoDay(contact.validUntil)) return 'unconfirmed';
  return 'within recorded validity';
}

// A review reminder is a product setting, not a legal validity period.
export function sourceNeedsReview(checkedOn, today, maxAge = 90) {
  const age = daysBetween(checkedOn, today);
  return age === null || age < 0 || age > maxAge;
}
