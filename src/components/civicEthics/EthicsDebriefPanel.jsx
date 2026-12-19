import { AlertTriangle, RotateCcw, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { computePrincipleSummary } from '../../services/civicEthicsService';
import EthicsProvenancePanel from './EthicsProvenancePanel';

export default function EthicsDebriefPanel({
  scenario,
  session,
  isPlainLanguage = false,
  onRestart,
}) {
  const summary = computePrincipleSummary(scenario, session);
  const sourceById = Object.fromEntries((scenario.sources || []).map((s) => [s.id, s]));

  return (
    <section className="ethics-sim__debrief" aria-label="Learning debrief">
      <div className="ethics-sim__card ethics-sim__card--highlight">
        <div className="ethics-sim__header-row">
          <div>
            <span className="ethics-sim__eyebrow">Non-competitive learning feedback</span>
            <h2 className="ethics-sim__section-title">Decision Reflection: {scenario.title}</h2>
          </div>
          <span className="ethics-sim__meta-pill">
            Balance index: {summary.totalScore} / {summary.totalMax} ({summary.overallPercent}%)
          </span>
        </div>
        <p className="ethics-sim__lead">{summary.learningTakeaway}</p>
        <div className="ethics-sim__banner ethics-sim__banner--warn" role="note">
          <ShieldCheck size={16} aria-hidden="true" />
          <span>{summary.disclaimer}</span>
        </div>
      </div>

      <div className="ethics-sim__card">
        <h3 className="ethics-sim__subhead">Competing Principles Breakdown</h3>
        <div className="ethics-sim__principle-grid">
          {summary.breakdown.map((item) => (
            <div key={item.key} className="ethics-sim__principle-card">
              <div className="ethics-sim__principle-head">
                <strong>{isPlainLanguage ? item.plainLabel : item.label}</strong>
                <span>
                  {item.score} / {item.max}
                </span>
              </div>
              <div
                className="ethics-sim__meter"
                role="progressbar"
                aria-valuenow={item.percentage}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${item.label} reflection meter`}
              >
                <div className="ethics-sim__meter-fill" style={{ width: `${item.percentage}%` }} />
              </div>
              <p className="ethics-sim__muted">{item.reflection}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="ethics-sim__card">
        <h3 className="ethics-sim__subhead">Reasoning &amp; Evidence Behind Every Decision</h3>
        <ol className="ethics-sim__evidence-list">
          {summary.evidenceTrail.map((entry, idx) => (
            <li key={`${entry.nodeId}-${entry.fieldId || entry.choiceId || idx}`} className="ethics-sim__evidence-item">
              <strong>{entry.label}</strong>
              <p>{entry.rationale}</p>
              <p className="ethics-sim__muted">
                <strong>Evidence:</strong> {entry.evidence}
              </p>
              {entry.sourceIds?.length > 0 && (
                <p className="ethics-sim__source-tags">
                  References:{' '}
                  {entry.sourceIds.map((sid) => {
                    const src = sourceById[sid];
                    if (!src) return null;
                    return (
                      <span key={sid} className="ethics-sim__source-chip">
                        {src.verificationStatus !== 'verified' && (
                          <AlertTriangle size={12} aria-hidden="true" />
                        )}
                        {src.title}
                      </span>
                    );
                  })}
                </p>
              )}
            </li>
          ))}
        </ol>
      </div>

      <EthicsProvenancePanel
        sources={scenario.sources}
        jurisdiction={scenario.jurisdiction}
        effectiveDate={scenario.effectiveDate}
      />

      <div className="ethics-sim__submit-row">
        <button type="button" className="ethics-sim__primary-btn" onClick={onRestart}>
          <RotateCcw size={16} aria-hidden="true" /> Replay this level
        </button>
        <Link to="/learn/civic-ethics-dilemma-simulator" className="ethics-sim__secondary-btn">
          Choose another scenario
        </Link>
      </div>
    </section>
  );
}
