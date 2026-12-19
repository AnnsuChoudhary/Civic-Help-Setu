import {
  AlertCircle,
  CheckCircle2,
  Eye,
  FileText,
  Globe,
  ScanSearch,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { resolveTextVariant } from '../../data/captionQuestSchema.js';

const LANGUAGE_LABELS = Object.freeze({
  en: 'English',
  hi: 'हिन्दी (Hindi)',
  bn: 'বাংলা (Bengali)',
  ta: 'தமிழ் (Tamil)',
});

/**
 * Interactive preview of the synthetic public notice under repair, paired side-by-side
 * with Automated Accessibility Check findings and Human Review verification prompts.
 */
export default function NoticeRepairPreview({
  noticeArtifact,
  automatedCheckReport,
  humanReviewChecks = [],
  completedHumanChecks = [],
  onToggleHumanCheck,
  languagePreview = 'en',
  onChangeLanguagePreview,
  isPlainLanguage = false,
  t = (_k, fb) => fb,
}) {
  if (!noticeArtifact) return null;

  const equivalents = noticeArtifact.multilingualEquivalents || {};
  const availableLanguages = Object.keys(equivalents);
  const activeLanguageText = equivalents[languagePreview] || equivalents.en || '';

  return (
    <div className="ccq-workspace-split">
      {/* Left: Live Synthetic Notice Artifact Preview */}
      <section className="ccq-panel ccq-notice-preview" aria-labelledby="ccq-notice-preview-heading">
        <div className="ccq-panel__header">
          <h3 id="ccq-notice-preview-heading" className="ccq-panel__title">
            <FileText size={18} aria-hidden="true" />
            <span>{t('captionQuest.noticePreviewTitle', 'Sample Public Notice Draft (Live Repair View)')}</span>
          </h3>
          <span className="ccq-badge ccq-badge--synthetic">{noticeArtifact.noticeId}</span>
        </div>

        <div className="ccq-notice-meta">
          <span>
            <strong>Jurisdiction:</strong> {noticeArtifact.jurisdiction}
          </span>
          <span>
            <strong>Effective Date:</strong> {noticeArtifact.effectiveDate}
          </span>
        </div>

        <div className="ccq-notice-document" aria-label="Public notice structural preview">
          <h4 className="ccq-notice-doc-title">
            {resolveTextVariant(noticeArtifact.title, isPlainLanguage, t)}
          </h4>

          <ol className="ccq-block-list">
            {(noticeArtifact.blocks || []).map((blk, idx) => (
              <li
                key={blk.id}
                className={`ccq-notice-block ${
                  blk.visualBoldOnly ? 'ccq-notice-block--pseudo' : ''
                } ${blk.visualColumn?.includes('floated-first') ? 'ccq-notice-block--misordered' : ''}`}
              >
                <div className="ccq-notice-block__tag">
                  <span>DOM #{idx + 1}</span>
                  <span>
                    {blk.role === 'heading'
                      ? blk.isSemanticHeading
                        ? `Semantic <h${blk.level}>`
                        : 'Visual Bold <p> (Not a heading)'
                      : blk.role === 'image'
                        ? blk.decorative
                          ? 'Decorative Graphic'
                          : 'Informative Graphic'
                        : blk.role === 'media'
                          ? 'Video Briefing'
                          : 'Body Copy'}
                  </span>
                </div>

                <p className="ccq-notice-block__text">{blk.text}</p>

                {blk.role === 'image' && (
                  <div className="ccq-notice-block__sub">
                    <code>alt=&quot;{blk.altText}&quot;</code>
                    {blk.longDescription && (
                      <p className="ccq-notice-block__longdesc">
                        <strong>Adjacent Text Directions:</strong> {blk.longDescription}
                      </p>
                    )}
                  </div>
                )}

                {blk.role === 'media' && (
                  <div className="ccq-notice-block__sub">
                    <p>
                      <strong>Captions Preview:</strong> {blk.captionSample}
                    </p>
                    <p>
                      <strong>Transcript Status:</strong>{' '}
                      {blk.hasTranscript ? blk.transcriptText : 'Missing descriptive transcript'}
                    </p>
                  </div>
                )}
              </li>
            ))}
          </ol>
        </div>

        {/* Multilingual Equivalent Preview */}
        {availableLanguages.length > 0 && (
          <div className="ccq-multilingual-box">
            <div className="ccq-multilingual-box__header">
              <span className="ccq-multilingual-box__label">
                <Globe size={15} aria-hidden="true" />
                <span>{t('captionQuest.multilingualPreview', 'Multilingual Equivalent Preview')}</span>
              </span>
              <div className="ccq-lang-pills" role="group" aria-label="Notice preview language">
                {availableLanguages.map((code) => (
                  <button
                    key={code}
                    type="button"
                    className={`ccq-lang-pill ${languagePreview === code ? 'is-active' : ''}`}
                    aria-pressed={languagePreview === code}
                    onClick={() => onChangeLanguagePreview(code)}
                  >
                    {LANGUAGE_LABELS[code] || code.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <p className="ccq-multilingual-box__text" lang={languagePreview}>
              {activeLanguageText}
            </p>
            {noticeArtifact.multilingualParityVerified === false && (
              <p className="ccq-multilingual-warning" role="status">
                <AlertCircle size={14} aria-hidden="true" />
                <span>Human bilingual review flagged a meaning/deadline mismatch across languages.</span>
              </p>
            )}
          </div>
        )}
      </section>

      {/* Right: Automated Checks + Human Review Panel */}
      <section className="ccq-panel ccq-checks-panel" aria-labelledby="ccq-checks-heading">
        <div className="ccq-panel__header">
          <h3 id="ccq-checks-heading" className="ccq-panel__title">
            <ScanSearch size={18} aria-hidden="true" />
            <span>{t('captionQuest.automatedChecksTitle', 'Automated Checks + Human Review')}</span>
          </h3>
          {automatedCheckReport && (
            <span className="ccq-meta-pill">
              Automated: {automatedCheckReport.passedCount}/{automatedCheckReport.totalCount} passed
            </span>
          )}
        </div>

        <ul className="ccq-rule-list" aria-label="Automated accessibility check results">
          {(automatedCheckReport?.findings || []).map((finding) => (
            <li key={finding.ruleId} className={`ccq-rule-item ccq-rule-item--${finding.status}`}>
              <div className="ccq-rule-item__icon" aria-hidden="true">
                {finding.status === 'pass' ? (
                  <CheckCircle2 size={16} />
                ) : finding.status === 'warning' ? (
                  <AlertCircle size={16} />
                ) : (
                  <XCircle size={16} />
                )}
              </div>
              <div className="ccq-rule-item__body">
                <div className="ccq-rule-item__top">
                  <strong>{resolveTextVariant(finding.label, isPlainLanguage, t)}</strong>
                  <span className="ccq-rule-ref">{finding.standardRef}</span>
                </div>
                <p className="ccq-rule-item__detail">{finding.detail}</p>
              </div>
            </li>
          ))}
        </ul>

        {humanReviewChecks.length > 0 && (
          <div className="ccq-human-review-box">
            <h4 className="ccq-human-review-box__title">
              <UserCheck size={16} aria-hidden="true" />
              <span>
                {t(
                  'captionQuest.humanReviewHeading',
                  'Human Review Checklist (What Automated Tools Cannot Verify)'
                )}
              </span>
            </h4>
            <p className="ccq-human-review-box__hint">
              <Eye size={14} aria-hidden="true" />
              <span>Verify semantic accuracy manually before selecting your repair choice:</span>
            </p>
            <ul className="ccq-human-check-list">
              {humanReviewChecks.map((check) => {
                const checked = completedHumanChecks.includes(check.id);
                return (
                  <li key={check.id}>
                    <label className="ccq-human-check-item">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleHumanCheck(check.id)}
                      />
                      <span>{resolveTextVariant(check.prompt, isPlainLanguage, t)}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
