import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Download,
  ExternalLink,
  FileWarning,
  Printer,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  WifiOff,
} from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { INDIAN_STATES_AND_UTS } from '../data/jurisdictions';
import {
  CATEGORY_CHECKLISTS,
  CONTEXTUAL_GLOSSARY,
  JOURNEY_STEPS,
  OFFICIAL_AUTHORITIES,
  PROPERTY_CATEGORIES_META,
  UNCLAIMED_PROPERTY_NOTICES,
} from '../data/unclaimedPropertyData';
import {
  getGuideLanguageStatus,
  translateGuideMessage,
} from '../data/unclaimedPropertyMessages';
import {
  HUMAN_REVIEW_SUBMISSION_TYPES,
  buildPrintableCaseSummary,
  evaluateAntiScamCheck,
  getCategoryMeta,
  lookupOfficialNotices,
  validateHumanReviewSubmission,
} from '../services/unclaimedPropertyGuideService';
import { PROPERTY_CATEGORIES } from '../services/unclaimedPropertyModels';
import {
  clearAllCaseNotes,
  deleteCaseNote,
  exportCaseNotesJson,
  readCaseNotesMap,
  saveCaseNote,
} from '../services/unclaimedPropertyStorage';
import { PETITION_PRINT_BODY_STYLE, fillTextPrintWindow } from '../utils/printHtml';
import { safeHttpUrl } from '../utils/safeContent';
import './UnclaimedPropertyGuidePage.css';

const INITIAL_SUBMISSION = {
  submissionType: 'correction',
  categoryId: PROPERTY_CATEGORIES.UNCLAIMED_DEPOSITS,
  noticeId: 'general',
  state: 'National',
  district: '',
  summary: '',
  extractedClauseText: '',
  officialSourceUrl: '',
  sourceDate: '',
  sourceUnavailableConfirmed: false,
  website_trap: '',
};

