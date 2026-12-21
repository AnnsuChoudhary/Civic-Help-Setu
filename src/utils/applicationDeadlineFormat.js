/**
 * Format a supplied application deadline consistently for display.
 *
 * Date-only values are interpreted as calendar dates in UTC so they do not
 * shift to the previous day in time zones west of UTC. Datetime values retain
 * their supplied instant and are formatted in the user's local time zone.
 * Missing and invalid values are returned as an empty string; no date is
 * inferred from neighbouring records.
 */
export function formatApplicationDeadline(value, options = {}) {
  if (value === null || value === undefined || value === '') return '';
  const raw = String(value).trim();
  if (!raw) return '';

  const dateOnlyMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  let date;
  let dateOnly = false;

  if (dateOnlyMatch) {
    const [, yearText, monthText, dayText] = dateOnlyMatch;
    const year = Number(yearText);
    const month = Number(monthText);
    const day = Number(dayText);
    date = new Date(Date.UTC(year, month - 1, day));
    dateOnly = true;
    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day
    ) return '';
  } else {
    date = new Date(raw);
  }

  if (Number.isNaN(date.getTime())) return '';

  const formatterOptions = {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...options,
  };
  if (dateOnly) formatterOptions.timeZone = 'UTC';

  try {
    return new Intl.DateTimeFormat('en-IN', formatterOptions).format(date);
  } catch {
    return '';
  }
}

/**
 * Explain date precision without fabricating a time or timezone.
 */
export function getDeadlinePrecision(value) {
  if (value === null || value === undefined || value === '') return 'not-provided';
  const raw = String(value).trim();
  if (!raw) return 'not-provided';
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return 'date-only';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return 'invalid';
  return /T\d{2}:\d{2}/.test(raw) ? 'date-and-time' : 'date-only';
}

/**
 * Produce an accessible label that distinguishes a date-only deadline from
 * a deadline whose source also supplied a time.
 */
export function getDeadlineAccessibleLabel(value) {
  const formatted = formatApplicationDeadline(value);
  if (!formatted) return 'Deadline date not provided';
  const precision = getDeadlinePrecision(value);
  if (precision === 'date-and-time') return `Deadline: ${formatted}, including supplied time`;
  return `Deadline: ${formatted}`;
}
