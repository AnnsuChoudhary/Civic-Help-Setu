import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileCheck2, HelpCircle, XCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function FareRevisionReviewQueue() {
  const { getSessionToken } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [extractedClauses, setExtractedClauses] = useState([]);
  const [reviewerNotes, setReviewerNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const token = await getSessionToken?.();
      if (!token) throw new Error('Administrator sign-in is required.');
      const response = await fetch('/api/fare-revision-explainer?view=moderation', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to load fare revision review queue.');
      setItems(Array.isArray(result.items) ? result.items : []);
      setExtractedClauses(Array.isArray(result.extractedClauses) ? result.extractedClauses : []);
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

  const reviewItem = async (id, decision, targetType = 'correction') => {
    try {
      const token = await getSessionToken?.();
      if (!token) throw new Error('Administrator sign-in is required.');
      const response = await fetch('/api/fare-revision-explainer', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          id,
          decision,
          targetType,
          reviewerNote: reviewerNotes[id] || '',
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Review decision could not be saved.');
      if (targetType === 'extracted_clause') {
        setExtractedClauses((prev) => prev.filter((clause) => clause.id !== id));
      } else {
        setItems((prev) => prev.filter((item) => item.id !== id));
      }
      toast?.success?.(`Fare review recorded as "${decision}". Official tables update only after verified dataset release.`);
    } catch (failure) {
      toast?.error?.(failure.message);
    }
  };

  return (
    <section className="card" aria-labelledby="fare-revision-review-heading" style={{ padding: '1.5rem', marginTop: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', gap: '0.75rem', flexWrap: 'wrap' }}>
        <h3 id="fare-revision-review-heading" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
          <FileCheck2 size={18} aria-hidden="true" />
          <span>Public Transport Fare Revision &amp; Clause Review Queue</span>
        </h3>
        <button type="button" className="btn btn-sm" onClick={loadQueue}>
          Refresh
        </button>
      </div>
      <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
        Human review for passenger mismatch reports, source corrections, circular conflicts, and provisional extracted clauses. Decisions append to the audit log and do not auto-publish unverified claims.
      </p>

      {loading && <p role="status">Loading fare revision review queue…</p>}
      {error && <p role="alert" style={{ color: '#ef4444' }}>{error}</p>}

      {!loading && !error && items.length === 0 && extractedClauses.length === 0 && (
        <p style={{ color: 'var(--text-secondary)' }}>No pending fare revision observations or extracted clauses.</p>
      )}

      {items.map((item) => (
        <article
          key={item.id}
          style={{
            border: '1px solid var(--border-main)',
            borderRadius: 'var(--radius-sm)',
            padding: '1rem',
            marginBottom: '0.75rem',
          }}
        >
          <p style={{ margin: '0 0 0.35rem', fontWeight: 700 }}>
            {item.state} {item.city ? `· ${item.city}` : ''} · {item.routeOrZoneLabel} ({item.observationKind})
          </p>
          <p style={{ margin: '0 0 0.45rem' }}>{item.observedDetail}</p>
          <p style={{ margin: '0 0 0.55rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Source: {item.officialSourceUrl || 'Passenger observation (no official circular attached)'}
            {item.sourceDate ? ` · Publication date: ${item.sourceDate}` : ''}
          </p>
          <label style={{ display: 'block', fontSize: '0.82rem', marginBottom: '0.5rem' }}>
            Reviewer note (no PII)
            <input
              type="text"
              value={reviewerNotes[item.id] || ''}
              onChange={(e) => setReviewerNotes((prev) => ({ ...prev, [item.id]: e.target.value }))}
              placeholder="Document verification finding or reason..."
              style={{ display: 'block', width: '100%', marginTop: '0.25rem', padding: '0.4rem' }}
            />
          </label>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-sm" onClick={() => reviewItem(item.id, 'approved', item.targetType || 'correction')}>
              <CheckCircle2 size={14} aria-hidden="true" /> Approve
            </button>
            <button type="button" className="btn btn-sm" onClick={() => reviewItem(item.id, 'needs_verification', item.targetType || 'correction')}>
              <HelpCircle size={14} aria-hidden="true" /> Needs Verification
            </button>
            <button type="button" className="btn btn-sm" onClick={() => reviewItem(item.id, 'rejected', item.targetType || 'correction')}>
              <XCircle size={14} aria-hidden="true" /> Reject
            </button>
          </div>
        </article>
      ))}

      {extractedClauses.length > 0 && (
        <div style={{ marginTop: '1.25rem' }}>
          <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.6rem' }}>
            <AlertTriangle size={16} aria-hidden="true" /> Provisional Extracted Clauses Awaiting Review ({extractedClauses.length})
          </h4>
          {extractedClauses.map((clause) => (
            <article
              key={clause.id}
              style={{
                border: '1px solid var(--border-main)',
                borderRadius: 'var(--radius-sm)',
                padding: '1rem',
                marginBottom: '0.75rem',
              }}
            >
              <p style={{ margin: '0 0 0.3rem', fontWeight: 700 }}>
                {clause.authorityName} ({clause.state}) · {clause.clauseRef}
              </p>
              <p style={{ margin: '0 0 0.35rem', fontSize: '0.9rem' }}>
                <strong>Official text:</strong> {clause.originalText}
              </p>
              <p style={{ margin: '0 0 0.45rem', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                <strong>Plain summary:</strong> {clause.plainSummary} (Extraction confidence: {Math.round((clause.extractionConfidence || 0) * 100)}%)
              </p>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-sm" onClick={() => reviewItem(clause.id, 'approved', 'extracted_clause')}>
                  <CheckCircle2 size={14} aria-hidden="true" /> Confirm Clause
                </button>
                <button type="button" className="btn btn-sm" onClick={() => reviewItem(clause.id, 'needs_verification', 'extracted_clause')}>
                  <HelpCircle size={14} aria-hidden="true" /> Flag Uncertainty
                </button>
                <button type="button" className="btn btn-sm" onClick={() => reviewItem(clause.id, 'disputed', 'extracted_clause')}>
                  <XCircle size={14} aria-hidden="true" /> Mark Disputed
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
