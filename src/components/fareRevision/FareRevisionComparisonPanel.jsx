import { AlertTriangle, ExternalLink, ShieldAlert, ShieldCheck } from 'lucide-react';
import { FARE_RECORD_STATUSES } from '../../data/fareRevisionContract';
import { compareFareSlabs, evaluateConcessionRules } from '../../services/fareRevisionExplainerService';

const STATUS_LABELS = {
  [FARE_RECORD_STATUSES.VERIFIED]: 'VERIFIED OFFICIAL RECORD',
  [FARE_RECORD_STATUSES.AMENDED]: 'AMENDED OFFICIAL RECORD',
  [FARE_RECORD_STATUSES.SUPERSEDED]: 'SUPERSEDED NOTICE',
  [FARE_RECORD_STATUSES.SUSPENDED_OR_DEFERRED]: 'DEFERRED / SUSPENDED',
  [FARE_RECORD_STATUSES.STALE]: 'STALE (>180 DAYS) · RE-VERIFICATION NEEDED',
  [FARE_RECORD_STATUSES.CONFLICTING]: 'CONFLICTING NOTICES · HUMAN REVIEW REQUIRED',
  [FARE_RECORD_STATUSES.UNVERIFIED]: 'UNVERIFIED · OFFICIAL RULES UNAVAILABLE',
  [FARE_RECORD_STATUSES.MISSING]: 'MISSING RECORD',
};

export default function FareRevisionComparisonPanel({
  record,
  health,
  passengerGroup = 'all',
  isPlainLanguage = false,
  nowMs,
}) {
  if (!record || !health) return null;

  const slabs = compareFareSlabs(record, nowMs);
  const concessions = evaluateConcessionRules(record, passengerGroup, nowMs);
  const statusLabel = STATUS_LABELS[health.effectiveStatus] || String(health.effectiveStatus).toUpperCase();

  return (
    <section className="fre-panel" aria-labelledby="fre-comparison-heading">
      <div className="fre-panel-header">
        <div>
          <span
            className={`fre-status-badge fre-status-${health.effectiveStatus}`}
            role="status"
          >
            {health.canRelyOnAmounts ? <ShieldCheck size={14} aria-hidden="true" /> : <ShieldAlert size={14} aria-hidden="true" />}
            <span>{statusLabel}</span>
          </span>
          <h3 id="fre-comparison-heading" className="fre-record-title">
            {isPlainLanguage && record.plainTitle ? record.plainTitle : record.title}
          </h3>
          <p className="fre-meta-line">
            {record.authority?.name} · {record.geography?.city}, {record.geography?.state} ·{' '}
            <strong>{record.geography?.zoneOrCorridor}</strong>
          </p>
        </div>
      </div>

      {health.uncertaintyReasons.length > 0 && (
        <div className="fre-uncertainty-box" role="note" aria-label="Uncertainty and verification warnings">
          <p className="fre-uncertainty-title">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>Missing, Stale, or Conflicting Information Flagged</span>
          </p>
          <ul>
            {health.uncertaintyReasons.map((reason, idx) => (
              <li key={idx}>{reason}</li>
            ))}
          </ul>
        </div>
      )}

      {record.conflictDetails && (
        <div className="fre-conflict-box" role="alert">
          <strong>Competing Notices:</strong> {record.conflictDetails.summary} (
          {record.conflictDetails.competingNoticeNumbers.join(' vs ')})
        </div>
      )}

      <dl className="fre-provenance-grid">
        <div>
          <dt>Notice Number</dt>
          <dd>{record.noticeNumber || 'Unavailable'}</dd>
        </div>
        <div>
          <dt>Official Source URL</dt>
          <dd>
            {record.sourceUrl ? (
              <a href={record.sourceUrl} target="_blank" rel="noreferrer">
                Open Official Portal <ExternalLink size={13} aria-hidden="true" />
              </a>
            ) : (
              'Unavailable'
            )}
          </dd>
        </div>
        <div>
          <dt>Publication Date</dt>
          <dd>{record.dates?.publicationDate || 'Unavailable'}</dd>
        </div>
        <div>
          <dt>Effective Date</dt>
          <dd>{record.dates?.effectiveDate || 'Unavailable'}</dd>
        </div>
        <div>
          <dt>Last Verified</dt>
          <dd>{record.dates?.verificationDate || 'Not verified'}</dd>
        </div>
        <div>
          <dt>Route Scope &amp; Exclusions</dt>
          <dd>{record.geography?.routeScope || 'Unavailable'}</dd>
        </div>
      </dl>

      {record.geography?.exclusions?.length > 0 && (
        <p className="fre-exclusion-note">
          <strong>Explicit Exclusions:</strong> {record.geography.exclusions.join('; ')}
        </p>
      )}

      <h4 className="fre-sub-heading">Official Fare Revision Comparison by Route / Zone</h4>
      {slabs.length === 0 ? (
        <p className="fre-empty-inline">No fare slab table is attached to this notice.</p>
      ) : (
        <div className="fre-table-wrap">
          <table className="fre-table">
            <thead>
              <tr>
                <th scope="col">Zone / Stage</th>
                <th scope="col">Service Tier</th>
                <th scope="col">Previous Fare</th>
                <th scope="col">Revised Fare</th>
                <th scope="col">Difference</th>
                <th scope="col">Source Reliability</th>
              </tr>
            </thead>
            <tbody>
              {slabs.map((slab) => (
                <tr key={slab.slabId}>
                  <td>{slab.zoneOrStageLabel}</td>
                  <td>{slab.serviceTier}</td>
                  <td>{slab.previousFareInr !== null ? `₹${slab.previousFareInr}` : 'Unavailable'}</td>
                  <td>{slab.revisedFareInr !== null ? `₹${slab.revisedFareInr}` : 'Unavailable'}</td>
                  <td>
                    {slab.deltaInr !== null
                      ? `${slab.deltaInr >= 0 ? '+' : ''}₹${slab.deltaInr}${slab.deltaPercent !== null ? ` (${slab.deltaPercent}%)` : ''}`
                      : 'Not inferred'}
                  </td>
                  <td>{slab.reliabilityLabel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h4 className="fre-sub-heading">Passenger Concession &amp; Entitlement Rules</h4>
      {concessions.length === 0 ? (
        <p className="fre-empty-inline">
          No concession rules match the selected passenger group for this notice. Do not assume an unstated discount applies.
        </p>
      ) : (
        <div className="fre-concession-grid">
          {concessions.map((rule) => (
            <article key={rule.id} className="fre-concession-card">
              <div className="fre-concession-top">
                <h5>{rule.title}</h5>
                <span className={`fre-pill fre-pill-${rule.displayStatus}`}>
                  {rule.displayStatus}
                </span>
              </div>
              <dl className="fre-concession-dl">
                <div>
                  <dt>Discount / Benefit</dt>
                  <dd>{rule.discountSummary || 'Unavailable — not verified in dated notice'}</dd>
                </div>
                <div>
                  <dt>Eligibility &amp; Documents</dt>
                  <dd>{rule.eligibilityDocs || 'Unavailable — verify with operator'}</dd>
                </div>
                <div>
                  <dt>Route / Class Exclusions</dt>
                  <dd>{rule.routeOrClassExclusions || 'Not stated in notice'}</dd>
                </div>
                <div>
                  <dt>Renewal Cycle</dt>
                  <dd>{rule.renewalCycle || 'Unavailable'}</dd>
                </div>
              </dl>
              {rule.uncertaintyNote && (
                <p className="fre-rule-uncertainty" role="note">
                  <strong>Uncertainty note:</strong> {rule.uncertaintyNote}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
