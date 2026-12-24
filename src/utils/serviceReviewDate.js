export function parseServiceReviewDate(service = {}) {
  const raw = service.lastReviewedAt || service.lastUpdatedAt || service.lastUpdated || null;
  if (!raw) return { valid: false, date: null, label: 'Review date not provided' };
  const dateOnly = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(String(raw));
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return { valid: false, date: null, label: 'Review date not provided' };
  if (dateOnly) {
    const [, year, month, day] = dateOnly.map(Number);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
      return { valid: false, date: null, label: 'Review date not provided' };
    }
  }
  return {
    valid: true,
    date,
    label: `Last reviewed: ${date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`,
  };
}
