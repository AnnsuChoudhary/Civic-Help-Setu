export function parseServiceReviewDate(service = {}) {
  const raw = service.lastReviewedAt || service.lastUpdatedAt || service.lastUpdated || null;
  if (!raw) return { valid: false, date: null, label: 'Review date not provided' };
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return { valid: false, date: null, label: 'Review date not provided' };
  return {
    valid: true,
    date,
    label: `Last reviewed: ${date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`,
  };
}
