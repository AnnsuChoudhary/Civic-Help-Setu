import { useState, useEffect } from 'react';
import {
  CheckCircle2,
  XCircle,
  ExternalLink,
  Droplets,
  AlertCircle,
  Archive,
  ShieldCheck,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useOptionalAuth } from '../../context/AuthContext';
import { safeHttpUrl } from '../../utils/safeContent';

const STATUS_FILTERS = ['all', 'pending_review', 'approved', 'needs_correction', 'rejected', 'retired'];

const INITIAL_SEED_ITEMS = [
  {
    id: 'wt_seed_101',
    authorityId: 'bengaluru-bwssb-south',
    ward: 'Ward 176 - BTM Layout',
    reportType: 'tariff_overcharge',
    details: 'Reported observation: contractor under BWSSB nodal registration quoted ₹950 for 6kL tanker delivery instead of the cited ₹600 ceiling. Pending verification against current tariff circular.',
    officialSourceUrl: 'https://bwssb.karnataka.gov.in/tariff-notification',
    status: 'pending_review',
    classification: 'reported_observation',
    submittedAt: '2026-03-02T11:20:00Z',
    seal: 'WT-REP-5F12-88B1',
    auditTrail: [
      {
        timestamp: '2026-03-02T11:20:00Z',
        previousStatus: null,
        nextStatus: 'pending_review',
        reason: 'Seeded observation for maintainer review.',
        reviewerId: 'seed-queue',
      },
    ],
  },
  {
    id: 'wt_seed_102',
    authorityId: 'delhi-djb-central',
    ward: 'Ward 79 - Pahar Ganj',
    reportType: 'booking_channel_broken',
    details: 'Reported observation: Jhandewalan depot telephone line 011-23538495 returned busy tone during daytime hours. RMS online portal remained accessible.',
    officialSourceUrl: 'https://delhijalboard.delhi.gov.in/contact-us',
    status: 'pending_review',
    classification: 'reported_observation',
    submittedAt: '2026-03-03T09:45:00Z',
    seal: 'WT-REP-2A88-11C4',
    auditTrail: [
      {
        timestamp: '2026-03-03T09:45:00Z',
        previousStatus: null,
        nextStatus: 'pending_review',
        reason: 'Seeded observation for maintainer review.',
        reviewerId: 'seed-queue',
      },
    ],
  },
];

