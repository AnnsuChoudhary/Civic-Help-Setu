import { AlertTriangle, CheckCircle2, FileSearch } from 'lucide-react';

export default function EscapeEvidenceLocker({
  scenario,
  inspectedClueIds = [],
  recommendedClueIds = [],
  isPlainLanguage = false,
  onInspectClue,
}) {
  const clues = Array.isArray(scenario?.clues) ? scenario.clues : [];
  const profile = scenario?.fictionalProfile;

  return (
    <aside className="ecr-card" aria-labelledby="ecr-evidence-heading">
      <div className="ecr-section-head">
        <h2 id="ecr-evidence-heading" className="ecr-h3">
          <FileSearch size={18} aria-hidden="true" />
          <span>{isPlainLanguage ? 'Case Clues & Papers (Fake Story)' : 'Case Dossier & Evidence Locker'}</span>
        </h2>
        <span className="ecr-pill ecr-pill-neutral">
          {inspectedClueIds.length}/{clues.length} {isPlainLanguage ? 'checked' : 'inspected'}
        </span>
      </div>

      {profile && (
        <div className="ecr-profile-box" role="note" aria-label="Fictional case profile">
          <p className="ecr-profile-line">
            <strong>{profile.residentName}</strong> · <span>{profile.caseCode}</span>
          </p>
          <p className="ecr-muted">{profile.locality}</p>
          <p className="ecr-muted">{profile.syntheticNotice}</p>
        </div>
      )}

      <ul className="ecr-clue-list">
        {clues.map((clue) => {
          const isInspected = inspectedClueIds.includes(clue.id);
          const isRecommended = recommendedClueIds.includes(clue.id);
          const title = isPlainLanguage ? clue.plainLanguageTitle : clue.title;
          const summary = isPlainLanguage ? clue.plainLanguageSummary : clue.summary;

          return (
            <li
              key={clue.id}
              className={`ecr-clue-item ${isRecommended ? 'is-recommended' : ''} ${isInspected ? 'is-inspected' : ''}`}
            >
              <div className="ecr-clue-header">
                <div className="ecr-clue-meta">
                  <span className="ecr-pill ecr-pill-tag">{clue.tag}</span>
                  {isRecommended && (
                    <span className="ecr-pill ecr-pill-accent">
                      {isPlainLanguage ? 'Helpful for this door' : 'Relevant to current door'}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn-secondary ecr-btn-sm"
                  aria-expanded={isInspected}
                  onClick={() => onInspectClue?.(clue.id)}
                >
                  {isInspected ? (
                    <>
                      <CheckCircle2 size={15} aria-hidden="true" />
                      <span>{isPlainLanguage ? 'Checked' : 'Inspected'}</span>
                    </>
                  ) : (
                    <span>{isPlainLanguage ? 'Open Clue' : 'Inspect Clue'}</span>
                  )}
                </button>
              </div>
              <h3 className="ecr-h4">{title}</h3>
              {isInspected ? (
                <div className="ecr-clue-body">
                  <p>{summary}</p>
                  {clue.redFlag && (
                    <p className="ecr-redflag">
                      <AlertTriangle size={15} aria-hidden="true" />
                      <span>
                        <strong>{isPlainLanguage ? 'Watch out:' : 'Red Flag:'}</strong> {clue.redFlag}
                      </span>
                    </p>
                  )}
                </div>
              ) : (
                <p className="ecr-muted">
                  {isPlainLanguage
                    ? 'Select Open Clue to read this fictional document.'
                    : 'Select Inspect Clue to examine this fictional artifact before deciding.'}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
