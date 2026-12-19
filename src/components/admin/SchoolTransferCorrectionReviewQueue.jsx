import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, FileCheck2, XCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function SchoolTransferCorrectionReviewQueue() {
  const { getSessionToken } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const token = await getSessionToken?.();
      if (!token) throw new Error('Administrator sign-in is required.');
      const response = await fetch('/api/school-transfer-equivalence?view=moderation', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to load school transfer reports.');
      setItems(Array.isArray(result.items) ? result.items : []);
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

  const review = async (id, decision) => {
    try {
      const token = await getSessionToken?.();
      if (!token) throw new Error('Administrator sign-in is required.');
      const response = await fetch('/api/school-transfer-equivalence', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          id,
          decision,
          rationale:
            decision === 'approved'
              ? 'Official board/state circular verified; queued for rule update.'
              : 'Insufficient or unverified official source.',
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Review decision was not saved.');
      setItems((prev) => prev.filter((item) => item.id !== id));
      toast?.success?.(`School transfer report ${decision} and recorded in correction history.`);
    } catch (failure) {
      toast?.error?.(failure.message);
    }
  };

  return (
    <section className="card" style={{ padding: '1.5rem', marginTop: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
          <FileCheck2 size={18} aria-hidden="true" />
          <span>School Transfer &amp; Equivalence Human Verification Queue</span>
        </h3>
        <button type="button" className="btn btn-sm" onClick={loadQueue}>
          Refresh
        </button>
      </div>
      {loading && <p>Loading school transfer reports…</p>}
      {error && <p role="alert" style={{ color: '#ef4444' }}>{error}</p>}
      {!loading && !error && items.length === 0 && (
        <p style={{ color: 'var(--text-secondary)' }}>No pending school transfer or equivalence reports.</p>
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
            {item.state} · {item.schemeOrExamYear} ({item.reportType})
          </p>
          <p style={{ margin: '0 0 0.45rem' }}>{item.proposedChange}</p>
          <p style={{ margin: '0 0 0.75rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Source: {item.officialSourceUrl || 'Coverage gap / stale link report'}
            {item.sourceDate ? ` · Date: ${item.sourceDate}` : ''}
          </p>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="button" className="btn btn-sm" onClick={() => review(item.id, 'approved')}>
              <CheckCircle2 size={14} aria-hidden="true" /> Approve
            </button>
            <button type="button" className="btn btn-sm" onClick={() => review(item.id, 'rejected')}>
              <XCircle size={14} aria-hidden="true" /> Reject
            </button>
          </div>
        </article>
      ))}
    </section>
  );
}
