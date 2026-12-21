import { X } from 'lucide-react';

const MobileDrawerCloseControl = ({ onClose }) => (
  <div className="mobile-drawer-close-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', paddingBottom: '0.65rem', borderBottom: '1px solid var(--border-main)' }}>
    <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
      Navigation
    </span>
    <button
      type="button"
      onClick={onClose}
      aria-label="Close navigation menu"
      title="Close navigation menu"
      style={{
        minWidth: '44px',
        minHeight: '44px',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: '0.65rem',
        border: '1px solid var(--border-main)',
        background: 'var(--glass-bg)',
        color: 'var(--text-primary)',
        cursor: 'pointer',
      }}
    >
      <X size={20} aria-hidden="true" />
    </button>
  </div>
);

export default MobileDrawerCloseControl;
