/**
 * Notice Translation Side-By-Side Comparison Component
 * (#3857 - Public Notice Plain-Language Translation Review)
 *
 * Renders official notice alongside its translation with:
 - Highlighted differences
 - Glossary term consistency indicators
 - Review action buttons
 - Accessibility support (keyboard, screen readers)
 - Mobile-first responsive design
 */

import { useState, useEffect, useCallback } from 'react';
import { getTranslationProposal, reviewTranslationProposal, detectStaleTranslation } from '../services/civicNoticeTranslationService.js';
import { CIVIC_GLOSSARY } from '../data/civicGlossary.js';
import { extractTermsFromText, checkTermConsistency } from '../services/civicNoticeTranslationService.js';
import { useAuth } from '../context/AuthContext.jsx';
import './NoticeTranslationSideBySide.css';

const COMPARISON_COLUMNS = 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))';
const SAFE_BORDER = '1px solid var(--border-light)';
const SAFE_BG = 'var(--glass-bg)';

/**
 * Highlights differences between official and translated text.
 * Uses a simple diff-like approach: shows original and translation side-by-side
 * with consistency markers.
 */
function TextDiffHighlight({ officialText, translatedText, consistencyChecks }) {
  const [hoveredTerm, setHoveredTerm] = useState('');

  // Find consistency check for this term
  const getConsistencyForTerm = (term) => {
    const check = consistencyChecks.find(
      (c) => c.originalTerm.toLowerCase() === term.toLowerCase()
    );
    return check || { consistencyStatus: 'unverified', reviewerComment: '' };
  };

  // Render a term with consistency badge
  function TermBadge({ term, check }) {
    const statusClass = {
      consistent: 'border-emerald-200 bg-emerald-50 text-emerald-800',
      conflicting: 'border-amber-300 bg-amber-50 text-amber-900',
      unverified: 'border-slate-300 bg-slate-100 text-slate-500',
    }[check.consistencyStatus] || 'border-slate-300 bg-slate-100 text-slate-500';

    const statusLabel = {
      consistent: 'Consistent',
      conflicting: 'Conflicting',
      unverified: 'Unverified',
    }[check.consistencyStatus] || 'Unverified';

    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium ${statusClass}`}
        role="tooltip"
        title={check.reviewerComment || ''}
      >
        <span className="sr-only">{statusLabel}</span>
        <span style={{ whiteSpace: 'nowrap' }}>{term}</span>
      </span>
    );
  }

  // Split text into terms (simple word segmentation)
  const officialTerms = officialText
    .split(/\s+/)
    .filter((t) => t.length > 0 && /[a-zA-Z]/.test(t));
  const translatedTerms = translatedText
    .split(/\s+/)
    .filter((t) => t.length > 0 && /[a-zA-Z]/.test(t));

  return (
    <div style={{ border: SAFE_BORDER, borderRadius: '0.5rem', padding: '1rem', background: SAFE_BG, marginBottom: '1rem' }}>
      <h3 className="text-sm font-medium text-slate-700 mb-2" style={{ fontSize: '0.875rem' }}>
        Official Notice
      </h3>
      <p
        style={{ whiteSpace: 'pre-wrap', fontSize: '0.875rem', color: 'var(--text-primary)' }}
        className="notice-translation-copy"
                  aria-label="Official notice text"
      >
        {officialText}
      </p>

      <h3 className="text-sm font-medium text-slate-700 mt-4 mb-2" style={{ fontSize: '0.875rem' }}>
        Translation
      </h3>
      <p
        style={{ whiteSpace: 'pre-wrap', fontSize: '0.875rem', color: 'var(--text-primary)' }}
        className="notice-translation-copy"
                  aria-label="Translated notice text"
      >
        {translatedText}
      </p>

      {consistencyChecks && consistencyChecks.length > 0 && (
        <div style={{ marginTop: '0.5rem', marginBottom: '0.5rem' }}>
          <p className="text-xs text-slate-600 mb-1" style={{ fontSize: '0.75rem' }}>
            Glossary term consistency:
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
            {consistencyChecks.map((check) => (
              <TermBadge
                key={check.termId}
                term={check.originalTerm}
                check={check}
              />
            ))}
          </div>
        </div>
      )}

      {/* Summary of any conflicting terms */}
      {consistencyChecks &&
        consistencyChecks.some((c) => c.consistencyStatus === 'conflicting') && (
          <p
            className="text-xs text-amber-900 mt-1"
            style={{ fontSize: '0.75rem', marginBottom: '0.5rem' }}
          >
            <strong>Note:</strong> {consistencyChecks.filter((c) => c.consistencyStatus === 'conflicting').length} term(s) have conflicting translations. Review recommended.
          </p>
        )}
    </div>
  );
}

/**
 * Main side-by-side comparison component
 */
export default function NoticeTranslationSideBySide({ noticeId, languageCode }) {
  const { user } = useAuth();
  const [officialNotice, setOfficialNotice] = useState(null);
  const [translation, setTranslation] = useState(null);
  const [consistencyChecks, setConsistencyChecks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [staleDetection, setStaleDetection] = useState(null);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewDecision, setReviewDecision] = useState({
    meaning: false,
    source: false,
    figuresChecked: false,
    note: '',
    approve: undefined,
  });

  // Load the official notice from the archive
  useEffect(() => {
    const loadOfficialNotice = async () => {
      try {
        // Fetch from the public notice archive service
        const { publicNoticeArchiveService } = await import('../services/publicNoticeArchiveService.js');
        const notice = publicNoticeArchiveService.notices.find(
          (n) => n.noticeId === noticeId
        );
        setOfficialNotice(notice ? notice.title : null);
      } catch {
        setError('Failed to load official notice from archive.');
      } finally {
        setLoading(false);
      }
    };

    if (noticeId) {
      loadOfficialNotice();
    } else {
      setLoading(false);
    }
  }, [noticeId]);

  // Load the translation proposal
  useEffect(() => {
    const loadTranslation = async () => {
      try {
        const proposal = await getTranslationProposal(noticeId, languageCode);
        setTranslation(proposal);
      } catch {
        setError('Failed to load translation proposal.');
      } finally {
        setLoading(false);
      }
    };

    if (noticeId && languageCode) {
      loadTranslation();
    } else {
      setLoading(false);
    }
  }, [noticeId, languageCode]);

  // Run consistency checks when both notice and translation are loaded
  useEffect(() => {
    if (officialNotice && translation) {
      // Extract terms and check consistency
      const terms = extractTermsFromText(officialNotice + ' ' + (translation.translatedText || ''));
      const checks = [];

      for (const term of terms) {
        const entry = searchGlossary(term, CIVIC_GLOSSARY);
        if (entry && entry.length > 0) {
          const check = checkTermConsistency(term, entry[0], languageCode, translation.translatedText || '');
          checks.push(check);
        }
      }

      setConsistencyChecks(checks);
    }
  }, [officialNotice, translation, languageCode]);

  // Detect stale translation
  useEffect(() => {
    if (translation) {
      const detection = detectStaleTranslation(translation.id, undefined);
      setStaleDetection(detection.staleDetection);
    }
  }, [translation]);

  // Handle review decision
  const handleReview = useCallback(async () => {
    if (!user?.id) {
      setError('Sign in to review translations.');
      return false;
    }

    const result = await reviewTranslationProposal(
      translation.id,
      {
        ...reviewDecision,
        approve: reviewDecision.approve !== undefined ? reviewDecision.approve : reviewDecision.status === 'approved',
      },
      user.role || 'reviewer',
      undefined
    );

    if (result.ok) {
      setShowReviewForm(false);
      setReviewDecision({
        meaning: false,
        source: false,
        figuresChecked: false,
        note: '',
        approve: undefined,
      });
      // Re-fetch to get updated state
      loadTranslation();
      detectStaleTranslation(translation.id, undefined);
    } else {
      setError(result.error || 'Review failed.');
    }
  }, [user, translation, reviewDecision]);

  // Handle stale detection action
  const handleStaleAction = useCallback(() => {
    if (staleDetection) {
      // Show a notification or trigger re-review
      // In a real app, this might open a modal with update instructions
      window.alert(
        `Stale translation detected: ${staleDetection.reason}\n\nSuggested action: ${staleDetection.suggestedAction}`
      );
    }
  }, [staleDetection]);

  return (
    <div className="section" style={{ maxWidth: '1200px', margin: '0 auto' }}>
      <div className="container" style={{ maxWidth: '1200px' }}>
        <header style={{ marginBottom: '2rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-light)' }}>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>
            Notice Translation Review
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9375rem' }}>
            Side-by-side official notice and translation with glossary consistency checking
          </p>
        </header>

        {/* Notice ID and language selector */}
        {noticeId && languageCode && (
          <div style={{ marginBottom: '1.5rem', padding: '0.75rem', background: SAFE_BG, border: SAFE_BORDER, borderRadius: '0.5rem' }}>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <span style={{ fontWeight: '500', color: 'var(--text-primary)' }}>
                Notice: {noticeId}
              </span>

              <select
                style={{
                  padding: '0.5rem 1rem',
                  border: '1px solid var(--border-light)',
                  borderRadius: '0.375rem',
                  background: SAFE_BG,
                  color: 'var(--text-primary)',
                  fontSize: '0.875rem',
                }}
                onChange={(e) => {
                  setLanguageCode(e.target.value);
                }}
              >
                <option value="en">English</option>
                <option value="hi">Hindi</option>
                <option value="bn">Bangla</option>
                <option value="ta">Tamil</option>
              </select>
            </div>
          </div>
        )}

        {/* Loading state */}
        {loading && !officialNotice && !translation && (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <p>Loading notice translation review...</p>
          </div>
        )}

        {/* Error state */}
        {error && (
          <div style={{ padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '0.5rem', marginBottom: '1rem' }}>
            <p style={{ color: 'var(--text-primary)' }}>{error}</p>
          </div>
        )}

        {/* Side-by-side comparison when both official notice and translation are loaded */}
        {!loading && officialNotice && translation && (
          <div style={{ display: 'grid', gap: '2rem', gridTemplateColumns: COMPARISON_COLUMNS }}>
            {/* Official Notice Column */}
            <div className="notice-translation-column" aria-labelledby="official-notice-label">
              <h2 id="official-notice-label" className="text-sm font-medium text-slate-700 mb-2" style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                Official Notice
              </h2>

              {officialNotice ? (
                <p
                  style={{
                    whiteSpace: 'pre-wrap',
                    fontSize: '0.875rem',
                    color: 'var(--text-primary)',
                    lineHeight: 1.6,
                  }}
                  aria-label="Official notice text"
                >
                  {officialNotice}
                </p>
              ) : (
                <p style={{ color: 'var(--text-secondary)' }}>No official notice loaded.</p>
              )}
            </div>

            {/* Translation Column */}
            <div className="notice-translation-column" aria-labelledby="translation-label">
              <h2 id="translation-label" className="text-sm font-medium text-slate-700 mb-2" style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                Translation ({languageCode || 'en'})
              </h2>

              {translation ? (
                <div>
                  {/* Translation text */}
                  <p
                    style={{
                      whiteSpace: 'pre-wrap',
                      fontSize: '0.875rem',
                      color: 'var(--text-primary)',
                      lineHeight: 1.6,
                      borderTop: '1px solid var(--border-light)',
                      borderBottom: '1px solid var(--border-light)',
                      padding: '0.5rem 0',
                    }}
                    aria-label="Translated notice text"
                  >
                    {translation.translatedText || 'No translation loaded.'}
                  </p>

                  {/* Glossary consistency checks */}
                  {consistencyChecks.length > 0 && (
                    <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'rgba(56, 189, 248, 0.04)', border: '1px solid var(--border-light)', borderRadius: '0.375rem' }}>
                      <p className="text-xs text-slate-600 mb-1" style={{ fontSize: '0.75rem' }}>
                        Glossary term consistency analysis:
                      </p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                        {consistencyChecks.map((check) => (
                          <span
                            key={check.termId}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.2rem',
                              padding: '0.1rem 0.4rem',
                              borderRadius: '999px',
                              fontSize: '0.7rem',
                              fontWeight: '500',
                            }}
                            style={{
                              border: check.consistencyStatus === 'consistent'
                                ? '1px solid rgba(34, 197, 94, 0.3)'
                                : check.consistencyStatus === 'conflicting'
                                  ? '1px solid rgba(234, 179, 8, 0.3)'
                                  : '1px solid rgba(100, 100, 100, 0.3)',
                              background: check.consistencyStatus === 'consistent'
                                ? 'rgba(34, 197, 94, 0.08)'
                                : check.consistencyStatus === 'conflicting'
                                  ? 'rgba(234, 179, 8, 0.08)'
                                  : 'rgba(100, 100, 100, 0.04)',
                              color: check.consistencyStatus === 'consistent'
                                ? '#22c55e'
                                : check.consistencyStatus === 'conflicting'
                                  ? '#eab308'
                                  : 'var(--text-secondary)',
                            }}
                            aria-label={`${check.originalTerm}: ${check.consistencyStatus}`}
                          >
                            {check.consistencyStatus}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Stale detection notice */}
                  {staleDetection && (
                    <div style={{
                      marginTop: '1rem',
                      padding: '0.75rem',
                      borderLeft: '3px solid rgba(234, 179, 8, 0.5)',
                      background: 'rgba(234, 179, 8, 0.04)',
                      borderRadius: '0 0.375rem 0.375rem 0',
                    }}>
                      <p className="text-xs text-amber-900 mb-1" style={{ fontSize: '0.75rem' }}>
                        <strong>Stale Translation Detected</strong>
                      </p>
                      <p className="text-xs text-amber-700" style={{ fontSize: '0.75rem' }}>
                        {staleDetection.reason}
                      </p>
                      <button
                        onClick={handleStaleAction}
                        style={{
                          width: '100%',
                          marginTop: '0.5rem',
                          padding: '0.375rem 0.5rem',
                          border: '1px solid rgba(234, 179, 8, 0.3)',
                          borderRadius: '0.375rem',
                          background: 'rgba(234, 179, 8, 0.06)',
                          color: 'var(--accent-main)',
                          fontSize: '0.75rem',
                        }}
                        aria-label="Learn more about stale translation detection"
                      >
                        View details
                      </button>
                    </div>
                  )}

                  {/* Review form - shown when user has appropriate role */}
                  {user && (user.role === 'admin' || user.role === 'editor' || user.role === 'reviewer') && (
                    <div style={{ marginTop: '1.5rem', padding: '1rem', background: SAFE_BG, border: SAFE_BORDER, borderRadius: '0.5rem' }}>
                      <h3 className="text-sm font-medium text-slate-700 mb-2" style={{ fontSize: '0.875rem' }}>
                        Review Translation
                      </h3>
                      <p className="text-xs text-slate-500 mb-3" style={{ fontSize: '0.75rem' }}>
                        Evaluate the translation for plain-language clarity, source accuracy, and term consistency.
                      </p>

                      <fieldset>
                        <legend style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <input
            type="checkbox"
            checked={reviewDecision.meaning}
            onChange={(e) => setReviewDecision({ ...reviewDecision, meaning: e.target.checked })} />
          <span>Meaning preserved (translation conveys same meaning as original)</span>
                        </legend>

                        <legend style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                          <input
            type="checkbox"
            checked={reviewDecision.source}
            onChange={(e) => setReviewDecision({ ...reviewDecision, source: e.target.checked })} />
          <span>Source agreement (translation agrees with official source)</span>
                        </legend>

                        <legend style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                          <input
            type="checkbox"
            checked={reviewDecision.figuresChecked}
            onChange={(e) => setReviewDecision({ ...reviewDecision, figuresChecked: e.target.checked })} />
          <span>Figures checked (changed numbers/dates verified)</span>
                        </legend>

                        <legend style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                          <span>Reviewer note:</span>
                          <textarea
                            rows={3}
                            style={{
                              width: '100%',
                              padding: '0.5rem',
                              border: '1px solid var(--border-light)',
                              borderRadius: '0.375rem',
                              background: SAFE_BG,
                              color: 'var(--text-primary)',
                              fontSize: '0.875rem',
                            }}
                            onChange={(e) =>
                              setReviewDecision({
                                ...reviewDecision,
                                note: e.target.value,
                              })
                            }
                          />
                        </legend>

                        <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
                          <button
                            type="button"
                            onClick={() => setReviewDecision({ ...reviewDecision, approve: true })}
                            style={{
                              flex: 1,
                              padding: '0.5rem 1rem',
                              border: '1px solid var(--accent-main)',
                              borderRadius: '0.375rem',
                              background: 'var(--accent-main)',
                              color: '#000000',
                              fontWeight: '600',
                              fontSize: '0.875rem',
                            }}
                            disabled={!reviewDecision.meaning || !reviewDecision.source}
                            ariaLabel="Approve translation"
                          >
                            Approve
                          </button>

                          <button
                            type="button"
                            onClick={() => setReviewDecision({ ...reviewDecision, approve: false })}
                            style={{
                              flex: 1,
                              padding: '0.5rem 1rem',
                              border: '1px solid var(--border-light)',
                              borderRadius: '0.375rem',
                              background: 'var(--glass-bg)',
                              color: 'var(--text-primary)',
                              fontSize: '0.875rem',
                            }}
                            disabled={!reviewDecision.meaning}
                            ariaLabel="Send back for revision"
                          >
                            Send back
                          </button>
                        </div>
                      </fieldset>
                    </div>
                  )}

                  {/* No reviewer access message */}
                  {!user || !(user.role === 'admin' || user.role === 'editor' || user.role === 'reviewer') && (
                    <p className="text-xs text-slate-500 mt-3" style={{ fontSize: '0.75rem' }}>
                      Sign in as admin, editor, or reviewer to evaluate this translation.
                    </p>
                  )}
                </div>
              ) : (
                <p style={{ color: 'var(--text-secondary)' }}>No translation loaded.</p>
              )}
            </div>
          </div>
        )}

        {/* No notice/language selected state */}
        {!noticeId || !languageCode && !loading && (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
            <p>Select a notice ID and language to begin the translation review.</p>
            <p className="mt-2" style={{ fontSize: '0.875rem' }}>
              Use the public notice archive to find notice IDs, or enter a notice ID manually.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}