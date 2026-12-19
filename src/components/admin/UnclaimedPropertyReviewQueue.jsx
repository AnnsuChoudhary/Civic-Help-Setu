import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, FileCheck2, History, ShieldAlert, XCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { safeHttpUrl } from '../../utils/safeContent';

const SUBMISSION_TYPE_LABELS = {
  correction: 'Official Notice / Portal Correction',
  source_conflict: 'Conflicting Deadlines / Authorities',
  extracted_clause: 'Extracted Clause Review',
  suspicious_notice: 'Suspicious / Scam Notice Report',
};

export default function UnclaimedPropertyReviewQueue() {
  const { getSessionToken } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [auditHistory, setAuditHistory] = useState([]);
  const [reviewNotes, setReviewNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const token = await getSessionToken?.();
      if (!token) throw new Error('Administrator sign-in is required.');
      const response = await fetch('/api/unclaimed-property-guide?view=moderation', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'Unable to load unclaimed property human review queue.');
      }
      setItems(Array.isArray(result.items) ? result.items : []);
      setAuditHistory(Array.isArray(result.auditHistory) ? result.auditHistory : []);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setLoading(false);
    }
  }, [getSessionToken]);

  useEffect(() => {
    const timer = window.setTimeout(() => loadQueue(), 0);
    return () => window.clearTimeout(timer);
  }, [loadQueue]);

  const submitDecision = async (id, decision) => {
    const note = String(reviewNotes[id] || '').trim();
    if (note.length < 5) {
      toast?.error?.('Enter a human review rationale (at least 5 characters) before recording a decision.');
      return;
    }

    try {
      const token = await getSessionToken?.();
      if (!token) throw new Error('Administrator sign-in is required.');
      const response = await fetch('/api/unclaimed-property-guide', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id, decision, reviewNote: note }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Human review decision could not be saved.');
      setItems((prev) => prev.filter((item) => item.id !== id));
      toast?.success?.(`Human review recorded (${decision}). Update verified fixture records separately after confirming official source.`);
      loadQueue();
    } catch (failure) {
      toast?.error?.(failure.message);
    }
  };

  return (
    <section className="card" style={{ padding: '1.5rem', marginTop: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
          <FileCheck2 size={18} aria-hidden="true" />
          <span>Unclaimed Property &amp; Public Notice Human Review Queue</span>
        </h3>
        <button type="button" className="btn btn-sm" onClick={loadQueue}>
          Refresh
        </button>
      </div>

      {loading && <p>Loading unclaimed property human review queue…</p>}
      {error && (
        <p role="alert" style={{ color: '#ef4444' }}>
          {error}
        </p>
      )}
      {!loading && !error && items.length === 0 && (
        <p style={{ color: 'var(--text-secondary)' }}>
          No pending corrections, conflicts, extracted clauses, or sensitive submissions.
        </p>
      )}

      {items.map((item) => {
        const safeUrl = safeHttpUrl(item.officialSourceUrl || '');
        return (
          <article
            key={item.id}
            style={{
              border: '1px solid var(--border-main)',
              borderRadius: 'var(--radius-sm)',
              padding: '1rem',
              marginBottom: '0.9rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.4rem' }}>
              <strong>
                {SUBMISSION_TYPE_LABELS[item.submissionType] || item.submissionType} · {item.state}
                {item.district ? ` / ${item.district}` : ''}
              </strong>
              {item.requiresSensitiveReview && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    padding: '0.2rem 0.55rem',
                    borderRadius: '999px',
                    background: 'rgba(245, 158, 11, 0.16)',
                    color: '#d97706',
                  }}
                >
                  <ShieldAlert size={13} aria-hidden="true" /> Sensitive / High-Risk Review
                </span>
              )}
            </div>

            <p style={{ margin: '0 0 0.45rem' }}>{item.summary}</p>
            {item.extractedClauseText && (
              <blockquote
                style={{
                  margin: '0.4rem 0 0.55rem',
                  padding: '0.5rem 0.75rem',
                  borderLeft: '3px solid var(--accent-main)',
                  background: 'var(--bg-main)',
                  fontSize: '0.88rem',
                }}
              >
                <strong>Extracted clause:</strong> {item.extractedClauseText}
              </blockquote>
            )}
            <p style={{ margin: '0 0 0.65rem', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Source:{' '}
              {safeUrl ? (
                <a href={safeUrl} target="_blank" rel="noopener noreferrer">
                  {safeUrl}
                </a>
              ) : (
                'No verified official URL provided'
              )}
              {item.sourceDate ? ` · Date: ${item.sourceDate}` : ''}
            </p>

            <div style={{ marginBottom: '0.65rem' }}>
              <label
                htmlFor={`up-review-note-${item.id}`}
                style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.25rem' }}
              >
                Human review rationale (required for audit log)
              </label>
              <input
                id={`up-review-note-${item.id}`}
                type="text"
                className="input-field"
                value={reviewNotes[item.id] || ''}
                onChange={(e) =>
                  setReviewNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                }
                placeholder="e.g., Confirmed Gazette notice effective date; verified conflict remains open."
                style={{ width: '100%', padding: '0.45rem 0.65rem' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => submitDecision(item.id, 'approved')}
              >
                <CheckCircle2 size={14} aria-hidden="true" /> Approve
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => submitDecision(item.id, 'needs_verification')}
              >
                Mark Needs Re-verification
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => submitDecision(item.id, 'rejected')}
              >
                <XCircle size={14} aria-hidden="true" /> Reject
              </button>
            </div>
          </article>
        );
      })}

      {auditHistory.length > 0 && (
        <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--border-main)' }}>
          <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', margin: '0 0 0.5rem' }}>
            <History size={16} aria-hidden="true" />
            <span>Recent Human Review Audit History</span>
          </h4>
          <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            {auditHistory.map((entry) => (
              <li key={entry.id} style={{ marginBottom: '0.25rem' }}>
                <code>{entry.timestamp}</code> — <strong>{entry.action}</strong>{' '}
                {entry.decision ? `(${entry.decision})` : ''} {entry.reviewNote ? `— ${entry.reviewNote}` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
