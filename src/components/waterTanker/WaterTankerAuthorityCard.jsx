import {
  ExternalLink,
  Phone,
  Clock,
  ShieldCheck,
  ShieldAlert,
  FileText,
  AlertCircle,
  CheckCircle2,
  BookmarkCheck,
  Send,
  Flag,
  CalendarClock,
  Info,
} from 'lucide-react';
import { formatVerificationDate } from '../../services/sourceVerificationService';
import { evaluateSourceFreshness } from '../../services/waterTankerService';
import { safeHttpUrl, safeTelHref } from '../../utils/safeContent';

const SCHEDULE_STATUS_LABELS = {
  published: 'Schedule Published',
  missing: 'Missing (No Static Circular)',
  conflicting: 'Conflicting Sources',
  unverified: 'Unverified / Dynamic Depot Slot',
  unavailable: 'Unavailable From Official Source',
};

export default function WaterTankerAuthorityCard({
  authority,
  matchInfo = null,
  onLogRequest,
  onOpenChecklist,
  onOpenEscalation,
  onOpenReport,
}) {
  if (!authority) return null;

  const freshness = evaluateSourceFreshness(authority);
  const meta = authority.auditMetadata || {};
  const formattedVerifiedDate = formatVerificationDate(meta.lastVerified);
  const formattedPubDate = formatVerificationDate(meta.publicationDate);
  const formattedEffectiveDate = formatVerificationDate(meta.effectiveDate);
  const jurisdictionDisplay = [
    authority.jurisdiction?.localBody || authority.managingAuthority,
    ...(authority.jurisdiction?.districts || []),
    ...(authority.jurisdiction?.states || [authority.state]),
  ]
    .filter(Boolean)
    .join(', ');
  const safeSourceUrl = safeHttpUrl(meta.sourceUrl);
  const safeTariffUrl = safeHttpUrl(authority.pricingStructure?.officialOrderUrl);
  const schedule = authority.publishedSchedule || {
    status: 'missing',
    summary: 'No static ward-level schedule circular recorded.',
    sourceUrl: null,
  };
  const safeScheduleUrl = safeHttpUrl(schedule.sourceUrl);

  const badgeColors = freshness.isCurrentVerifiedFact
    ? { bg: 'rgba(16, 185, 129, 0.14)', color: '#047857' }
    : freshness.status === 'stale'
      ? { bg: 'rgba(245, 158, 11, 0.18)', color: '#92400e' }
      : { bg: 'rgba(100, 116, 139, 0.16)', color: '#334155' };

  return (
    <article
      aria-label={`${authority.name} information card`}
      style={{
        borderRadius: '1rem',
        border: '1px solid var(--border-color, #e2e8f0)',
        backgroundColor: 'var(--surface, #ffffff)',
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
        padding: '1.25rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        position: 'relative',
        minWidth: 0,
        boxSizing: 'border-box',
      }}
    >
      {/* Header */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ minWidth: 0, flex: '1 1 220px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  padding: '0.15rem 0.5rem',
                  borderRadius: '0.375rem',
                  backgroundColor: 'rgba(37, 99, 235, 0.1)',
                  color: 'var(--primary, #1d4ed8)',
                }}
              >
                {authority.shortCode}
              </span>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary, #475569)', fontWeight: 500 }}>
                {authority.city}, {authority.state}
              </span>
              <code style={{ fontSize: '0.7rem', color: 'var(--text-secondary, #475569)' }}>
                {authority.id}
              </code>
            </div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text, #0f172a)', margin: 0, overflowWrap: 'anywhere' }}>
              {authority.name}
            </h3>
          </div>

          {/* Freshness Badge (never claims stale records are verified current) */}
          <div
            role="status"
            title={`Last verified on ${formattedVerifiedDate || 'Unknown'} (interval: ${freshness.intervalDays}d)`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
              fontSize: '0.72rem',
              fontWeight: 600,
              padding: '0.25rem 0.6rem',
              borderRadius: '999px',
              backgroundColor: badgeColors.bg,
              color: badgeColors.color,
              maxWidth: '100%',
            }}
          >
            {freshness.isCurrentVerifiedFact ? (
              <ShieldCheck size={14} aria-hidden="true" />
            ) : (
              <ShieldAlert size={14} aria-hidden="true" />
            )}
            <span>{freshness.label}</span>
          </div>
        </div>

        <p style={{ margin: '0.3rem 0 0 0', fontSize: '0.82rem', color: 'var(--text-secondary, #475569)' }}>
          {authority.managingAuthority}
        </p>
      </div>

      {/* Stale / Unverified Warning */}
      {!freshness.isCurrentVerifiedFact && freshness.warning && (
        <div
          role="alert"
          style={{
            borderRadius: '0.5rem',
            border: '1px solid #d97706',
            backgroundColor: 'rgba(245, 158, 11, 0.12)',
            padding: '0.65rem 0.8rem',
            fontSize: '0.78rem',
            color: '#78350f',
            lineHeight: 1.45,
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.5rem',
          }}
        >
          <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: '0.1rem' }} aria-hidden="true" />
          <div>
            <strong>Not Verified as Current:</strong> {freshness.warning}
          </div>
        </div>
      )}

      {/* Search Match Explanation */}
      {matchInfo && matchInfo.matchedFields?.length > 0 && (
        <div
          style={{
            borderRadius: '0.5rem',
            backgroundColor: 'rgba(37, 99, 235, 0.06)',
            border: '1px solid rgba(37, 99, 235, 0.2)',
            padding: '0.55rem 0.75rem',
            fontSize: '0.76rem',
            color: 'var(--text, #0f172a)',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.4rem',
          }}
        >
          <Info size={14} style={{ color: 'var(--primary, #1d4ed8)', flexShrink: 0, marginTop: '0.1rem' }} aria-hidden="true" />
          <span>{matchInfo.explanation}</span>
        </div>
      )}

      {/* Official Requirements: Pricing & Eligibility */}
      <div
        style={{
          borderRadius: '0.75rem',
          backgroundColor: 'var(--surface-raised, #f8fafc)',
          border: '1px solid var(--border-color, #e2e8f0)',
          padding: '0.9rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))',
          gap: '0.85rem',
        }}
      >
        <div>
          <span style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-secondary, #475569)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Statutory Tariff &amp; Rates (Official)
          </span>
          <div style={{ marginTop: '0.3rem', display: 'flex', alignItems: 'baseline', gap: '0.4rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text, #0f172a)' }}>
              ₹{authority.pricingStructure.standardRateInr}
            </span>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary, #475569)' }}>
              / {authority.pricingStructure.capacityLitres.toLocaleString('en-IN')} Litres
            </span>
          </div>
          {safeTariffUrl && (
            <a
              href={safeTariffUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.25rem',
                fontSize: '0.75rem',
                color: 'var(--primary, #1d4ed8)',
                textDecoration: 'underline',
                marginTop: '0.25rem',
              }}
            >
              <span>Official Tariff Order (external site)</span>
              <ExternalLink size={12} aria-hidden="true" />
            </a>
          )}
        </div>

        <div>
          <span style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-secondary, #475569)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Emergency Free Quota (Official)
          </span>
          <p style={{ margin: '0.3rem 0 0 0', fontSize: '0.8rem', color: 'var(--text, #0f172a)', lineHeight: 1.4 }}>
            {authority.eligibilityConditions.freeSupplyCriteria}
          </p>
        </div>
      </div>

      {/* Published Tanker Schedule Status */}
      <div
        style={{
          borderRadius: '0.625rem',
          border: '1px solid var(--border-color, #cbd5e1)',
          backgroundColor: 'var(--surface, #ffffff)',
          padding: '0.75rem',
          fontSize: '0.8rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.3rem' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600, color: 'var(--text, #0f172a)' }}>
            <CalendarClock size={15} style={{ color: 'var(--primary, #1d4ed8)' }} aria-hidden="true" />
            <span>Published Tanker Schedule</span>
          </span>
          <span
            style={{
              fontSize: '0.7rem',
              fontWeight: 600,
              padding: '0.1rem 0.45rem',
              borderRadius: '0.25rem',
              backgroundColor: schedule.status === 'published' ? 'rgba(16, 185, 129, 0.14)' : 'rgba(100, 116, 139, 0.14)',
              color: schedule.status === 'published' ? '#047857' : '#334155',
            }}
          >
            {SCHEDULE_STATUS_LABELS[schedule.status] || schedule.status}
          </span>
        </div>
        <p style={{ margin: 0, color: 'var(--text-secondary, #475569)', lineHeight: 1.45 }}>
          {schedule.summary}
        </p>
        {safeScheduleUrl && (
          <a
            href={safeScheduleUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.25rem',
              fontSize: '0.74rem',
              color: 'var(--primary, #1d4ed8)',
              textDecoration: 'underline',
              marginTop: '0.35rem',
            }}
          >
            <span>Check Schedule on Official Portal (leaves Civic Help Setu)</span>
            <ExternalLink size={12} aria-hidden="true" />
          </a>
        )}
      </div>

      {/* Official Booking Channels */}
      <div>
        <h4 style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text, #0f172a)', margin: '0 0 0.45rem 0', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <CheckCircle2 size={15} style={{ color: '#15803d' }} aria-hidden="true" />
          <span>Official Request Channels (Submit Externally)</span>
        </h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
          {authority.officialChannels.map((ch, idx) => {
            const safeChUrl = safeHttpUrl(ch.url);
            const telHref = safeTelHref(ch.phone);
            return (
              <div
                key={idx}
                style={{
                  borderRadius: '0.5rem',
                  border: '1px solid var(--border-color, #e2e8f0)',
                  padding: '0.6rem 0.7rem',
                  fontSize: '0.82rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.2rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem' }}>
                  <span style={{ fontWeight: 600, color: 'var(--text, #0f172a)' }}>{ch.name}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                    {ch.phone && telHref && (
                      <a
                        href={telHref}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          color: 'var(--primary, #1d4ed8)',
                          textDecoration: 'underline',
                          fontWeight: 500,
                        }}
                      >
                        <Phone size={13} aria-hidden="true" />
                        <span>{ch.phone}</span>
                      </a>
                    )}
                    {safeChUrl && (
                      <a
                        href={safeChUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          color: 'var(--primary, #1d4ed8)',
                          textDecoration: 'underline',
                          fontWeight: 500,
                        }}
                      >
                        <span>Official Portal (external)</span>
                        <ExternalLink size={12} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.74rem', color: 'var(--text-secondary, #475569)' }}>
                  <Clock size={12} aria-hidden="true" />
                  <span>{ch.hours}</span>
                </div>
                <p style={{ margin: '0.1rem 0 0 0', fontSize: '0.78rem', color: 'var(--text-secondary, #475569)' }}>
                  {ch.instructions}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Explanatory Tips (Separate from Official Orders) */}
      {authority.editorialGuidance && (
        <div
          style={{
            borderRadius: '0.5rem',
            borderLeft: '4px solid #d97706',
            backgroundColor: 'rgba(245, 158, 11, 0.08)',
            padding: '0.65rem 0.75rem',
            fontSize: '0.78rem',
            color: 'var(--text, #0f172a)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600, marginBottom: '0.2rem' }}>
            <AlertCircle size={14} style={{ color: '#d97706' }} aria-hidden="true" />
            <span>Explanatory Citizen Tip (Not an Official Requirement)</span>
          </div>
          <p style={{ margin: 0, lineHeight: 1.45 }}>
            {authority.editorialGuidance}
          </p>
        </div>
      )}

      {/* Maintainer Notes */}
      {authority.maintainerNotes && (
        <div
          style={{
            borderRadius: '0.5rem',
            borderLeft: '4px solid #64748b',
            backgroundColor: 'var(--surface-raised, #f8fafc)',
            padding: '0.6rem 0.75rem',
            fontSize: '0.76rem',
            color: 'var(--text-secondary, #475569)',
          }}
        >
          <strong style={{ color: 'var(--text, #0f172a)' }}>Maintainer Note:</strong> {authority.maintainerNotes}
        </div>
      )}

      {/* Source Provenance Block */}
      <div
        style={{
          borderRadius: '0.5rem',
          border: '1px solid var(--border-color, #e2e8f0)',
          backgroundColor: 'var(--surface-raised, #f8fafc)',
          padding: '0.65rem 0.75rem',
          fontSize: '0.74rem',
          color: 'var(--text-secondary, #475569)',
          display: 'grid',
          gap: '0.2rem',
        }}
      >
        <div>
          <strong>Source Title:</strong> {meta.sourceTitle || 'Official Water Supply Charter'}
        </div>
        <div>
          <strong>Issuing Authority:</strong> {meta.issuingAuthority || authority.managingAuthority}
        </div>
        <div>
          <strong>Jurisdiction:</strong> {jurisdictionDisplay}
        </div>
        <div>
          <strong>Published:</strong> {formattedPubDate || 'Unavailable'} • <strong>Effective:</strong> {formattedEffectiveDate || 'Unavailable'} • <strong>Last Verified:</strong> {formattedVerifiedDate || 'Unavailable'} • <strong>Freshness Window:</strong> {freshness.intervalDays} days ({freshness.volatility})
        </div>
        {safeSourceUrl && (
          <div>
            <a
              href={safeSourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.25rem',
                color: 'var(--primary, #1d4ed8)',
                textDecoration: 'underline',
              }}
            >
              <span>View Authoritative Source (leaves Civic Help Setu)</span>
              <ExternalLink size={11} aria-hidden="true" />
            </a>
          </div>
        )}
      </div>

      {/* Wards Tag List */}
      <div>
        <span style={{ display: 'block', fontSize: '0.74rem', fontWeight: 600, color: 'var(--text-secondary, #475569)', marginBottom: '0.3rem' }}>
          Covered Wards / Zones:
        </span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
          {authority.wards.slice(0, 5).map((w, idx) => (
            <span
              key={idx}
              style={{
                fontSize: '0.74rem',
                backgroundColor: 'var(--surface-raised, #f1f5f9)',
                color: 'var(--text-secondary, #475569)',
                padding: '0.15rem 0.45rem',
                borderRadius: '0.25rem',
              }}
            >
              {w}
            </span>
          ))}
          {authority.wards.length > 5 && (
            <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary, #475569)', alignSelf: 'center' }}>
              +{authority.wards.length - 5} more wards
            </span>
          )}
        </div>
      </div>

      {/* Card Actions */}
      <div
        style={{
          marginTop: 'auto',
          paddingTop: '0.75rem',
          borderTop: '1px solid var(--border-color, #e2e8f0)',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.5rem',
          alignItems: 'center',
        }}
      >
        <button
          type="button"
          onClick={() => onLogRequest(authority)}
          className="btn btn-primary"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            padding: '0.45rem 0.8rem',
            borderRadius: '0.5rem',
            fontSize: '0.82rem',
            fontWeight: 500,
            cursor: 'pointer',
          }}
        >
          <BookmarkCheck size={15} aria-hidden="true" />
          <span>Log / Track Request</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenChecklist(authority)}
          className="btn btn-secondary"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            padding: '0.45rem 0.8rem',
            borderRadius: '0.5rem',
            fontSize: '0.82rem',
            fontWeight: 500,
            cursor: 'pointer',
          }}
        >
          <FileText size={15} aria-hidden="true" />
          <span>Prep Checklist</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenEscalation(authority)}
          className="btn btn-secondary"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            padding: '0.45rem 0.8rem',
            borderRadius: '0.5rem',
            fontSize: '0.82rem',
            fontWeight: 500,
            cursor: 'pointer',
          }}
        >
          <Send size={15} aria-hidden="true" />
          <span>Non-Delivery Escalation</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenReport(authority)}
          style={{
            marginLeft: 'auto',
            background: 'none',
            border: 'none',
            color: 'var(--text-secondary, #475569)',
            fontSize: '0.78rem',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.25rem',
            cursor: 'pointer',
            padding: '0.4rem',
            textDecoration: 'underline',
          }}
          title="Report missed delivery, irregularity, or directory correction"
        >
          <Flag size={14} aria-hidden="true" />
          <span>Report Observation</span>
        </button>
      </div>
    </article>
  );
}
