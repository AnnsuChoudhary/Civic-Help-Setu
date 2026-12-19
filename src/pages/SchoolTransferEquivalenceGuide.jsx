import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  CheckSquare,
  Download,
  ExternalLink,
  FileWarning,
  GraduationCap,
  History,
  Printer,
  RefreshCw,
  Share2,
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
  BOARD_EQUIVALENCE_MATRIX,
  GRADE_BANDS,
  INITIAL_CORRECTION_HISTORY,
  RECORD_AVAILABILITY_SCENARIOS,
  SCHOOL_BOARDS,
  TRANSFER_AUTHORITIES,
  TRANSFER_EQUIVALENCE_RULES,
  TRANSFER_TIMINGS,
} from '../data/schoolTransferEquivalenceData';
import {
  getTransferLanguageStatus,
  translateTransferMessage,
} from '../data/schoolTransferEquivalenceMessages';
import {
  ALLOWED_REPORT_TYPES,
  buildPrintableTransferSummary,
  buildShareableTransferUrl,
  evaluateTransferJourney,
  findSensitiveInputReasons,
  parseTransferSearchParams,
  REPORT_TYPE_LABELS,
  validateCorrectionReport,
} from '../services/schoolTransferEquivalenceService';
import {
  clearTransferProgress,
  exportTransferProgressJson,
  readTransferProgress,
  revokeConsentAndPurgeTransferProgress,
  saveTransferProgress,
} from '../services/schoolTransferEquivalenceStorage';
import { safeHttpUrl } from '../utils/safeContent';
import './SchoolTransferEquivalenceGuide.css';

const INITIAL_REPORT = {
  targetRecordId: 'coverage-gap',
  state: '',
  schemeOrExamYear: '2026–27 Academic / Exam Cycle',
  reportType: 'incorrect_rule',
  proposedChange: '',
  officialSourceUrl: '',
  sourceDate: '',
  sourceUnavailableConfirmed: false,
  website_trap: '',
};

