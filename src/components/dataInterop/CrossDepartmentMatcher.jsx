import { BookOpen, CheckCircle2, GitCompare, Info, Table2 } from 'lucide-react';
import {
  DISTINCT_NO_MATCH_ID,
  evaluateRecordMatches,
  evaluateSchemaMappings,
} from '../../services/dataInteropQuestService.js';

export default function CrossDepartmentMatcher({
  scenario,
  session,
  isPlainLanguage = false,
  onSelectMatch,
  onSelectSchemaMapping,
  readOnly = false,
}) {
  if (!scenario?.datasetView) return null;

  const {
    leftDepartmentName,
    rightDepartmentName,
    leftRecords = [],
    rightRecords = [],
    schemaMappings = [],
  } = scenario.datasetView;

  const matchEval = evaluateRecordMatches(scenario, session?.matchSelections || {});
  const schemaEval = evaluateSchemaMappings(scenario, session?.schemaSelections || {});
  const evalByLeftId = new Map(matchEval.items.map((item) => [item.leftId, item]));
  const schemaEvalById = new Map(schemaEval.items.map((item) => [item.id, item]));

  return (
    <div className="diq-matcher-stack">
      <section className="diq-card" aria-labelledby="diq-registers-heading">
        <div className="diq-section-head">
          <div>
            <span className="diq-pill">
              <Table2 size={14} aria-hidden="true" />
              <span>Synthetic Non-Personal Department Registers</span>
            </span>
            <h3 id="diq-registers-heading" className="diq-subsection-title">
              Compare Records Across {leftDepartmentName} &amp; {rightDepartmentName}
            </h3>
          </div>
          <span className="diq-progress-chip">
            Matches: {matchEval.correctCount}/{matchEval.totalTargets} verified ({matchEval.earnedPoints}/
            {matchEval.maxPoints} pts)
          </span>
        </div>

        <div className="diq-dept-grid">
          <div className="diq-dept-column" aria-label={leftDepartmentName}>
            <h4 className="diq-dept-heading">{leftDepartmentName}</h4>
            <ul className="diq-record-list">
              {leftRecords.map((rec) => (
                <li key={rec.recordId} className="diq-record-card">
                  <div className="diq-record-id-row">
                    <code className="diq-id-code">{rec.recordId}</code>
                  </div>
                  <dl className="diq-attr-list">
                    {Object.entries(rec.attributes || {}).map(([k, v]) => (
                      <div key={k} className="diq-attr-row">
                        <dt>{k}</dt>
                        <dd>{String(v)}</dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </ul>
          </div>

          <div className="diq-dept-column" aria-label={rightDepartmentName}>
            <h4 className="diq-dept-heading">{rightDepartmentName}</h4>
            <ul className="diq-record-list">
              {rightRecords.map((rec) => (
                <li key={rec.recordId} className="diq-record-card">
                  <div className="diq-record-id-row">
                    <code className="diq-id-code">{rec.recordId}</code>
                  </div>
                  <dl className="diq-attr-list">
                    {Object.entries(rec.attributes || {}).map(([k, v]) => (
                      <div key={k} className="diq-attr-row">
                        <dt>{k}</dt>
                        <dd>{String(v)}</dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="diq-card" aria-labelledby="diq-match-controls-heading">
        <div className="diq-section-head">
          <div>
            <span className="diq-pill">
              <GitCompare size={14} aria-hidden="true" />
              <span>Record Matching &amp; Duplicate Resolution</span>
            </span>
            <h3 id="diq-match-controls-heading" className="diq-subsection-title">
              Match Each {leftDepartmentName} Record
            </h3>
          </div>
        </div>

        <div className="diq-match-rows">
          {leftRecords.map((rec) => {
            const evalItem = evalByLeftId.get(rec.recordId);
            const selectedVal = session?.matchSelections?.[rec.recordId] || '';
            const selectId = `diq-match-${rec.recordId}`;

            return (
              <div key={rec.recordId} className="diq-match-row">
                <div className="diq-match-control-row">
                  <label htmlFor={selectId} className="diq-match-label">
                    Match for <code className="diq-id-code">{rec.recordId}</code>
                  </label>
                  <select
                    id={selectId}
                    className="diq-select diq-select--wide"
                    value={selectedVal}
                    disabled={readOnly}
                    onChange={(e) => onSelectMatch?.(rec.recordId, e.target.value)}
                  >
                    <option value="">-- Select candidate record or Distinct --</option>
                    {rightRecords.map((r) => (
                      <option key={r.recordId} value={r.recordId}>
                        {r.recordId}
                      </option>
                    ))}
                    <option value={DISTINCT_NO_MATCH_ID}>
                      Distinct Record / Do Not Merge (No Match)
                    </option>
                  </select>
                </div>

                {evalItem?.isAnswered && (
                  <div
                    className={`diq-feedback-box ${evalItem.isCorrect ? 'is-good' : 'is-review'}`}
                    role="status"
                    aria-live="polite"
                  >
                    <div className="diq-feedback-title">
                      {evalItem.isCorrect ? (
                        <CheckCircle2 size={16} aria-hidden="true" />
                      ) : (
                        <Info size={16} aria-hidden="true" />
                      )}
                      <strong>
                        {evalItem.isCorrect
                          ? `Verified Match Reasoning (+${evalItem.points} practice pts)`
                          : 'Needs Cross-Check (0 pts — untimed, adjust freely)'}
                      </strong>
                    </div>
                    <p>
                      {evalItem.isCorrect || session?.mode === 'guided_review'
                        ? evalItem.explanation
                        : isPlainLanguage && evalItem.plainLanguageHint
                          ? evalItem.plainLanguageHint
                          : evalItem.plainLanguageHint || evalItem.explanation}
                    </p>
                    {(evalItem.isCorrect || session?.mode === 'guided_review') && (
                      <p className="diq-citation">
                        <BookOpen size={13} aria-hidden="true" />
                        <span>{evalItem.citation}</span>
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {schemaMappings.length > 0 && (
        <section className="diq-card" aria-labelledby="diq-schema-map-heading">
          <div className="diq-section-head">
            <div>
              <span className="diq-pill">Schema Mapping</span>
              <h3 id="diq-schema-map-heading" className="diq-subsection-title">
                Map Department Columns to Canonical Schema Fields
              </h3>
            </div>
            <span className="diq-progress-chip">
              Mappings: {schemaEval.correctCount}/{schemaEval.totalMappings} ({schemaEval.earnedPoints}/
              {schemaEval.maxPoints} pts)
            </span>
          </div>

          <div className="diq-schema-list">
            {schemaMappings.map((mapping) => {
              const sEval = schemaEvalById.get(mapping.id);
              const selectedOpt = session?.schemaSelections?.[mapping.id] || '';
              return (
                <fieldset key={mapping.id} className="diq-schema-fieldset">
                  <legend className="diq-schema-legend">
                    Source field: <code className="diq-id-code">{mapping.sourceField}</code>
                  </legend>
                  <div className="diq-options-list">
                    {mapping.options.map((opt) => {
                      const checked = selectedOpt === opt.id;
                      return (
                        <label
                          key={opt.id}
                          className={`diq-option-card ${checked ? 'is-selected' : ''}`}
                        >
                          <input
                            type="radio"
                            name={`diq-schema-${mapping.id}`}
                            value={opt.id}
                            checked={checked}
                            disabled={readOnly}
                            onChange={() => onSelectSchemaMapping?.(mapping.id, opt.id)}
                          />
                          <span>{opt.label}</span>
                        </label>
                      );
                    })}
                  </div>

                  {sEval?.isAnswered && (
                    <div
                      className={`diq-feedback-box ${sEval.isCorrect ? 'is-good' : 'is-review'}`}
                      role="status"
                      aria-live="polite"
                    >
                      <div className="diq-feedback-title">
                        {sEval.isCorrect ? (
                          <CheckCircle2 size={16} aria-hidden="true" />
                        ) : (
                          <Info size={16} aria-hidden="true" />
                        )}
                        <strong>
                          {sEval.isCorrect
                            ? `Canonical Mapping Confirmed (+${sEval.points} practice pts)`
                            : 'Check Unit / Attribute Semantics (0 pts — adjust freely)'}
                        </strong>
                      </div>
                      <p>{sEval.explanation}</p>
                      <p className="diq-citation">
                        <BookOpen size={13} aria-hidden="true" />
                        <span>{sEval.citation}</span>
                      </p>
                    </div>
                  )}
                </fieldset>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
