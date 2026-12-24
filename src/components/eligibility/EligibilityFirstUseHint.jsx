import { Info, ClipboardList, ShieldCheck } from 'lucide-react';

const EligibilityFirstUseHint = () => (
  <aside
    className="eligibility-first-use-hint"
    aria-labelledby="eligibility-first-use-title"
    style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 13rem), 1fr))',
      gap: '1rem',
      margin: '0 auto 1.75rem',
      padding: '1rem 1.15rem',
      maxWidth: '900px',
      border: '1px solid var(--border-main)',
      borderRadius: '0.85rem',
      background: 'var(--glass-bg)',
    }}
  >
    <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
      <Info size={18} aria-hidden="true" color="var(--accent-main)" />
      <h2 id="eligibility-first-use-title" style={{ margin: 0, fontSize: '0.95rem' }}>Before you begin</h2>
    </div>
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem' }}>
      <ClipboardList size={18} aria-hidden="true" />
      <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.82rem', lineHeight: 1.55 }}>
        Answer questions about age, income, location, work, and documents. You can review your answers before checking.
      </p>
    </div>
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem' }}>
      <ShieldCheck size={18} aria-hidden="true" />
      <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.82rem', lineHeight: 1.55 }}>
        Results are indicative guidance, not an official decision. Confirm current rules and documents with the responsible authority.
      </p>
    </div>
  </aside>
);

export default EligibilityFirstUseHint;
