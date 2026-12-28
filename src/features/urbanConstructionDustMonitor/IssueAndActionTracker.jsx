/**
 * @file IssueAndActionTracker.jsx
 * @description Displays recurring corridor issues and published corrective actions
 * while strictly keeping unverified citizen reports separate from official findings.
 */

import { useMemo } from 'react';
import { EmptyState } from '../../components/common/AsyncStatePanel.jsx';
import { groupRecurringIssues } from './engine.js';

const ACTION_STATUS_LABEL = {
  published_open: 'Published — open / pending',
  partially_addressed: 'Published — partially addressed',
  published_closed: 'Published — marked closed',
  overdue_reported: 'Published — past due date (re-verify)',
  status_unavailable: 'Status unavailable (verify online)',
};

export default function IssueAndActionTracker({ records, asOfDate, copy, statusBadgeClass }) {
  const groups = useMemo(
    () => groupRecurringIssues(records, asOfDate),
    [records, asOfDate],
  );

  if (groups.length === 0) {
    return (
      <EmptyState
        title={copy.emptyTitle}
        message={copy.emptyMessage}
      />
    );
  }

  return (
    <section aria-labelledby="ucdm-tracker-heading" className="ucdm-stack">
      <div className="ucdm-banner ucdm-banner--info" role="note">
        <strong>{copy.separationBannerTitle}:</strong> {copy.separationBannerBody}
      </div>

      <h2 id="ucdm-tracker-heading">Recurring corridor issues &amp; published corrective actions</h2>

      <div className="ucdm-stack">
        {groups.map((group) => (
          <article key={group.corridorKey} className="ucdm-card">
            <div className="ucdm-card-head">
              <span className="ucdm-chip">{group.stateId} · {group.wardLabel}</span>
              <span className="ucdm-chip ucdm-chip--sample">Sample data (illustrative_demo)</span>
              {group.hasConflictingOfficialRecords && (
                <span className="ucdm-badge ucdm-badge--danger">⚠ Conflicting official records</span>
              )}
              {group.hasUnavailableSource && (
                <span className="ucdm-badge ucdm-badge--danger">✕ Linked source unavailable</span>
              )}
              {group.isRecurringCitizenPattern && (
                <span className="ucdm-badge ucdm-badge--citizen">
                  ○ Recurring citizen reports (unverified)
                </span>
              )}
            </div>

            <h3>{group.corridorLabel}</h3>
            <p className="ucdm-muted">{group.districtLabel}</p>

            <div className="ucdm-split-counts" aria-label="Official vs citizen record counts">
              <div className="ucdm-count-box">
                <span className="ucdm-count-value">{group.officialInspectionCount}</span>
                <span className="ucdm-count-label">Official inspection logs</span>
              </div>
              <div className="ucdm-count-box">
                <span className="ucdm-count-value">{group.siteNoticeCount}</span>
                <span className="ucdm-count-label">Site notices</span>
              </div>
              <div className="ucdm-count-box">
                <span className="ucdm-count-value">{group.correctiveActionCount}</span>
                <span className="ucdm-count-label">Corrective actions</span>
              </div>
              <div className="ucdm-count-box ucdm-count-box--citizen">
                <span className="ucdm-count-value">{group.unverifiedCitizenReportCount}</span>
                <span className="ucdm-count-label">Unverified citizen reports (not findings)</span>
              </div>
            </div>

            <p className="ucdm-muted">{group.patternNote}</p>

            {group.correctiveActions.length > 0 && (
              <div className="ucdm-subpanel">
                <h4>Published corrective actions</h4>
                <ul className="ucdm-list">
                  {group.correctiveActions.map((action) => (
                    <li key={action.id} className="ucdm-action-item">
                      <div>
                        <strong>{action.title}</strong>{' '}
                        <span className={statusBadgeClass(action.freshnessStatus)}>
                          {ACTION_STATUS_LABEL[action.status] || action.status}
                        </span>
                      </div>
                      <div className="ucdm-meta-row">
                        <span>
                          Published due date: {action.publishedActionDueDate || 'not specified'}
                        </span>
                        {action.sourceUrl ? (
                          <a href={action.sourceUrl} target="_blank" rel="noopener noreferrer">
                            Verify official portal
                          </a>
                        ) : (
                          <span className="ucdm-muted">Link unavailable</span>
                        )}
                      </div>
                      {action.warning && <p className="ucdm-warning-text">{action.warning}</p>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
