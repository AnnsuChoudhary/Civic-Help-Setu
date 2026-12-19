import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, FileCheck2, HelpCircle, XCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function TradeLicenceNocCorrectionQueue() {
  const { getSessionToken } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [auditHistory, setAuditHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const token = await getSessionToken?.();
      if (!token) throw new Error('Administrator sign-in is required.');
      const response = await fetch('/api/trade-licence-noc-planner?view=moderation', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to load trade licence verification queue.');
      setItems(Array.isArray(result.items) ? result.items : []);
      setAuditHistory(Array.isArray(result.correctionHistory) ? result.correctionHistory : []);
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
      const response = await fetch('/api/trade-licence-noc-planner', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id, decision }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Review decision could not be saved.');
      setItems((prev) => prev.filter((item) => item.id !== id));
      if (result.auditEntry) {
        setAuditHistory((prev) => [result.auditEntry, ...prev]);
      }
      toast?.success?.(
        `Trade licence report marked ${decision}. Update verified official rule files only after circular check.`
      );
    } catch (failure) {
      toast?.error?.(failure.message);
    }
  };

  return (
    <section className="card" style={{ padding: '1.5rem', marginTop: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
          <FileCheck2 size={18} aria-hidden="true" />
          <span>Trade Licence &amp; NOC Human Verification Queue</span>
        </h3>
        <button type="button" className="btn btn-sm" onClick={loadQueue}>
          Refresh
        </button>
      </div>
      {loading && <p>Loading trade licence &amp; NOC reports…</p>}
      {error && <p role="alert" style={{ color: '#ef4444' }}>{error}</p>}
      {!loading && !error && items.length === 0 && (
        <p style={{ color: 'var(--text-secondary)' }}>No pending trade licence or NOC verification reports.</p>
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
            {item.jurisdictionId} · FY {item.financialYear} ({item.reportType})
          </p>
          <p style={{ margin: '0 0 0.45rem' }}>{item.summary}</p>
          <p style={{ margin: '0 0 0.75rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Source: {item.officialSourceUrl || 'No official URL published yet'}
            {item.sourceDate ? ` · Circular Date: ${item.sourceDate}` : ''}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => review(item.id, 'approved_for_catalog_update')}
            >
              <CheckCircle2 size={14} aria-hidden="true" /> Approve for Catalog Update
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => review(item.id, 'needs_official_citation')}
            >
              <HelpCircle size={14} aria-hidden="true" /> Needs Official Citation
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => review(item.id, 'rejected')}
            >
              <XCircle size={14} aria-hidden="true" /> Reject
            </button>
          </div>
        </article>
      ))}
      {auditHistory.length > 0 && (
        <div style={{ marginTop: '1.25rem' }}>
          <h4 style={{ margin: '0 0 0.5rem', fontSize: '0.95rem' }}>Recent Auditable Correction History</h4>
          <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.85rem' }}>
            {auditHistory.slice(0, 10).map((entry) => (
              <li key={entry.auditId || entry.id}>
                <strong>{entry.jurisdictionId}</strong> (FY {entry.financialYear}): {entry.action} by{' '}
                {entry.reviewerId} at {entry.timestamp}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