export default function UnclaimedPropertyGuidePage({
  fetchImpl,
  storage,
  referenceDate,
} = {}) {
  const { language, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const { isOnline: contextIsOnline } = useNetwork();

  const [lowBandwidthMode, setLowBandwidthMode] = useState(() => {
    if (typeof navigator !== 'undefined' && navigator.connection?.saveData) return true;
    return false;
  });
  const [activeStep, setActiveStep] = useState('all');

  // Step 1 & Step 2 filters
  const [categoryFilter, setCategoryFilter] = useState(PROPERTY_CATEGORIES.UNCLAIMED_DEPOSITS);
  const [stateFilter, setStateFilter] = useState('all');
  const [districtFilter, setDistrictFilter] = useState('');
  const [asOfDate, setAsOfDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [includeSuperseded, setIncludeSuperseded] = useState(false);

  // Step 3 lookup state
  const [loading, setLoading] = useState(true);
  const [lookupError, setLookupError] = useState('');
  const [isOffline, setIsOffline] = useState(() => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
    return !contextIsOnline;
  });
  const [lookupData, setLookupData] = useState(() =>
    lookupOfficialNotices(
      { category: PROPERTY_CATEGORIES.UNCLAIMED_DEPOSITS, state: 'all' },
      UNCLAIMED_PROPERTY_NOTICES,
      referenceDate
    )
  );
  const [expandedChains, setExpandedChains] = useState({});
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  // Step 4 Anti-scam checker
  const [scamUrl, setScamUrl] = useState('');
  const [scamText, setScamText] = useState('');
  const [asksUpfrontFee, setAsksUpfrontFee] = useState(false);
  const [asksCredentialsOrOtp, setAsksCredentialsOrOtp] = useState(false);
  const [scamResult, setScamResult] = useState(null);

  // Contextual Glossary
  const [glossaryQuery, setGlossaryQuery] = useState('');

  // Step 5 Device-only evidence notes & checklist (lazy initial load avoids sync setState in effect)
  const [initialNotesState] = useState(() => {
    try {
      const loaded = readCaseNotesMap(storage);
      const currentCase = loaded[PROPERTY_CATEGORIES.UNCLAIMED_DEPOSITS];
      return {
        notesMap: loaded,
        checkedIds: currentCase?.checkedIds || [],
        noteInput: currentCase?.notes || '',
        noticeRefInput: currentCase?.noticeRef || '',
        noteError: '',
      };
    } catch (err) {
      return {
        notesMap: {},
        checkedIds: [],
        noteInput: '',
        noticeRefInput: '',
        noteError: err.message,
      };
    }
  });
  const [notesMap, setNotesMap] = useState(initialNotesState.notesMap);
  const [checkedIds, setCheckedIds] = useState(initialNotesState.checkedIds);
  const [noteInput, setNoteInput] = useState(initialNotesState.noteInput);
  const [noticeRefInput, setNoticeRefInput] = useState(initialNotesState.noticeRefInput);
  const [noteError, setNoteError] = useState(initialNotesState.noteError);
  const [noteStatus, setNoteStatus] = useState('');
  const [exportedNotesJson, setExportedNotesJson] = useState('');
  const [caseSummaryPreview, setCaseSummaryPreview] = useState(null);

  // Human review submission form
  const [submission, setSubmission] = useState(INITIAL_SUBMISSION);
  const [submissionErrors, setSubmissionErrors] = useState([]);
  const [submissionState, setSubmissionState] = useState({ submitting: false, success: '', error: '' });

  const errorSummaryRef = useRef(null);

  const tr = useCallback((key) => translateGuideMessage(language, key).text, [language]);
  const langStatus = useMemo(() => getGuideLanguageStatus(language), [language]);

  const activeCategoryMeta = useMemo(() => getCategoryMeta(categoryFilter), [categoryFilter]);
  const activeChecklist = useMemo(
    () => CATEGORY_CHECKLISTS[categoryFilter] || [],
    [categoryFilter]
  );

  const runLookup = useCallback(async () => {
    setLoading(true);
    setLookupError('');

    const offlineNow = typeof navigator !== 'undefined' && navigator.onLine === false;
    const localFallback = lookupOfficialNotices(
      {
        category: categoryFilter,
        state: stateFilter,
        district: districtFilter,
        asOfDate,
        query: searchQuery,
        includeSuperseded,
      },
      UNCLAIMED_PROPERTY_NOTICES,
      referenceDate
    );

    if (offlineNow) {
      setIsOffline(true);
      setLookupData(localFallback);
      setLoading(false);
      setLiveAnnouncement(`Offline mode. Showing ${localFallback.records.length} bundled official records.`);
      return;
    }

    setIsOffline(false);
    try {
      const doFetch = fetchImpl || (typeof fetch === 'function' ? fetch : null);
      if (!doFetch) {
        setLookupData(localFallback);
        setLoading(false);
        return;
      }

      const params = new URLSearchParams();
      if (categoryFilter) params.set('category', categoryFilter);
      if (stateFilter && stateFilter !== 'all') params.set('state', stateFilter);
      if (districtFilter.trim()) params.set('district', districtFilter.trim());
      if (asOfDate) params.set('asOfDate', asOfDate);
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      if (includeSuperseded) params.set('includeSuperseded', '1');

      const response = await doFetch(`/api/unclaimed-property-guide?${params.toString()}`);
      if (!response || !response.ok) {
        throw new Error(`Lookup HTTP ${response?.status || 'error'}`);
      }
      const payload = await response.json();
      if (payload && Array.isArray(payload.records)) {
        setLookupData(payload);
        setLiveAnnouncement(`Loaded ${payload.records.length} official record(s).`);
      } else {
        setLookupData(localFallback);
      }
    } catch {
      setLookupError(tr('lookup.failed'));
      setLookupData(localFallback);
      setLiveAnnouncement('Live lookup failed; showing bundled verified framework records.');
    } finally {
      setLoading(false);
    }
  }, [
    asOfDate,
    categoryFilter,
    districtFilter,
    fetchImpl,
    includeSuperseded,
    referenceDate,
    searchQuery,
    stateFilter,
    tr,
  ]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      runLookup();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [runLookup]);

  const handleSelectCategory = useCallback(
    (nextCategory) => {
      setCategoryFilter(nextCategory);
      setSubmission((prev) => ({
        ...prev,
        categoryId:
          nextCategory === 'all' ? PROPERTY_CATEGORIES.UNCLAIMED_DEPOSITS : nextCategory,
      }));
      const savedEntry = notesMap[nextCategory];
      setCheckedIds(savedEntry?.checkedIds || []);
      setNoteInput(savedEntry?.notes || '');
      setNoticeRefInput(savedEntry?.noticeRef || '');
    },
    [notesMap]
  );

  const filteredGlossary = useMemo(() => {
    const q = glossaryQuery.trim().toLowerCase();
    return CONTEXTUAL_GLOSSARY.filter((item) => {
      const categoryMatch = item.category === 'all' || item.category === categoryFilter;
      if (!q) return categoryMatch;
      return (
        item.term.toLowerCase().includes(q) ||
        item.plainMeaning.toLowerCase().includes(q) ||
        item.formalDefinition.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, glossaryQuery]);

  const handleToggleChecklist = (itemId) => {
    setCheckedIds((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    );
  };

  const handleSavePrivateNote = (e) => {
    e.preventDefault();
    setNoteError('');
    setNoteStatus('');
    try {
      const saved = saveCaseNote(
        categoryFilter,
        {
          categoryId: categoryFilter,
          state: stateFilter,
          noticeRef: noticeRefInput,
          notes: noteInput,
          checkedIds,
        },
        storage
      );
      setNotesMap((prev) => ({ ...prev, [categoryFilter]: saved }));
      setNoteStatus('Private evidence note saved locally on this device only (never sent to servers).');
    } catch (err) {
      setNoteError(err.message);
    }
  };

  const handleDeleteCurrentNote = () => {
    setNoteError('');
    setNoteStatus('');
    try {
      deleteCaseNote(categoryFilter, storage);
      setNotesMap((prev) => {
        const next = { ...prev };
        delete next[categoryFilter];
        return next;
      });
      setNoteInput('');
      setNoticeRefInput('');
      setCheckedIds([]);
      setNoteStatus('Deleted saved note for this category from device storage.');
    } catch (err) {
      setNoteError(err.message);
    }
  };

  const handleClearAllNotes = () => {
    setNoteError('');
    setNoteStatus('');
    try {
      clearAllCaseNotes(storage);
      setNotesMap({});
      setNoteInput('');
      setNoticeRefInput('');
      setCheckedIds([]);
      setExportedNotesJson('');
      setNoteStatus('Cleared all saved private notes from this browser.');
    } catch (err) {
      setNoteError(err.message);
    }
  };

  const handleRunAntiScam = (e) => {
    e.preventDefault();
    const res = evaluateAntiScamCheck({
      claimedUrl: scamUrl,
      claimedText: scamText,
      asksForUpfrontFee: asksUpfrontFee,
      asksForCredentialsOrOtp: asksCredentialsOrOtp,
    });
    setScamResult(res);
    setLiveAnnouncement(
      res.ok
        ? `Anti-scam check complete. Risk level: ${res.riskLevel}.`
        : `Anti-scam check blocked: ${res.error}`
    );
  };

  const handleGenerateSummary = (openPrintWindow = false) => {
    setNoteError('');
    const summary = buildPrintableCaseSummary({
      categoryId: categoryFilter,
      state: stateFilter,
      district: districtFilter,
      asOfDate,
      matchedNotices: lookupData.records || [],
      checkedChecklistIds: checkedIds,
      userObservationNote: noteInput,
      scamCheckResult: scamResult,
    });
    if (!summary.ok) {
      setNoteError(summary.error);
      return;
    }
    setCaseSummaryPreview(summary);
    if (openPrintWindow && typeof window !== 'undefined' && typeof window.open === 'function') {
      const win = window.open('', '_blank', 'noopener,noreferrer');
      if (win && win.document) {
        fillTextPrintWindow(
          win,
          'Unclaimed Property & Public Notice Verification Summary',
          summary.plainTextReport,
          PETITION_PRINT_BODY_STYLE
        );
        win.focus?.();
        win.print?.();
      }
    }
  };

  const handleSubmitForHumanReview = async (e) => {
    e.preventDefault();
    setSubmissionState({ submitting: false, success: '', error: '' });
    const errors = validateHumanReviewSubmission(submission);
    setSubmissionErrors(errors);
    if (errors.length > 0) {
      errorSummaryRef.current?.focus?.();
      return;
    }

    setSubmissionState({ submitting: true, success: '', error: '' });
    try {
      const doFetch = fetchImpl || fetch;
      const response = await doFetch('/api/unclaimed-property-guide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submission),
      });
      const result = await response.json();
      if (!response.ok) {
        const msg = Array.isArray(result.details)
          ? result.details.join(' ')
          : result.error || 'Unable to submit for human review.';
        setSubmissionState({ submitting: false, success: '', error: msg });
        return;
      }
      setSubmissionState({
        submitting: false,
        success:
          result.message ||
          'Submitted for human review. Official records will not change until a human reviewer verifies the dated source.',
        error: '',
      });
      setSubmission((prev) => ({
        ...INITIAL_SUBMISSION,
        categoryId: prev.categoryId,
        state: prev.state,
      }));
    } catch {
      setSubmissionState({
        submitting: false,
        success: '',
        error: 'Network error submitting to review queue. Please try again when connected.',
      });
    }
  };

  const showStep = (stepNumber) => activeStep === 'all' || activeStep === stepNumber;

  return (
    <div className={`upg-page section ${lowBandwidthMode ? 'upg-page--low-bandwidth' : ''}`}>
      <div className="container">
        <StandardPageHeader
          eyebrow={tr('header.eyebrow')}
          eyebrowIcon={<ShieldCheck size={16} aria-hidden="true" />}
          badgeText={tr('header.badge')}
          badgeType="accent"
          title={tr('header.title')}
          subtitle={tr('header.subtitle')}
        />

        <div className="upg-toolbar upg-no-print">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button
              type="button"
              className="upg-step-btn"
              aria-pressed={lowBandwidthMode}
              onClick={() => setLowBandwidthMode((v) => !v)}
            >
              {tr('lowBandwidth.toggle')}
            </button>
            <button
              type="button"
              className="upg-step-btn"
              aria-pressed={isPlainLanguage}
              onClick={togglePlainLanguage}
            >
              {isPlainLanguage ? 'Plain Language: ON' : 'Plain Language: OFF'}
            </button>
          </div>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Data version: <code>{lookupData.dataVersion}</code>
          </span>
        </div>

        {lowBandwidthMode && (
          <div className="upg-banner upg-banner--privacy" role="status">
            <span>{tr('lowBandwidth.active')}</span>
          </div>
        )}

        {langStatus.fallbackNotice && (
          <div className="upg-banner upg-banner--warning" role="status">
            <AlertTriangle size={18} aria-hidden="true" />
            <span>{langStatus.fallbackNotice}</span>
          </div>
        )}

        <div className="upg-banner upg-banner--privacy" role="note">
          <ShieldAlert size={18} aria-hidden="true" />
          <span>{tr('privacy.banner')}</span>
        </div>

        <div className="upg-banner upg-banner--warning" role="note">
          <FileWarning size={18} aria-hidden="true" />
          <span>{tr('nonInference.banner')}</span>
        </div>

        <div className="sr-only" aria-live="polite">
          {liveAnnouncement}
        </div>

        {/* Step Navigation */}
        <nav className="upg-step-nav upg-no-print" aria-label={tr('steps.heading')}>
          <button
            type="button"
            className="upg-step-btn"
            aria-pressed={activeStep === 'all'}
            onClick={() => setActiveStep('all')}
          >
            All Steps
          </button>
          {JOURNEY_STEPS.map((step) => (
            <button
              key={step.id}
              type="button"
              className="upg-step-btn"
              aria-pressed={activeStep === step.stepNumber}
              onClick={() => setActiveStep(step.stepNumber)}
            >
              Step {step.stepNumber}: {step.title}
            </button>
          ))}
        </nav>

        {/* STEP 1: Asset / Property Category Distinction */}
        {showStep(1) && (
          <section className="upg-panel" aria-labelledby="upg-step1-heading">
            <h2 id="upg-step1-heading">
              {isPlainLanguage ? JOURNEY_STEPS[0].plainTitle : `Step 1 — ${JOURNEY_STEPS[0].title}`}
            </h2>
            <p>{JOURNEY_STEPS[0].description}</p>

            <div className="upg-grid-cards" role="radiogroup" aria-label="Select asset or property category">
              {PROPERTY_CATEGORIES_META.map((cat) => {
                const selected = categoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={`upg-category-card ${selected ? 'upg-category-card--selected' : ''}`}
                    onClick={() => handleSelectCategory(cat.id)}
                  >
                    <strong>{isPlainLanguage ? cat.plainLabel : cat.label}</strong>
                    <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                      <strong>Law / Source:</strong> {cat.statutoryBasis}
                    </span>
                    <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                      {cat.generalThresholdNote}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="upg-notice-card">
              <strong>Selected Pathway Guidance ({activeCategoryMeta.label}):</strong>
              <p style={{ marginTop: '0.35rem' }}>{activeCategoryMeta.claimRuleSummary}</p>
              <ul style={{ margin: '0.4rem 0 0 1.2rem', fontSize: '0.9rem' }}>
                {activeCategoryMeta.distinguishingMarkers.map((marker) => (
                  <li key={marker}>{marker}</li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* STEP 2: Jurisdiction & Coverage */}
        {showStep(2) && (
          <section className="upg-panel" aria-labelledby="upg-step2-heading">
            <h2 id="upg-step2-heading">
              {isPlainLanguage ? JOURNEY_STEPS[1].plainTitle : `Step 2 — ${JOURNEY_STEPS[1].title}`}
            </h2>
            <p>{JOURNEY_STEPS[1].description}</p>

            <div className="upg-grid-filters">
              <div className="upg-field">
                <label htmlFor="upg-category-select">{tr('lookup.category')}</label>
                <select
                  id="upg-category-select"
                  value={categoryFilter}
                  onChange={(e) => handleSelectCategory(e.target.value)}
                >
                  {PROPERTY_CATEGORIES_META.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                  <option value="all">All Categories</option>
                </select>
              </div>

              <div className="upg-field">
                <label htmlFor="upg-state-select">{tr('lookup.state')}</label>
                <select
                  id="upg-state-select"
                  value={stateFilter}
                  onChange={(e) => setStateFilter(e.target.value)}
                >
                  <option value="all">All States / National Scope</option>
                  {INDIAN_STATES_AND_UTS.map((stateName) => (
                    <option key={stateName} value={stateName}>
                      {stateName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="upg-field">
                <label htmlFor="upg-district-input">{tr('lookup.district')}</label>
                <input
                  id="upg-district-input"
                  type="text"
                  value={districtFilter}
                  onChange={(e) => setDistrictFilter(e.target.value)}
                  placeholder="e.g., Pune, Chennai"
                />
              </div>

              <div className="upg-field">
                <label htmlFor="upg-asof-input">{tr('lookup.asOf')}</label>
                <input
                  id="upg-asof-input"
                  type="date"
                  value={asOfDate}
                  onChange={(e) => setAsOfDate(e.target.value)}
                />
              </div>
            </div>

            {lookupData.jurisdictionCoverage && (
              <div
                className={`upg-banner ${
                  lookupData.jurisdictionCoverage.isImmovableCoverageGap
                    ? 'upg-banner--warning'
                    : 'upg-banner--privacy'
                }`}
                role="status"
              >
                <AlertTriangle size={18} aria-hidden="true" />
                <div>
                  <strong>
                    Jurisdiction Coverage ({lookupData.jurisdictionCoverage.coverageStatus}):{' '}
                  </strong>
                  <span>{lookupData.jurisdictionCoverage.message}</span>
                </div>
              </div>
            )}
          </section>
        )}

        {/* STEP 3: Official Notice & Channel Verification Lookup */}
        {showStep(3) && (
          <section className="upg-panel" aria-labelledby="upg-step3-heading">
            <h2 id="upg-step3-heading">{tr('lookup.heading')}</h2>
            <p>
              Official records below are strictly separated from user observations. Every rule displays its dated source URL, publication date, verification date, effective window, and supersession or conflict flags.
            </p>

            <div className="upg-grid-filters">
              <div className="upg-field">
                <label htmlFor="upg-search-input">{tr('lookup.search')}</label>
                <input
                  id="upg-search-input"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="e.g., UDGAM, IEPF-5, Mahabhulekh, TN/REV"
                />
              </div>

              <div className="upg-field" style={{ alignSelf: 'end' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minHeight: '44px' }}>
                  <input
                    type="checkbox"
                    checked={includeSuperseded}
                    onChange={(e) => setIncludeSuperseded(e.target.checked)}
                  />
                  <span>{tr('lookup.includeSuperseded')}</span>
                </label>
              </div>
            </div>

            <div className="upg-actions upg-no-print">
              <button type="button" className="btn btn-secondary" onClick={runLookup}>
                <RefreshCw size={15} aria-hidden="true" /> {tr('lookup.retry')}
              </button>
            </div>

            {isOffline && (
              <div className="upg-banner upg-banner--warning" role="status">
                <WifiOff size={18} aria-hidden="true" />
                <span>{tr('lookup.offline')}</span>
              </div>
            )}

            {lookupError && (
              <div className="upg-banner upg-banner--error" role="alert">
                <AlertTriangle size={18} aria-hidden="true" />
                <div>
                  <span>{lookupError}</span>{' '}
                  <button type="button" className="btn btn-sm" onClick={runLookup}>
                    {tr('lookup.retry')}
                  </button>
                </div>
              </div>
            )}

            {loading && (
              <p role="status" style={{ marginTop: '0.75rem' }}>
                {tr('lookup.loading')}
              </p>
            )}

            {!loading && lookupData.uncertaintySummary && (
              <div className="upg-badge-row" style={{ marginTop: '0.9rem' }}>
                <span className="upg-badge upg-badge--official">
                  {lookupData.records.length} record(s) shown
                </span>
                {lookupData.uncertaintySummary.conflictCount > 0 && (
                  <span className="upg-badge upg-badge--danger">
                    {lookupData.uncertaintySummary.conflictCount} conflicting record(s)
                  </span>
                )}
                {lookupData.uncertaintySummary.duplicateCount > 0 && (
                  <span className="upg-badge upg-badge--warn">
                    {lookupData.uncertaintySummary.duplicateCount} duplicate candidate(s)
                  </span>
                )}
                {lookupData.uncertaintySummary.staleCount > 0 && (
                  <span className="upg-badge upg-badge--warn">
                    {lookupData.uncertaintySummary.staleCount} stale (&gt;180d)
                  </span>
                )}
                {lookupData.uncertaintySummary.incompleteCount > 0 && (
                  <span className="upg-badge upg-badge--warn">
                    {lookupData.uncertaintySummary.incompleteCount} incomplete (no inferred fields)
                  </span>
                )}
              </div>
            )}

            {!loading && lookupData.records.length === 0 ? (
              <div className="upg-banner upg-banner--warning" role="status">
                <AlertTriangle size={18} aria-hidden="true" />
                <div>
                  <strong>No matching official notices found.</strong>{' '}
                  <span>
                    A blank result indicates a filter mismatch or unverified jurisdiction coverage gap—it does NOT mean an unclaimed asset or public notice is invalid or absent.
                  </span>
                </div>
              </div>
            ) : (
              lookupData.records.map((rec) => {
                const safeSource = safeHttpUrl(rec.provenance?.sourceUrl || '');
                const hasChain = (rec.supersession?.chain?.length || 0) > 1;
                const isExpanded = Boolean(expandedChains[rec.id]);
                return (
                  <article key={rec.id} className="upg-notice-card">
                    <div className="upg-badge-row">
                      <span className="upg-badge upg-badge--official">
                        Official Source Record
                      </span>
                      <span className="upg-badge">
                        {rec.geography?.state || 'National'} ({rec.geography?.jurisdictionCode})
                      </span>
                      <span
                        className={`upg-badge ${
                          rec.conflict?.hasConflict
                            ? 'upg-badge--danger'
                            : rec.duplicate?.isDuplicate || rec.freshness?.isStale || rec.completeness?.isIncomplete
                              ? 'upg-badge--warn'
                              : 'upg-badge--official'
                        }`}
                      >
                        {rec.effective?.lifecycle} · {rec.certainty}
                      </span>
                    </div>

                    <h3>
                      {rec.title} {rec.noticeNumber ? `(${rec.noticeNumber})` : ''}
                    </h3>
                    <p>{rec.plainSummary}</p>

                    <div className="upg-meta-grid">
                      <div>
                        <strong>Authority:</strong> {rec.authority?.name}
                      </div>
                      <div>
                        <strong>Helpline:</strong> {rec.authority?.helpline || 'Not stated'}
                      </div>
                      <div>
                        <strong>Publication Date:</strong> {rec.provenance?.publicationDate || 'Missing'}
                      </div>
                      <div>
                        <strong>Last Verified:</strong> {rec.provenance?.verificationDate || 'Missing'} (
                        {rec.freshness?.label})
                      </div>
                      <div>
                        <strong>Effective Window:</strong> {rec.effectiveWindow?.effectiveFrom || 'Missing'} to{' '}
                        {rec.effectiveWindow?.effectiveTo || 'Active / open-ended'}
                      </div>
                      <div>
                        <strong>Official Source:</strong>{' '}
                        {safeSource ? (
                          <a href={safeSource} target="_blank" rel="noopener noreferrer">
                            {safeSource} <ExternalLink size={13} aria-hidden="true" />
                          </a>
                        ) : (
                          'Unavailable'
                        )}
                      </div>
                      <div>
                        <strong>Official Claim Channel:</strong> {rec.claimChannel || 'Not stated in verified record'}
                      </div>
                      <div>
                        <strong>Fee Statement:</strong> {rec.displayedFee}
                      </div>
                      <div>
                        <strong>Deadline Statement:</strong> {rec.displayedDeadline}
                      </div>
                      <div>
                        <strong>Declared Status:</strong> {rec.displayedStatus}
                      </div>
                    </div>

                    {rec.freshness?.warning && (
                      <div className="upg-banner upg-banner--warning" role="note">
                        <AlertTriangle size={16} aria-hidden="true" />
                        <span>{rec.freshness.warning}</span>
                      </div>
                    )}
                    {rec.duplicate?.isDuplicate && (
                      <div className="upg-banner upg-banner--warning" role="note">
                        <AlertTriangle size={16} aria-hidden="true" />
                        <span>{rec.duplicate.warning}</span>
                      </div>
                    )}
                    {rec.conflict?.hasConflict && (
                      <div className="upg-banner upg-banner--error" role="alert">
                        <ShieldAlert size={16} aria-hidden="true" />
                        <span>
                          <strong>Conflicting Official Notices:</strong> {rec.conflict.reason}
                        </span>
                      </div>
                    )}
                    {rec.completeness?.isIncomplete && (
                      <div className="upg-banner upg-banner--warning" role="note">
                        <FileWarning size={16} aria-hidden="true" />
                        <span>{rec.completeness.nonInferenceNotice}</span>
                      </div>
                    )}

                    {hasChain && (
                      <div style={{ marginTop: '0.65rem' }}>
                        <button
                          type="button"
                          className="btn btn-sm"
                          aria-expanded={isExpanded}
                          onClick={() =>
                            setExpandedChains((prev) => ({ ...prev, [rec.id]: !prev[rec.id] }))
                          }
                        >
                          {isExpanded
                            ? 'Hide Supersession History'
                            : `View Supersession History (${rec.supersession.chain.length} versions)`}
                        </button>
                        {isExpanded && (
                          <ol style={{ marginTop: '0.55rem', paddingLeft: '1.25rem', fontSize: '0.9rem' }}>
                            {rec.supersession.chain.map((item) => (
                              <li key={item.id} style={{ marginBottom: '0.35rem' }}>
                                <strong>v{item.version}</strong> ({item.noticeNumber || item.id}) — Published{' '}
                                {item.publicationDate || 'unknown'} · Effective {item.effectiveFrom || 'unknown'} to{' '}
                                {item.effectiveTo || 'current'}: {item.changeSummary || item.title}
                              </li>
                            ))}
                          </ol>
                        )}
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </section>
        )}

        {/* STEP 4: Anti-Scam & Domain Integrity Check */}
        {showStep(4) && (
          <section className="upg-panel" aria-labelledby="upg-step4-heading">
            <h2 id="upg-step4-heading">{tr('scam.heading')}</h2>
            <p>
              Test a suspicious link or claim description locally without entering passwords, OTPs, Aadhaar, PAN, or bank account numbers.
            </p>

            <form onSubmit={handleRunAntiScam}>
              <div className="upg-grid-filters">
                <div className="upg-field">
                  <label htmlFor="upg-scam-url">Claimed Portal / Notice URL (optional)</label>
                  <input
                    id="upg-scam-url"
                    type="text"
                    value={scamUrl}
                    onChange={(e) => setScamUrl(e.target.value)}
                    placeholder="https://udgam.rbi.org.in or suspicious link"
                  />
                </div>
                <div className="upg-field">
                  <label htmlFor="upg-scam-text">Message / Notice Claim Text (no personal IDs)</label>
                  <input
                    id="upg-scam-text"
                    type="text"
                    value={scamText}
                    onChange={(e) => setScamText(e.target.value)}
                    placeholder="e.g., Pay Rs 1500 processing fee on UPI within 24 hours"
                  />
                </div>
              </div>

              <div className="upg-actions" style={{ alignItems: 'center' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                  <input
                    type="checkbox"
                    checked={asksUpfrontFee}
                    onChange={(e) => setAsksUpfrontFee(e.target.checked)}
                  />
                  <span>Asks for upfront release fee / UPI / agent commission</span>
                </label>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                  <input
                    type="checkbox"
                    checked={asksCredentialsOrOtp}
                    onChange={(e) => setAsksCredentialsOrOtp(e.target.checked)}
                  />
                  <span>Asks for OTP, password, PIN, CVV, or screen sharing</span>
                </label>
              </div>

              <div className="upg-actions">
                <button type="submit" className="btn btn-primary">
                  Run Anti-Scam Check
                </button>
              </div>
            </form>

            {scamResult && !scamResult.ok && (
              <div className="upg-banner upg-banner--error" role="alert">
                <ShieldAlert size={18} aria-hidden="true" />
                <span>{scamResult.error}</span>
              </div>
            )}

            {scamResult && scamResult.ok && (
              <div
                className={`upg-banner ${
                  scamResult.flags.length > 0 ? 'upg-banner--error' : 'upg-banner--warning'
                }`}
                role="status"
              >
                <ShieldAlert size={18} aria-hidden="true" />
                <div>
                  <strong>Anti-Scam Assessment ({scamResult.riskLevel}): </strong>
                  <span>{scamResult.uncertaintyDisclaimer}</span>
                  {scamResult.flags.length > 0 && (
                    <ul style={{ margin: '0.45rem 0 0 1.2rem' }}>
                      {scamResult.flags.map((flag) => (
                        <li key={flag.id}>
                          <strong>[{flag.severity.toUpperCase()}] {flag.title}:</strong> {flag.explanation}
                        </li>
                      ))}
                    </ul>
                  )}
                  <p style={{ marginTop: '0.45rem', fontSize: '0.88rem' }}>
                    Official reporting: {OFFICIAL_AUTHORITIES.cyberHelpline.helpline} ·{' '}
                    <a
                      href={OFFICIAL_AUTHORITIES.cyberHelpline.officialPortalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      cybercrime.gov.in
                    </a>{' '}
                    ·{' '}
                    <a
                      href={OFFICIAL_AUTHORITIES.cyberHelpline.grievancePortalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      sachet.rbi.org.in
                    </a>
                  </p>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Contextual Glossary */}
        <section className="upg-panel" aria-labelledby="upg-glossary-heading">
          <h2 id="upg-glossary-heading" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <BookOpen size={18} aria-hidden="true" />
            <span>{tr('glossary.heading')}</span>
          </h2>
          <div className="upg-field" style={{ maxWidth: '360px', marginTop: '0.5rem' }}>
            <label htmlFor="upg-glossary-search">Filter glossary terms</label>
            <input
              id="upg-glossary-search"
              type="search"
              value={glossaryQuery}
              onChange={(e) => setGlossaryQuery(e.target.value)}
              placeholder="e.g., UDGAM, Escheat, IEPFA, Supersession"
            />
          </div>
          <div className="upg-grid-cards">
            {filteredGlossary.map((entry) => {
              const safeUrl = safeHttpUrl(entry.sourceUrl || '');
              return (
                <article key={entry.id} className="upg-notice-card" style={{ marginTop: 0 }}>
                  <h3>{entry.term}</h3>
                  <p>{isPlainLanguage ? entry.plainMeaning : entry.formalDefinition}</p>
                  {safeUrl && (
                    <a href={safeUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.84rem' }}>
                      Official Reference <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        {/* STEP 5: Checklist, Private Evidence Notes & Printable Case Summary */}
        {showStep(5) && (
          <section className="upg-panel" aria-labelledby="upg-step5-heading">
            <h2 id="upg-step5-heading">{tr('notes.heading')}</h2>
            <div className="upg-badge-row">
              <span className="upg-badge upg-badge--user">
                User-Submitted Observation / Device-Only Storage (Unverified)
              </span>
            </div>
            <p>
              Notes and checklist progress stay strictly on your device. Never enter Aadhaar, PAN, bank account numbers, OTPs, or passwords.
            </p>

            <ul className="upg-checklist" aria-label="Verification preparation checklist">
              {activeChecklist.map((item) => (
                <li key={item.id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={checkedIds.includes(item.id)}
                      onChange={() => handleToggleChecklist(item.id)}
                    />
                    <span>{item.label}</span>
                  </label>
                </li>
              ))}
            </ul>

            <form onSubmit={handleSavePrivateNote}>
              <div className="upg-grid-filters">
                <div className="upg-field">
                  <label htmlFor="upg-note-ref">Public Notice / Bank Reference Label (non-personal)</label>
                  <input
                    id="upg-note-ref"
                    type="text"
                    value={noticeRefInput}
                    onChange={(e) => setNoticeRefInput(e.target.value)}
                    placeholder="e.g., Gazette No. MH-2025-42 or SBI Branch Pune"
                  />
                </div>
              </div>
              <div className="upg-field" style={{ marginTop: '0.75rem' }}>
                <label htmlFor="upg-private-note">Private Evidence &amp; Verification Note (Device-Only)</label>
                <textarea
                  id="upg-private-note"
                  rows={3}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Write what you checked and what questions to ask the official branch or Tahsildar office..."
                />
              </div>

              {noteError && (
                <div className="upg-banner upg-banner--error" role="alert">
                  <ShieldAlert size={18} aria-hidden="true" />
                  <span>{noteError}</span>
                </div>
              )}
              {noteStatus && (
                <div className="upg-banner upg-banner--success" role="status">
                  <CheckCircle2 size={18} aria-hidden="true" />
                  <span>{noteStatus}</span>
                </div>
              )}

              <div className="upg-actions upg-no-print">
                <button type="submit" className="btn btn-primary">
                  Save Private Note Locally
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => handleGenerateSummary(false)}
                >
                  Preview Case Summary
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => handleGenerateSummary(true)}
                >
                  <Printer size={15} aria-hidden="true" /> Print Case Summary
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setExportedNotesJson(exportCaseNotesJson(storage))}
                >
                  <Download size={15} aria-hidden="true" /> Export Notes (JSON)
                </button>
                <button type="button" className="btn btn-secondary" onClick={handleDeleteCurrentNote}>
                  <Trash2 size={15} aria-hidden="true" /> Delete Category Note
                </button>
                <button type="button" className="btn btn-secondary" onClick={handleClearAllNotes}>
                  Clear All Notes
                </button>
              </div>
            </form>

            {Object.keys(notesMap).length > 0 && (
              <p style={{ marginTop: '0.65rem', fontSize: '0.86rem' }}>
                Saved device-only scopes: {Object.keys(notesMap).join(', ')}
              </p>
            )}

            {exportedNotesJson && (
              <pre
                style={{
                  marginTop: '0.75rem',
                  padding: '0.75rem',
                  background: 'var(--bg-main)',
                  border: '1px solid var(--border-main)',
                  borderRadius: 'var(--radius-sm)',
                  overflowX: 'auto',
                  fontSize: '0.82rem',
                }}
              >
                {exportedNotesJson}
              </pre>
            )}

            {caseSummaryPreview && (
              <div className="upg-notice-card" aria-label="Printable Case Summary Preview">
                <div className="upg-badge-row">
                  <span className="upg-badge upg-badge--official">
                    Section 1–2: Official Dated Sources ({caseSummaryPreview.officialSection.records.length})
                  </span>
                  <span className="upg-badge upg-badge--user">
                    Section 3: User Observation (Unverified)
                  </span>
                </div>
                <pre
                  style={{
                    whiteSpace: 'pre-wrap',
                    fontFamily: 'inherit',
                    fontSize: '0.88rem',
                    lineHeight: 1.5,
                    margin: 0,
                  }}
                >
                  {caseSummaryPreview.plainTextReport}
                </pre>
              </div>
            )}
          </section>
        )}

        {/* Human Review Submission Section */}
        <section className="upg-panel upg-no-print" aria-labelledby="upg-review-heading">
          <h2 id="upg-review-heading">{tr('review.heading')}</h2>
          <p>
            Submissions enter a human moderation queue and never modify verified official records automatically. Do not enter credentials or personal identifiers.
          </p>

          {submissionErrors.length > 0 && (
            <div
              ref={errorSummaryRef}
              tabIndex={-1}
              className="upg-banner upg-banner--error"
              role="alert"
            >
              <div>
                <strong>Please fix the following before submitting:</strong>
                <ul style={{ margin: '0.35rem 0 0 1.2rem' }}>
                  {submissionErrors.map((err) => (
                    <li key={err}>{err}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {submissionState.error && (
            <div className="upg-banner upg-banner--error" role="alert">
              <span>{submissionState.error}</span>
            </div>
          )}
          {submissionState.success && (
            <div className="upg-banner upg-banner--success" role="status">
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>{submissionState.success}</span>
            </div>
          )}

          <form onSubmit={handleSubmitForHumanReview}>
            <div className="upg-honeypot" aria-hidden="true">
              <label htmlFor="upg-website-trap">Leave blank</label>
              <input
                id="upg-website-trap"
                tabIndex={-1}
                autoComplete="off"
                value={submission.website_trap}
                onChange={(e) => setSubmission((p) => ({ ...p, website_trap: e.target.value }))}
              />
            </div>

            <div className="upg-grid-filters">
              <div className="upg-field">
                <label htmlFor="upg-sub-type">Submission Type</label>
                <select
                  id="upg-sub-type"
                  value={submission.submissionType}
                  onChange={(e) => setSubmission((p) => ({ ...p, submissionType: e.target.value }))}
                >
                  {HUMAN_REVIEW_SUBMISSION_TYPES.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="upg-field">
                <label htmlFor="upg-sub-state">State / UT or National Scope</label>
                <input
                  id="upg-sub-state"
                  type="text"
                  value={submission.state}
                  onChange={(e) => setSubmission((p) => ({ ...p, state: e.target.value }))}
                  placeholder="National, Maharashtra, Tamil Nadu..."
                />
              </div>

              <div className="upg-field">
                <label htmlFor="upg-sub-url">Official Source URL (if available)</label>
                <input
                  id="upg-sub-url"
                  type="url"
                  value={submission.officialSourceUrl}
                  onChange={(e) => setSubmission((p) => ({ ...p, officialSourceUrl: e.target.value }))}
                  placeholder="https://..."
                />
              </div>

              <div className="upg-field">
                <label htmlFor="upg-sub-date">Official Publication Date</label>
                <input
                  id="upg-sub-date"
                  type="date"
                  value={submission.sourceDate}
                  onChange={(e) => setSubmission((p) => ({ ...p, sourceDate: e.target.value }))}
                />
              </div>
            </div>

            {submission.submissionType === 'extracted_clause' && (
              <div className="upg-field" style={{ marginTop: '0.75rem' }}>
                <label htmlFor="upg-sub-clause">Extracted Public Notice Clause (for Human Verification)</label>
                <textarea
                  id="upg-sub-clause"
                  rows={2}
                  value={submission.extractedClauseText}
                  onChange={(e) =>
                    setSubmission((p) => ({ ...p, extractedClauseText: e.target.value }))
                  }
                  placeholder="Paste only the non-personal procedural clause from the notice..."
                />
              </div>
            )}

            <div className="upg-field" style={{ marginTop: '0.75rem' }}>
              <label htmlFor="upg-sub-summary">Description of Correction, Conflict, or Suspicious Notice</label>
              <textarea
                id="upg-sub-summary"
                rows={3}
                value={submission.summary}
                onChange={(e) => setSubmission((p) => ({ ...p, summary: e.target.value }))}
                placeholder="Describe the discrepancy, superseded circular, or suspicious claim without personal identifiers..."
              />
            </div>

            <div className="upg-actions" style={{ alignItems: 'center' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                <input
                  type="checkbox"
                  checked={submission.sourceUnavailableConfirmed}
                  onChange={(e) =>
                    setSubmission((p) => ({
                      ...p,
                      sourceUnavailableConfirmed: e.target.checked,
                    }))
                  }
                />
                <span>Confirm official source URL is unavailable / reporting a coverage gap</span>
              </label>
            </div>

            <div className="upg-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submissionState.submitting}
              >
                {submissionState.submitting ? 'Submitting…' : 'Submit for Human Review'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
