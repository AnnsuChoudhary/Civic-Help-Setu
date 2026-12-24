import { useState } from 'react';
import { useOptionalAuth } from '../../context/AuthContext.jsx';
import { safeHttpUrl } from '../../utils/safeContent.js';
import { REVIEW_DECISIONS } from '../../features/3834-university-student-grievance-ombudsperson/ombudspersonModel.js';

const ACTION_DECISIONS = REVIEW_DECISIONS.filter((d) => d !== 'pending_review');

export default function StudentGrievanceReviewQueue({ auth: authOverride } = {}) {
  const ctxAuth = useOptionalAuth();
  const auth = authOverride || ctxAuth;
  const [items, setItems] = useState([]);
  const [reasons, setReasons] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const isAdmin = Boolean(auth?.user?.isClerk && auth?.user?.role === 'admin');
  if (!isAdmin) return null;

  async function loadQueue() {
    setBusy(true);
    setMessage('');
    try {
      const token = await auth?.getSessionToken?.();
      const res = await fetch('/api/student-grievance-reports?view=queue', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(data.error || 'Could not load student grievance verification queue.');
        return;
      }
      setItems(Array.isArray(data.items) ? data.items : []);
      setMessage(
        `${(data.items || []).length} university grievance report(s) loaded for human verification.`
      );
    } catch {
      setMessage('Network error while loading verification queue.');
    } finally {
      setBusy(false);
    }
  }

  async function decide(id, status) {
    setBusy(true);
    setMessage('');
    try {
      const token = await auth?.getSessionToken?.();
      const res = await fetch('/api/student-grievance-reports', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ id, status, reason: reasons[id] || '' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(data.error || 'Could not record review decision.');
        return;
      }
      setItems((prev) => prev.map((it) => (it.id === id ? data.item : it)));
      setReasons((prev) => ({ ...prev, [id]: '' }));
      setMessage(
        `Decision "${status}" recorded in auditable correction history. Official rules remain unchanged.`
      );
    } catch {
      setMessage('Network error while saving review decision.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      style={{
        marginTop: '2rem',
        padding: '1.25rem',
        borderRadius: '0.85rem',
        border: '1px solid var(--border-main, #cbd5e1)',
        backgroundColor: 'var(--bg-surface, #ffffff)',
      }}
      aria-label="University Student Grievance & Ombudsperson Verification Queue"
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.5rem',
        }}
      >
        <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>
          University Student Grievance &amp; Ombudsperson Verification Queue (#3834)
        </h3>
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={loadQueue}>
          Load Pending Student Grievance Reports
        </button>
      </div>
      <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary, #475569)', marginTop: '0.5rem' }}>
        Review user reports on unconstituted SGRCs, stale Ombudsperson listings, fee-refund circular changes, and broken regulator links. Decisions append to the auditable correction trail without auto-mutating official records.
      </p>
      {message && (
        <p role="status" style={{ fontSize: '0.85rem', fontWeight: 600 }}>
          {message}
        </p>
      )}
      {items.map((item) => {
        const safeUrl = safeHttpUrl(item.officialSourceUrl || '');
        return (
          <fieldset
            key={item.id}
            disabled={busy}
            style={{
              marginTop: '0.75rem',
              padding: '0.85rem',
              borderRadius: '0.5rem',
              border: '1px solid var(--border-main, #cbd5e1)',
            }}
          >
            <legend style={{ fontWeight: 700, fontSize: '0.86rem' }}>
              {item.id} · {item.status} · {item.jurisdictionLabel} ({item.schemeYear})
            </legend>
            <p style={{ margin: '0.25rem 0', fontSize: '0.85rem' }}>
              <strong>Authority:</strong> {item.authorityId} · <strong>Category:</strong> {item.category}
            </p>
            <p style={{ margin: '0.25rem 0', fontSize: '0.85rem' }}>{item.details}</p>
            {safeUrl && (
              <p style={{ margin: '0.25rem 0', fontSize: '0.82rem' }}>
                Source reference:{' '}
                <a href={safeUrl} target="_blank" rel="noopener noreferrer">
                  {safeUrl}
                </a>
              </p>
            )}
            <label style={{ display: 'block', marginTop: '0.5rem', fontSize: '0.82rem', fontWeight: 600 }}>
              Reviewer Rationale
              <input
                type="text"
                className="input-field"
                value={reasons[item.id] || ''}
                onChange={(e) => setReasons((prev) => ({ ...prev, [item.id]: e.target.value }))}
                placeholder="Reason for approval, correction, or rejection (min 5 chars)"
              />
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.5rem' }}>
              {ACTION_DECISIONS.map((status) => (
                <button
                  key={status}
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => decide(item.id, status)}
                >
                  Mark {status}
                </button>
              ))}
            </div>
          </fieldset>
        );
      })}
    </section>
  );
}
