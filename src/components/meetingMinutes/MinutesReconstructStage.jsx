import { CheckCircle2, Info } from 'lucide-react';
import { OUTCOME_STATUS_IDS, OUTCOME_STATUSES } from '../../services/meetingMinutesSchemas.js';
import { evaluateReconstruction, selectPlainOrStandard } from '../../services/meetingMinutesGameService.js';

export default function MinutesReconstructStage({
  scenario,
  itemStatuses = {},
  itemCitations = {},
  reconstructionChecked = false,
  isPlainLanguage = false,
  onSelectItemStatus,
  onToggleItemCitation,
  onCheckReconstruction,
  onPrevStage,
  onNextStage,
}) {
  const items = Array.isArray(scenario?.reconstructionItems) ? scenario.reconstructionItems : [];
  const records = Array.isArray(scenario?.records) ? scenario.records : [];
  const evalResult = evaluateReconstruction(scenario, itemStatuses, itemCitations);

  const allAnswered = items.every(
    (item) =>
      Boolean(itemStatuses?.[item.id]) &&
      Array.isArray(itemCitations?.[item.id]) &&
      itemCitations[item.id].length > 0
  );

  return (
    <div className="mmr-stage-body">
      <p className="mmr-stage-intro">
        {isPlainLanguage
          ? 'For each topic below, choose whether it was Decided, Still Pending, or Not Passed, then tick the exact meeting paper(s) that prove your answer.'
          : 'For each agenda item or claim below, classify its official status (Decided, Pending, or Not Adopted) and cite the supporting record(s) from the meeting bundle.'}
      </p>

      <div className="mmr-items-stack">
        {items.map((item, idx) => {
          const chosenStatus = itemStatuses?.[item.id] || '';
          const citedSet = new Set(itemCitations?.[item.id] || []);
          const itemEval = evalResult.itemResults.find((r) => r.itemId === item.id);

          return (
            <section
              key={item.id}
              className="mmr-item-card"
              aria-labelledby={`mmr-item-title-${item.id}`}
            >
              <h3 id={`mmr-item-title-${item.id}`} className="mmr-item-title">
                Item {idx + 1}: {selectPlainOrStandard(item.prompt, item.plainPrompt, isPlainLanguage)}
              </h3>

              <fieldset className="mmr-fieldset">
                <legend className="mmr-legend">1. What is the official status?</legend>
                <div className="mmr-radio-grid">
                  {OUTCOME_STATUS_IDS.map((statusId) => {
                    const meta = OUTCOME_STATUSES[statusId];
                    const inputId = `mmr-status-${item.id}-${statusId}`;
                    const checked = chosenStatus === statusId;
                    return (
                      <label
                        key={statusId}
                        htmlFor={inputId}
                        className={`mmr-choice-card${checked ? ' mmr-choice-card--selected' : ''}`}
                      >
                        <input
                          id={inputId}
                          type="radio"
                          name={`mmr-status-${item.id}`}
                          value={statusId}
                          checked={checked}
                          onChange={() => onSelectItemStatus(item.id, statusId)}
                        />
                        <div>
                          <strong>
                            {selectPlainOrStandard(meta.label, meta.plainLabel, isPlainLanguage)}
                          </strong>
                          <p className="mmr-choice-desc">{meta.shortDescription}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset className="mmr-fieldset">
                <legend className="mmr-legend">
                  2. Which record(s) prove this conclusion?
                </legend>
                <div className="mmr-citation-grid">
                  {records.map((rec) => {
                    const chkId = `mmr-cite-${item.id}-${rec.id}`;
                    const checked = citedSet.has(rec.id);
                    return (
                      <label
                        key={rec.id}
                        htmlFor={chkId}
                        className={`mmr-check-pill${checked ? ' mmr-check-pill--selected' : ''}`}
                      >
                        <input
                          id={chkId}
                          type="checkbox"
                          checked={checked}
                          onChange={() => onToggleItemCitation(item.id, rec.id)}
                        />
                        <span>
                          <code>{rec.recordCode}</code> —{' '}
                          {selectPlainOrStandard(rec.title, rec.plainTitle, isPlainLanguage)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {reconstructionChecked && itemEval && (
                <div
                  className={`mmr-feedback-box ${
                    itemEval.statusCorrect && itemEval.exactCitation
                      ? 'mmr-feedback-box--success'
                      : 'mmr-feedback-box--info'
                  }`}
                  role="status"
                >
                  <p>
                    {itemEval.statusCorrect ? (
                      <CheckCircle2 size={16} aria-hidden="true" className="mmr-inline-icon" />
                    ) : (
                      <Info size={16} aria-hidden="true" className="mmr-inline-icon" />
                    )}
                    <strong>
                      Status check:{' '}
                      {itemEval.statusCorrect
                        ? 'Matches record'
                        : `Expected ${OUTCOME_STATUSES[item.correctStatus]?.label}`}
                    </strong>{' '}
                    —{' '}
                    {selectPlainOrStandard(
                      itemEval.statusFeedback,
                      itemEval.plainStatusFeedback,
                      isPlainLanguage
                    )}
                  </p>
                  <p className="mmr-feedback-sub">
                    <strong>Evidence citation check:</strong> {itemEval.citationFeedback}
                  </p>
                </div>
              )}
            </section>
          );
        })}
      </div>

      <div className="mmr-stage-actions">
        <button type="button" className="mmr-btn mmr-btn--ghost" onClick={onPrevStage}>
          Back to Records
        </button>
        <button
          type="button"
          className="mmr-btn mmr-btn--secondary"
          disabled={!allAnswered}
          onClick={onCheckReconstruction}
        >
          Check Reasoning &amp; Evidence
        </button>
        <button
          type="button"
          className="mmr-btn mmr-btn--primary"
          disabled={!allAnswered}
          onClick={onNextStage}
        >
          Continue to Step 3: Follow-Up Branch
        </button>
      </div>
    </div>
  );
}
