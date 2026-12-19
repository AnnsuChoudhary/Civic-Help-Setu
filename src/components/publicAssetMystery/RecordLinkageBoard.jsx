import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileWarning, GitCompare, ShieldAlert } from 'lucide-react';
import {
  computeLinkageDiagnostics,
  evaluateRecordPairLink,
  RECORD_TYPE_LABELS,
} from '../../services/publicAssetMysteryService.js';

function statusBadge(status) {
  if (status === 'verified') {
    return { cls: 'pam-badge--ok', label: 'Verified', Icon: CheckCircle2 };
  }
  if (status === 'stale') {
    return { cls: 'pam-badge--warn', label: 'Stale Record', Icon: AlertTriangle };
  }
  return { cls: 'pam-badge--danger', label: 'UNVERIFIED CONTENT', Icon: ShieldAlert };
}

function fieldStatusMeta(status) {
  if (status === 'aligned') return { cls: 'pam-badge--ok', label: 'Aligned' };
  if (status === 'alias_variant') return { cls: 'pam-badge--info', label: 'Alias / Sub-division' };
  if (status === 'conflict') return { cls: 'pam-badge--danger', label: 'Conflict' };
  return { cls: 'pam-badge--warn', label: 'Missing Provenance' };
}

export default function RecordLinkageBoard({
  scenario,
  comparedRecordIds = [],
  onCompareChange = null,
  isPlainLanguage = false,
}) {
  const [filter, setFilter] = useState('all');

  const records = useMemo(() => scenario?.records || [], [scenario]);
  const linkageFields = scenario?.linkageFields || [];
  const diagnostics = useMemo(() => computeLinkageDiagnostics(scenario), [scenario]);

  const recordAId = comparedRecordIds[0] || records[0]?.id || '';
  const recordBId = comparedRecordIds[1] || records[1]?.id || '';
  const recordA = records.find((r) => r.id === recordAId) || records[0] || null;
  const recordB = records.find((r) => r.id === recordBId) || records[1] || null;

  const pairEval = useMemo(() => evaluateRecordPairLink(recordA, recordB), [recordA, recordB]);

  const filteredRecords = useMemo(() => {
    if (filter === 'all') return records;
    if (filter === 'land_building') {
      return records.filter((r) => r.recordType === 'land_deed' || r.recordType === 'building_card');
    }
    if (filter === 'handover_maintenance') {
      return records.filter(
        (r) => r.recordType === 'handover_note' || r.recordType === 'maintenance_register'
      );
    }
    return records.filter((r) => r.verificationStatus !== 'verified');
  }, [filter, records]);

  if (!scenario) return null;

  const uncertaintyLabel =
    diagnostics.uncertaintyLevel === 'high'
      ? 'High Uncertainty'
      : diagnostics.uncertaintyLevel === 'medium'
        ? 'Moderate Uncertainty'
        : 'Low Uncertainty';

  return (
    <section className="pam-card pam-board" aria-labelledby="pam-board-heading">
      <div className="pam-board-head">
        <div>
          <h2 id="pam-board-heading" className="pam-section-title">
            {isPlainLanguage
              ? 'Synthetic Asset Dossier & Linkage Check'
              : 'Synthetic Record-Linkage & Provenance Inspector'}
          </h2>
          <p className="pam-muted">
            {isPlainLanguage
              ? 'Compare the four office records below to spot where plot numbers, building tags, or signatures disagree.'
              : 'Inspect land deeds, building cards, handover notes, and maintenance registers side by side before deciding custody or referral.'}
          </p>
        </div>

        <div className="pam-diag-grid" aria-label="Linkage diagnostics summary">
          <div className="pam-diag-stat">
            <span className="pam-diag-label">Match Confidence</span>
            <strong className="pam-diag-value">{diagnostics.matchConfidencePct}%</strong>
          </div>
          <div className="pam-diag-stat">
            <span className="pam-diag-label">Verified Sources</span>
            <strong className="pam-diag-value">
              {diagnostics.verifiedCount}/{diagnostics.recordCount}
            </strong>
          </div>
          <div className="pam-diag-stat">
            <span className="pam-diag-label">Conflicts / Gaps</span>
            <strong className="pam-diag-value">
              {diagnostics.conflictCount + diagnostics.missingProvenanceCount}
            </strong>
          </div>
          <div className="pam-diag-stat">
            <span className="pam-diag-label">Uncertainty</span>
            <strong className={`pam-diag-value is-${diagnostics.uncertaintyLevel}`}>
              {uncertaintyLabel}
            </strong>
          </div>
        </div>
      </div>

      <div className="pam-filter-row" role="group" aria-label="Filter asset records">
        {[
          { id: 'all', label: `All Records (${records.length})` },
          { id: 'land_building', label: 'Land & Building' },
          { id: 'handover_maintenance', label: 'Handover & Maintenance' },
          { id: 'flagged', label: 'Stale / Unverified Only' },
        ].map((btn) => (
          <button
            key={btn.id}
            type="button"
            className={`pam-chip ${filter === btn.id ? 'is-active' : ''}`}
            aria-pressed={filter === btn.id}
            onClick={() => setFilter(btn.id)}
          >
            {btn.label}
          </button>
        ))}
      </div>

      <div className="pam-record-grid">
        {filteredRecords.map((rec) => {
          const typeMeta = RECORD_TYPE_LABELS[rec.recordType] || {
            label: rec.recordType,
            plainLabel: rec.recordType,
          };
          const badge = statusBadge(rec.verificationStatus);
          const BadgeIcon = badge.Icon;
          const isCompared = rec.id === recordA?.id || rec.id === recordB?.id;

          return (
            <article
              key={rec.id}
              className={`pam-record-card is-${rec.verificationStatus} ${isCompared ? 'is-compared' : ''}`}
            >
              <div className="pam-record-top">
                <span className="pam-type-tag">
                  {isPlainLanguage ? typeMeta.plainLabel : typeMeta.label}
                </span>
                <span className={`pam-badge ${badge.cls}`}>
                  <BadgeIcon size={13} aria-hidden="true" />
                  <span>{badge.label}</span>
                </span>
              </div>

              <h3 className="pam-record-title">
                {isPlainLanguage ? rec.plainLanguageTitle || rec.title : rec.title}
              </h3>

              <dl className="pam-dl">
                <div>
                  <dt>Authority</dt>
                  <dd>{rec.authority}</dd>
                </div>
                <div>
                  <dt>Version & Date</dt>
                  <dd>
                    {rec.sourceVersion} ({rec.effectiveDate})
                  </dd>
                </div>
                <div>
                  <dt>Parcel / Plot ID</dt>
                  <dd>{rec.parcelId}</dd>
                </div>
                <div>
                  <dt>Building / Structure</dt>
                  <dd>{rec.buildingId}</dd>
                </div>
                <div>
                  <dt>Zone & Area</dt>
                  <dd>
                    {rec.addressOrZone} · {rec.areaSqM} sq m
                  </dd>
                </div>
                <div>
                  <dt>Stated Custodian</dt>
                  <dd>{rec.custodian}</dd>
                </div>
                <div>
                  <dt>Handover / Order Ref</dt>
                  <dd>{rec.handoverRef}</dd>
                </div>
              </dl>

              <p className="pam-record-note">
                <strong>Provenance Note:</strong>{' '}
                {isPlainLanguage ? rec.plainLanguageProvenanceNote || rec.provenanceNote : rec.provenanceNote}
              </p>
            </article>
          );
        })}
      </div>

      {records.length >= 2 && (
        <div className="pam-comparator" aria-labelledby="pam-compare-heading">
          <div className="pam-comparator-head">
            <h3 id="pam-compare-heading" className="pam-subsection-title">
              <GitCompare size={16} aria-hidden="true" />
              <span>Pairwise Record Comparator</span>
            </h3>
            <div className="pam-compare-selects">
              <div className="pam-select-group">
                <label htmlFor="pam-compare-a">Record A</label>
                <select
                  id="pam-compare-a"
                  value={recordA?.id || ''}
                  onChange={(e) => onCompareChange?.([e.target.value, recordB?.id])}
                >
                  {records.map((r) => (
                    <option key={r.id} value={r.id}>
                      {isPlainLanguage ? r.plainLanguageTitle || r.title : r.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="pam-select-group">
                <label htmlFor="pam-compare-b">Record B</label>
                <select
                  id="pam-compare-b"
                  value={recordB?.id || ''}
                  onChange={(e) => onCompareChange?.([recordA?.id, e.target.value])}
                >
                  {records.map((r) => (
                    <option key={r.id} value={r.id}>
                      {isPlainLanguage ? r.plainLanguageTitle || r.title : r.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="pam-compare-result" role="status">
            <div className="pam-compare-pills">
              <span className="pam-pill-sm">Parcel match: {pairEval.parcelMatch}</span>
              <span className="pam-pill-sm">Building match: {pairEval.buildingMatch}</span>
              <span className="pam-pill-sm">Custody match: {pairEval.custodianMatch}</span>
              {pairEval.areaDeltaSqM !== null && (
                <span className="pam-pill-sm">Area delta: {pairEval.areaDeltaSqM} sq m</span>
              )}
            </div>
            <p className="pam-compare-summary">{pairEval.summary}</p>
          </div>
        </div>
      )}

      <div className="pam-matrix-wrap" aria-labelledby="pam-matrix-heading">
        <h3 id="pam-matrix-heading" className="pam-subsection-title">
          <FileWarning size={16} aria-hidden="true" />
          <span>Cross-Record Reconciliation Matrix</span>
        </h3>
        <div className="pam-table-scroll">
          <table className="pam-table">
            <thead>
              <tr>
                <th scope="col">Field</th>
                <th scope="col">Linkage Status</th>
                <th scope="col">Uncertainty Impact</th>
                <th scope="col">Observed Discrepancy</th>
              </tr>
            </thead>
            <tbody>
              {linkageFields.map((field) => {
                const meta = fieldStatusMeta(field.status);
                return (
                  <tr key={field.key}>
                    <th scope="row">
                      {isPlainLanguage ? field.plainLanguageLabel || field.label : field.label}
                    </th>
                    <td>
                      <span className={`pam-badge ${meta.cls}`}>{meta.label}</span>
                    </td>
                    <td className="pam-cap">{field.uncertaintyImpact}</td>
                    <td>
                      {isPlainLanguage ? field.plainLanguageSummary || field.summary : field.summary}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
