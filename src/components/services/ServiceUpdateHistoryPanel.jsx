import { useMemo } from 'react';
import './ServiceUpdateHistoryPanel.css';
import { History, ExternalLink } from 'lucide-react';
import { safeHttpUrl } from '../../utils/safeContent';

const formatDate = (value) => {
  if (typeof value !== 'string' || !value.trim()) return 'Date not recorded';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date not recorded';
  return new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
};

const normalizeHistory = (service) => {
  const entries = Array.isArray(service?.updateHistory) ? service.updateHistory : [];
  return entries
    .filter((entry) => entry && typeof entry === 'object')
    .map((entry, index) => {
      const actorType = entry.actorType === 'government' ? 'government' : 'maintainer';
      const fields = Array.isArray(entry.changedFields)
        ? entry.changedFields.filter((field) => typeof field === 'string' && field.trim())
        : [];
      const url = safeHttpUrl(entry.sourceUrl);
      return {
        id: String(entry.id || `${entry.date || 'entry'}-${index}`),
        date: entry.date || entry.updatedAt || null,
        summary: typeof entry.summary === 'string' ? entry.summary.trim() : '',
        actorType,
        actorLabel: typeof entry.actorLabel === 'string' ? entry.actorLabel.trim() : '',
        changedFields: fields,
        sourceUrl: url,
        sourceName: typeof entry.sourceName === 'string' ? entry.sourceName.trim() : '',
      };
    })
    .filter((entry) => entry.summary || entry.changedFields.length || entry.sourceUrl)
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
};

export default function ServiceUpdateHistoryPanel({ service }) {
  const history = useMemo(() => normalizeHistory(service), [service]);
  if (!history.length) return null;

  return (
    <section className="service-update-history" aria-labelledby="service-update-history-title">
      <header>
        <History size={18} aria-hidden="true" />
        <div>
          <h3 id="service-update-history-title">Service record update history</h3>
          <p>Changes recorded in Civic Help Setu. Maintainer edits are not government announcements.</p>
        </div>
      </header>
      <ol>
        {history.map((entry) => (
          <li key={entry.id}>
            <div className="service-update-history__meta">
              <time dateTime={typeof entry.date === 'string' ? entry.date : undefined}>{formatDate(entry.date)}</time>
              <span className={`service-update-history__actor service-update-history__actor--${entry.actorType}`}>
                {entry.actorType === 'government' ? 'Government source update' : 'Maintainer record update'}
              </span>
            </div>
            {entry.summary ? <p>{entry.summary}</p> : null}
            {entry.changedFields.length ? (
              <div className="service-update-history__fields">
                <strong>Fields changed:</strong> {entry.changedFields.join(', ')}
              </div>
            ) : null}
            {entry.actorLabel ? <small>Recorded by {entry.actorLabel}</small> : null}
            {entry.sourceUrl ? (
              <a href={entry.sourceUrl} target="_blank" rel="noopener noreferrer">
                {entry.sourceName || 'Current official source'} <ExternalLink size={12} aria-hidden="true" />
              </a>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}

export { normalizeHistory as normalizeServiceUpdateHistory };
