import { useState } from 'react';
import { useOptionalAuth } from '../../context/AuthContext.jsx';
import { safeHttpUrl } from '../../utils/safeContent.js';
import { REVIEW_DECISIONS } from '../../features/3835-patient-rights-medical-records/patientRightsModel.js';

const ACTION_DECISIONS = REVIEW_DECISIONS.filter((d) => d !== 'pending_review');

export default function PatientRightsReviewQueue({ auth: authOverride } = {}) {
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
      const res = await fetch('/api/patient-rights-reports?view=queue', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(data.error || 'Could not load patient rights verification queue.');
        return;
      }
      setItems(Array.isArray(data.items) ? data.items : []);
      setMessage(`${(data.items || []).length} patient rights report(s) loaded for human verification.`);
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
      const res = await fetch('/api/patient-rights-reports', {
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
      setMessage(`Decision "${status}" recorded in audit history. Official rules remain unchanged.`);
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
      aria-label="Patient Rights & Record Access Verification Queue"
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
        <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>
          Patient Rights &amp; Record Access Verification Queue (#3835)
        </h3>
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={loadQueue}>
          Load Pending Patient Rights Reports
        </button>
      </div>
      <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary, #475569)', marginTop: '0.5rem' }}>
        Review citizen-submitted reports on MRD channels, discharge handover gaps, itemised bill issues, and stale regulator links. Decisions append to the auditable correction trail without auto-mutating official records.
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
              borderRadius: '0.6rem',
              border: '1px solid var(--border-light, #e2e8f0)',
            }}
          >
            <legend style={{ fontWeight: 600, fontSize: '0.88rem' }}>
              {item.id} · {item.category} · {item.jurisdictionLabel} [{item.schemeYear}] · {item.status}
            </legend>
            <p style={{ margin: '0.25rem 0', fontSize: '0.86rem' }}>{item.details}</p>
            {safeUrl && (
              <p style={{ margin: '0.25rem 0', fontSize: '0.82rem' }}>
                Source:{' '}
                <a href={safeUrl} target="_blank" rel="noopener noreferrer">
                  {safeUrl}
                </a>
              </p>
            )}
            <label style={{ display: 'block', marginTop: '0.5rem', fontSize: '0.82rem', fontWeight: 600 }}>
              Review reason
              <input
                type="text"
                value={reasons[item.id] || ''}
                onChange={(e) => setReasons((p) => ({ ...p, [item.id]: e.target.value }))}
                style={{ width: '100%', padding: '0.45rem', marginTop: '0.25rem' }}
              />
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.5rem' }}>
              {ACTION_DECISIONS.map((decision) => (
                <button
                  key={decision}
                  type="button"
                  className="btn btn-secondary"
                  disabled={item.status !== 'pending_review' && item.status !== 'needs_correction'}
                  onClick={() => decide(item.id, decision)}
                >
                  {decision}
                </button>
              ))}
            </div>
          </fieldset>
        );
      })}
    </section>
  );
}
