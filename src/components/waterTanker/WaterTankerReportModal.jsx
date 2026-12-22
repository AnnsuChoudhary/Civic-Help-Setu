import { useState } from 'react';
import AccessibleModal from '../common/AccessibleModal';
import {
  ShieldCheck,
  Send,
  CheckCircle,
  AlertTriangle,
  ExternalLink,
  Paperclip,
  Trash2,
} from 'lucide-react';
import {
  REPORT_TYPES,
  REPORT_TYPE_LABELS,
  EVIDENCE_POLICY,
} from '../../constants/waterTanker.js';
import { validateAndPrepareEvidenceFile } from '../../services/waterTankerService';
import { safeHttpUrl } from '../../utils/safeContent';
import { useToast } from '../../context/ToastContext';

export default function WaterTankerReportModal({
  isOpen,
  onClose,
  authority,
}) {
  const { toast } = useToast();
  const [reportType, setReportType] = useState('missed_delivery');
  const [selectedWard, setSelectedWard] = useState(authority?.wards?.[0] || '');
  const [incidentDate, setIncidentDate] = useState('');
  const [details, setDetails] = useState('');
  const [officialSourceUrl, setOfficialSourceUrl] = useState('');
  const [evidenceFile, setEvidenceFile] = useState(null);
  const [evidenceError, setEvidenceError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionReceipt, setSubmissionReceipt] = useState(null);

  if (!isOpen || !authority) return null;

  const officialGrievanceUrl = safeHttpUrl(authority?.escalationMatrix?.[0]?.grievancePortalUrl);

  const handleEvidenceChange = async (e) => {
    setEvidenceError('');
    const file = e.target.files?.[0];
    if (!file) return;

    const prepared = await validateAndPrepareEvidenceFile(file);
    if (!prepared.ok) {
      setEvidenceFile(null);
      setEvidenceError(prepared.error || 'Unsupported or unsafe file rejected.');
      return;
    }

    setEvidenceFile(prepared);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!details.trim() || details.trim().length < 10) {
      setSubmitError('Please provide at least 10 characters describing your observation.');
      return;
    }

    setIsSubmitting(true);

    const payload = {
      authorityId: authority.id,
      ward: selectedWard || authority.wards[0] || 'General Ward',
      reportType,
      incidentDate: incidentDate || undefined,
      details: details.trim(),
      officialSourceUrl: officialSourceUrl.trim() || undefined,
      evidenceMeta: evidenceFile
        ? {
            mimeType: evidenceFile.mimeType,
            sizeBytes: evidenceFile.sizeBytes,
            metadataStripped: true,
          }
        : undefined,
    };

    try {
      const res = await fetch('/api/water-tanker-reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      let data = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      if (!res.ok) {
        const message =
          data?.details?.[0] ||
          data?.error ||
          (res.status === 429
            ? 'Rate limit reached. Please wait before submitting another observation.'
            : `Server returned status ${res.status}. Your observation was not submitted.`);
        setSubmitError(message);
        toast?.error?.(message);
        return;
      }

      setSubmissionReceipt(data);
      toast?.success?.('Citizen observation recorded for moderator review.');
    } catch {
      setSubmitError(
        'Network error: could not reach the observation intake service. Your entry was NOT submitted. Please check your connection and try again, or use the official grievance portal link below.'
      );
      toast?.error?.('Network error while submitting observation.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmissionReceipt(null);
    setDetails('');
    setIncidentDate('');
    setOfficialSourceUrl('');
    setEvidenceFile(null);
    setEvidenceError('');
    setSubmitError('');
    setReportType('missed_delivery');
    onClose();
  };

  return (
    <AccessibleModal
      isOpen={isOpen}
      onClose={handleReset}
      title="Report Observation or Request Correction"
      subtitle={`${authority.name} • Reported Observation (Not a Verified Finding)`}
      maxWidth="620px"
      ariaLabel="Report water authority observation or correction modal"
    >
      {submissionReceipt ? (
        <div style={{ textAlign: 'center', padding: '1rem 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: '3.5rem', height: '3.5rem', borderRadius: '999px', backgroundColor: 'rgba(22, 163, 74, 0.1)', color: '#15803d', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CheckCircle size={32} aria-hidden="true" />
          </div>

          <div>
            <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '1.1rem', fontWeight: 600, color: 'var(--text, #0f172a)' }}>
              Observation Queued for Moderator Review
            </h4>
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary, #475569)', maxWidth: '460px', lineHeight: 1.5 }}>
              Your reported observation has been recorded for human review.{' '}
              <strong>This does NOT submit a complaint to any government authority</strong> and is not treated as a verified finding.
            </p>
          </div>

          {submissionReceipt.seal && (
            <div style={{ padding: '0.75rem 1.25rem', borderRadius: '0.5rem', backgroundColor: 'var(--surface-raised, #f8fafc)', border: '1px solid var(--border-color, #cbd5e1)' }}>
              <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--text-secondary, #475569)', fontWeight: 600 }}>
                OBSERVATION RECEIPT REFERENCE
              </span>
              <span style={{ fontSize: '1.05rem', fontFamily: 'monospace', fontWeight: 700, color: 'var(--primary, #1d4ed8)' }}>
                {submissionReceipt.seal}
              </span>
            </div>
          )}

          {officialGrievanceUrl && (
            <a
              href={officialGrievanceUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                fontSize: '0.84rem',
                color: 'var(--primary, #1d4ed8)',
                textDecoration: 'underline',
              }}
            >
              <span>File an Official Government Complaint (leaves Civic Help Setu)</span>
              <ExternalLink size={14} aria-hidden="true" />
            </a>
          )}

          <button
            type="button"
            onClick={handleReset}
            className="btn btn-primary"
            style={{ padding: '0.5rem 1.5rem', borderRadius: '0.5rem', fontSize: '0.875rem', marginTop: '0.25rem' }}
          >
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
          {/* Privacy & Boundary Note */}
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', padding: '0.7rem 0.85rem', borderRadius: '0.5rem', backgroundColor: 'rgba(37, 99, 235, 0.08)', fontSize: '0.78rem', color: 'var(--text, #0f172a)', lineHeight: 1.45 }}>
            <ShieldCheck size={16} style={{ color: 'var(--primary, #1d4ed8)', flexShrink: 0, marginTop: '0.1rem' }} aria-hidden="true" />
            <span>
              <strong>Zero-PII &amp; Neutrality Policy:</strong> Never include names, phone numbers, Aadhaar, PAN, passwords, payment details, or exact residential addresses. Reports are queued as <em>reported observations</em> — not verified findings or official government filings.
            </span>
          </div>

          {submitError && (
            <div
              role="alert"
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.5rem',
                padding: '0.7rem 0.85rem',
                borderRadius: '0.5rem',
                backgroundColor: 'rgba(220, 38, 38, 0.08)',
                border: '1px solid #dc2626',
                fontSize: '0.8rem',
                color: '#7f1d1d',
              }}
            >
              <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: '0.1rem' }} aria-hidden="true" />
              <span>{submitError}</span>
            </div>
          )}

          <div>
            <label htmlFor="report-type-select" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary, #475569)', marginBottom: '0.3rem' }}>
              Issue Classification *
            </label>
            <select
              id="report-type-select"
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '0.55rem 0.75rem',
                borderRadius: '0.375rem',
                border: '1px solid var(--border-color, #cbd5e1)',
                backgroundColor: 'var(--surface, #ffffff)',
                fontSize: '0.86rem',
              }}
            >
              {REPORT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {REPORT_TYPE_LABELS[type] || type.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '0.75rem' }}>
            <div>
              <label htmlFor="report-ward-select" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary, #475569)', marginBottom: '0.3rem' }}>
                Affected Ward / Locality *
              </label>
              <select
                id="report-ward-select"
                value={selectedWard}
                onChange={(e) => setSelectedWard(e.target.value)}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '0.55rem 0.75rem',
                  borderRadius: '0.375rem',
                  border: '1px solid var(--border-color, #cbd5e1)',
                  backgroundColor: 'var(--surface, #ffffff)',
                  fontSize: '0.86rem',
                }}
              >
                {authority.wards.map((w) => (
                  <option key={w} value={w}>{w}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="report-incident-date" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary, #475569)', marginBottom: '0.3rem' }}>
                Observed Date (Optional)
              </label>
              <input
                id="report-incident-date"
                type="date"
                value={incidentDate}
                onChange={(e) => setIncidentDate(e.target.value)}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '0.5rem 0.75rem',
                  borderRadius: '0.375rem',
                  border: '1px solid var(--border-color, #cbd5e1)',
                  backgroundColor: 'var(--surface, #ffffff)',
                  fontSize: '0.86rem',
                }}
              />
            </div>
          </div>

          <div>
            <label htmlFor="report-details" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary, #475569)', marginBottom: '0.3rem' }}>
              Neutral Description of Observation * (Min. 10 characters)
            </label>
            <textarea
              id="report-details"
              rows={4}
              required
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Describe what was observed (e.g. Scheduled morning tanker did not arrive in Ward 79; helpline returned busy tone between 09:00 and 11:00)..."
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '0.55rem 0.75rem',
                borderRadius: '0.375rem',
                border: '1px solid var(--border-color, #cbd5e1)',
                backgroundColor: 'var(--surface, #ffffff)',
                fontSize: '0.86rem',
              }}
            />
          </div>

          <div>
            <label htmlFor="report-source-url" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary, #475569)', marginBottom: '0.3rem' }}>
              Official Circular / Source Link (Optional, https://)
            </label>
            <input
              id="report-source-url"
              type="url"
              value={officialSourceUrl}
              onChange={(e) => setOfficialSourceUrl(e.target.value)}
              placeholder="https://bwssb.karnataka.gov.in/orders/tariff_2026.pdf"
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '0.55rem 0.75rem',
                borderRadius: '0.375rem',
                border: '1px solid var(--border-color, #cbd5e1)',
                backgroundColor: 'var(--surface, #ffffff)',
                fontSize: '0.86rem',
              }}
            />
          </div>

          {/* Optional Private Evidence Attachment */}
          <div
            style={{
              borderRadius: '0.5rem',
              border: '1px dashed var(--border-color, #94a3b8)',
              backgroundColor: 'var(--surface-raised, #f8fafc)',
              padding: '0.75rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.45rem',
            }}
          >
            <label
              htmlFor="report-evidence-file"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text, #0f172a)' }}
            >
              <Paperclip size={14} aria-hidden="true" />
              <span>Optional Private Evidence Photo (JPEG, PNG, WebP, max 5 MB)</span>
            </label>
            <p style={{ margin: 0, fontSize: '0.74rem', color: 'var(--text-secondary, #475569)', lineHeight: 1.4 }}>
              {EVIDENCE_POLICY.retentionNotice}
            </p>
            <input
              id="report-evidence-file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleEvidenceChange}
              style={{ fontSize: '0.8rem' }}
            />
            {evidenceError && (
              <span role="alert" style={{ fontSize: '0.76rem', color: '#dc2626' }}>
                {evidenceError}
              </span>
            )}
            {evidenceFile && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.76rem', color: '#047857', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span>
                  Validated &amp; metadata stripped: <strong>{evidenceFile.sanitizedName}</strong> ({Math.round(evidenceFile.sizeBytes / 1024)} KB, private)
                </span>
                <button
                  type="button"
                  onClick={() => setEvidenceFile(null)}
                  style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.74rem' }}
                >
                  <Trash2 size={12} aria-hidden="true" /> Remove
                </button>
              </div>
            )}
          </div>

          {officialGrievanceUrl && (
            <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--text-secondary, #475569)' }}>
              Need to file an official complaint directly with the government?{' '}
              <a href={officialGrievanceUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary, #1d4ed8)', textDecoration: 'underline' }}>
                Open official grievance portal (leaves Civic Help Setu)
              </a>
              .
            </p>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-color, #e2e8f0)', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleReset}
              disabled={isSubmitting}
              className="btn btn-secondary"
              style={{ padding: '0.45rem 1rem', borderRadius: '0.375rem', fontSize: '0.85rem' }}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn btn-primary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.45rem 1.25rem',
                borderRadius: '0.375rem',
                fontSize: '0.85rem',
                fontWeight: 500,
              }}
            >
              <Send size={15} aria-hidden="true" />
              <span>{isSubmitting ? 'Submitting...' : 'Submit Observation for Review'}</span>
            </button>
          </div>
        </form>
      )}
    </AccessibleModal>
  );
}