export default function WaterTankerReviewQueue() {
  const { toast } = useToast();
  const optionalAuth = useOptionalAuth();
  const getSessionToken = optionalAuth?.getSessionToken;
  const currentUserId = optionalAuth?.user?.id;
  const [items, setItems] = useState(INITIAL_SEED_ITEMS);
  const [statusFilter, setStatusFilter] = useState('all');
  const [reasonNotes, setReasonNotes] = useState({});
  const [statusError, setStatusError] = useState('');

  useEffect(() => {
    let active = true;
    const loadQueue = async () => {
      try {
        const headers = {};
        if (typeof getSessionToken === 'function') {
          const token = await getSessionToken();
          if (token) headers.Authorization = `Bearer ${token}`;
        }
        const res = await fetch('/api/water-tanker-reports?view=queue', { headers });
        if (!res.ok) return;
        const data = await res.json();
        if (active && data && Array.isArray(data.items) && data.items.length > 0) {
          setItems((prev) => {
            const existingIds = new Set(prev.map((i) => i.id));
            const newItems = data.items.filter((i) => !existingIds.has(i.id));
            return [...newItems, ...prev];
          });
        }
      } catch {
        // Fallback to seed items when offline or endpoint unreachable
      }
    };
    loadQueue();
    return () => {
      active = false;
    };
  }, [getSessionToken]);

  const handleAction = async (id, newStatus) => {
    setStatusError('');
    const reason = (reasonNotes[id] || '').trim();
    if (reason.length < 5) {
      setStatusError('Please enter a review reason (at least 5 characters) before changing record status.');
      return;
    }

    const timestamp = new Date().toISOString();
    const reviewerLabel = currentUserId || 'local-maintainer-preview';

    try {
      const headers = { 'Content-Type': 'application/json' };
      if (typeof getSessionToken === 'function') {
        const token = await getSessionToken();
        if (token) headers.Authorization = `Bearer ${token}`;
      }
      const res = await fetch('/api/water-tanker-reports', {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ id, status: newStatus, reason }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const msg =
          data.error ||
          (res.status === 401 || res.status === 403
            ? 'Maintainer permissions are enforced server-side.'
            : `Unable to record verification decision (HTTP ${res.status}).`);
        setStatusError(msg);
        toast?.error?.(msg);
        return;
      }
    } catch {
      const msg = 'Verification server unreachable. No review decision was saved.';
      setStatusError(msg);
      toast?.error?.(msg);
      return;
    }

    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const entry = {
          timestamp,
          previousStatus: item.status,
          nextStatus: newStatus,
          reason,
          reviewerId: reviewerLabel,
        };
        return {
          ...item,
          status: newStatus,
          auditTrail: [...(Array.isArray(item.auditTrail) ? item.auditTrail : []), entry],
        };
      })
    );
    setReasonNotes((prev) => ({ ...prev, [id]: '' }));

    if (newStatus === 'approved') {
      toast?.success?.('Observation approved with audit trail entry.');
    } else if (newStatus === 'needs_correction') {
      toast?.info?.('Record marked as needing correction.');
    } else if (newStatus === 'retired') {
      toast?.info?.('Record retired and archived from active views.');
    } else {
      toast?.info?.('Observation rejected as unverifiable.');
    }
  };

  const pendingItems = items.filter((i) => i.status === 'pending_review');
  const visibleItems = statusFilter === 'all' ? items : items.filter((i) => i.status === statusFilter);

  return (
    <div
      role="region"
      aria-label="Water Tanker Citizen Observation Queue"
      style={{
        borderRadius: '0.75rem',
        border: '1px solid var(--border-color, #e2e8f0)',
        backgroundColor: 'var(--surface, #ffffff)',
        padding: '1.25rem',
        marginTop: '1.5rem',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div
            style={{
              width: '2rem',
              height: '2rem',
              borderRadius: '0.375rem',
              backgroundColor: 'rgba(37, 99, 235, 0.1)',
              color: 'var(--primary, #1d4ed8)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Droplets size={16} aria-hidden="true" />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: 'var(--text, #0f172a)' }}>
              Water Tanker Citizen Inaccuracies &amp; Observations Queue
            </h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary, #475569)' }}>
              Approve, request correction, reject, or retire records with mandatory reason &amp; audit trail.
            </span>
          </div>
        </div>

        <span
          role="status"
          aria-live="polite"
          style={{
            fontSize: '0.75rem',
            fontWeight: 600,
            padding: '0.2rem 0.6rem',
            borderRadius: '999px',
            backgroundColor: pendingItems.length > 0 ? 'rgba(245, 158, 11, 0.15)' : 'rgba(22, 163, 74, 0.15)',
            color: pendingItems.length > 0 ? '#92400e' : '#15803d',
          }}
        >
          {pendingItems.length} Pending Review
        </span>
      </div>

      {/* Server-side enforcement notice */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem',
          fontSize: '0.74rem',
          color: 'var(--text-secondary, #475569)',
          backgroundColor: 'var(--surface-raised, #f8fafc)',
          padding: '0.5rem 0.7rem',
          borderRadius: '0.5rem',
          marginBottom: '0.85rem',
        }}
      >
        <ShieldCheck size={14} style={{ color: 'var(--primary, #1d4ed8)', flexShrink: 0 }} aria-hidden="true" />
        <span>
          Maintainer permissions are enforced server-side via signed Clerk role metadata — never inferred from email or display name.
        </span>
      </div>

      {/* Status filter controls */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.85rem' }}>
        {STATUS_FILTERS.map((st) => (
          <button
            key={st}
            type="button"
            aria-pressed={statusFilter === st}
            onClick={() => setStatusFilter(st)}
            style={{
              fontSize: '0.72rem',
              padding: '0.25rem 0.6rem',
              borderRadius: '999px',
              border: `1px solid ${statusFilter === st ? 'var(--primary, #1d4ed8)' : 'var(--border-color, #cbd5e1)'}`,
              backgroundColor: statusFilter === st ? 'rgba(37, 99, 235, 0.1)' : 'var(--surface, #ffffff)',
              color: statusFilter === st ? 'var(--primary, #1d4ed8)' : 'var(--text-secondary, #475569)',
              cursor: 'pointer',
              textTransform: 'capitalize',
            }}
          >
            {st.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      {statusError && (
        <div
          role="alert"
          style={{
            marginBottom: '0.75rem',
            padding: '0.55rem 0.75rem',
            borderRadius: '0.5rem',
            border: '1px solid #dc2626',
            backgroundColor: 'rgba(220, 38, 38, 0.08)',
            color: '#7f1d1d',
            fontSize: '0.78rem',
          }}
        >
          {statusError}
        </div>
      )}

      {visibleItems.length === 0 ? (
        <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-secondary, #475569)', fontSize: '0.85rem' }}>
          No citizen water-tanker observations match this status filter.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {visibleItems.map((item) => (
            <div
              key={item.id}
              style={{
                borderRadius: '0.5rem',
                border: '1px solid var(--border-color, #e2e8f0)',
                backgroundColor: 'var(--surface-raised, #f8fafc)',
                padding: '1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.55rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text, #0f172a)' }}>
                      {item.authorityId}
                    </span>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        padding: '0.1rem 0.45rem',
                        borderRadius: '0.25rem',
                        backgroundColor: 'rgba(37, 99, 235, 0.1)',
                        color: 'var(--primary, #1d4ed8)',
                      }}
                    >
                      {item.reportType.replace(/_/g, ' ')}
                    </span>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        padding: '0.1rem 0.45rem',
                        borderRadius: '0.25rem',
                        backgroundColor: 'rgba(100, 116, 139, 0.14)',
                        color: '#334155',
                        textTransform: 'capitalize',
                      }}
                    >
                      {item.status.replace(/_/g, ' ')}
                    </span>
                    {item.seal && (
                      <span style={{ fontSize: '0.7rem', fontFamily: 'monospace', color: 'var(--text-secondary, #475569)' }}>
                        Ref: {item.seal}
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary, #475569)' }}>
                    Ward: {item.ward}{item.noticeId ? ` • Notice: ${item.noticeId}${item.revision ? ` (Rev ${item.revision})` : ''}` : ''} • Submitted: {new Date(item.submittedAt).toLocaleDateString('en-IN')}
                  </span>
                </div>
              </div>

              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text, #0f172a)', lineHeight: 1.45 }}>
                {item.details}
              </p>

              {item.officialSourceUrl && safeHttpUrl(item.officialSourceUrl) && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <ExternalLink size={12} style={{ color: 'var(--primary, #1d4ed8)' }} aria-hidden="true" />
                  <a
                    href={safeHttpUrl(item.officialSourceUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ fontSize: '0.75rem', color: 'var(--primary, #1d4ed8)', textDecoration: 'underline' }}
                  >
                    View Official Verification Source (external site)
                  </a>
                </div>
              )}

              {/* Reason input & moderation actions */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', paddingTop: '0.4rem', borderTop: '1px solid var(--border-color, #e2e8f0)' }}>
                <label htmlFor={`wt-reason-${item.id}`} style={{ fontSize: '0.74rem', fontWeight: 500, color: 'var(--text-secondary, #475569)' }}>
                  Review Reason (required for audit log, min. 5 characters)
                </label>
                <input
                  id={`wt-reason-${item.id}`}
                  type="text"
                  value={reasonNotes[item.id] || ''}
                  onChange={(e) => setReasonNotes((prev) => ({ ...prev, [item.id]: e.target.value }))}
                  placeholder="Cite circular or reason for status change..."
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '0.4rem 0.65rem',
                    borderRadius: '0.375rem',
                    border: '1px solid var(--border-color, #cbd5e1)',
                    fontSize: '0.8rem',
                  }}
                />
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  <button
                    type="button"
                    onClick={() => handleAction(item.id, 'approved')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                      padding: '0.32rem 0.6rem',
                      borderRadius: '0.375rem',
                      border: '1px solid #15803d',
                      backgroundColor: 'rgba(22, 163, 74, 0.08)',
                      color: '#15803d',
                      fontSize: '0.74rem',
                      fontWeight: 500,
                      cursor: 'pointer',
                    }}
                  >
                    <CheckCircle2 size={13} aria-hidden="true" />
                    <span>Verify &amp; Approve</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(item.id, 'needs_correction')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                      padding: '0.32rem 0.6rem',
                      borderRadius: '0.375rem',
                      border: '1px solid #b45309',
                      backgroundColor: 'rgba(245, 158, 11, 0.1)',
                      color: '#92400e',
                      fontSize: '0.74rem',
                      fontWeight: 500,
                      cursor: 'pointer',
                    }}
                  >
                    <AlertCircle size={13} aria-hidden="true" />
                    <span>Needs Correction</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(item.id, 'rejected')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                      padding: '0.32rem 0.6rem',
                      borderRadius: '0.375rem',
                      border: '1px solid #dc2626',
                      backgroundColor: 'rgba(239, 68, 68, 0.08)',
                      color: '#dc2626',
                      fontSize: '0.74rem',
                      fontWeight: 500,
                      cursor: 'pointer',
                    }}
                  >
                    <XCircle size={13} aria-hidden="true" />
                    <span>Reject</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(item.id, 'retired')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                      padding: '0.32rem 0.6rem',
                      borderRadius: '0.375rem',
                      border: '1px solid #475569',
                      backgroundColor: 'rgba(100, 116, 139, 0.08)',
                      color: '#334155',
                      fontSize: '0.74rem',
                      fontWeight: 500,
                      cursor: 'pointer',
                    }}
                  >
                    <Archive size={13} aria-hidden="true" />
                    <span>Retire</span>
                  </button>
                </div>
              </div>

              {/* Audit Trail */}
              {Array.isArray(item.auditTrail) && item.auditTrail.length > 0 && (
                <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary, #475569)', marginTop: '0.2rem' }}>
                  <strong>Audit History ({item.auditTrail.length}):</strong>{' '}
                  {item.auditTrail
                    .slice(-2)
                    .map((entry) => `${entry.nextStatus} (${entry.reviewerId}) — "${entry.reason}"`)
                    .join(' | ')}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

