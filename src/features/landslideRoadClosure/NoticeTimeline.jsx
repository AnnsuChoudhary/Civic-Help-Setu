/**
 * @file NoticeTimeline.jsx
 * @description Accessible preserved notice history & restoration milestone
 * timeline component (#6488). Shows immutable versions with issuing authority,
 * IST timestamps, status markers, and verified source URLs.
 */

import { formatIstTimestamp, getSortedNoticeHistory } from './engine.js';
import { safeHttpUrl } from './privacy.js';

function milestoneLabel(status) {
  if (status === 'done') return 'Done';
  if (status === 'in_progress') return 'In Progress';
  if (status === 'overdue') return 'Overdue Review';
  return 'Pending';
}

export default function NoticeTimeline({ notice, newestFirst = true }) {
  if (!notice) {
    return (
      <p className="lrc-muted">Select a closure notice to inspect its preserved history.</p>
    );
  }

  const history = getSortedNoticeHistory(notice, { newestFirst });
  const milestones = Array.isArray(notice.restorationMilestones)
    ? notice.restorationMilestones
    : [];

  return (
    <div className="lrc-timeline-wrap">
      <div className="lrc-subsection">
        <h3 className="lrc-subheading">Preserved Notice Version History ({history.length})</h3>
        <p className="lrc-muted">
          Earlier updates are never deleted so citizens can trace who issued each restriction,
          when it changed, and which source URL was recorded.
        </p>

        <ol className="lrc-history-list" aria-label={`Version history for ${notice.noticeCode}`}>
          {history.map((entry, idx) => {
            const href = safeHttpUrl(entry.sourceUrl);
            const isLatest = newestFirst ? idx === 0 : idx === history.length - 1;
            return (
              <li
                key={`${entry.version}-${entry.recordedAt}`}
                className={`lrc-history-item${isLatest ? ' lrc-history-item--latest' : ''}`}
              >
                <div className="lrc-history-head">
                  <span className="lrc-version-tag">
                    {entry.version} {isLatest ? '(Latest recorded)' : '(Archived)'}
                  </span>
                  <span className={`lrc-badge lrc-badge--${entry.status}`}>
                    {entry.status.replaceAll('_', ' ')}
                  </span>
                  <time dateTime={entry.recordedAt} className="lrc-timestamp">
                    {formatIstTimestamp(entry.recordedAt)}
                  </time>
                </div>
                <p className="lrc-history-summary">{entry.changeSummary}</p>
                <p className="lrc-history-meta">
                  <strong>Authority:</strong> {entry.authority}
                  {href && (
                    <>
                      {' · '}
                      <a href={href} target="_blank" rel="noopener noreferrer">
                        Official source link
                      </a>
                    </>
                  )}
                </p>
              </li>
            );
          })}
        </ol>
      </div>

      {milestones.length > 0 && (
        <div className="lrc-subsection">
          <h3 className="lrc-subheading">Restoration Progress Milestones</h3>
          <ul className="lrc-milestone-list" aria-label="Restoration milestones">
            {milestones.map((m) => (
              <li key={m.stage} className={`lrc-milestone lrc-milestone--${m.status}`}>
                <div className="lrc-milestone-head">
                  <strong>{m.stage}</strong>
                  <span className="lrc-milestone-state">{milestoneLabel(m.status)}</span>
                </div>
                <p className="lrc-milestone-note">
                  {m.date ? `${m.date}: ` : ''}
                  {m.note}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
