import { ExternalLink, History, ShieldCheck, AlertTriangle } from 'lucide-react';
import {
  computeEffectiveStatus,
  evaluateRecordFreshness,
  getStatusMeta,
  isSafeHttpUrl,
} from '../../services/abcCoverageMapService.js';
import { CONTENT_TYPES } from '../../data/abcCoverageMapData.js';

export default function AbcRecordCard({ record, referenceDate }) {
  const effectiveStatus = computeEffectiveStatus(record, referenceDate);
  const statusMeta = getStatusMeta(effectiveStatus);
  const freshness = evaluateRecordFreshness(record, referenceDate);
  const isOfficial = record.contentType === CONTENT_TYPES.OFFICIAL_SOURCE;
  const safeUrl = isSafeHttpUrl(record.sourceUrl) ? record.sourceUrl : null;

  return (
    <article className={`chs-abc-record-card chs-abc-status-border-${statusMeta.tone}`}>
      <div className="chs-abc-record-top">
        <div className="chs-abc-badges">
          <span className={`chs-abc-badge chs-abc-badge-${statusMeta.tone}`}>
            {statusMeta.label}
          </span>
          <span className={`chs-abc-badge ${isOfficial ? 'chs-abc-badge-official' : 'chs-abc-badge-guidance'}`}>
            {isOfficial ? (
              <>
                <ShieldCheck size={13} aria-hidden="true" /> Official source
              </>
            ) : (
              <>
                <AlertTriangle size={13} aria-hidden="true" /> General guidance
              </>
            )}
          </span>
          <span className="chs-abc-badge chs-abc-badge-neutral">
            {record.jurisdictionLevel.toUpperCase()} · {record.sourceVersion}
          </span>
        </div>
        <span className="chs-abc-freshness-tag">
          {freshness.state === 'fresh'
            ? `Checked ${freshness.ageDays}d ago`
            : freshness.state === 'expiring_soon'
              ? `Review due soon (${freshness.ageDays}d)`
              : freshness.state === 'stale'
                ? `Past ${freshness.thresholdDays}d review (${freshness.ageDays}d ago)`
                : 'Verification date unknown'}
        </span>
      </div>

      <h3>{record.title}</h3>
      <p className="chs-abc-record-summary">{record.summary}</p>

      <dl className="chs-abc-meta-grid">
        <div>
          <dt>Issuing authority</dt>
          <dd>{record.issuingAuthority}</dd>
        </div>
        <div>
          <dt>Jurisdiction</dt>
          <dd>{record.jurisdictionName}</dd>
        </div>
        <div>
          <dt>Published / Effective</dt>
          <dd>
            {record.publicationDate || 'Not stated'} / {record.effectiveDate || 'Not stated'}
          </dd>
        </div>
        <div>
          <dt>Last verified</dt>
          <dd>{record.lastVerifiedAt || 'Not stated'}</dd>
        </div>
      </dl>

      {record.contractorDisclosure ? (
        <div className="chs-abc-subpanel">
          <strong>Published contractor / AWO disclosure</strong>
          <p>
            Entity: {record.contractorDisclosure.entityName} · AWBI Status: {record.contractorDisclosure.awbiRecognitionStatus} · Tender: {record.contractorDisclosure.tenderRef} · Period: {record.contractorDisclosure.contractPeriod}
          </p>
        </div>
      ) : null}

      {record.coverageMetrics ? (
        <div className="chs-abc-subpanel">
          <strong>Aggregate coverage snapshot ({record.coverageMetrics.isIllustrative ? 'Illustrative / No live data' : 'Published'})</strong>
          <p>
            Period: {record.coverageMetrics.reportingPeriod} · Planned target: {record.coverageMetrics.plannedTarget} · Authority-reported completed: {record.coverageMetrics.authorityReportedCompleted} · ARV doses: {record.coverageMetrics.arvDosesReported}
          </p>
          <p className="chs-abc-muted">{record.coverageMetrics.completionBasis}</p>
        </div>
      ) : null}

      {record.complaintChannel ? (
        <div className="chs-abc-subpanel">
          <strong>Complaint / escalation channel ({record.complaintChannel.escalationTier})</strong>
          <p>
            {record.complaintChannel.channelName} — Applicable: {record.complaintChannel.applicableMatter}.{' '}
            <span className="chs-abc-muted">{record.complaintChannel.nonApplicableNote}</span>
          </p>
        </div>
      ) : null}

      <p className="chs-abc-next-step">
        <strong>Plain-language next step:</strong> {record.plainLanguageNextStep}
      </p>

      <div className="chs-abc-record-footer">
        {safeUrl ? (
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="chs-abc-source-link"
          >
            Inspect official portal <ExternalLink size={14} aria-hidden="true" />
          </a>
        ) : (
          <span className="chs-abc-muted">Source URL unavailable or invalid</span>
        )}
        {record.reviewerNotes ? (
          <span className="chs-abc-muted">Note: {record.reviewerNotes}</span>
        ) : null}
      </div>

      {Array.isArray(record.amendmentHistory) && record.amendmentHistory.length > 0 ? (
        <details className="chs-abc-history">
          <summary>
            <History size={14} aria-hidden="true" /> Source amendment history ({record.amendmentHistory.length})
          </summary>
          <ul>
            {record.amendmentHistory.map((item, idx) => (
              <li key={`${record.id}-hist-${idx}`}>
                <strong>{item.version}</strong> ({item.date}): {item.note}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </article>
  );
}
