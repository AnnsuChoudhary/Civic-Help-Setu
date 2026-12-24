import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  HeartHandshake,
  RefreshCw,
  Scale,
  Share2,
  ShieldAlert,
  Trash2,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import StandardPageHeader from '../components/common/StandardPageHeader';
import UntranslatedBadge from '../components/common/UntranslatedBadge';
import { useLanguage } from '../context/LanguageContext';
import { copyLinkToClipboard } from '../services/directoryShareLinkService';
import { safeHttpUrl } from '../utils/safeContent';
import { FALLBACK_NOTE, isServiceContentTranslated } from '../utils/translationCoverage';
import {
  CAREGIVER_BENEFITS_RECORDS,
  DIRECTORY_STATUSES,
  INDIA_STATES_AND_UTS,
  MAX_COMPARE_JURISDICTIONS,
  NO_GUARANTEE_DISCLAIMER,
  RELATED_CAREGIVER_GUIDES,
  RULE_FIELDS,
  STATUS_LABELS,
  SUPPORT_CATEGORIES,
  buildSafeAnalyticsEvent,
  buildShareableDirectoryPath,
  compareCaregiverBenefits,
  deleteAllPrivateNotes,
  deletePrivateNote,
  evaluateCaregiverPreparedness,
  exportPrivateNotes,
  filterCaregiverBenefitRecords,
  getDirectoryCoverageSummary,
  getLocalizedBenefitField,
  hasForbiddenPersonalData,
  readPrivateNotes,
  savePrivateNote,
} from '../services/caregiverBenefitsDirectoryService';
import './CaregiverBenefitsDirectory.css';

const DEFAULT_COMPARE_TOKENS = ['DL', 'KL'];

