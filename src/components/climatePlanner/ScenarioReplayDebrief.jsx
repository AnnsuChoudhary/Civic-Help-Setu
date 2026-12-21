import { useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  History,
  RotateCcw,
} from 'lucide-react';
import {
  DIMENSION_META,
  RESILIENCE_DIMENSIONS,
  resolveTextVariant,
} from '../../data/climatePlannerSchema';
import { ProvenanceAndSourcesPanel } from './ClimatePlannerBadges';

export default function ScenarioReplayDebrief({
  debrief,
  pack,
  isPlainLanguage = false,
  t = null,
  language = 'en',
  referenceDate = new Date(),
  onReplayFromStart,
  onSwitchToNextScenario,
}) {
  const frames = debrief?.replayFrames || [];
  const [frameIndex, setFrameIndex] = useState(() => Math.max(0, frames.length - 1));
  const clampedIndex = Math.min(Math.max(0, frameIndex), Math.max(0, frames.length - 1));
  const activeFrame = frames[clampedIndex] || null;

  return (
    <section className="ctp-debrief" aria-label="Inclusive resilience debrief and scenario replay">
      <div className="ctp-card ctp-debrief__hero">
        <div className="ctp-debrief__summary-head">
          <div>
            <span className="ctp-pill ctp-pill--success">
              <Award size={14} aria-hidden="true" />
              <span>Untimed Practice Complete</span>
            </span>
            <h2>{debrief.learningBand}</h2>
            <p className="ctp-muted">
              Practice Score: <strong>{debrief.score} / {debrief.maxPossibleScore}</strong> •
              Average Resilience Index: <strong>{debrief.averageResilience}/100</strong>
            </p>
          </div>
          <div className="ctp-debrief__actions">
            <button
              type="button"
              className="ctp-btn ctp-btn--primary"
              onClick={onReplayFromStart}
            >
              <RotateCcw size={15} aria-hidden="true" />
              <span>Replay Ward Scenario</span>
            </button>
            {typeof onSwitchToNextScenario === 'function' && (
              <button
                type="button"
                className="ctp-btn ctp-btn--secondary"
                onClick={onSwitchToNextScenario}
              >
                <span>Try Another Ward</span>
              </button>
            )}
          </div>
        </div>

        <div className="ctp-notice ctp-notice--neutral" role="note">
          <CheckCircle2 size={16} aria-hidden="true" className="ctp-notice__icon" />
          <span>{debrief.nonInferenceDisclaimer}</span>
        </div>

        {/* Final 5-Dimension Resilience Grid */}
        <div className="ctp-final-metrics-grid">
          {RESILIENCE_DIMENSIONS.map((dim) => {
            const meta = DIMENSION_META[dim];
            const val = debrief.simulation?.metrics?.[dim] ?? 0;
            return (
              <div key={dim} className="ctp-stat-tile">
                <span className="ctp-stat-tile__label">
                  {isPlainLanguage ? meta.plainLabel : meta.label}
                </span>
                <strong className="ctp-stat-tile__value">{val}/100</strong>
              </div>
            );
          })}
        </div>

        {debrief.missingInterventionTypes.length > 0 && (
          <p className="ctp-small ctp-muted">
            <strong>Unplaced intervention categories:</strong>{' '}
            {debrief.missingInterventionTypes.join(', ')} — try replaying to test how combining all 5 categories shifts equity and access!
          </p>
        )}
      </div>

      {/* Interactive Scenario Replay Stepper */}
      {frames.length > 0 && activeFrame && (
        <div className="ctp-card ctp-replay-panel" role="region" aria-label="Scenario replay timeline">
          <div className="ctp-replay-panel__head">
            <h3 className="ctp-section-title">
              <History size={18} aria-hidden="true" />
              <span>Scenario Replay: Step-by-Step Decision &amp; Trade-Off Explorer</span>
            </h3>
            <div className="ctp-replay-controls">
              <button
                type="button"
                className="ctp-btn ctp-btn--secondary ctp-btn--sm"
                disabled={clampedIndex <= 0}
                onClick={() => setFrameIndex((i) => Math.max(0, i - 1))}
              >
                <ChevronLeft size={15} aria-hidden="true" />
                <span>Previous Step</span>
              </button>
              <span className="ctp-small ctp-replay-counter">
                Frame {clampedIndex + 1} of {frames.length}
              </span>
              <button
                type="button"
                className="ctp-btn ctp-btn--secondary ctp-btn--sm"
                disabled={clampedIndex >= frames.length - 1}
                onClick={() => setFrameIndex((i) => Math.min(frames.length - 1, i + 1))}
              >
                <span>Next Step</span>
                <ChevronRight size={15} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="ctp-replay-tabs" role="tablist" aria-label="Replay frames">
            {frames.map((frame, idx) => (
              <button
                key={`${frame.stageId}-${idx}`}
                type="button"
                role="tab"
                aria-selected={idx === clampedIndex}
                className={`ctp-replay-tab ${idx === clampedIndex ? 'ctp-replay-tab--active' : ''}`}
                onClick={() => setFrameIndex(idx)}
              >
                Step {frame.stepNumber}
              </button>
            ))}
          </div>

          <div className="ctp-replay-body">
            <h4>
              {resolveTextVariant(activeFrame.title, isPlainLanguage, t, language)}
            </h4>
            <p className="ctp-replay-choice">
              <strong>Selected Action: </strong>
              {resolveTextVariant(activeFrame.choiceLabel, isPlainLanguage, t, language)}
            </p>
            <p>
              <strong>Reasoning &amp; Evidence: </strong>
              {resolveTextVariant(activeFrame.reasoning, isPlainLanguage, t, language)}
            </p>
            <p className="ctp-muted">
              <strong>Trade-Off Explanation: </strong>
              {resolveTextVariant(activeFrame.tradeoffSummary, isPlainLanguage, t, language)}
            </p>
            {activeFrame.preferredOptionLabel && (
              <p className="ctp-small">
                <strong>Preferred Approach Reference: </strong>
                {resolveTextVariant(activeFrame.preferredOptionLabel, isPlainLanguage, t, language)}
              </p>
            )}

            <div className="ctp-replay-metrics">
              {RESILIENCE_DIMENSIONS.map((dim) => (
                <span key={dim} className="ctp-pill ctp-pill--neutral">
                  {DIMENSION_META[dim].plainLabel}: {activeFrame.metricsSnapshot?.[dim] ?? 0}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      <ProvenanceAndSourcesPanel
        provenance={debrief.provenance}
        sources={pack?.sources || {}}
        referenceDate={referenceDate}
        title="Official Standards & Flagged Field References Used in This Ward"
      />
    </section>
  );
}
