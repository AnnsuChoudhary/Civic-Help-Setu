import { useState, useMemo, useEffect } from 'react';
import AccessibleModal from '../common/AccessibleModal';
import {
  Printer,
  Copy,
  ExternalLink,
  Phone,
  AlertTriangle,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import {
  generateEscalationLetterText,
  calculateSlaStatus,
  getSavedRequests,
} from '../../services/waterTankerService';
import { buildLetterPrintHtml } from '../../utils/printHtml';
import { safeHttpUrl, safeTelHref } from '../../utils/safeContent';

export default function WaterTankerEscalationModal({
  isOpen,
  onClose,
  authority,
}) {
  const [selectedTierIndex, setSelectedTierIndex] = useState(0);
  const [selectedRequestId, setSelectedRequestId] = useState('');
  const [reviewedBeforeSharing, setReviewedBeforeSharing] = useState(false);
  const [copyMessage, setCopyMessage] = useState('');

  const savedRequests = useMemo(() => {
    if (!authority?.id) return [];
    return getSavedRequests().filter((r) => r.authorityId === authority.id);
  }, [authority]);

  const activeRequest = useMemo(() => {
    if (!savedRequests.length) return null;
    if (selectedRequestId) {
      return savedRequests.find((r) => r.id === selectedRequestId) || savedRequests[0];
    }
    return savedRequests[0];
  }, [savedRequests, selectedRequestId]);

  const generatedLetter = useMemo(() => {
    return generateEscalationLetterText({
      requestLog: activeRequest || {
        bookingReference: 'CITIZEN-TOKEN-PENDING',
        requestDate: new Date().toISOString(),
        ward: authority?.wards?.[0] || 'Municipal Ward',
        address: '[Residential Address Masked]',
        capacityLitres: authority?.pricingStructure?.capacityLitres || 6000,
      },
      authority,
      tierIndex: selectedTierIndex,
    });
  }, [activeRequest, authority, selectedTierIndex]);

  const [editableLetter, setEditableLetter] = useState(generatedLetter);

  useEffect(() => {
    setEditableLetter(generatedLetter);
    setReviewedBeforeSharing(false);
    setCopyMessage('');
  }, [generatedLetter]);

  if (!isOpen || !authority) return null;

  const handlePrint = () => {
    if (!reviewedBeforeSharing) return;
    try {
      const html = buildLetterPrintHtml(
        `Water Tanker Non-Delivery Escalation - ${authority.shortCode}`,
        editableLetter
      );
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);
      const printWindow = window.open(blobUrl, '_blank');
      if (!printWindow) {
        alert('Please allow popups to open the printable representation letter.');
        URL.revokeObjectURL(blobUrl);
        return;
      }
      setTimeout(() => {
        try {
          printWindow.focus();
          printWindow.print();
        } catch {
          // ignore
        }
        URL.revokeObjectURL(blobUrl);
      }, 500);
    } catch {
      window.print();
    }
  };

  const handleCopy = async () => {
    if (!reviewedBeforeSharing) return;
    try {
      await navigator.clipboard.writeText(editableLetter);
      setCopyMessage('Reviewed summary copied. Submit it directly on the official portal.');
    } catch {
      setCopyMessage('Unable to copy automatically. Select the text above and copy manually.');
    }
  };

  const selectedTier = authority.escalationMatrix?.[selectedTierIndex] || authority.escalationMatrix?.[0];
  const slaStatus = calculateSlaStatus(activeRequest?.requestDate, selectedTier?.statutorySlaHours || 24);
  const safePortalUrl = safeHttpUrl(selectedTier?.grievancePortalUrl);
  const safePhoneHref = safeTelHref(selectedTier?.phone);

  return (
    <AccessibleModal
      isOpen={isOpen}
      onClose={onClose}
      title="Non-Delivery Escalation & Representation"
      subtitle={`${authority.name} • Draft Only (Not Submitted Automatically)`}
      maxWidth="740px"
      ariaLabel="Water tanker non-delivery escalation modal"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
        {/* Delay & Boundary Notice Banner */}
        <div
          style={{
            borderRadius: '0.75rem',
            border: '1px solid #d97706',
            backgroundColor: 'rgba(245, 158, 11, 0.08)',
            padding: '0.9rem 1rem',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.75rem',
          }}
        >
          <AlertTriangle size={20} style={{ color: '#d97706', flexShrink: 0, marginTop: '0.1rem' }} aria-hidden="true" />
          <div style={{ fontSize: '0.82rem', color: 'var(--text, #0f172a)', lineHeight: 1.45 }}>
            <strong>Statutory Escalation Protocol:</strong> Civic Help Setu does <strong>not</strong> submit complaints to any government department. Edit and review the draft below, then lodge it directly on the official portal (external site).
          </div>
        </div>

        {/* Request selector if saved requests exist */}
        {savedRequests.length > 0 && (
          <div>
            <label htmlFor="escalate-request-select" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary, #475569)', marginBottom: '0.35rem' }}>
              Select Request to Escalate
            </label>
            <select
              id="escalate-request-select"
              value={activeRequest?.id || ''}
              onChange={(e) => setSelectedRequestId(e.target.value)}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '0.5rem 0.75rem',
                borderRadius: '0.5rem',
                border: '1px solid var(--border-color, #cbd5e1)',
                backgroundColor: 'var(--surface, #ffffff)',
                fontSize: '0.875rem',
              }}
            >
              {savedRequests.map((r) => (
                <option key={r.id} value={r.id}>
                  Token: {r.bookingReference} • {r.ward} ({new Date(r.requestDate).toLocaleDateString('en-IN')})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Escalation Tiers */}
        <div>
          <span style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text, #0f172a)', marginBottom: '0.5rem' }}>
            Choose Escalation Tier
          </span>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))', gap: '0.5rem' }}>
            {authority.escalationMatrix.map((esc, idx) => (
              <button
                key={idx}
                type="button"
                aria-pressed={selectedTierIndex === idx}
                onClick={() => setSelectedTierIndex(idx)}
                style={{
                  textAlign: 'left',
                  padding: '0.7rem',
                  borderRadius: '0.5rem',
                  border: `2px solid ${selectedTierIndex === idx ? 'var(--primary, #2563eb)' : 'var(--border-color, #e2e8f0)'}`,
                  backgroundColor: selectedTierIndex === idx ? 'rgba(37, 99, 235, 0.05)' : 'var(--surface, #ffffff)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.2rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: selectedTierIndex === idx ? 'var(--primary, #1d4ed8)' : 'var(--text-secondary, #475569)' }}>
                    Tier {esc.tier}
                  </span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary, #475569)' }}>
                    SLA: {esc.statutorySlaHours}h
                  </span>
                </div>
                <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text, #0f172a)' }}>
                  {esc.role}
                </span>
                <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary, #475569)' }}>
                  {esc.authority}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Selected Tier Contact Links */}
        {selectedTier && (
          <div
            style={{
              padding: '0.75rem 1rem',
              borderRadius: '0.5rem',
              backgroundColor: 'var(--surface-raised, #f8fafc)',
              border: '1px solid var(--border-color, #e2e8f0)',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.75rem',
              fontSize: '0.82rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Clock size={16} style={{ color: 'var(--primary, #1d4ed8)' }} aria-hidden="true" />
              <span>
                <strong>SLA Threshold:</strong> {selectedTier.statutorySlaHours} Hours ({slaStatus.label})
              </span>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
              {selectedTier.phone && safePhoneHref && (
                <a
                  href={safePhoneHref}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    color: 'var(--primary, #1d4ed8)',
                    fontWeight: 500,
                    textDecoration: 'underline',
                  }}
                >
                  <Phone size={14} aria-hidden="true" />
                  <span>{selectedTier.phone}</span>
                </a>
              )}
              {safePortalUrl && (
                <a
                  href={safePortalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    color: 'var(--primary, #1d4ed8)',
                    fontWeight: 500,
                    textDecoration: 'underline',
                  }}
                >
                  <span>Lodge on Official Portal (leaves Civic Help Setu)</span>
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        )}

        {/* Editable Summary Preview */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.35rem' }}>
            <label htmlFor="escalation-editable-summary" style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text, #0f172a)' }}>
              Editable Representation Summary (Address Masked &amp; Source Preserved)
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', color: '#15803d' }}>
              <ShieldCheck size={14} aria-hidden="true" />
              <span>Zero-PII Compliant</span>
            </div>
          </div>
          <textarea
            id="escalation-editable-summary"
            rows={10}
            value={editableLetter}
            onChange={(e) => {
              setEditableLetter(e.target.value);
              setReviewedBeforeSharing(false);
            }}
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '0.85rem',
              borderRadius: '0.5rem',
              backgroundColor: 'var(--surface-raised, #f8fafc)',
              border: '1px solid var(--border-color, #cbd5e1)',
              fontSize: '0.76rem',
              fontFamily: 'monospace',
              color: 'var(--text, #0f172a)',
              lineHeight: 1.45,
            }}
          />
        </div>

        {/* Mandatory Review Checkbox */}
        <label
          htmlFor="confirm-review-before-share"
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.5rem',
            fontSize: '0.8rem',
            color: 'var(--text, #0f172a)',
            cursor: 'pointer',
            padding: '0.6rem 0.75rem',
            borderRadius: '0.5rem',
            border: '1px solid var(--border-color, #cbd5e1)',
            backgroundColor: 'var(--surface, #ffffff)',
          }}
        >
          <input
            id="confirm-review-before-share"
            type="checkbox"
            checked={reviewedBeforeSharing}
            onChange={(e) => setReviewedBeforeSharing(e.target.checked)}
            style={{ marginTop: '0.15rem' }}
          />
          <span>
            I have reviewed this draft for accuracy, removed any unnecessary personal data, and understand that I must submit it myself on the official government portal. (Only official English circulars should be treated as authoritative.)
          </span>
        </label>

        {copyMessage && (
          <p role="status" aria-live="polite" style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-secondary, #475569)' }}>
            {copyMessage}
          </p>
        )}

        {/* Modal Actions */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-color, #e2e8f0)' }}>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-secondary"
            style={{ padding: '0.5rem 1rem', borderRadius: '0.5rem', fontSize: '0.85rem' }}
          >
            Close
          </button>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleCopy}
              disabled={!reviewedBeforeSharing}
              className="btn btn-secondary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.5rem 1rem',
                borderRadius: '0.5rem',
                fontSize: '0.85rem',
                fontWeight: 500,
                cursor: reviewedBeforeSharing ? 'pointer' : 'not-allowed',
              }}
            >
              <Copy size={15} aria-hidden="true" />
              <span>Copy Reviewed Draft</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              disabled={!reviewedBeforeSharing}
              className="btn btn-primary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.5rem 1.15rem',
                borderRadius: '0.5rem',
                fontSize: '0.85rem',
                fontWeight: 500,
                cursor: reviewedBeforeSharing ? 'pointer' : 'not-allowed',
              }}
            >
              <Printer size={15} aria-hidden="true" />
              <span>Print Follow-up Letter</span>
            </button>
          </div>
        </div>
      </div>
    </AccessibleModal>
  );
}