export default function CaregiverBenefitsDirectory({
  loadDirectorySnapshot,
  initialOffline,
  referenceDate,
} = {}) {
  const { t, language, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const resultsHeadingRef = useRef(null);

  const [records, setRecords] = useState(() => CAREGIVER_BENEFITS_RECORDS);
  const [loading, setLoading] = useState(Boolean(loadDirectorySnapshot));
  const [serviceError, setServiceError] = useState('');
  const [isOffline, setIsOffline] = useState(() => {
    if (typeof initialOffline === 'boolean') return initialOffline;
    return typeof navigator !== 'undefined' ? navigator.onLine === false : false;
  });

  // Filters initialized safely from URL params (never reads private notes from URL)
  const [searchQuery, setSearchQuery] = useState(() => {
    const raw = searchParams.get('q') || '';
    return hasForbiddenPersonalData(raw) ? '' : raw;
  });
  const [jurisdictionType, setJurisdictionType] = useState(() => searchParams.get('type') || 'all');
  const [statusFilter, setStatusFilter] = useState(() => searchParams.get('status') || 'all');
  const [supportCategory, setSupportCategory] = useState(() => searchParams.get('cat') || 'all');
  const [compareTokens, setCompareTokens] = useState(() => {
    const validIds = new Set(CAREGIVER_BENEFITS_RECORDS.map((r) => r.id));
    const validCodes = new Set(INDIA_STATES_AND_UTS.map((p) => p.code));
    const fromUrl = (searchParams.get('compare') || '')
      .split(',')
      .map((s) => s.trim())
      .filter((token) => validIds.has(token) || validCodes.has(token.toUpperCase()))
      .map((token) => (validIds.has(token) ? token : token.toUpperCase()));
    return fromUrl.length ? fromUrl.slice(0, MAX_COMPARE_JURISDICTIONS) : DEFAULT_COMPARE_TOKENS;
  });

  const [validationAlert, setValidationAlert] = useState('');
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [shareFeedback, setShareFeedback] = useState('');
  const [speakingId, setSpeakingId] = useState(null);

  // Indicative preparedness check (coarse non-PII answers only)
  const [prepJurisdiction, setPrepJurisdiction] = useState('DL');
  const [hasBenchmarkDisability, setHasBenchmarkDisability] = useState('yes');
  const [hasHighSupportAssessment, setHasHighSupportAssessment] = useState('unsure');
  const [incomeBand, setIncomeBand] = useState('unsure');
  const [residencySatisfied, setResidencySatisfied] = useState('yes');

  // Local private notes state
  const [notesJurisdiction, setNotesJurisdiction] = useState('DL');
  const [storageReadWarning] = useState(() => {
    try {
      readPrivateNotes(undefined, { throwOnCorrupt: true });
      return '';
    } catch (err) {
      return err?.message || 'Saved private caregiver notes could not be read.';
    }
  });
  const [savedNotes, setSavedNotes] = useState(() => readPrivateNotes());
  const [noteInput, setNoteInput] = useState(() => readPrivateNotes().DL?.noteText || '');
  const [noteStatus, setNoteStatus] = useState(() => readPrivateNotes().DL?.applicationStatus || 'not_started');
  const [noteError, setNoteError] = useState('');
  const [noteMessage, setNoteMessage] = useState('');
  const [exportPreview, setExportPreview] = useState(null);

  const evalDate = useMemo(() => referenceDate || new Date(), [referenceDate]);
  const speechAvailable =
    typeof window !== 'undefined' && typeof window.speechSynthesis !== 'undefined';

  useEffect(() => {
    document.title = `${t(
      'caregiverBenefits.title',
      'State-Wise Caregiver & Personal Assistance Benefit Directory'
    )} | Civic Help Setu`;
  }, [t]);

  const syncSnapshot = useCallback(async () => {
    if (!loadDirectorySnapshot) {
      setRecords(CAREGIVER_BENEFITS_RECORDS);
      setServiceError('');
      setLoading(false);
      return;
    }
    setLoading(true);
    setServiceError('');
    try {
      const next = await loadDirectorySnapshot();
      if (!Array.isArray(next) || next.length === 0) {
        throw new Error('Directory snapshot returned no records.');
      }
      setRecords(next);
      setLiveAnnouncement('Caregiver benefit directory loaded.');
    } catch {
      setRecords(CAREGIVER_BENEFITS_RECORDS);
      setServiceError(
        'Live directory sync is temporarily unavailable. Showing locally bundled verified & unverified records.'
      );
      setLiveAnnouncement('Live directory sync unavailable; fallback records shown.');
    } finally {
      setLoading(false);
    }
  }, [loadDirectorySnapshot]);

  useEffect(() => {
    if (!loadDirectorySnapshot) return undefined;
    let active = true;

    async function loadInitial() {
      try {
        const next = await loadDirectorySnapshot();
        if (!active) return;
        if (!Array.isArray(next) || next.length === 0) {
          throw new Error('Directory snapshot returned no records.');
        }
        setRecords(next);
        setServiceError('');
        setLiveAnnouncement('Caregiver benefit directory loaded.');
      } catch {
        if (!active) return;
        setRecords(CAREGIVER_BENEFITS_RECORDS);
        setServiceError(
          'Live directory sync is temporarily unavailable. Showing locally bundled verified & unverified records.'
        );
        setLiveAnnouncement('Live directory sync unavailable; fallback records shown.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadInitial();
    return () => {
      active = false;
    };
  }, [loadDirectorySnapshot]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onOnline = () => {
      setIsOffline(false);
      setLiveAnnouncement('Connection restored.');
    };
    const onOffline = () => {
      setIsOffline(true);
      setLiveAnnouncement('Offline mode active. Bundled records and private local notes remain available.');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(
    () => () => {
      if (typeof window !== 'undefined') {
        window.speechSynthesis?.cancel?.();
      }
    },
    []
  );

  const handleToggleSpeech = (rec) => {
    if (!speechAvailable) return;
    if (speakingId === rec.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    if (typeof window.SpeechSynthesisUtterance !== 'function') return;
    const utterance = new window.SpeechSynthesisUtterance(
      `${rec.jurisdictionName}. ${rec.schemeName}. ${rec.plainLanguageSummary}`
    );
    utterance.rate = 0.95;
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(rec.id);
    window.speechSynthesis.speak(utterance);
  };

  const handleSelectNotesJurisdiction = (code) => {
    setNotesJurisdiction(code);
    setExportPreview(null);
    const existing = savedNotes[code];
    setNoteInput(existing?.noteText || '');
    setNoteStatus(existing?.applicationStatus || 'not_started');
    setNoteError('');
    setNoteMessage('');
  };

  const handleSearchChange = (value) => {
    if (hasForbiddenPersonalData(value)) {
      setValidationAlert(
        'Personal identifiers (Aadhaar, PAN, phone, email, OTP, or bank account numbers) cannot be entered into directory search or shareable links.'
      );
      return;
    }
    setValidationAlert('');
    setSearchQuery(value);
  };

  const handleToggleCompare = (rec) => {
    setValidationAlert('');
    setCompareTokens((prev) => {
      const existingMatch = prev.find((tok) => tok === rec.id || tok === rec.jurisdictionCode);
      if (existingMatch) {
        const next = prev.filter((tok) => tok !== existingMatch);
        setLiveAnnouncement(`Removed ${rec.schemeName} (${rec.jurisdictionCode}) from state comparison.`);
        return next;
      }
      if (prev.length >= MAX_COMPARE_JURISDICTIONS) {
        setValidationAlert(`You can compare up to ${MAX_COMPARE_JURISDICTIONS} schemes or States/UTs at once. Remove one first.`);
        return prev;
      }
      setLiveAnnouncement(`Added ${rec.schemeName} (${rec.jurisdictionCode}) to state comparison.`);
      buildSafeAnalyticsEvent('compare_toggle', {
        jurisdictionCode: rec.jurisdictionCode,
        supportCategory: rec.supportCategory,
      });
      return [...prev, rec.id];
    });
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setJurisdictionType('all');
    setStatusFilter('all');
    setSupportCategory('all');
    setValidationAlert('');
    setSearchParams({}, { replace: true });
    setLiveAnnouncement('All directory filters reset.');
    resultsHeadingRef.current?.focus();
  };

  const handleCopyShareLink = async () => {
    const sharePath = buildShareableDirectoryPath('/caregiver-benefits', {
      q: searchQuery,
      type: jurisdictionType,
      status: statusFilter,
      cat: supportCategory,
      compare: compareTokens,
    });
    const fullUrl = typeof window !== 'undefined' ? `${window.location.origin}${sharePath}` : sharePath;
    setSearchParams(new URLSearchParams(sharePath.split('?')[1] || ''), { replace: true });

    const copyOutcome = await copyLinkToClipboard(fullUrl);
    setShareFeedback(
      copyOutcome === 'copied'
        ? `Shareable filter URL copied (private notes excluded): ${sharePath}`
        : `Shareable filter URL ready (private notes excluded): ${sharePath}`
    );
  };

  const filteredRecords = useMemo(
    () =>
      filterCaregiverBenefitRecords(
        {
          jurisdictionType,
          status: statusFilter,
          supportCategory,
          searchQuery,
        },
        evalDate,
        records
      ),
    [jurisdictionType, statusFilter, supportCategory, searchQuery, evalDate, records]
  );

  const comparisonRows = useMemo(
    () => compareCaregiverBenefits(compareTokens, evalDate, records),
    [compareTokens, evalDate, records]
  );

  const preparednessResult = useMemo(
    () =>
      evaluateCaregiverPreparedness(
        {
          jurisdictionCode: prepJurisdiction,
          hasBenchmarkDisability,
          hasHighSupportAssessment,
          incomeBand,
          residencySatisfied,
        },
        evalDate,
        records
      ),
    [prepJurisdiction, hasBenchmarkDisability, hasHighSupportAssessment, incomeBand, residencySatisfied, evalDate, records]
  );

  const summaryCounts = useMemo(
    () => getDirectoryCoverageSummary(records, evalDate),
    [records, evalDate]
  );

  const handleSavePrivateNote = (event) => {
    event.preventDefault();
    setNoteError('');
    setNoteMessage('');
    setExportPreview(null);
    try {
      savePrivateNote(notesJurisdiction, {
        noteText: noteInput,
        applicationStatus: noteStatus,
      });
      setSavedNotes(readPrivateNotes());
      setNoteMessage(`Private note saved locally for ${notesJurisdiction}. It is never shared in URLs or analytics.`);
    } catch (err) {
      setNoteError(err.message);
    }
  };

  const handleExportNotes = () => {
    const payload = exportPrivateNotes();
    setExportPreview(payload);
    try {
      if (
        typeof document !== 'undefined' &&
        typeof URL !== 'undefined' &&
        typeof URL.createObjectURL === 'function' &&
        typeof URL.revokeObjectURL === 'function'
      ) {
        const json = JSON.stringify(payload, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'caregiver-benefits-private-notes.json';
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      }
    } catch {
      // Export JSON preview remains displayed on screen even if browser download APIs are restricted.
    }
    setNoteMessage(`Prepared private JSON export (${payload.noteCount} jurisdiction note(s)).`);
  };

  const handleDeleteNote = () => {
    setNoteError('');
    try {
      deletePrivateNote(notesJurisdiction);
      const next = readPrivateNotes();
      setSavedNotes(next);
      setNoteInput('');
      setNoteStatus('not_started');
      setExportPreview(null);
      setNoteMessage(`Deleted local note for ${notesJurisdiction}.`);
    } catch (err) {
      setNoteError(err.message);
    }
  };

  const handleDeleteAllNotes = () => {
    setNoteError('');
    try {
      deleteAllPrivateNotes();
      setSavedNotes({});
      setNoteInput('');
      setNoteStatus('not_started');
      setExportPreview(null);
      setNoteMessage('Deleted all locally stored caregiver notes from this browser.');
    } catch (err) {
      setNoteError(err.message);
    }
  };

  const showLanguageFallback = !isServiceContentTranslated(language);

  return (
    <div className="caregiver-benefits-page section">
      <div className="container">
        <nav className="cb-skip-links" aria-label="Page sections">
          <a className="cb-skip-link" href="#cb-filter-heading">Skip to filters</a>
          <a className="cb-skip-link" href="#cb-compare-heading">Skip to state comparison</a>
          <a className="cb-skip-link" href="#cb-results-heading">Skip to directory records</a>
          <a className="cb-skip-link" href="#cb-prep-heading">Skip to preparedness check</a>
          <a className="cb-skip-link" href="#cb-notes-heading">Skip to private notes</a>
        </nav>

        <StandardPageHeader
          eyebrow={t('caregiverBenefits.eyebrow', 'Disability & High-Support Welfare')}
          eyebrowIcon={<HeartHandshake size={16} />}
          badgeText={t('caregiverBenefits.badge', 'State-by-State Evidence')}
          badgeType="accent"
          title={t('caregiverBenefits.title', 'State-Wise Caregiver & Personal Assistance Benefit Directory')}
          subtitle={t(
            'caregiverBenefits.subtitle',
            'Compare verified state and UT caregiver allowances, attendant support, and high-support financial assistance from official orders without assuming a universal national allowance.'
          )}
        />

        <div className="cb-controls-bar">
          <div className="cb-summary-chips" aria-label="Verification coverage summary">
            <span className="cb-summary-chip">States &amp; UTs tracked: {summaryCounts.totalStatesAndUts}</span>
            <span className="cb-summary-chip">Verified Active States/UTs: {summaryCounts.active}</span>
            <span className="cb-summary-chip">Unavailable (No Dedicated Order): {summaryCounts.unavailable}</span>
            <span className="cb-summary-chip">Not Found / Awaiting Verification: {summaryCounts.awaiting}</span>
          </div>

          <button
            type="button"
            className="cb-btn"
            aria-pressed={isPlainLanguage}
            onClick={togglePlainLanguage}
          >
            {isPlainLanguage ? 'Plain Language: On' : 'Plain Language: Off'}
          </button>
        </div>

        {showLanguageFallback && (
          <div className="cb-banner cb-banner--info" role="note">
            <UntranslatedBadge />
            <p className="cb-muted" style={{ margin: 0 }}>
              {FALLBACK_NOTE}
            </p>
          </div>
        )}

        <div className="cb-banner cb-banner--info" role="note">
          <strong>{t('caregiverBenefits.noUniversalHeading', 'Important Reality Check:')}</strong>{' '}
          {NO_GUARANTEE_DISCLAIMER}
        </div>

        {isOffline && (
          <div className="cb-banner cb-banner--warning" role="status" aria-live="polite">
            <WifiOff size={16} aria-hidden="true" style={{ verticalAlign: 'text-bottom', marginRight: '0.4rem' }} />
            <strong>Offline mode:</strong> Displaying bundled verified and awaiting-verification records. Your private notes remain saved locally in this browser.
          </div>
        )}

        {serviceError && (
          <div className="cb-banner cb-banner--error" role="alert" aria-live="assertive">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>
                <AlertTriangle size={16} aria-hidden="true" style={{ verticalAlign: 'text-bottom', marginRight: '0.4rem' }} />
                {serviceError}
              </span>
              <button type="button" className="cb-btn" onClick={syncSnapshot}>
                <RefreshCw size={15} aria-hidden="true" />
                <span>{t('caregiverBenefits.retrySync', 'Retry Sync')}</span>
              </button>
            </div>
            <p className="cb-recovery-links">
              Recovery links:{' '}
              <a className="cb-external-link" href="https://depwd.gov.in/" target="_blank" rel="noopener noreferrer">
                DEPwD <ExternalLink size={13} aria-hidden="true" />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>{' '}
              ·{' '}
              <a className="cb-external-link" href="https://www.swavlambancard.gov.in/" target="_blank" rel="noopener noreferrer">
                Swavlamban UDID <ExternalLink size={13} aria-hidden="true" />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>{' '}
              ·{' '}
              <a className="cb-external-link" href="https://www.myscheme.gov.in/" target="_blank" rel="noopener noreferrer">
                myScheme <ExternalLink size={13} aria-hidden="true" />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>{' '}
              ·{' '}
              <a className="cb-external-link" href="https://nationaltrust.nic.in/" target="_blank" rel="noopener noreferrer">
                The National Trust <ExternalLink size={13} aria-hidden="true" />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </p>
          </div>
        )}

        {validationAlert && (
          <div className="cb-banner cb-banner--error" role="alert" aria-live="assertive">
            <ShieldAlert size={16} aria-hidden="true" style={{ verticalAlign: 'text-bottom', marginRight: '0.4rem' }} />
            {validationAlert}
          </div>
        )}

        {storageReadWarning && (
          <div className="cb-banner cb-banner--warning" role="status" aria-live="polite">
            <AlertTriangle size={16} aria-hidden="true" style={{ verticalAlign: 'text-bottom', marginRight: '0.4rem' }} />
            {storageReadWarning}
          </div>
        )}

        {/* FILTER & SEARCH PANEL */}
        <section className="cb-panel" aria-labelledby="cb-filter-heading">
          <h2 id="cb-filter-heading" tabIndex={-1}>{t('caregiverBenefits.filterHeading', 'Filter by State, UT, or Verification Status')}</h2>
          <p className="cb-muted">
            Select a State or Union Territory to inspect official orders, per-rule provenance, and last-verified dates. Missing or unconfirmed jurisdictions are transparently labeled as Not Found / Awaiting Verification.
          </p>
          <div className="cb-filter-grid">
            <label className="cb-field" htmlFor="cb-search-input">
              <span>{t('caregiverBenefits.searchLabel', 'Search State, UT, or Scheme')}</span>
              <input
                id="cb-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="e.g., Kerala, Tamil Nadu, Delhi, Aswasakiranam..."
              />
            </label>

            <label className="cb-field" htmlFor="cb-type-select">
              <span>{t('caregiverBenefits.jurisdictionTypeLabel', 'Jurisdiction Type')}</span>
              <select
                id="cb-type-select"
                value={jurisdictionType}
                onChange={(e) => setJurisdictionType(e.target.value)}
              >
                <option value="all">All (Central Reference, States &amp; UTs)</option>
                <option value="central_reference">Central / Statutory Reference Only</option>
                <option value="state">States (28)</option>
                <option value="ut">Union Territories (8)</option>
              </select>
            </label>

            <label className="cb-field" htmlFor="cb-status-select">
              <span>{t('caregiverBenefits.statusLabel', 'Verification Status')}</span>
              <select
                id="cb-status-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Statuses</option>
                {Object.entries(STATUS_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </label>

            <label className="cb-field" htmlFor="cb-category-select">
              <span>{t('caregiverBenefits.categoryLabel', 'Support Type')}</span>
              <select
                id="cb-category-select"
                value={supportCategory}
                onChange={(e) => setSupportCategory(e.target.value)}
              >
                <option value="all">All Support Categories</option>
                {SUPPORT_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.label}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="cb-actions-row">
            <button type="button" className="cb-btn" onClick={handleResetFilters}>
              {t('caregiverBenefits.resetFilters', 'Reset Filters')}
            </button>
            <button type="button" className="cb-btn" onClick={handleCopyShareLink}>
              <Share2 size={15} aria-hidden="true" />
              <span>{t('caregiverBenefits.copyShareLink', 'Copy Shareable Filter Link')}</span>
            </button>
            {loadDirectorySnapshot && (
              <button type="button" className="cb-btn" onClick={syncSnapshot}>
                <RefreshCw size={15} aria-hidden="true" />
                <span>{t('caregiverBenefits.refreshDirectory', 'Refresh Directory')}</span>
              </button>
            )}
          </div>
          {shareFeedback && (
            <p role="status" aria-live="polite" className="cb-muted" style={{ marginTop: '0.65rem' }}>
              {shareFeedback}
            </p>
          )}
        </section>

        {/* STATE COMPARISON MATRIX */}
        <section className="cb-panel" aria-labelledby="cb-compare-heading">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.75rem', alignItems: 'center' }}>
            <div>
              <h2 id="cb-compare-heading" tabIndex={-1}>
                <Scale size={18} aria-hidden="true" style={{ verticalAlign: 'text-bottom', marginRight: '0.4rem' }} />
                {t('caregiverBenefits.compareHeading', 'Side-by-Side State / UT Comparison')}
              </h2>
              <p className="cb-muted" style={{ margin: 0 }}>
                Comparing {comparisonRows.length} of up to {MAX_COMPARE_JURISDICTIONS} selected schemes or jurisdictions. Toggle &ldquo;Compare&rdquo; on any card below.
              </p>
            </div>
            {comparisonRows.length > 0 && (
              <button type="button" className="cb-btn" onClick={() => setCompareTokens([])}>
                {t('caregiverBenefits.clearComparison', 'Clear Comparison')}
              </button>
            )}
          </div>

          {comparisonRows.length === 0 ? (
            <p className="cb-muted" role="status" style={{ marginTop: '0.75rem' }}>
              No States or UTs selected for comparison. Use &ldquo;Add to Compare&rdquo; on any card below to compare target groups, assessments, income rules, amounts, and appeal routes.
            </p>
          ) : (
            <div className="cb-table-wrap" tabIndex={0} role="region" aria-label="State and Union Territory caregiver benefit comparison table">
              <table className="cb-table">
                <caption>Comparison of official caregiver and high-support benefit rules across selected jurisdictions</caption>
                <thead>
                  <tr>
                    <th scope="col">Dimension</th>
                    {comparisonRows.map((col) => (
                      <th scope="col" key={col.id}>
                        {col.jurisdictionName} ({col.jurisdictionCode})
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Status</th>
                    {comparisonRows.map((col) => (
                      <td key={col.id}>
                        <span className={`cb-status-badge cb-status-badge--${col.displayStatus}`}>
                          {col.statusLabel}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Scheme / Order</th>
                    {comparisonRows.map((col) => <td key={col.id}>{col.schemeName}</td>)}
                  </tr>
                  <tr>
                    <th scope="row">Target Group</th>
                    {comparisonRows.map((col) => <td key={col.id}>{col.targetGroup}</td>)}
                  </tr>
                  <tr>
                    <th scope="row">Assessment</th>
                    {comparisonRows.map((col) => <td key={col.id}>{col.assessmentRequirement}</td>)}
                  </tr>
                  <tr>
                    <th scope="row">Income Rules</th>
                    {comparisonRows.map((col) => <td key={col.id}>{col.incomeRules}</td>)}
                  </tr>
                  <tr>
                    <th scope="row">Benefit Form</th>
                    {comparisonRows.map((col) => <td key={col.id}>{col.benefitForm}</td>)}
                  </tr>
                  <tr>
                    <th scope="row">Application Authority</th>
                    {comparisonRows.map((col) => <td key={col.id}>{col.applicationAuthority}</td>)}
                  </tr>
                  <tr>
                    <th scope="row">Renewal Route</th>
                    {comparisonRows.map((col) => <td key={col.id}>{col.renewalRoute}</td>)}
                  </tr>
                  <tr>
                    <th scope="row">Appeal Route</th>
                    {comparisonRows.map((col) => <td key={col.id}>{col.appealRoute}</td>)}
                  </tr>
                  <tr>
                    <th scope="row">Evidence &amp; Last Verified</th>
                    {comparisonRows.map((col) => {
                      const safeUrl = safeHttpUrl(col.officialSourceUrl);
                      return (
                        <td key={col.id}>
                          <div>{col.issuingAuthority}</div>
                          <div>Verified: {col.lastVerifiedDate}</div>
                          {safeUrl ? (
                            <a className="cb-external-link" href={safeUrl} target="_blank" rel="noopener noreferrer">
                              Official source <ExternalLink size={13} aria-hidden="true" />
                              <span className="sr-only"> (opens in a new tab)</span>
                            </a>
                          ) : (
                            <span>Official URL unavailable</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* DIRECTORY RESULTS */}
        <section className="cb-panel" aria-labelledby="cb-results-heading">
          <h2 id="cb-results-heading" ref={resultsHeadingRef} tabIndex={-1}>
            {t('caregiverBenefits.directoryHeading', 'Jurisdiction Benefit Records')} ({filteredRecords.length})
          </h2>

          {loading ? (
            <div role="status" aria-live="polite" aria-busy="true" className="cb-banner">
              Loading state-wise caregiver and personal assistance benefit records...
            </div>
          ) : filteredRecords.length === 0 ? (
            <div role="status" aria-live="polite" className="cb-banner">
              <p style={{ marginTop: 0 }}>
                No directory records match your current search or filter settings. Zero matches here does not mean support is unavailable in your district.
              </p>
              <button type="button" className="cb-btn cb-btn--primary" onClick={handleResetFilters}>
                {t('caregiverBenefits.resetFilters', 'Reset Filters')}
              </button>
            </div>
          ) : (
            <div className="cb-cards-grid">
              {filteredRecords.map((rec) => {
                const isCompared = compareTokens.some(
                  (tok) => tok === rec.id || tok === rec.jurisdictionCode
                );
                const localizedTitle = getLocalizedBenefitField(rec, 'schemeName', language);
                const localizedSummary = getLocalizedBenefitField(rec, 'plainLanguageSummary', language);
                const safeOfficialUrl = safeHttpUrl(rec.officialSourceUrl);
                const safePortalUrl = safeHttpUrl(rec.portalUrl);

                return (
                  <article key={rec.id} className="cb-card" aria-labelledby={`card-title-${rec.id}`}>
                    <div className="cb-card-header">
                      <div>
                        <p className="cb-muted" style={{ margin: 0, fontSize: '0.85rem', fontWeight: 700 }}>
                          {rec.jurisdictionName} ({rec.jurisdictionCode})
                        </p>
                        <h3 id={`card-title-${rec.id}`} style={{ margin: '0.2rem 0 0' }}>
                          {localizedTitle.text}
                        </h3>
                      </div>
                      <span className={`cb-status-badge cb-status-badge--${rec.displayStatus}`}>
                        {rec.displayStatus === DIRECTORY_STATUSES.ACTIVE ? (
                          <CheckCircle2 size={14} aria-hidden="true" />
                        ) : (
                          <ShieldAlert size={14} aria-hidden="true" />
                        )}
                        <span>{rec.statusLabel}</span>
                      </span>
                    </div>

                    {localizedTitle.isFallback && language !== 'en' && (
                      <p className="cb-muted" style={{ margin: 0, fontSize: '0.82rem' }}>
                        Shown in English (official wording not translated into selected language).
                      </p>
                    )}

                    <div className="cb-plain-box">
                      <strong>{isPlainLanguage ? 'Plain-language guide:' : 'Summary:'}</strong>{' '}
                      {localizedSummary.text}
                    </div>

                    {rec.isStale && (
                      <div className="cb-banner cb-banner--warning" role="status">
                        Verification date ({rec.lastVerifiedDate}) exceeds the 90-day freshness window. Rules are withheld until re-verified against current official orders.
                      </div>
                    )}

                    <dl className="cb-dl">
                      <div className="cb-dl-row">
                        <dt>Issuing Authority</dt>
                        <dd>{rec.issuingAuthority}</dd>
                      </div>
                      <div className="cb-dl-row">
                        <dt>Official Source</dt>
                        <dd>
                          {safeOfficialUrl ? (
                            <a className="cb-external-link" href={safeOfficialUrl} target="_blank" rel="noopener noreferrer">
                              {rec.officialSourceUrl} <ExternalLink size={13} aria-hidden="true" />
                              <span className="sr-only"> (opens in a new tab)</span>
                            </a>
                          ) : (
                            'Unavailable'
                          )}
                          {safePortalUrl && safePortalUrl !== safeOfficialUrl && (
                            <>
                              {' · '}
                              <a className="cb-external-link" href={safePortalUrl} target="_blank" rel="noopener noreferrer">
                                Application portal <ExternalLink size={13} aria-hidden="true" />
                                <span className="sr-only"> (opens in a new tab)</span>
                              </a>
                            </>
                          )}
                        </dd>
                      </div>
                      <div className="cb-dl-row">
                        <dt>Publication / Effective Date</dt>
                        <dd>
                          {rec.publicationDate || rec.publicationBasis || 'Unavailable'}
                          {rec.effectiveDate ? ` (Effective: ${rec.effectiveDate})` : ''}
                        </dd>
                      </div>
                      <div className="cb-dl-row">
                        <dt>Last Verified</dt>
                        <dd>{rec.lastVerifiedDate || 'Not verified yet'}</dd>
                      </div>

                      {rec.rulesVisible ? (
                        RULE_FIELDS.map((field) => {
                          const evaluatedRule = rec.evaluatedRules?.[field.key];
                          const ruleText = evaluatedRule?.visible
                            ? (isPlainLanguage ? evaluatedRule.plainLanguage : evaluatedRule.summary) ||
                              'Not stated on checked official source'
                            : 'Unavailable / awaiting verification';
                          const ruleSourceUrl = safeHttpUrl(evaluatedRule?.officialSourceUrl);

                          return (
                            <div key={field.key} className="cb-dl-row">
                              <dt>{field.label}</dt>
                              <dd>
                                <div>{ruleText}</div>
                                <p className="cb-rule-provenance">
                                  Rule provenance: {evaluatedRule?.issuingAuthority || rec.issuingAuthority} · Jurisdiction: {evaluatedRule?.jurisdictionCode || rec.jurisdictionCode} · Verified: {evaluatedRule?.lastVerifiedDate || rec.lastVerifiedDate || 'Not verified'}
                                  {ruleSourceUrl && (
                                    <>
                                      {' · '}
                                      <a className="cb-external-link" href={ruleSourceUrl} target="_blank" rel="noopener noreferrer">
                                        Source
                                        <span className="sr-only"> (opens in a new tab)</span>
                                      </a>
                                    </>
                                  )}
                                </p>
                              </dd>
                            </div>
                          );
                        })
                      ) : (
                        <div className="cb-dl-row">
                          <dt>Scheme Rules</dt>
                          <dd>
                            Unavailable / awaiting verification. No eligibility, benefit amount, or deadline is inferred.
                          </dd>
                        </div>
                      )}
                    </dl>

                    <div className="cb-actions-row">
                      {rec.jurisdictionCode !== 'IN-CENTRAL' && (
                        <button
                          type="button"
                          className="cb-btn"
                          aria-pressed={isCompared}
                          onClick={() => handleToggleCompare(rec)}
                        >
                          {isCompared ? `Comparing ${rec.jurisdictionCode}` : `Add ${rec.jurisdictionCode} to Compare`}
                        </button>
                      )}
                      {speechAvailable && (
                        <button
                          type="button"
                          className="cb-btn"
                          aria-pressed={speakingId === rec.id}
                          onClick={() => handleToggleSpeech(rec)}
                        >
                          <Volume2 size={15} aria-hidden="true" />
                          <span>{speakingId === rec.id ? 'Stop Read Aloud' : 'Read Aloud'}</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* NON-BINDING PREPAREDNESS CHECK */}
        <section className="cb-panel" aria-labelledby="cb-prep-heading">
          <h2 id="cb-prep-heading" tabIndex={-1}>{t('caregiverBenefits.prepHeading', 'Indicative Preparedness Check (No Personal Data)')}</h2>
          <p className="cb-muted">
            Answer coarse yes/no/unsure prompts to see which official documents and authorities to check in your State/UT. No medical diagnosis or guarantee of approval is made.
          </p>
          <div className="cb-filter-grid">
            <label className="cb-field" htmlFor="prep-jurisdiction">
              <span>State / Union Territory</span>
              <select id="prep-jurisdiction" value={prepJurisdiction} onChange={(e) => setPrepJurisdiction(e.target.value)}>
                {INDIA_STATES_AND_UTS.map((p) => (
                  <option key={p.code} value={p.code}>{p.name} ({p.code})</option>
                ))}
              </select>
            </label>
            <label className="cb-field" htmlFor="prep-benchmark">
              <span>Benchmark disability (40%+) or bedridden status</span>
              <select id="prep-benchmark" value={hasBenchmarkDisability} onChange={(e) => setHasBenchmarkDisability(e.target.value)}>
                <option value="yes">Yes</option>
                <option value="no">No</option>
                <option value="unsure">Unsure</option>
              </select>
            </label>
            <label className="cb-field" htmlFor="prep-highsupport">
              <span>High-support assessment completed</span>
              <select id="prep-highsupport" value={hasHighSupportAssessment} onChange={(e) => setHasHighSupportAssessment(e.target.value)}>
                <option value="yes">Yes</option>
                <option value="no">No</option>
                <option value="unsure">Unsure</option>
              </select>
            </label>
            <label className="cb-field" htmlFor="prep-income">
              <span>Household income / BPL band</span>
              <select id="prep-income" value={incomeBand} onChange={(e) => setIncomeBand(e.target.value)}>
                <option value="bpl">BPL category</option>
                <option value="under_1l">Annual income up to ₹1 lakh</option>
                <option value="under_8l">Annual income under ₹8 lakh</option>
                <option value="above">Above ₹8 lakh</option>
                <option value="unsure">Unsure</option>
              </select>
            </label>
            <label className="cb-field" htmlFor="prep-residency">
              <span>State residency requirement met</span>
              <select id="prep-residency" value={residencySatisfied} onChange={(e) => setResidencySatisfied(e.target.value)}>
                <option value="yes">Yes</option>
                <option value="no">No</option>
                <option value="unsure">Unsure</option>
              </select>
            </label>
          </div>

          {preparednessResult.ok && (
            <div className="cb-banner cb-banner--info" role="status" aria-live="polite" style={{ marginTop: '1rem' }}>
              <h3 style={{ marginTop: 0 }}>{preparednessResult.headline}</h3>
              <ul>
                {preparednessResult.steps.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ul>
              <p style={{ marginBottom: 0, fontSize: '0.88rem' }}>{preparednessResult.disclaimer}</p>
            </div>
          )}
        </section>

        {/* LOCAL PRIVATE CAREGIVER NOTES WITH EXPORT & DELETE */}
        <section className="cb-panel" aria-labelledby="cb-notes-heading">
          <h2 id="cb-notes-heading" tabIndex={-1}>{t('caregiverBenefits.notesHeading', 'Private Application Notes (Device-Only)')}</h2>
          <p className="cb-muted">
            Notes are stored only in this browser&apos;s local storage. They are never sent to servers, public maps, analytics, or shareable links. Never enter Aadhaar, PAN, phone numbers, emails, OTPs, or bank account numbers.
          </p>

          <form onSubmit={handleSavePrivateNote}>
            <div className="cb-filter-grid">
              <label className="cb-field" htmlFor="notes-jurisdiction">
                <span>Jurisdiction for private note</span>
                <select
                  id="notes-jurisdiction"
                  value={notesJurisdiction}
                  onChange={(e) => handleSelectNotesJurisdiction(e.target.value)}
                >
                  {INDIA_STATES_AND_UTS.map((p) => (
                    <option key={p.code} value={p.code}>{p.name} ({p.code})</option>
                  ))}
                </select>
              </label>

              <label className="cb-field" htmlFor="notes-app-status">
                <span>Application stage</span>
                <select
                  id="notes-app-status"
                  value={noteStatus}
                  onChange={(e) => setNoteStatus(e.target.value)}
                >
                  <option value="not_started">Not started</option>
                  <option value="gathering_certificates">Gathering UDID / medical board records</option>
                  <option value="submitted">Submitted to authority</option>
                  <option value="appeal_or_renewal">Renewal / appeal follow-up</option>
                </select>
              </label>
            </div>

            <label className="cb-field" htmlFor="notes-textarea" style={{ marginTop: '1rem' }}>
              <span>Private caregiver checklist note (no Aadhaar, phone, email, or bank numbers)</span>
              <textarea
                id="notes-textarea"
                maxLength={1000}
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Example: Check District Social Welfare Officer assessment board schedule on Monday."
              />
            </label>

            <div className="cb-actions-row">
              <button type="submit" className="cb-btn cb-btn--primary">
                {t('caregiverBenefits.savePrivateNote', 'Save Private Note')}
              </button>
              <button type="button" className="cb-btn" onClick={handleExportNotes}>
                <Download size={15} aria-hidden="true" />
                <span>{t('caregiverBenefits.exportPrivateNotes', 'Export Private Notes (JSON)')}</span>
              </button>
              <button type="button" className="cb-btn cb-btn--danger" onClick={handleDeleteNote}>
                <Trash2 size={15} aria-hidden="true" />
                <span>{t('caregiverBenefits.deleteStateNote', 'Delete State Note')}</span>
              </button>
              <button type="button" className="cb-btn cb-btn--danger" onClick={handleDeleteAllNotes}>
                <Trash2 size={15} aria-hidden="true" />
                <span>{t('caregiverBenefits.deleteAllNotes', 'Delete All Notes')}</span>
              </button>
            </div>
          </form>

          {noteError && (
            <div className="cb-banner cb-banner--error" role="alert" aria-live="assertive">
              {noteError}
            </div>
          )}
          {noteMessage && (
            <div className="cb-banner cb-banner--info" role="status" aria-live="polite">
              {noteMessage}
            </div>
          )}

          {exportPreview && (
            <pre className="cb-export-preview" aria-label="Exported private notes JSON preview">
              {JSON.stringify(exportPreview, null, 2)}
            </pre>
          )}
        </section>

        {/* RELATED EXISTING CIVIC HELP SETU WORKFLOWS */}
        <section className="cb-panel" aria-labelledby="cb-related-heading">
          <h2 id="cb-related-heading">
            {t('caregiverBenefits.relatedGuidesHeading', 'Related Civic Help Setu Directories & Grievance Tools')}
          </h2>
          <p className="cb-muted" style={{ margin: 0 }}>
            Continue with existing Civic Help Setu workflows for caregiver household checklists, Samarth respite homes, Niramaya health insurance, disability tax deductions, or commissioner appeals.
          </p>
          <ul className="cb-related-guides">
            {RELATED_CAREGIVER_GUIDES.map((guide) => (
              <li key={guide.to}>
                <Link className="cb-external-link" to={guide.to}>
                  {guide.title}
                </Link>
                <p className="cb-muted" style={{ margin: '0.2rem 0 0', fontSize: '0.88rem' }}>
                  {guide.description}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <p className="sr-only" role="status" aria-live="polite">
          {liveAnnouncement}
        </p>
      </div>
    </div>
  );
}
