import { CalendarClock, ExternalLink } from 'lucide-react';
import { buildSupersessionTimeline } from '../../services/fareRevisionExplainerService';

export default function EffectiveDateTimelinePanel({ record }) {
  if (!record) return null;
  const timeline = buildSupersessionTimeline(record);

  return (
    <section className="fre-panel" aria-labelledby="fre-timeline-heading">
      <div className="fre-panel-header">
        <h3 id="fre-timeline-heading" className="fre-panel-title-inline">
          <CalendarClock size={18} aria-hidden="true" />
          <span>Effective Date &amp; Supersession History</span>
        </h3>
      </div>
      <p className="fre-panel-desc">
        Chronological record of original notifications, amendments, corrigenda, and supersessions. Always match your travel date against the active effective date.
      </p>

      {timeline.length === 0 ? (
        <p className="fre-empty-inline" role="status">
          No dated amendment or supersession history has been verified for this record yet.
        </p>
      ) : (
        <ol className="fre-timeline-list">
          {timeline.map((entry) => (
            <li key={entry.id} className="fre-timeline-item">
              <div className="fre-timeline-meta">
                <span className="fre-pill">{entry.changeType}</span>
                <span className={`fre-pill fre-pill-${entry.status}`}>{entry.status}</span>
                <span className="fre-notice-code">{entry.noticeNumber}</span>
              </div>
              <h4>{entry.noticeTitle}</h4>
              <p>{entry.summary}</p>
              <p className="fre-timeline-dates">
                Publication: <strong>{entry.publicationDate || 'Unavailable'}</strong> · Effective:{' '}
                <strong>{entry.effectiveDate || 'Unavailable'}</strong> · Verified:{' '}
                <strong>{entry.verificationDate || 'Unverified'}</strong>
                {entry.sourceUrl && (
                  <>
                    {' · '}
                    <a href={entry.sourceUrl} target="_blank" rel="noreferrer">
                      Source <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  </>
                )}
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
