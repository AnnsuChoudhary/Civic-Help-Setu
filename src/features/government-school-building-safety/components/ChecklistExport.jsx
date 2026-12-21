/**
 * @file ChecklistExport.jsx
 * @description Generates and exports a printable/a downloadable checklist
 * for a completed government school building safety audit. Preserves source
 * context, inspection dimensions, official references, and provides a summary
 * that requires user review before sharing. Never exposes personal data.
 */

import { FileText, Download, Printer } from 'lucide-react';

export default function ChecklistExport({
  auditRecord,
  onCopySummary,
  onDownloadChecklist,
  onShare,
}) {
  const { generateAuditSummary, extractDimensionValues, calculateOverallReadiness } =
    require('../schemas/governmentSchoolBuildingSafetySchema.js');

  const dimensions = auditRecord?.inspectionDimensions || {};
  const overallReadiness = calculateOverallReadiness(dimensions);
  const dimensionValues = extractDimensionValues(auditRecord);

  const { summary, requiresUserReview } = generateAuditSummary(auditRecord) || {};

  const handleCopySummary = () => {
    if (requiresUserReview) {
      onCopySummary(summary);
    }
  };

  const handleDownload = () => {
    const checklistData = {
      issueCategory: auditRecord?.issueCategory || 'Government School Building Safety',
      auditDate: auditRecord?.auditDate || new Date().toISOString().split('T')[0],
      inspectionReadiness: `${overallReadiness}/100`,
      officialReferences: [
        auditRecord?.sourceProvenance?.officialTitle,
        auditRecord?.sourceProvenance?.issuingAuthority,
        auditRecord?.sourceProvenance?.jurisdiction,
        auditRecord?.sourceProvenance?.url,
      ].filter(Boolean).join(' | ') || 'No official references',
      status: auditRecord?.status,
      generatedAt: new Date().toISOString(),
      dimensions: dimensionValues,
      readinessBreakdown: Object.entries(dimensions)
        .filter(([dim, val]) => val !== null && val !== undefined)
        .map(([dim, val]) => ({
          category: dim,
          value: val,
          label: (DIMENSION_META[dim]?.plainLabel || dim),
        })),
    };
    onDownloadChecklist(checklistData);
  };

  const handleShare = () => {
    onShare?.(summary);
  };

  return (
    <div style={{ maxWidth: '600px', padding: '1.5rem' }}>
      <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1rem' }}>
        Audit Checklist
      </h2>

      {/* Summary section */}
      {summary && (
        <div style={{
          background: 'var(--bg-card, #ffffff)',
          border: '1px solid var(--border-light, #e2e8f0)',
          borderRadius: '0.5rem',
          padding: '1rem',
          marginBottom: '1rem',
        }}>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
            Generated Summary (requires your review before sharing):
          </p>
          <pre style={{
            fontSize: '0.75rem', background: '#f1f5f9', padding: '0.75rem',
            borderRadius: '0.375rem', overflowX: 'auto', color: 'var(--text-primary)',
          }}>{summary}</pre>
          <div style={{ marginTop: '0.5rem' }}>
            <button
              type="button"
              onClick={handleCopySummary}
              style={{
                padding: '0.35rem 0.6rem', fontSize: '0.75rem',
                background: 'var(--primary, #2563eb)', color: '#ffffff',
                border: 'none', borderRadius: '0.375rem',
                marginRight: '0.5rem',
              }}
            >
              Copy Summary
            </button>
            <button
              type="button"
              onClick={handleDownload}
              style={{
                padding: '0.35rem 0.6rem', fontSize: '0.75rem',
                background: 'var(--success, '#10b981')', color: '#ffffff',
                border: 'none', borderRadius: '0.375rem',
              }}
            >
              Download Checklist
            </button>
            <button
              type="button"
              onClick={handleShare}
              style={{
                padding: '0.35rem 0.6rem', fontSize: '0.75rem',
                background: 'var(--warning, #f59e0b)', color: '#ffffff',
                border: 'none', borderRadius: '0.375rem',
              }}
            >
              Share
            </button>
          </div>
        </div>
      )}

      {/* Dimensions table */}
      {Object.keys(dimensions).length > 0 && (
        <div style={{
          background: 'var(--bg-card, #ffffff)',
          border: '1px solid var(--border-light, #e2e8f0)',
          borderRadius: '0.5rem',
          padding: '1rem',
          marginBottom: '1rem',
        }}>
          <h3 style={{ fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.5rem' }}>
            Inspection Dimensions
          </h3>
          <div style={{ fontSize: '0.75rem' }}>
            {INSPECTION_DIMENSIONS.map((dim) => {
              const value = dimensions[dim] || 0;
              const meta = DIMENSION_META[dim];
              return (
                <div key={dim} style={{ marginBottom: '0.25rem' }}>
                  <strong>{meta?.plainLabel || dim}:</strong> {value}/100
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Official references */}
      {auditRecord?.sourceProvenance && (
        <div style={{
          background: 'var(--bg-card, #ffffff)',
          border: '1px solid var(--border-light, #e2e8f0)',
          borderRadius: '0.5rem',
          padding: '1rem',
          marginBottom: '1rem',
        }}>
          <h3 style={{ fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.5rem' }}>
            Official References
          </h3>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            <p>{auditRecord.sourceProvenance.officialTitle || '—'}</p>
            <p>{auditRecord.sourceProvenance.issuingAuthority || '—'}</p>
            <p>{auditRecord.sourceProvenance.jurisdiction || '—'}</p>
            {auditRecord.sourceProvenance.url && (
              <a
                href={auditRecord.sourceProvenance.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: 'var(--primary, #2563eb)', textDecoration: 'underline', fontSize: '0.75rem' }}
              >
                {auditRecord.sourceProvenance.url}
              </a>
            )}
          </div>
        </div>
      )}

      {/* Action buttons */}
      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
        <button
          type="button"
          onClick={() => onCopySummary && onCopySummary(summary)}
          style={{
            padding: '0.5rem 1rem', fontSize: '0.875rem',
            fontWeight: 500, border: '1px solid var(--border-light, #e2e8f0)',
            borderRadius: '0.375rem', background: 'white', color: 'var(--text-primary)',
          }}
        >
          Copy
        </button>
        <button
          type="button"
          onClick={() => onDownloadChecklist && onDownloadChecklist({})}
          style={{
            padding: '0.5rem 1rem', fontSize: '0.875rem',
            fontWeight: 600, background: 'var(--primary, #2563eb)', color: '#ffffff',
            border: 'none', borderRadius: '0.375rem',
          }}
        >
          Download
        </button>
      </div>
    </div>
  );
}