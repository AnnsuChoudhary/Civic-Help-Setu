const validDate = (value) => {
  if (typeof value !== 'string' || !value.trim()) return null;
  const raw = value.trim();
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(raw);
  const date = dateOnly ? new Date(`${raw}T00:00:00Z`) : new Date(raw);
  if (Number.isNaN(date.getTime())) return null;
  if (dateOnly && date.toISOString().slice(0, 10) !== raw) return null;
  return date;
};

const displayDate = (date) => date
  ? new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(date)
  : 'Date not provided';

/**
 * Reads explicit application-window metadata only. It does not derive a date
 * from processing times, publication dates or free-form notes.
 */
export function getApplicationWindow(service, today = new Date()) {
  const raw = service?.applicationWindow && typeof service.applicationWindow === 'object'
    ? service.applicationWindow
    : {};
  const start = validDate(raw.startDate || service?.applicationStartDate);
  const end = validDate(raw.endDate || raw.deadline || service?.applicationDeadline || service?.deadline);
  const explicitStatus = typeof raw.status === 'string' ? raw.status.toLowerCase() : '';
  let status = 'unknown';

  if (['ongoing', 'open', 'closed', 'upcoming'].includes(explicitStatus)) {
    status = explicitStatus === 'open' ? 'ongoing' : explicitStatus;
  } else if (start && end) {
    const current = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
    if (current < start) status = 'upcoming';
    else if (current > end) status = 'closed';
    else status = 'ongoing';
  } else if (end) {
    const current = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
    status = current > end ? 'closed' : 'unknown';
  }

  return {
    startDate: start,
    endDate: end,
    status,
    startLabel: displayDate(start),
    endLabel: displayDate(end),
    hasReliableDate: Boolean(start || end),
  };
}
