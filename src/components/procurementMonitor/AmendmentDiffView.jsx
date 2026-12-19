import { AlertTriangle, ExternalLink, GitCompare, History } from 'lucide-react';
import { safeHttpUrl } from '../../utils/safeContent.js';
import { buildAmendmentDiffTimeline } from '../../services/procurementMonitorService.js';

export default function AmendmentDiffView({ notice }) {
  if (!notice) return null;

  const timeline = buildAmendmentDiffTimeline(notice);

  return (
    <section aria-labelledby="pm-amendment-heading" className="pm-section">
      <div className="pm-section__header">
        <h2 id="pm-amendment-heading" className="pm-h2">
          Amendment Diff &amp; Supersession History
        </h2>
        <p className="pm-muted">
          Factual comparison of original notice terms, corrigenda/addenda, and superseded portal listings. Every change retains its dated official link.
        </p>
      </div>

      {timeline.hasConflictingAmendments && (
        <div className="pm-alert pm-alert--warning" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <span>
            This notice contains a conflicting amendment between versions. Escalate or confirm with the issuing authority before relying on modified terms.
          </span>
        </div>
      )}

      <div className="pm-two-col">
        <div className="pm-card">
          <h3 className="pm-h3">
            <GitCompare size={16} aria-hidden="true" /> Versioned Clause &amp; Date Diffs
          </h3>
          {timeline.versions.length === 0 ? (
            <p className="pm-muted">No amendment history recorded for this notice yet.</p>
          ) : (
            <ol className="pm-timeline">
              {timeline.versions.map((version) => {
                const url = safeHttpUrl(version.sourceUrl);
                return (
                  <li key={version.versionNumber} className="pm-timeline__item">
                    <div className="pm-timeline__meta">
                      <strong>v{version.versionNumber} — {version.corrigendumRef}</strong>
                      <span>Published: {version.publicationDate} | Verified: {version.verificationDate}</span>
                      {url && (
                        <a href={url} target="_blank" rel="noopener noreferrer" className="pm-link">
                          Source Document <ExternalLink size={12} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                    <ul className="pm-diff-list">
                      {(version.changes || []).map((chg, idx) => (
                        <li
                          key={`${version.versionNumber}-${idx}`}
                          className={`pm-diff-item ${chg.isConflicting ? 'pm-diff-item--conflict' : ''}`}
                        >
                          <span className="pm-pill">{chg.changeType}</span>
                          <div>
                            <div><strong>{chg.field}:</strong> {chg.summary}</div>
                            {chg.before !== null && chg.before !== undefined && (
                              <div className="pm-diff-before">Before: {String(chg.before)}</div>
                            )}
                            {chg.after !== null && chg.after !== undefined && (
                              <div className="pm-diff-after">After: {String(chg.after)}</div>
                            )}
                            {chg.isConflicting && chg.conflictNote && (
                              <div className="pm-diff-conflict">{chg.conflictNote}</div>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        <div className="pm-card">
          <h3 className="pm-h3">
            <History size={16} aria-hidden="true" /> Supersession Trail
          </h3>
          {timeline.supersessionHistory.length === 0 ? (
            <p className="pm-muted">No prior or superseding notices linked.</p>
          ) : (
            <ul className="pm-list">
              {timeline.supersessionHistory.map((entry) => {
                const url = safeHttpUrl(entry.sourceUrl);
                return (
                  <li key={entry.noticeId} className="pm-supersession-item">
                    <div><strong>{entry.label || entry.noticeId}</strong></div>
                    <div className="pm-muted">Effective / Published: {entry.date}</div>
                    {url && (
                      <a href={url} target="_blank" rel="noopener noreferrer" className="pm-link">
                        View Notice <ExternalLink size={12} aria-hidden="true" />
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
