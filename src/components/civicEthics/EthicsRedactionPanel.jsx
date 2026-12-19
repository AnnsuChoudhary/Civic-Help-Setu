import { REDACTION_ACTION_KEYS, REDACTION_ACTIONS } from '../../data/civicEthicsScenarios';

export default function EthicsRedactionPanel({
  node,
  selections = {},
  onSelect,
  onSubmit,
  isReady,
  isPlainLanguage = false,
}) {
  return (
    <div className="ethics-sim__redaction-grid">
      {node.fields.map((field) => {
        const chosen = selections[field.id] || '';
        const previewEvaluation = chosen ? field.actionEvaluations?.[chosen] : null;
        return (
          <fieldset key={field.id} className="ethics-sim__field-card">
            <legend className="ethics-sim__field-legend">{field.label}</legend>
            <p className="ethics-sim__sample-value">
              <span className="ethics-sim__muted">Synthetic sample value:</span>{' '}
              <code>{field.sampleValue}</code>
            </p>
            <div
              className="ethics-sim__action-row"
              role="radiogroup"
              aria-label={`Release decision for ${field.label}`}
            >
              {REDACTION_ACTION_KEYS.map((actionKey) => {
                const action = REDACTION_ACTIONS[actionKey];
                const selected = chosen === actionKey;
                return (
                  <button
                    key={actionKey}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={`ethics-sim__action-btn${selected ? ' is-selected' : ''}`}
                    onClick={() => onSelect(field.id, actionKey)}
                  >
                    {isPlainLanguage ? action.plainLabel : action.label}
                  </button>
                );
              })}
            </div>
            {previewEvaluation && (
              <p className="ethics-sim__inline-rationale" role="status" aria-live="polite">
                <strong>Why this matters:</strong> {previewEvaluation.rationale}
              </p>
            )}
          </fieldset>
        );
      })}
      <div className="ethics-sim__submit-row">
        <button
          type="button"
          className="ethics-sim__primary-btn"
          disabled={!isReady}
          onClick={onSubmit}
        >
          {isReady ? 'Review my decisions & view debrief' : 'Select an action for every field to continue'}
        </button>
      </div>
    </div>
  );
}
