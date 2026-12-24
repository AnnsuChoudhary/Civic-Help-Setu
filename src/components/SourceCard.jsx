import React from 'react';
import { ExternalLink, CheckCircle2, ShieldCheck, Lock } from 'lucide-react';
import { inspectOfficialSource } from '../services/sourceVerificationService';
import { safeHttpUrl } from '../utils/safeContent';
import './SourceCard.css';

const SourceCard = ({ source }) => {
  const inspected = inspectOfficialSource(source);

  if (!inspected.isValid) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '1.25rem',
          borderRadius: '1rem',
          background: 'var(--glass-bg-subtle)',
          border: '1px dashed var(--border-main)',
          color: 'var(--text-tertiary)',
          fontSize: '0.9rem',
        }}
      >
        <span>{inspected.name || 'Resource Link Unavailable'}</span>
      </div>
    );
  }

  return (
    <a
      className="source-card-link"
      href={safeHttpUrl(inspected.cleanUrl) || undefined}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Official resource: ${inspected.name} (opens in new tab)`}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '1.25rem',
        borderRadius: '1rem',
        textDecoration: 'none',
        transition: 'border-color 0.18s ease, background-color 0.18s ease, box-shadow 0.18s ease',
        gap: '1rem',
        minWidth: 0,
        overflowWrap: 'anywhere',
        background: 'var(--glass-bg-subtle)',
        border: '1px solid var(--border-main)',
      }}
      onMouseOver={(e) => {
        e.currentTarget.style.background = 'var(--glass-bg)';
        e.currentTarget.style.borderColor = 'var(--accent-main, var(--border-light))';
      }}
      onMouseOut={(e) => {
        e.currentTarget.style.background = 'var(--glass-bg-subtle)';
        e.currentTarget.style.borderColor = 'var(--border-main)';
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
        {inspected.isGovDomain ? (
          <ShieldCheck size={20} color="#10b981" />
        ) : inspected.verified ? (
          <CheckCircle2 size={20} color="var(--success, #10b981)" />
        ) : (
          <ExternalLink size={20} color="var(--text-tertiary)" />
        )}
        <div>
          <span style={{ fontWeight: '600', color: 'var(--text-primary)', fontSize: '0.95rem', display: 'block' }}>
            {inspected.name}
          </span>
          {inspected.domain && (
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', fontFamily: 'monospace' }}>
              {inspected.domain}
            </span>
          )}
          <span style={{display:'block',marginTop:'.2rem',color:'var(--text-secondary)',fontSize:'.72rem',lineHeight:1.4}}>
            {inspected.isGovDomain
              ? 'Government domain · opens official source in a new tab'
              : inspected.verified
                ? 'Reviewed reference · opens source in a new tab'
                : 'External reference · check the issuing organisation before relying on it'}
          </span>
          <span className="sr-only">
            Link destination: {inspected.domain || 'external website'}. Opens in a new browser tab.
          </span>
        </div>
      </div>
      <span className="source-card-link__open" aria-hidden="true"><ExternalLink size={16} color="var(--text-tertiary)" /></span>
    </a>
  );
};

export default SourceCard;
