import { Info } from 'lucide-react';
import './PlatformGuidanceNotice.css';

/** Clarifies the boundary between platform information and official decisions. */
export default function PlatformGuidanceNotice() {
  return (
    <aside
      role="note"
      data-notice-tone="neutral"
      aria-label="Guidance and official decisions"
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: '0.65rem',
        margin: '0.85rem 0',
        padding: '0.8rem 0.95rem',
        border: '1px solid var(--border-main)',
        borderLeft: '3px solid var(--accent-main)',
        borderRadius: '0.65rem',
        background: 'var(--bg-surface)',
        color: 'var(--text-secondary)',
        fontSize: '0.84rem',
        lineHeight: 1.55,
      }}
    >
      <Info size={17} aria-hidden="true" style={{ flexShrink: 0, marginTop: '0.1rem', color: 'var(--accent-main)' }} />
      <p style={{ margin: 0 }}>
        <strong id="platform-guidance-notice-title" style={{ color: 'var(--text-primary)' }}>Guidance, not an official decision.</strong>{' '}
        Civic Help Setu helps you understand a service and prepare your next steps. The responsible government department or authority alone confirms eligibility, accepts applications, and makes the final decision.
      </p>
    </aside>
  );
}
