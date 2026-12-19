import { useState } from 'react';
import { AlertTriangle, CheckCircle2, FileText, Flag, GitCompare } from 'lucide-react';

const RECORD_TYPE_LABELS = {
  gazette: 'Gazette Notice',
  budget: 'Budget Ledger',
  minutes: 'Meeting Minutes',
  dataset: 'Official Dataset',
  secondary_claim: 'Secondary / Viral Claim',
};

const PROVENANCE_META = {
  primary_verified: { label: 'Primary Verified', cls: 'forensics-lab__badge--verified', icon: CheckCircle2 },
  superseded: { label: 'Superseded Version', cls: 'forensics-lab__badge--stale', icon: AlertTriangle },
  draft_unverified: { label: 'Unadopted Draft', cls: 'forensics-lab__badge--stale', icon: AlertTriangle },
  stale: { label: 'Stale Record', cls: 'forensics-lab__badge--stale', icon: AlertTriangle },
  secondary_unverified: { label: 'Unverified Claim', cls: 'forensics-lab__badge--unverified', icon: AlertTriangle },
};

export default function EvidenceDesk({
  records,
  stageRecordIds,
  inspectedRecords = [],
  flaggedRecords = [],
  isPlainLanguage = false,
  onInspectRecord,
  onToggleFlag,
}) {
  const [showAll, setShowAll] = useState(false);
  const [expandedId, setExpandedId] = useState(stageRecordIds?.[0] || records?.[0]?.id || null);
  const [compareMode, setCompareMode] = useState(false);
  const [compareIds, setCompareIds] = useState(() => (stageRecordIds || []).slice(0, 2));

  const visibleRecords = showAll
    ? records
    : records.filter((r) => (stageRecordIds || []).includes(r.id));

  const handleOpen = (recId) => {
    const next = expandedId === recId ? null : recId;
    setExpandedId(next);
    if (next && onInspectRecord) onInspectRecord(next);
  };

  const toggleComparePick = (recId) => {
    if (onInspectRecord) onInspectRecord(recId);
    setCompareIds((prev) => {
      if (prev.includes(recId)) return prev.filter((id) => id !== recId);
      if (prev.length >= 2) return [prev[1], recId];
      return [...prev, recId];
    });
  };

  const comparedRecords = compareIds
    .map((id) => records.find((r) => r.id === id))
    .filter(Boolean);

  return (
    <section aria-labelledby="evidence-desk-heading" className="forensics-lab__card">
      <div className="forensics-lab__header-row">
        <div>
          <h3 id="evidence-desk-heading" style={{ fontSize: '1.1rem', margin: 0 }}>
            Evidence Desk ({visibleRecords.length} of {records.length} records)
          </h3>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Inspect provenance, dates, and conflicting versions. Flag unverified or superseded records.
          </p>
        </div>
        <div className="forensics-lab__controls-row" style={{ margin: 0 }}>
          <button
            type="button"
            className="btn btn-secondary forensics-lab__btn-sm"
            aria-pressed={showAll}
            onClick={() => setShowAll((s) => !s)}
          >
            <FileText size={15} aria-hidden="true" />
            {showAll ? 'Stage records only' : 'Show all case records'}
          </button>
          <button
            type="button"
            className="btn btn-secondary forensics-lab__btn-sm"
            aria-pressed={compareMode}
            onClick={() => setCompareMode((m) => !m)}
          >
            <GitCompare size={15} aria-hidden="true" />
            {compareMode ? 'Exit version compare' : 'Compare versions'}
          </button>
        </div>
      </div>

      {compareMode && (
        <div className="forensics-lab__banner" role="region" aria-label="Side-by-side record comparison">
          <strong>Version &amp; Source Comparison</strong>
          <p style={{ margin: '0.25rem 0 0', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Select up to 2 records below using "Add to compare" to check conflicting versions and effective dates side by side.
          </p>
          {comparedRecords.length > 0 && (
            <div className="forensics-lab__compare-grid">
              {comparedRecords.map((rec) => {
                const prov = PROVENANCE_META[rec.provenanceStatus] || PROVENANCE_META.secondary_unverified;
                return (
                  <article key={rec.id} className="forensics-lab__card" style={{ margin: 0 }}>
                    <span className={`forensics-lab__badge ${prov.cls}`}>{prov.label}</span>
                    <h4 style={{ margin: '0.45rem 0 0.25rem', fontSize: '0.98rem' }}>{rec.title}</h4>
                    <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      Code: {rec.documentCode} &middot; Version: {rec.version}
                    </p>
                    <p style={{ margin: '0.2rem 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      Issued: {rec.issuedDate} &middot; Effective: {rec.effectiveDate}
                    </p>
                    <p style={{ margin: '0.35rem 0 0', fontSize: '0.9rem' }}>
                      {isPlainLanguage ? rec.plainLanguageSummary : rec.summary}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      <ul style={{ listStyle: 'none', padding: 0, margin: '0.75rem 0 0' }}>
        {visibleRecords.map((rec) => {
          const isOpen = expandedId === rec.id;
          const isInspected = inspectedRecords.includes(rec.id);
          const isFlagged = flaggedRecords.includes(rec.id);
          const prov = PROVENANCE_META[rec.provenanceStatus] || PROVENANCE_META.secondary_unverified;
          const ProvIcon = prov.icon;

          return (
            <li key={rec.id} className="forensics-lab__card" style={{ margin: '0.6rem 0' }}>
              <div className="forensics-lab__header-row">
                <div style={{ minWidth: 0, flex: '1 1 220px' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.35rem' }}>
                    <span className="forensics-lab__badge">{RECORD_TYPE_LABELS[rec.recordType] || rec.recordType}</span>
                    <span className={`forensics-lab__badge ${prov.cls}`}>
                      <ProvIcon size={12} aria-hidden="true" />
                      {prov.label}
                    </span>
                    {isInspected && <span className="forensics-lab__badge">Inspected</span>}
                    {isFlagged && <span className="forensics-lab__badge forensics-lab__badge--unverified">Flagged by you</span>}
                  </div>
                  <h4 style={{ margin: 0, fontSize: '1rem' }}>{rec.title}</h4>
                  <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    {rec.documentCode} &middot; {rec.version} &middot; Effective {rec.effectiveDate}
                  </p>
                </div>

                <div className="forensics-lab__controls-row" style={{ margin: 0 }}>
                  <button
                    type="button"
                    className="btn btn-secondary forensics-lab__btn-sm"
                    aria-expanded={isOpen}
                    aria-controls={`rec-body-${rec.id}`}
                    onClick={() => handleOpen(rec.id)}
                  >
                    {isOpen ? 'Hide record' : 'Inspect record'}
                  </button>
                  {compareMode && (
                    <button
                      type="button"
                      className="btn btn-secondary forensics-lab__btn-sm"
                      aria-pressed={compareIds.includes(rec.id)}
                      onClick={() => toggleComparePick(rec.id)}
                    >
                      {compareIds.includes(rec.id) ? 'In compare' : 'Add to compare'}
                    </button>
                  )}
                </div>
              </div>

              {isOpen && (
                <div id={`rec-body-${rec.id}`} style={{ marginTop: '0.75rem', paddingTop: '0.65rem', borderTop: '1px solid var(--border-main)' }}>
                  <p style={{ margin: '0 0 0.4rem', fontSize: '0.9rem' }}>
                    <strong>Issuer:</strong> {rec.issuedBy} &middot; <strong>Jurisdiction:</strong> {rec.jurisdiction}
                  </p>
                  <p style={{ margin: '0 0 0.4rem', fontSize: '0.9rem' }}>
                    <strong>Issued:</strong> {rec.issuedDate} &middot; <strong>Effective:</strong> {rec.effectiveDate} &middot;{' '}
                    <strong>Registry ID:</strong> {rec.checksumOrRegistryId}
                  </p>
                  {rec.staleReason && (
                    <p className="forensics-lab__banner forensics-lab__banner--warn" style={{ margin: '0.5rem 0', padding: '0.55rem 0.75rem' }}>
                      <strong>Provenance warning:</strong> {rec.staleReason}
                    </p>
                  )}
                  <p style={{ margin: '0.45rem 0' }}>
                    {isPlainLanguage ? rec.plainLanguageSummary : rec.summary}
                  </p>
                  <blockquote className="forensics-lab__excerpt">
                    <strong>Record excerpt:</strong> {rec.excerpt}
                  </blockquote>
                  {Array.isArray(rec.dataRows) && rec.dataRows.length > 0 && (
                    <dl style={{ margin: '0.5rem 0', display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '0.3rem 0.85rem', fontSize: '0.88rem' }}>
                      {rec.dataRows.map((row) => (
                        <div key={row.label} style={{ display: 'contents' }}>
                          <dt style={{ fontWeight: 700 }}>{row.label}:</dt>
                          <dd style={{ margin: 0 }}>{row.value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary forensics-lab__btn-sm"
                    aria-pressed={isFlagged}
                    onClick={() => onToggleFlag && onToggleFlag(rec.id)}
                  >
                    <Flag size={14} aria-hidden="true" />
                    {isFlagged ? 'Remove unverified/stale flag' : 'Flag as unverified or stale'}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
