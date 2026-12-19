import {
  CheckCircle2,
  FileSearch,
  FolderOpen,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';

/**
 * Displays the live, evolving synthetic RTI Request Draft alongside deterministic
 * framing checks and interactive Department File-Room Clues.
 */
export default function RtiDraftPreview({
  level,
  levelState,
  currentNode,
  onInspectClue,
  t = (_k, fb) => fb,
}) {
  const draft = levelState?.draftState || {};
  const checks = draft.readinessChecks || {};
  const clues = currentNode?.clues || [];
  const inspectedClues = levelState?.inspectedClues || {};

  const checkItems = [
    {
      key: 'recordSeeking',
      label: t('rtiStudio.checkRecordSeeking', 'Asks for existing material records (Sec. 2(f))'),
      passed: Boolean(checks.recordSeeking),
    },
    {
      key: 'noExplanationDemand',
      label: t('rtiStudio.checkNoExplanation', 'Avoids "why" / opinion creation demands'),
      passed: Boolean(checks.noExplanationDemand),
    },
    {
      key: 'boundedScope',
      label: t('rtiStudio.checkBoundedScope', 'Narrow ward, subject & date range (Sec. 7(9))'),
      passed: Boolean(checks.boundedScope),
    },
    {
      key: 'custodianMatched',
      label: t('rtiStudio.checkCustodian', 'Addressed to likely custodian PIO (Sec. 6(1))'),
      passed: Boolean(checks.custodianMatched),
    },
    {
      key: 'piiSafe',
      label: t('rtiStudio.checkPiiSafe', 'Zero sensitive PII / Sec. 10 severability applied'),
      passed: Boolean(checks.piiSafe),
    },
  ];

  const passedCount = checkItems.filter((item) => item.passed).length;

  return (
    <aside
      className="rti-draft-column"
      aria-label={t('rtiStudio.draftPreviewAria', 'Live RTI Request Draft & File-Room Clues')}
    >
      <section className="rti-panel rti-draft-panel" aria-labelledby="rti-draft-heading">
        <div className="rti-panel__header">
          <h2 id="rti-draft-heading" className="rti-panel__title">
            <FileSearch size={18} aria-hidden="true" />
            <span>{t('rtiStudio.draftBuilderTitle', 'Live Synthetic RTI Draft')}</span>
          </h2>
          <span className="rti-meta-pill">
            {passedCount}/{checkItems.length} {t('rtiStudio.checksMet', 'Checks Met')}
          </span>
        </div>

        <p className="rti-draft-dept">
          <strong>{t('rtiStudio.departmentLabel', 'Fictional Authority')}:</strong>{' '}
          {level?.syntheticDepartment}
        </p>

        <dl className="rti-draft-fields">
          <div className="rti-draft-field">
            <dt>{t('rtiStudio.custodianField', 'To (Custodian PIO)')}</dt>
            <dd>{draft.custodian || 'Pending'}</dd>
          </div>
          <div className="rti-draft-field">
            <dt>{t('rtiStudio.scopeField', 'Subject & Narrowed Scope')}</dt>
            <dd>{draft.scopeNote || 'Pending'}</dd>
          </div>
          <div className="rti-draft-field">
            <dt>{t('rtiStudio.timeWindowField', 'Time Window')}</dt>
            <dd>{draft.timeWindow || 'Unspecified'}</dd>
          </div>
          <div className="rti-draft-field">
            <dt>{t('rtiStudio.recordsField', 'Specific Records Requested')}</dt>
            <dd>
              <ul className="rti-draft-record-list">
                {(draft.recordTypes || []).map((rec, idx) => (
                  <li key={`${rec}-${idx}`}>{rec}</li>
                ))}
              </ul>
            </dd>
          </div>
          <div className="rti-draft-field">
            <dt>{t('rtiStudio.severabilityField', 'Privacy & Severability')}</dt>
            <dd>{draft.severabilityNote}</dd>
          </div>
        </dl>

        <div className="rti-readiness-box">
          <h3>{t('rtiStudio.readinessHeading', 'Deterministic Draft Readiness Checks')}</h3>
          <ul className="rti-readiness-list">
            {checkItems.map((item) => (
              <li
                key={item.key}
                className={`rti-readiness-item ${
                  item.passed ? 'rti-readiness-item--pass' : 'rti-readiness-item--pending'
                }`}
              >
                {item.passed ? (
                  <CheckCircle2 size={15} aria-hidden="true" />
                ) : (
                  <AlertCircle size={15} aria-hidden="true" />
                )}
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {clues.length > 0 && (
        <section className="rti-panel rti-clues-panel" aria-labelledby="rti-clues-heading">
          <div className="rti-panel__header">
            <h2 id="rti-clues-heading" className="rti-panel__title">
              <FolderOpen size={18} aria-hidden="true" />
              <span>{t('rtiStudio.cluesHeading', 'Department File-Room Clues')}</span>
            </h2>
            <span className="rti-meta-pill">
              <ShieldCheck size={13} aria-hidden="true" />
              <span>{t('rtiStudio.syntheticOnlyPill', 'Fictional Records')}</span>
            </span>
          </div>

          <p className="rti-clues-intro">
            {t(
              'rtiStudio.cluesIntro',
              'Inspect which registers or offices hold material files before picking your framing.'
            )}
          </p>

          <div className="rti-clues-list">
            {clues.map((clue) => {
              const isOpen = Boolean(inspectedClues[clue.id]);
              return (
                <div key={clue.id} className="rti-clue-card">
                  <button
                    type="button"
                    className="rti-clue-toggle"
                    aria-expanded={isOpen}
                    aria-controls={`clue-detail-${clue.id}`}
                    onClick={() => onInspectClue?.(clue.id)}
                  >
                    <span>{clue.title}</span>
                    <span className="rti-clue-toggle__state">
                      {isOpen
                        ? t('rtiStudio.clueInspected', 'Inspected')
                        : t('rtiStudio.inspectClue', 'Inspect File Note')}
                    </span>
                  </button>
                  {isOpen && (
                    <p id={`clue-detail-${clue.id}`} className="rti-clue-detail">
                      {clue.detail}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </aside>
  );
}