function detectLowBandwidthDefault() {
  if (typeof navigator === 'undefined') return false;
  if (navigator.onLine === false) return true;
  const conn = navigator.connection;
  if (!conn) return false;
  return Boolean(conn.saveData || conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g');
}

export default function SchoolTransferEquivalenceGuide({ fetchImpl } = {}) {
  const { language, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const { isOnline: contextIsOnline } = useNetwork();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialFilters = useMemo(() => parseTransferSearchParams(searchParams), [searchParams]);

  const [originState, setOriginState] = useState(initialFilters.originState);
  const [destState, setDestState] = useState(initialFilters.destState);
  const [originBoard, setOriginBoard] = useState(initialFilters.originBoard);
  const [destBoard, setDestBoard] = useState(initialFilters.destBoard);
  const [gradeBand, setGradeBand] = useState(initialFilters.gradeBand);
  const [transferTiming, setTransferTiming] = useState(initialFilters.transferTiming);
  const [recordScenario, setRecordScenario] = useState(initialFilters.recordScenario);

  const [lowBandwidthMode, setLowBandwidthMode] = useState(detectLowBandwidthDefault);
  const [isOffline, setIsOffline] = useState(() => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
    return !contextIsOnline;
  });
  const [loading, setLoading] = useState(true);
  const [serviceError, setServiceError] = useState('');

  const [officialRules, setOfficialRules] = useState(TRANSFER_EQUIVALENCE_RULES);
  const [authorities, setAuthorities] = useState(TRANSFER_AUTHORITIES);
  const [equivalenceMatrix, setEquivalenceMatrix] = useState(BOARD_EQUIVALENCE_MATRIX);
  const [userReports, setUserReports] = useState([]);
  const [correctionHistory, setCorrectionHistory] = useState(INITIAL_CORRECTION_HISTORY);

  const [consentGranted, setConsentGranted] = useState(false);
  const [completedChecklist, setCompletedChecklist] = useState({});
  const [privateNotes, setPrivateNotes] = useState('');
  const [storageError, setStorageError] = useState('');
  const [storageStatus, setStorageStatus] = useState('');
  const [exportedJson, setExportedJson] = useState('');
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [shareStatus, setShareStatus] = useState('');

  const [reportDraft, setReportDraft] = useState(INITIAL_REPORT);
  const [reportErrors, setReportErrors] = useState([]);
  const [reportState, setReportState] = useState({ submitting: false, success: '', error: '' });

  const tr = useCallback((key) => translateTransferMessage(language, key).text, [language]);
  const langStatus = useMemo(() => getTransferLanguageStatus(language), [language]);

  const journey = useMemo(
    () => ({
      originState,
      destState,
      originBoard,
      destBoard,
      gradeBand,
      transferTiming,
      recordScenario,
    }),
    [originState, destState, originBoard, destBoard, gradeBand, transferTiming, recordScenario]
  );

  const syncUrlParams = useCallback(
    (nextJourney) => {
      const { path } = buildShareableTransferUrl(nextJourney, '');
      const queryPart = path.startsWith('?') ? path.slice(1) : '';
      setSearchParams(new URLSearchParams(queryPart), { replace: true });
    },
    [setSearchParams]
  );

  const loadOfficialData = useCallback(async () => {
    setLoading(true);
    setServiceError('');

    const offlineNow = typeof navigator !== 'undefined' && navigator.onLine === false;
    if (offlineNow) {
      setIsOffline(true);
      setOfficialRules(TRANSFER_EQUIVALENCE_RULES);
      setAuthorities(TRANSFER_AUTHORITIES);
      setEquivalenceMatrix(BOARD_EQUIVALENCE_MATRIX);
      setLoading(false);
      return;
    }

    const doFetch =
      fetchImpl || (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null);
    if (!doFetch) {
      setLoading(false);
      return;
    }

    try {
      const res = await doFetch('/api/school-transfer-equivalence');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (Array.isArray(data.officialRules) && data.officialRules.length > 0) {
        setOfficialRules(data.officialRules);
      }
      if (Array.isArray(data.authorities) && data.authorities.length > 0) {
        setAuthorities(data.authorities);
      }
      if (Array.isArray(data.equivalenceMatrix) && data.equivalenceMatrix.length > 0) {
        setEquivalenceMatrix(data.equivalenceMatrix);
      }
      if (Array.isArray(data.userReports)) {
        setUserReports(data.userReports);
      }
      if (Array.isArray(data.correctionHistory) && data.correctionHistory.length > 0) {
        setCorrectionHistory(data.correctionHistory);
      }
      setIsOffline(false);
    } catch {
      setOfficialRules(TRANSFER_EQUIVALENCE_RULES);
      setAuthorities(TRANSFER_AUTHORITIES);
      setEquivalenceMatrix(BOARD_EQUIVALENCE_MATRIX);
      setServiceError(tr('states.serviceUnavailable'));
    } finally {
      setLoading(false);
    }
  }, [fetchImpl, tr]);

  useEffect(() => {
    let active = true;
    async function init() {
      if (lowBandwidthMode && !fetchImpl) {
        if (active) setLoading(false);
      } else {
        await loadOfficialData();
      }
      if (active) {
        const stored = readTransferProgress();
        setConsentGranted(stored.consentGranted);
        setCompletedChecklist(stored.completedChecklist);
        setPrivateNotes(stored.notes);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [loadOfficialData, lowBandwidthMode, fetchImpl]);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const evaluation = useMemo(
    () =>
      evaluateTransferJourney(journey, {
        rules: officialRules,
        authorities,
        equivalenceMatrix,
      }),
    [journey, officialRules, authorities, equivalenceMatrix]
  );

  const printableSummary = useMemo(
    () =>
      buildPrintableTransferSummary({
        journey,
        evaluation,
        completedChecklist,
        safeNote: privateNotes,
      }),
    [journey, evaluation, completedChecklist, privateNotes]
  );

  const handleJourneyChange = (patch) => {
    const next = { ...journey, ...patch };
    if (patch.originState !== undefined) setOriginState(patch.originState);
    if (patch.destState !== undefined) setDestState(patch.destState);
    if (patch.originBoard !== undefined) setOriginBoard(patch.originBoard);
    if (patch.destBoard !== undefined) setDestBoard(patch.destBoard);
    if (patch.gradeBand !== undefined) setGradeBand(patch.gradeBand);
    if (patch.transferTiming !== undefined) setTransferTiming(patch.transferTiming);
    if (patch.recordScenario !== undefined) setRecordScenario(patch.recordScenario);
    syncUrlParams(next);
  };

  const handleResetFilters = () => {
    const reset = {
      originState: 'all',
      destState: 'all',
      originBoard: 'state_board',
      destBoard: 'state_board',
      gradeBand: 'elementary_1_8',
      transferTiming: 'mid_year',
      recordScenario: 'complete_records',
    };
    setOriginState(reset.originState);
    setDestState(reset.destState);
    setOriginBoard(reset.originBoard);
    setDestBoard(reset.destBoard);
    setGradeBand(reset.gradeBand);
    setTransferTiming(reset.transferTiming);
    setRecordScenario(reset.recordScenario);
    syncUrlParams(reset);
  };

  const persistProgress = (nextConsent, nextChecklist, nextNotes) => {
    setStorageError('');
    setStorageStatus('');
    if (!nextConsent) {
      setStorageStatus('Checklist kept in temporary session memory only (local storage consent not granted).');
      return;
    }
    try {
      saveTransferProgress({
        consentGranted: true,
        completedChecklist: nextChecklist,
        notes: nextNotes,
        journeySnapshot: journey,
      });
      setStorageStatus('Saved privately on this device only.');
    } catch (err) {
      setStorageError(err.message || 'Unable to save progress.');
    }
  };

  const handleToggleConsent = (checked) => {
    setConsentGranted(checked);
    if (!checked) {
      revokeConsentAndPurgeTransferProgress();
      setStorageError('');
      setStorageStatus('Storage consent withdrawn and saved progress purged from this device.');
    } else {
      persistProgress(true, completedChecklist, privateNotes);
    }
  };

  const handleChecklistToggle = (itemId) => {
    const nextChecklist = {
      ...completedChecklist,
      [itemId]: !completedChecklist[itemId],
    };
    setCompletedChecklist(nextChecklist);
    if (consentGranted) {
      persistProgress(true, nextChecklist, privateNotes);
    }
  };

  const handleNoteChange = (value) => {
    setPrivateNotes(value);
    const reasons = findSensitiveInputReasons(value);
    if (reasons.length > 0) {
      setStorageError(
        `Blocked sensitive input (${reasons.join(', ')}). Never enter OTPs, passwords, Aadhaar, phone numbers, emails, or student names/IDs.`
      );
      return;
    }
    setStorageError('');
  };

  const handleSaveNotes = (e) => {
    e.preventDefault();
    persistProgress(consentGranted, completedChecklist, privateNotes);
  };

  const handleExportProgress = () => {
    setExportedJson(exportTransferProgressJson());
    setStorageStatus('Exported device-only progress JSON below.');
  };

  const handleClearProgress = () => {
    clearTransferProgress();
    setCompletedChecklist({});
    setPrivateNotes('');
    setExportedJson('');
    setStorageError('');
    setStorageStatus('All locally saved transfer progress cleared.');
  };

  const handlePrintSummary = () => {
    setShowPrintPreview(true);
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  const handleShareJourney = async () => {
    const { path } = buildShareableTransferUrl(journey, '/school-transfer-guide');
    const url = typeof window !== 'undefined' ? `${window.location.origin}${path}` : path;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      }
      setShareStatus('Copied shareable journey link (private checklist and notes excluded).');
    } catch {
      setShareStatus(`Share link ready: ${path}`);
    }
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    const todayIso = new Date().toISOString().slice(0, 10);
    const errs = validateCorrectionReport(reportDraft, todayIso);
    setReportErrors(errs);
    if (errs.length > 0) return;

    setReportState({ submitting: true, success: '', error: '' });
    const doFetch =
      fetchImpl || (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null);

    if (!doFetch || isOffline) {
      const localUnverified = {
        id: `local-report-${Date.now()}`,
        ...reportDraft,
        recordOrigin: 'user_report',
        verified: false,
        status: 'pending_review',
        submittedAt: new Date().toISOString(),
      };
      setUserReports((prev) => [localUnverified, ...prev]);
      setReportDraft(INITIAL_REPORT);
      setReportState({
        submitting: false,
        success: 'Offline/local mode: report staged as an unverified user report pending live sync and human verification.',
        error: '',
      });
      return;
    }

    try {
      const res = await doFetch('/api/school-transfer-equivalence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reportDraft),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.message || body.details?.join(' ') || body.error || `HTTP ${res.status}`);
      }
      const queuedReport = {
        id: body.id || `report-${Date.now()}`,
        ...reportDraft,
        recordOrigin: 'user_report',
        verified: false,
        status: 'pending_review',
        submittedAt: new Date().toISOString(),
      };
      setUserReports((prev) => [queuedReport, ...prev]);
      setReportDraft(INITIAL_REPORT);
      setReportState({
        submitting: false,
        success: body.message || 'Report queued for human verification.',
        error: '',
      });
    } catch (err) {
      setReportState({
        submitting: false,
        success: '',
        error: err.message || 'Unable to submit report right now.',
      });
    }
  };

  return (
    <main className="st-guide-page" id="school-transfer-guide-main">
      <div className="st-no-print">
        <StandardPageHeader
          eyebrow={tr('header.eyebrow')}
          title={tr('header.title')}
          subtitle={tr('header.subtitle')}
          badge={tr('header.badge')}
          icon={GraduationCap}
        />

        <nav aria-label="Quick section jump links" className="st-skip-links">
          <a href="#journey-planner">1. Journey Planner</a>
          <a href="#official-rules-section">Official Rules &amp; Equivalence</a>
          <a href="#private-checklist-section">2. Private Checklist &amp; Print</a>
          <a href="#reports-history-section">3. Reports &amp; Correction History</a>
        </nav>

        <div className="st-toolbar">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button
              type="button"
              className="st-btn"
              onClick={togglePlainLanguage}
              aria-pressed={isPlainLanguage}
            >
              <BookOpen size={16} aria-hidden="true" />
              <span>{isPlainLanguage ? 'Plain Language: ON' : 'Plain Language: OFF'}</span>
            </button>
            <button
              type="button"
              className="st-btn"
              onClick={() => setLowBandwidthMode((v) => !v)}
              aria-pressed={lowBandwidthMode}
            >
              <span>{tr('lowBandwidth.toggle')}: {lowBandwidthMode ? 'ON' : 'OFF'}</span>
            </button>
            <button type="button" className="st-btn" onClick={handleShareJourney}>
              <Share2 size={16} aria-hidden="true" />
              <span>Share Journey Link</span>
            </button>
          </div>
          <button type="button" className="st-btn" onClick={loadOfficialData}>
            <RefreshCw size={16} aria-hidden="true" />
            <span>Sync Official Sources</span>
          </button>
        </div>

        <div role="status" aria-live="polite" className="st-banner st-banner-privacy">
          <ShieldCheck size={20} aria-hidden="true" />
          <div>
            <strong>Privacy by Default:</strong> {tr('privacy.banner')}
          </div>
        </div>

        <div role="note" className="st-banner st-banner-disclaimer">
          <AlertTriangle size={20} aria-hidden="true" />
          <div>
            <strong>Non-Guarantee Notice:</strong> {evaluation.nonGuaranteeNotice}
          </div>
        </div>

        {langStatus.usesEnglishFallback && (
          <div role="status" className="st-banner st-banner-info">
            <BookOpen size={18} aria-hidden="true" />
            <span>{tr('fallback.notice')}</span>
          </div>
        )}

        {lowBandwidthMode && (
          <div role="status" className="st-banner st-banner-info">
            <span>{tr('lowBandwidth.active')}</span>
          </div>
        )}

        {isOffline && (
          <div role="status" className="st-banner st-banner-offline">
            <WifiOff size={18} aria-hidden="true" />
            <span>{tr('states.offline')}</span>
          </div>
        )}

        {serviceError && (
          <div role="alert" className="st-banner st-banner-warning">
            <ShieldAlert size={18} aria-hidden="true" />
            <div style={{ flex: 1 }}>{serviceError}</div>
            <button type="button" className="st-btn" onClick={loadOfficialData}>
              Retry live sync
            </button>
          </div>
        )}

        {shareStatus && (
          <div role="status" aria-live="polite" className="st-banner st-banner-info">
            <span>{shareStatus}</span>
          </div>
        )}

        {loading && (
          <div role="status" aria-busy="true" className="st-card">
            {tr('states.loading')}
          </div>
        )}

        {/* Section 1: Journey Planner */}
        <section id="journey-planner" className="st-card" aria-labelledby="journey-heading">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h2 id="journey-heading" style={{ margin: 0 }}>{tr('journey.heading')}</h2>
            <button type="button" className="st-btn" onClick={handleResetFilters}>
              {tr('journey.reset')}
            </button>
          </div>

          <div className="st-filter-grid">
            <div className="st-field">
              <label htmlFor="st-origin-state">{tr('journey.originState')}</label>
              <select
                id="st-origin-state"
                value={originState}
                onChange={(e) => handleJourneyChange({ originState: e.target.value })}
              >
                <option value="all">All States / UTs</option>
                {INDIAN_STATES_AND_UTS.map((state) => (
                  <option key={state} value={state}>{state}</option>
                ))}
              </select>
            </div>

            <div className="st-field">
              <label htmlFor="st-dest-state">{tr('journey.destState')}</label>
              <select
                id="st-dest-state"
                value={destState}
                onChange={(e) => handleJourneyChange({ destState: e.target.value })}
              >
                <option value="all">All States / UTs</option>
                {INDIAN_STATES_AND_UTS.map((state) => (
                  <option key={state} value={state}>{state}</option>
                ))}
              </select>
            </div>

            <div className="st-field">
              <label htmlFor="st-origin-board">{tr('journey.originBoard')}</label>
              <select
                id="st-origin-board"
                value={originBoard}
                onChange={(e) => handleJourneyChange({ originBoard: e.target.value })}
              >
                {SCHOOL_BOARDS.map((b) => (
                  <option key={b.id} value={b.id}>{b.label}</option>
                ))}
              </select>
            </div>

            <div className="st-field">
              <label htmlFor="st-dest-board">{tr('journey.destBoard')}</label>
              <select
                id="st-dest-board"
                value={destBoard}
                onChange={(e) => handleJourneyChange({ destBoard: e.target.value })}
              >
                {SCHOOL_BOARDS.map((b) => (
                  <option key={b.id} value={b.id}>{b.label}</option>
                ))}
              </select>
            </div>

            <div className="st-field">
              <label htmlFor="st-grade-band">{tr('journey.gradeBand')}</label>
              <select
                id="st-grade-band"
                value={gradeBand}
                onChange={(e) => handleJourneyChange({ gradeBand: e.target.value })}
              >
                {GRADE_BANDS.map((g) => (
                  <option key={g.id} value={g.id}>{g.label}</option>
                ))}
              </select>
            </div>

            <div className="st-field">
              <label htmlFor="st-timing">{tr('journey.timing')}</label>
              <select
                id="st-timing"
                value={transferTiming}
                onChange={(e) => handleJourneyChange({ transferTiming: e.target.value })}
              >
                {TRANSFER_TIMINGS.map((t) => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </select>
            </div>

            <div className="st-field">
              <label htmlFor="st-scenario">{tr('journey.records')}</label>
              <select
                id="st-scenario"
                value={recordScenario}
                onChange={(e) => handleJourneyChange({ recordScenario: e.target.value })}
              >
                {RECORD_AVAILABILITY_SCENARIOS.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Visible Jurisdiction & Exam Year Banner */}
        <section className="st-jurisdiction-strip" aria-label="Active jurisdiction and exam year">
          <span><strong>Active Jurisdiction:</strong> {originState === 'all' ? 'All India' : originState} → {destState === 'all' ? 'All India' : destState}</span>
          <span><strong>Academic / Exam Year:</strong> {evaluation.jurisdictionSummary.activeExamCycle}</span>
          <span><strong>Stage:</strong> {evaluation.jurisdictionSummary.gradeLabel}</span>
          <span><strong>Transfer Scope:</strong> {evaluation.jurisdictionSummary.isInterState ? 'Inter-State' : 'Intra-State / National'} · {evaluation.jurisdictionSummary.isInterBoard ? 'Inter-Board' : 'Same Board'}</span>
          <span><strong>Source Version:</strong> {evaluation.sourceVersion}</span>
        </section>

        {evaluation.coverageGaps.length > 0 && (
          <div className="st-banner st-banner-warning" role="status">
            <FileWarning size={18} aria-hidden="true" />
            <div>
              <strong>Coverage Gaps (Missing State Circular Data):</strong>
              <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.25rem' }}>
                {evaluation.coverageGaps.map((gap) => (
                  <li key={gap}>{gap}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Official Rules & Equivalence Section */}
        <section id="official-rules-section" className="st-card" aria-labelledby="official-rules-heading">
          <h2 id="official-rules-heading" style={{ marginTop: 0 }}>
            Official Verified Rules, Fees, and Equivalence Guidance ({evaluation.matchingRules.length})
          </h2>

          <div className="st-rule-grid">
            {evaluation.matchingRules.map((rule) => {
              const safeUrl = safeHttpUrl(rule.officialSourceUrl);
              const safeFeeUrl = safeHttpUrl(rule.feeInfo?.feeSourceUrl);
              return (
                <article key={rule.id} className="st-rule-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                    <h3 style={{ margin: 0, fontSize: '1.05rem' }}>{rule.title}</h3>
                    <span className={`st-badge st-badge-${rule.effectiveStatus}`}>
                      {tr(`status.${rule.effectiveStatus}`)}
                    </span>
                  </div>

                  <div className="st-meta-list">
                    <span><strong>Jurisdiction:</strong> {rule.jurisdiction?.state || 'All India'} ({rule.jurisdiction?.level})</span>
                    <span><strong>Scheme / Exam Year:</strong> {rule.schemeOrExamYear}</span>
                    <span><strong>Issuing Authority:</strong> {rule.issuingAuthority}</span>
                    <span><strong>Effective Date:</strong> {rule.effectiveDate || 'Unstated'} · <strong>Last Verified:</strong> {rule.lastVerifiedDate || 'Unverified'}</span>
                    <span><strong>Status Detail:</strong> {rule.statusReason}</span>
                  </div>

                  <p style={{ margin: 0, lineHeight: 1.5 }}>{rule.plainLanguageSummary}</p>

                  {rule.changedNotice && (
                    <div className="st-callout st-callout-change">
                      <strong>Changed Circular ({rule.changedNotice.changeDate}):</strong> {rule.changedNotice.changeSummary}
                    </div>
                  )}

                  {rule.conflictNotice && (
                    <div className="st-callout st-callout-conflict">
                      <strong>Conflicting Rule Notice:</strong> {rule.conflictNotice.conflictSummary}{' '}
                      <em>Resolution:</em> {rule.conflictNotice.resolutionGuidance}
                    </div>
                  )}

                  <div className="st-callout">
                    <strong>Fee &amp; Source:</strong> {rule.feeInfo?.amountText || 'Unavailable'}{' '}
                    {safeFeeUrl && (
                      <a href={safeFeeUrl} target="_blank" rel="noopener noreferrer">
                        Fee source ({rule.feeInfo?.feeVerifiedDate || 'unverified'})
                      </a>
                    )}
                  </div>

                  {!lowBandwidthMode && Array.isArray(rule.procedureSteps) && rule.procedureSteps.length > 0 && (
                    <details>
                      <summary style={{ cursor: 'pointer', fontWeight: 600 }}>
                        Procedure steps ({rule.procedureSteps.length}) &amp; documents ({rule.requiredDocuments?.length || 0})
                      </summary>
                      <ol style={{ paddingLeft: '1.2rem', marginTop: '0.5rem' }}>
                        {rule.procedureSteps.map((step) => (
                          <li key={step.stepNo} style={{ marginBottom: '0.35rem' }}>
                            <strong>{step.title}:</strong> {step.plainSummary}
                          </li>
                        ))}
                      </ol>
                      {Array.isArray(rule.requiredDocuments) && rule.requiredDocuments.length > 0 && (
                        <ul style={{ paddingLeft: '1.2rem' }}>
                          {rule.requiredDocuments.map((doc) => (
                            <li key={doc.id}>
                              <strong>{doc.label}</strong> — Fallback: {doc.fallbackAlternative} ({doc.sourceRef})
                            </li>
                          ))}
                        </ul>
                      )}
                    </details>
                  )}

                  {Array.isArray(rule.unavailableFields) && rule.unavailableFields.length > 0 && (
                    <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      <strong>Explicitly Unavailable:</strong> {rule.unavailableFields.join('; ')}
                    </p>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '0.5rem' }}>
                    {safeUrl ? (
                      <a href={safeUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600 }}>
                        <span>Official Source</span>
                        <ExternalLink size={14} aria-hidden="true" />
                      </a>
                    ) : (
                      <span>Official link unavailable</span>
                    )}
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Origin: Official Verified</span>
                  </div>
                </article>
              );
            })}
          </div>

          <h3 style={{ marginTop: '1.5rem' }}>Board Equivalence &amp; Migration Matrix ({evaluation.matchingEquivalence.length})</h3>
          <div className="st-rule-grid">
            {evaluation.matchingEquivalence.map((eq) => {
              const safeEqUrl = safeHttpUrl(eq.officialSourceUrl);
              return (
                <article key={eq.id} className="st-rule-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <strong>{eq.originBoard.toUpperCase()} → {eq.destinationBoard.toUpperCase()}</strong>
                    <span className={`st-badge st-badge-${eq.freshness?.effectiveStatus || eq.equivalenceStatus}`}>
                      {tr(`status.${eq.freshness?.effectiveStatus || eq.equivalenceStatus}`)}
                    </span>
                  </div>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    {eq.jurisdictionLabel} · {eq.schemeOrExamYear} · Migration Certificate: {eq.migrationRequired ? 'Required' : 'Not required (TC/UDISE+)'}
                  </span>
                  <p style={{ margin: 0 }}>{eq.countersignatureGuidance}</p>
                  {safeEqUrl && (
                    <a href={safeEqUrl} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 600 }}>
                      Verify Board Source ({eq.lastVerifiedDate})
                    </a>
                  )}
                </article>
              );
            })}
          </div>

          <h3 style={{ marginTop: '1.5rem' }}>Contextual Terminology</h3>
          <dl style={{ margin: 0, display: 'grid', gap: '0.65rem' }}>
            {evaluation.contextualGlossary.map((item) => (
              <div key={item.id} className="st-callout">
                <dt style={{ fontWeight: 700 }}>{item.term} ({item.legalRef})</dt>
                <dd style={{ margin: '0.25rem 0 0' }}>{item.plainMeaning}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      {/* Section 2: Private Progress Checklist & Printable Request Summary */}
      <section id="private-checklist-section" className="st-card" aria-labelledby="checklist-heading">
        <div className="st-no-print">
          <h2 id="checklist-heading" style={{ marginTop: 0 }}>{tr('checklist.heading')}</h2>
          <p style={{ marginTop: 0, color: 'var(--text-secondary)' }}>
            Progress stays solely on this device when you grant consent below. Never enter OTPs, passwords, Aadhaar, or student names/IDs.
          </p>

          <div style={{ marginBottom: '0.9rem' }}>
            <label htmlFor="st-storage-consent" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
              <input
                id="st-storage-consent"
                type="checkbox"
                checked={consentGranted}
                onChange={(e) => handleToggleConsent(e.target.checked)}
              />
              <span>Save checklist progress privately on this device only (consent-gated)</span>
            </label>
          </div>

          <div role="list" aria-label="Transfer preparation checklist">
            {evaluation.checklistItems.map((item) => (
              <div key={item.id} role="listitem" className="st-checklist-item">
                <input
                  id={`chk-${item.id}`}
                  type="checkbox"
                  checked={Boolean(completedChecklist[item.id])}
                  onChange={() => handleChecklistToggle(item.id)}
                />
                <label htmlFor={`chk-${item.id}`}>{item.label}</label>
              </div>
            ))}
          </div>

          <form onSubmit={handleSaveNotes} style={{ marginTop: '1rem' }}>
            <div className="st-field">
              <label htmlFor="st-private-notes">Private Preparation Notes (Device-Only — No PII, OTPs, or Passwords)</label>
              <textarea
                id="st-private-notes"
                rows={3}
                value={privateNotes}
                onChange={(e) => handleNoteChange(e.target.value)}
                placeholder="Example: Visited BEO office on Monday; asked about DEO countersignature counter timing."
              />
            </div>

            {storageError && (
              <p role="alert" style={{ color: '#b91c1c', fontWeight: 600 }}>{storageError}</p>
            )}
            {storageStatus && (
              <p role="status" aria-live="polite" style={{ color: '#0f766e', fontWeight: 600 }}>{storageStatus}</p>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginTop: '0.85rem' }}>
              <button type="submit" className="st-btn st-btn-primary">
                <CheckSquare size={16} aria-hidden="true" />
                <span>Save Progress Locally</span>
              </button>
              <button type="button" className="st-btn" onClick={handlePrintSummary}>
                <Printer size={16} aria-hidden="true" />
                <span>{tr('checklist.print')}</span>
              </button>
              <button type="button" className="st-btn" onClick={handleExportProgress}>
                <Download size={16} aria-hidden="true" />
                <span>{tr('checklist.export')}</span>
              </button>
              <button type="button" className="st-btn st-btn-danger" onClick={handleClearProgress}>
                <Trash2 size={16} aria-hidden="true" />
                <span>{tr('checklist.deleteAll')}</span>
              </button>
            </div>
          </form>

          {exportedJson && (
            <pre style={{ marginTop: '0.75rem', padding: '0.75rem', overflowX: 'auto', border: '1px solid var(--border-main)', borderRadius: '8px' }}>
              {exportedJson}
            </pre>
          )}
        </div>

        {(showPrintPreview || typeof window !== 'undefined') && (
          <div className="st-print-summary" aria-label="Printable evidence and request summary">
            <h3 style={{ marginTop: 0 }}>{printableSummary.title}</h3>
            <p style={{ margin: '0.25rem 0', fontSize: '0.9rem' }}>
              <strong>Jurisdiction:</strong> {printableSummary.jurisdiction.originState} → {printableSummary.jurisdiction.destState} |{' '}
              <strong>Exam / Academic Year:</strong> {printableSummary.jurisdiction.activeExamCycle} |{' '}
              <strong>Stage:</strong> {printableSummary.jurisdiction.gradeLabel}
            </p>
            <p style={{ margin: '0.25rem 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              {printableSummary.nonGuaranteeNotice}
            </p>
            <ul>
              {printableSummary.checklist.map((item) => (
                <li key={item.id}>
                  [{item.completed ? 'Done' : 'Pending'}] {item.label}
                </li>
              ))}
            </ul>
            {printableSummary.safePreparationNote && (
              <p><strong>Sanitized Note:</strong> {printableSummary.safePreparationNote}</p>
            )}
          </div>
        )}
      </section>

      {/* Section 3: Separation of Official vs User Reports, Reporting Form, & Auditable History */}
      <div className="st-no-print">
        <section id="reports-history-section" className="st-card" aria-labelledby="reports-heading">
          <h2 id="reports-heading" style={{ marginTop: 0 }}>{tr('officialVsReports.heading')}</h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            User-submitted reports are strictly separated from official verified guidance until a human moderator confirms the cited circular.
          </p>

          <h3>Unverified User Reports Awaiting Human Verification ({userReports.length})</h3>
          {userReports.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)' }}>No unverified user reports queued in this session.</p>
          ) : (
            <div className="st-rule-grid">
              {userReports.map((rep) => (
                <article key={rep.id} className="st-rule-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <strong>{rep.state} · {REPORT_TYPE_LABELS[rep.reportType] || rep.reportType}</strong>
                    <span className="st-badge st-badge-user_report">Unverified User Report</span>
                  </div>
                  <span><strong>Exam Year:</strong> {rep.schemeOrExamYear} · <strong>Queue Status:</strong> {rep.status}</span>
                  <p style={{ margin: 0 }}>{rep.proposedChange}</p>
                </article>
              ))}
            </div>
          )}

          <h3 style={{ marginTop: '1.5rem' }}>{tr('report.heading')}</h3>
          <form onSubmit={handleSubmitReport}>
            <div className="st-honeypot" aria-hidden="true">
              <label htmlFor="st-website-trap">Leave empty</label>
              <input
                id="st-website-trap"
                type="text"
                tabIndex={-1}
                value={reportDraft.website_trap}
                onChange={(e) => setReportDraft((prev) => ({ ...prev, website_trap: e.target.value }))}
              />
            </div>

            <div className="st-filter-grid">
              <div className="st-field">
                <label htmlFor="st-report-state">Jurisdiction (State / UT)</label>
                <select
                  id="st-report-state"
                  value={reportDraft.state}
                  onChange={(e) => setReportDraft((prev) => ({ ...prev, state: e.target.value }))}
                >
                  <option value="">Select State / UT</option>
                  {INDIAN_STATES_AND_UTS.map((state) => (
                    <option key={state} value={state}>{state}</option>
                  ))}
                </select>
              </div>

              <div className="st-field">
                <label htmlFor="st-report-type">Issue / Change Category</label>
                <select
                  id="st-report-type"
                  value={reportDraft.reportType}
                  onChange={(e) => setReportDraft((prev) => ({ ...prev, reportType: e.target.value }))}
                >
                  {ALLOWED_REPORT_TYPES.map((type) => (
                    <option key={type} value={type}>{REPORT_TYPE_LABELS[type]}</option>
                  ))}
                </select>
              </div>

              <div className="st-field">
                <label htmlFor="st-report-year">Academic / Exam Year</label>
                <input
                  id="st-report-year"
                  type="text"
                  value={reportDraft.schemeOrExamYear}
                  onChange={(e) => setReportDraft((prev) => ({ ...prev, schemeOrExamYear: e.target.value }))}
                />
              </div>

              <div className="st-field">
                <label htmlFor="st-report-url">Official Source URL (.gov.in / .nic.in / Board portal)</label>
                <input
                  id="st-report-url"
                  type="url"
                  value={reportDraft.officialSourceUrl}
                  onChange={(e) => setReportDraft((prev) => ({ ...prev, officialSourceUrl: e.target.value }))}
                  placeholder="https://edudel.nic.in/circular.pdf"
                />
              </div>

              <div className="st-field">
                <label htmlFor="st-report-date">Circular Date (YYYY-MM-DD, optional)</label>
                <input
                  id="st-report-date"
                  type="date"
                  value={reportDraft.sourceDate}
                  onChange={(e) => setReportDraft((prev) => ({ ...prev, sourceDate: e.target.value }))}
                />
              </div>
            </div>

            <div className="st-field" style={{ marginTop: '0.85rem' }}>
              <label htmlFor="st-report-change">Observed Rule Change, Conflict, Stale Link, or Coverage Gap (No PII/OTPs)</label>
              <textarea
                id="st-report-change"
                rows={3}
                value={reportDraft.proposedChange}
                onChange={(e) => setReportDraft((prev) => ({ ...prev, proposedChange: e.target.value }))}
              />
            </div>

            <div style={{ marginTop: '0.65rem' }}>
              <label htmlFor="st-report-no-url" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                <input
                  id="st-report-no-url"
                  type="checkbox"
                  checked={reportDraft.sourceUnavailableConfirmed}
                  onChange={(e) =>
                    setReportDraft((prev) => ({ ...prev, sourceUnavailableConfirmed: e.target.checked }))
                  }
                />
                <span>Confirm no official circular URL is currently published (coverage gap / stale link report)</span>
              </label>
            </div>

            {reportErrors.length > 0 && (
              <ul role="alert" style={{ color: '#b91c1c', fontWeight: 600 }}>
                {reportErrors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            )}

            {reportState.error && (
              <p role="alert" style={{ color: '#b91c1c', fontWeight: 600 }}>{reportState.error}</p>
            )}
            {reportState.success && (
              <p role="status" aria-live="polite" style={{ color: '#0f766e', fontWeight: 600 }}>
                {reportState.success}
              </p>
            )}

            <button
              type="submit"
              className="st-btn st-btn-primary"
              style={{ marginTop: '0.75rem' }}
              disabled={reportState.submitting}
            >
              {reportState.submitting ? 'Submitting…' : tr('report.submit')}
            </button>
          </form>

          <h3 style={{ marginTop: '1.75rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <History size={18} aria-hidden="true" />
            <span>{tr('history.heading')} ({correctionHistory.length})</span>
          </h3>
          <div style={{ display: 'grid', gap: '0.65rem' }}>
            {correctionHistory.map((entry) => (
              <article key={entry.id} className="st-callout">
                <strong>{entry.jurisdiction}</strong> · {entry.schemeOrExamYear} ·{' '}
                <span>{entry.previousStatus} → {entry.newStatus}</span>
                <p style={{ margin: '0.25rem 0' }}>{entry.rationale}</p>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Reviewed by {entry.reviewedBy} at {entry.reviewedAt}
                </span>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
