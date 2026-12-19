import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, FileCheck2, HelpCircle, XCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function ExamAccommodationVerificationQueue() {
  const { getSessionToken } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reviewNotes, setReviewNotes] = useState({});

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const token = await getSessionToken?.();
      if (!token) throw new Error('Administrator sign-in is required.');
      const response = await fetch('/api/exam-accommodation-planner?view=moderation', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to load exam accommodation verification queue.');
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
      const response = await fetch('/api/exam-accommodation-planner', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          id,
          decision,
          reviewNote: reviewNotes[id] || '',
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Review decision was not saved.');
      setItems((prev) => prev.filter((item) => item.id !== id));
      toast?.success?.(`Exam accommodation report marked "${decision}" with auditable history entry.`);
    } catch (failure) {
      toast?.error?.(failure.message);
    }
  };

  return (
    <section className="card" style={{ padding: '1.5rem', marginTop: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
          <FileCheck2 size={18} aria-hidden="true" />
          <span>Exam Accommodation Human Verification Queue</span>
        </h3>
        <button type="button" className="btn btn-sm" onClick={loadQueue}>
          Refresh
        </button>
      </div>
      {loading && <p>Loading exam accommodation reports…</p>}
      {error && <p role="alert" style={{ color: '#ef4444' }}>{error}</p>}
      {!loading && !error && items.length === 0 && (
        <p style={{ color: 'var(--text-secondary)' }}>No pending exam accommodation reports.</p>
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
            {item.jurisdictionState} · {item.examBoard} ({item.examYear}) — {item.reportType}
          </p>
          <p style={{ margin: '0 0 0.45rem' }}>{item.proposedChange}</p>
          <p style={{ margin: '0 0 0.55rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Source: {item.officialSourceUrl || 'Coverage gap / no URL provided'}
            {item.sourceDate ? ` · Date: ${item.sourceDate}` : ''}
          </p>
          {Array.isArray(item.auditHistory) && item.auditHistory.length > 0 && (
            <details style={{ marginBottom: '0.65rem', fontSize: '0.84rem' }}>
              <summary style={{ cursor: 'pointer', fontWeight: 600 }}>
                Auditable Correction History ({item.auditHistory.length})
              </summary>
              <ul style={{ margin: '0.35rem 0 0 1.1rem' }}>
                {item.auditHistory.map((h, idx) => (
                  <li key={idx}>
                    {h.timestamp}: {h.action} — {h.note || h.summary}
                  </li>
                ))}
              </ul>
            </details>
          )}
          <div style={{ marginBottom: '0.6rem' }}>
            <label htmlFor={`eap-mod-note-${item.id}`} style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600 }}>
              Reviewer Note (recorded in audit history)
            </label>
            <input
              id={`eap-mod-note-${item.id}`}
              type="text"
              maxLength={300}
              value={reviewNotes[item.id] || ''}
              onChange={(e) => setReviewNotes((prev) => ({ ...prev, [item.id]: e.target.value }))}
              style={{ width: '100%', padding: '0.4rem 0.6rem' }}
            />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button type="button" className="btn btn-sm" onClick={() => review(item.id, 'approved')}>
              <CheckCircle2 size={14} aria-hidden="true" /> Approve
            </button>
            <button type="button" className="btn btn-sm" onClick={() => review(item.id, 'needs_source')}>
              <HelpCircle size={14} aria-hidden="true" /> Needs Official Source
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
