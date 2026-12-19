import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, FileCheck2, XCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function InclusiveEducationCorrectionReviewQueue() {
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
      const response = await fetch('/api/inclusive-education-locator?view=moderation', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to load inclusive-education corrections.');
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
      const response = await fetch('/api/inclusive-education-locator', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id, decision }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Review was not saved.');
      setItems((prev) => prev.filter((item) => item.id !== id));
      toast?.success?.(`Inclusive education correction ${decision}. Update verified data files separately after confirming the official circular.`);
    } catch (failure) {
      toast?.error?.(failure.message);
    }
  };

  return (
    <section className="card" style={{ padding: '1.5rem', marginTop: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
          <FileCheck2 size={18} aria-hidden="true" />
          <span>Inclusive Education Locator Corrections</span>
        </h3>
        <button type="button" className="btn btn-sm" onClick={loadQueue}>
          Refresh
        </button>
      </div>
      {loading && <p>Loading inclusive education corrections…</p>}
      {error && <p role="alert" style={{ color: '#ef4444' }}>{error}</p>}
      {!loading && !error && items.length === 0 && (
        <p style={{ color: 'var(--text-secondary)' }}>No pending inclusive education corrections.</p>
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
            {item.state} · {item.district} ({item.correctionType})
          </p>
          <p style={{ margin: '0 0 0.45rem' }}>{item.proposedChange}</p>
          <p style={{ margin: '0 0 0.75rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Source: {item.officialSourceUrl || 'Coverage gap (no official URL yet)'}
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
