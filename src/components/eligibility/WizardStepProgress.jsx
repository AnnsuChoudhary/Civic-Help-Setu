const DEFAULT_LABELS = ['Your profile', 'Your details', 'Your results'];

const WizardStepProgress = ({ currentStep = 1, totalSteps = 3, labels = DEFAULT_LABELS }) => {
  const parsedTotal = Number(totalSteps);
  const parsedCurrent = Number(currentStep);
  const safeTotal = Number.isFinite(parsedTotal)
    ? Math.min(12, Math.max(1, Math.floor(parsedTotal) || 1))
    : 1;
  const safeCurrent = Number.isFinite(parsedCurrent)
    ? Math.min(safeTotal, Math.max(1, Math.floor(parsedCurrent) || 1))
    : 1;
  const steps = Array.from({ length: safeTotal }, (_, index) => index + 1);
  const percent = Math.round((safeCurrent / safeTotal) * 100);

  return (
    <div className="wizard-step-progress" style={{ minWidth: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '0.5rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
        <span>Step {safeCurrent} of {safeTotal}</span>
        <span>{percent}% complete</span>
      </div>
      <ol aria-label="Form progress" style={{ display: 'grid', gridTemplateColumns: `repeat(${safeTotal}, minmax(0, 1fr))`, gap: '0.4rem', listStyle: 'none', padding: 0, margin: 0 }}>
        {steps.map((number) => {
          const status = number < safeCurrent ? 'completed' : number === safeCurrent ? 'current' : 'upcoming';
          const label = labels[number - 1] || `Step ${number}`;
          return (
            <li
              key={number}
              aria-current={status === 'current' ? 'step' : undefined}
              aria-label={`${label}: ${status}`}
              data-step-status={status}
              style={{ display: 'grid', gap: '0.3rem', minWidth: 0, textAlign: 'center' }}
            >
              <span aria-hidden="true" style={{
                display: 'block',
                height: '0.3rem',
                borderRadius: '999px',
                background: status === 'completed' ? 'var(--success, #16a34a)' : status === 'current' ? 'var(--accent-main)' : 'var(--border-main)',
              }} />
              <span style={{ fontSize: '0.68rem', lineHeight: 1.3, color: status === 'current' ? 'var(--text-primary)' : 'var(--text-secondary)', overflowWrap: 'anywhere' }}>
                {label}
              </span>
              <span style={{ fontSize: '0.62rem', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>{status}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

export default WizardStepProgress;
