import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Building2,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileCheck2,
  Landmark,
  Printer,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  WifiOff,
} from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import UntranslatedBadge from '../components/common/UntranslatedBadge';
import { useLanguage } from '../context/LanguageContext';
import { FALLBACK_NOTE, isServiceContentTranslated } from '../utils/translationCoverage';
import {
  ALLOWED_REVIEWER_ROLES,
  CONTEXTUAL_GLOSSARY,
  INSTITUTION_VERIFICATION_CHECKS,
  JURISDICTION_OPTIONS,
  NO_GUARANTEE_DISCLAIMER,
  PAYMENT_RECONCILIATION_CASES,
  PRIVACY_BY_DEFAULT_NOTICE,
  RECORD_STATUSES,
  SCHOLARSHIP_AUTHORITIES,
  SCHOLARSHIP_DOCUMENT_CHECKLIST,
  SCHOLARSHIP_WORKFLOW_RECORDS,
  SCHEME_YEARS,
  SCHEME_YEAR_STAGES,
  addGrievanceChronologyEvent,
  buildPrintableEvidenceSummary,
  detectDuplicateRecords,
  evaluateInstitutionVerification,
  evaluateStageSla,
  filterScholarshipWorkflows,
  hasForbiddenScholarshipPII,
  reconcilePaymentVsBankCredit,
  reviewHumanVerificationQueueItem,
  submitIncorrectEntryReport,
} from '../services/scholarshipReconciliationService';
import {
  clearScholarshipReconciliationState,
  createDefaultReconciliationState,
  exportScholarshipReconciliationState,
  readScholarshipReconciliationState,
  saveScholarshipReconciliationState,
} from '../services/scholarshipReconciliationStorage';
import './ScholarshipReconciliationWorkspace.css';

const WORKFLOW_TABS = Object.freeze([
  { id: 'stages', labelKey: 'scholarshipReconciliation.tabs.stages', fallback: '1. Stages & Checklist' },
  { id: 'institution', labelKey: 'scholarshipReconciliation.tabs.institution', fallback: '2. Institution Verification' },
  { id: 'payment', labelKey: 'scholarshipReconciliation.tabs.payment', fallback: '3. Payment vs Bank Credit' },
  { id: 'grievance', labelKey: 'scholarshipReconciliation.tabs.grievance', fallback: '4. Grievance Chronology & Print' },
]);

const STATUS_BADGE_MAP = Object.freeze({
  [RECORD_STATUSES.ACTIVE]: 'sch-badge--official',
  [RECORD_STATUSES.CHANGED_NOTICE]: 'sch-badge--info',
  [RECORD_STATUSES.MISSING_DATA]: 'sch-badge--warning',
  [RECORD_STATUSES.CONFLICTING_RULES]: 'sch-badge--warning',
  [RECORD_STATUSES.STALE_LINK]: 'sch-badge--danger',
  [RECORD_STATUSES.EXPIRED]: 'sch-badge--danger',
  [RECORD_STATUSES.UNAVAILABLE]: 'sch-badge--danger',
  [RECORD_STATUSES.AWAITING_VERIFICATION]: 'sch-badge--unverified',
});

export default function ScholarshipReconciliationWorkspace({ loadWorkflowSnapshot } = {}) {
  const { t, language, isPlainLanguage } = useLanguage();
  const tabRefs = useRef([]);

  const [initialState] = useState(() => {
    try {
      return readScholarshipReconciliationState();
    } catch {
      return createDefaultReconciliationState();
    }
  });

  const [records, setRecords] = useState(() => SCHOLARSHIP_WORKFLOW_RECORDS);
  const [loading, setLoading] = useState(Boolean(loadWorkflowSnapshot));
  const [serviceError, setServiceError] = useState('');
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine === false : false
  );
  const [lowBandwidthMode, setLowBandwidthMode] = useState(false);
  const [plainLanguageEnabled, setPlainLanguageEnabled] = useState(Boolean(isPlainLanguage));

  const [consentGranted, setConsentGranted] = useState(initialState.consentGranted);
  const [jurisdictionFilter, setJurisdictionFilter] = useState(initialState.jurisdictionCode || 'ALL_INDIA');
  const [schemeYearFilter, setSchemeYearFilter] = useState(initialState.schemeYear || '2026-27');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRecordId, setSelectedRecordId] = useState(initialState.selectedRecordId);
  const [activeTab, setActiveTab] = useState('stages');

  const [applicationMode, setApplicationMode] = useState(initialState.applicationMode || 'fresh');
  const [completedChecklistIds, setCompletedChecklistIds] = useState(initialState.completedChecklistIds || []);

  const [institutionCheck, setInstitutionCheck] = useState(initialState.institutionCheck);
  const [simulatePortalUnavailable, setSimulatePortalUnavailable] = useState(false);

  const [paymentCheck, setPaymentCheck] = useState(initialState.paymentCheck);
  const [chronology, setChronology] = useState(initialState.chronology || []);
  const [chronStageId, setChronStageId] = useState('ino_verification');
  const [chronDate, setChronDate] = useState('2026-11-05');
  const [chronMaskedRef, setChronMaskedRef] = useState('NSP-2026-XXXX-419');
  const [chronTicketRef, setChronTicketRef] = useState('');
  const [chronNote, setChronNote] = useState('');
  const [chronError, setChronError] = useState('');

  const [userReports, setUserReports] = useState(initialState.userReports || []);
  const [correctionHistory, setCorrectionHistory] = useState(initialState.correctionHistory || []);
  const [reportCategory, setReportCategory] = useState('stale_link');
  const [reportSummary, setReportSummary] = useState('');
  const [reportSourceUrl, setReportSourceUrl] = useState('');
  const [reportFeedback, setReportFeedback] = useState({ error: '', success: '' });

  const [reviewerRole, setReviewerRole] = useState('reviewer');
  const [reviewDecisionNote, setReviewDecisionNote] = useState('');
  const [reviewSourceUrl, setReviewSourceUrl] = useState('');
  const [reviewFeedback, setReviewFeedback] = useState({ error: '', success: '' });

  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [storageNotice, setStorageNotice] = useState('');
  const [exportJsonPreview, setExportJsonPreview] = useState('');

  const syncSnapshot = useCallback(async () => {
    if (!loadWorkflowSnapshot) {
      setRecords(SCHOLARSHIP_WORKFLOW_RECORDS);
      setServiceError('');
      setLoading(false);
      return;
    }
    setLoading(true);
    setServiceError('');
    try {
      const next = await loadWorkflowSnapshot();
      if (!Array.isArray(next) || next.length === 0) {
        throw new Error('Snapshot returned empty records.');
      }
      setRecords(next);
      setLiveAnnouncement('Official scholarship scheme records synced.');
    } catch {
      setRecords(SCHOLARSHIP_WORKFLOW_RECORDS);
      setServiceError(
        'Live scholarship source feed is unavailable. Showing locally bundled official fixtures and verification states.'
      );
      setLiveAnnouncement('Live feed unavailable; bundled local fixtures loaded.');
    } finally {
      setLoading(false);
    }
  }, [loadWorkflowSnapshot]);

  useEffect(() => {
    if (!loadWorkflowSnapshot) return undefined;
    let active = true;
    (async () => {
      try {
        const next = await loadWorkflowSnapshot();
        if (!active) return;
        if (!Array.isArray(next) || next.length === 0) throw new Error('Empty');
        setRecords(next);
        setServiceError('');
      } catch {
        if (!active) return;
        setRecords(SCHOLARSHIP_WORKFLOW_RECORDS);
        setServiceError(
          'Live scholarship source feed is unavailable. Showing locally bundled official fixtures and verification states.'
        );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadWorkflowSnapshot]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onOnline = () => {
      setIsOffline(false);
      setLiveAnnouncement('Connectivity restored.');
    };
    const onOffline = () => {
      setIsOffline(true);
      setLowBandwidthMode(true);
      setLiveAnnouncement('Offline detected. Switched to local low-bandwidth mode.');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (!consentGranted) return;
    try {
      saveScholarshipReconciliationState({
        consentGranted,
        jurisdictionCode: jurisdictionFilter,
        schemeYear: schemeYearFilter,
        selectedRecordId,
        applicationMode,
        completedChecklistIds,
        institutionCheck,
        paymentCheck,
        chronology,
        userReports,
        correctionHistory,
      });
    } catch {
      // Storage errors are surfaced during explicit user actions.
    }
  }, [
    consentGranted,
    jurisdictionFilter,
    schemeYearFilter,
    selectedRecordId,
    applicationMode,
    completedChecklistIds,
    institutionCheck,
    paymentCheck,
    chronology,
    userReports,
    correctionHistory,
  ]);

  const evaluatedRecords = useMemo(
    () =>
      filterScholarshipWorkflows(
        {
          jurisdictionCode: jurisdictionFilter === 'ALL' ? 'ALL' : jurisdictionFilter,
          schemeYear: schemeYearFilter,
          status: statusFilter,
          searchQuery,
        },
        new Date(),
        records
      ),
    [jurisdictionFilter, schemeYearFilter, statusFilter, searchQuery, records]
  );

  const duplicateReport = useMemo(() => detectDuplicateRecords(records), [records]);

  const selectedRecord = useMemo(() => {
    const inFiltered = evaluatedRecords.find((r) => r.id === selectedRecordId);
    if (inFiltered) return inFiltered;
    if (evaluatedRecords.length > 0) return evaluatedRecords[0];
    const allEval = filterScholarshipWorkflows({}, new Date(), records);
    return allEval.find((r) => r.id === selectedRecordId) || allEval[0];
  }, [evaluatedRecords, selectedRecordId, records]);

  const selectedAuthority = useMemo(
    () => SCHOLARSHIP_AUTHORITIES.find((a) => a.id === selectedRecord?.authorityId) || SCHOLARSHIP_AUTHORITIES[0],
    [selectedRecord]
  );

  const activeChecklist = useMemo(
    () => SCHOLARSHIP_DOCUMENT_CHECKLIST.filter((item) => item.appliesToModes.includes(applicationMode)),
    [applicationMode]
  );

  const institutionEvaluation = useMemo(
    () =>
      evaluateInstitutionVerification({
        ...institutionCheck,
        jurisdictionCode: selectedRecord?.jurisdictionCode || jurisdictionFilter,
        schemeYear: selectedRecord?.schemeYear || schemeYearFilter,
        isPortalUnavailable: simulatePortalUnavailable || selectedRecord?.isUnavailable,
      }),
    [institutionCheck, selectedRecord, jurisdictionFilter, schemeYearFilter, simulatePortalUnavailable]
  );

  const paymentReconciliation = useMemo(
    () =>
      reconcilePaymentVsBankCredit({
        ...paymentCheck,
        jurisdictionCode: selectedRecord?.jurisdictionCode || jurisdictionFilter,
        schemeYear: selectedRecord?.schemeYear || schemeYearFilter,
        centralSharePercent: selectedRecord?.feeRules?.centralSharePercent ?? null,
        stateSharePercent: selectedRecord?.feeRules?.stateSharePercent ?? null,
      }),
    [paymentCheck, selectedRecord, jurisdictionFilter, schemeYearFilter]
  );

  const evaluatedChronology = useMemo(
    () =>
      chronology.map((ev) => ({
        ...ev,
        sla: evaluateStageSla(ev.stageId, ev.eventDate),
      })),
    [chronology]
  );

  const printableSummary = useMemo(
    () =>
      buildPrintableEvidenceSummary({
        record: selectedRecord,
        institutionEval: institutionEvaluation,
        paymentReconciliation,
        chronology: evaluatedChronology,
        completedChecklistIds,
        maskedReferenceNo: chronMaskedRef,
      }),
    [
      selectedRecord,
      institutionEvaluation,
      paymentReconciliation,
      evaluatedChronology,
      completedChecklistIds,
      chronMaskedRef,
    ]
  );

  const pendingQueue = useMemo(
    () => userReports.filter((r) => r.verificationStatus === 'pending_human_review'),
    [userReports]
  );

  const handleTabKeyDown = (event, index) => {
    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % WORKFLOW_TABS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + WORKFLOW_TABS.length) % WORKFLOW_TABS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = WORKFLOW_TABS.length - 1;

    if (nextIndex !== null) {
      event.preventDefault();
      setActiveTab(WORKFLOW_TABS[nextIndex].id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  const handleToggleChecklist = (itemId) => {
    setCompletedChecklistIds((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    );
  };

  const handleAddChronology = (e) => {
    e.preventDefault();
    setChronError('');
    try {
      const result = addGrievanceChronologyEvent(chronology, {
        stageId: chronStageId,
        eventDate: chronDate,
        maskedRef: chronMaskedRef,
        ticketRef: chronTicketRef,
        jurisdictionCode: selectedRecord?.jurisdictionCode || jurisdictionFilter,
        schemeYear: selectedRecord?.schemeYear || schemeYearFilter,
        note: chronNote,
      });
      setChronology(result.chronology);
      setChronNote('');
      setChronTicketRef('');
      setLiveAnnouncement('Applicant-recorded grievance chronology event added locally.');
    } catch (err) {
      setChronError(err.message);
    }
  };

  const handleSubmitReport = (e) => {
    e.preventDefault();
    setReportFeedback({ error: '', success: '' });
    try {
      const res = submitIncorrectEntryReport(userReports, {
        schemeRecordId: selectedRecord?.id || 'nsp-post-matric-sc-2026-27',
        jurisdictionCode: selectedRecord?.jurisdictionCode || jurisdictionFilter,
        schemeYear: selectedRecord?.schemeYear || schemeYearFilter,
        issueCategory: reportCategory,
        summary: reportSummary,
        proposedSourceUrl: reportSourceUrl,
      });
      setUserReports(res.reports);
      setReportSummary('');
      setReportSourceUrl('');
      setReportFeedback({
        error: '',
        success: 'Report queued in Human Verification Queue (kept separate from official facts).',
      });
      setLiveAnnouncement('Incorrect entry report added to human verification queue.');
    } catch (err) {
      setReportFeedback({ error: err.message, success: '' });
    }
  };

  const handleReviewQueueItem = (reportId, decision) => {
    setReviewFeedback({ error: '', success: '' });
    try {
      const result = reviewHumanVerificationQueueItem(
        { reports: userReports, history: correctionHistory },
        {
          reportId,
          decision,
          actorRole: reviewerRole,
          officialSourceUrl: reviewSourceUrl,
          reviewNote: reviewDecisionNote,
        }
      );
      setUserReports(result.reports);
      setCorrectionHistory(result.history);
      setReviewDecisionNote('');
      setReviewSourceUrl('');
      setReviewFeedback({
        error: '',
        success: `Queue item updated (${result.updatedReport.verificationStatus}) and logged in auditable correction history.`,
      });
      setLiveAnnouncement('Human verification queue item processed and logged.');
    } catch (err) {
      setReviewFeedback({ error: err.message, success: '' });
    }
  };

  const handleToggleConsent = () => {
    if (consentGranted) {
      clearScholarshipReconciliationState();
      setConsentGranted(false);
      setStorageNotice('Storage consent withdrawn and local scholarship progress purged.');
    } else {
      setConsentGranted(true);
      setStorageNotice('Local private progress tracking enabled (consent granted; zero PII stored).');
    }
  };

  const handleExportProgress = () => {
    try {
      const json = exportScholarshipReconciliationState({
        jurisdictionCode: jurisdictionFilter,
        schemeYear: schemeYearFilter,
        selectedRecordId: selectedRecord?.id,
        applicationMode,
        completedChecklistIds,
        institutionCheck,
        paymentCheck,
        chronology,
        userReports,
        correctionHistory,
      });
      setExportJsonPreview(json);
      setStorageNotice('Prepared privacy-safe local JSON export below.');
    } catch (err) {
      setStorageNotice(err.message);
    }
  };

  const handleResetProgress = () => {
    const defaults = createDefaultReconciliationState();
    setCompletedChecklistIds([]);
    setChronology([]);
    setInstitutionCheck(defaults.institutionCheck);
    setPaymentCheck(defaults.paymentCheck);
    setExportJsonPreview('');
    clearScholarshipReconciliationState();
    setStorageNotice('Local progress reset.');
  };

  const handleSelectJurisdiction = (code) => {
    setJurisdictionFilter(code);
    const firstMatch = filterScholarshipWorkflows(
      { jurisdictionCode: code === 'ALL' ? 'ALL' : code, schemeYear: schemeYearFilter },
      new Date(),
      records
    )[0];
    if (firstMatch) setSelectedRecordId(firstMatch.id);
  };

  const isTranslated = isServiceContentTranslated(language);

  return (
    <main
      id="main-content"
      className={`sch-recon-page ${lowBandwidthMode ? 'sch-low-bandwidth' : ''}`}
      aria-label={t(
        'scholarshipReconciliation.pageLabel',
        'Scholarship Disbursement Reconciliation and Institution Verification Workflow'
      )}
    >
      <div className="sch-sr-only" aria-live="polite">
        {liveAnnouncement}
      </div>

      <StandardPageHeader
        eyebrow={t('scholarshipReconciliation.eyebrow', 'Scheme-Year Civic Workflow')}
        eyebrowIcon={<Landmark size={16} />}
        badgeText={t('scholarshipReconciliation.badge', 'Source-Verified & Privacy-First')}
        badgeType="accent"
        title={t(
          'scholarshipReconciliation.title',
          'Scholarship Disbursement Reconciliation & Institution Verification'
        )}
        subtitle={t(
          'scholarshipReconciliation.subtitle',
          'Track scheme-year scholarship stages, institution KYC/INO verification, PFMS vs bank credit mismatches, and dated grievance chronology without sharing OTPs, passwords, or Aadhaar.'
        )}
      >
        <button
          type="button"
          className={`sch-btn ${plainLanguageEnabled ? 'sch-btn--primary' : 'sch-btn--secondary'}`}
          aria-pressed={plainLanguageEnabled}
          onClick={() => setPlainLanguageEnabled((v) => !v)}
        >
          <BookOpen size={15} aria-hidden="true" />
          {plainLanguageEnabled
            ? t('scholarshipReconciliation.plainOn', 'Plain Language: ON')
            : t('scholarshipReconciliation.plainOff', 'Plain Language: OFF')}
        </button>

        <button
          type="button"
          className={`sch-btn ${lowBandwidthMode ? 'sch-btn--primary' : 'sch-btn--secondary'}`}
          aria-pressed={lowBandwidthMode}
          onClick={() => setLowBandwidthMode((v) => !v)}
        >
          <WifiOff size={15} aria-hidden="true" />
          {lowBandwidthMode
            ? t('scholarshipReconciliation.lowBandwidthOn', 'Low-Bandwidth Mode: ON')
            : t('scholarshipReconciliation.lowBandwidthOff', 'Low-Bandwidth Mode: OFF')}
        </button>
      </StandardPageHeader>

      {!isTranslated && (
        <div className="sch-banner sch-banner--offline" role="note">
          <UntranslatedBadge /> <span>{FALLBACK_NOTE}</span>
        </div>
      )}

      {/* Prominent Jurisdiction & Scheme Year Context Strip */}
      <section className="sch-context-strip" aria-label="Active Jurisdiction and Scheme Year">
        <div className="sch-context-badges">
          <span className="sch-badge sch-badge--info">
            Jurisdiction: {selectedRecord?.jurisdictionName || jurisdictionFilter} ({selectedRecord?.jurisdictionCode || jurisdictionFilter})
          </span>
          <span className="sch-badge sch-badge--info">
            Scheme / Exam Year: {selectedRecord?.schemeYear || schemeYearFilter}
          </span>
          <span className={`sch-badge ${STATUS_BADGE_MAP[selectedRecord?.effectiveStatus] || 'sch-badge--unverified'}`}>
            {selectedRecord?.statusLabel || 'Unverified'}
          </span>
        </div>
        <div className="sch-context-badges">
          <span className="sch-badge sch-badge--official">
            Official Verified At: {selectedRecord?.lastVerifiedAt || 'Unverified'}
          </span>
        </div>
      </section>

      <div className="sch-banner sch-banner--disclaimer" role="note">
        <strong>{t('scholarshipReconciliation.noGuaranteeLabel', 'No Outcome Guaranteed:')}</strong>{' '}
        {NO_GUARANTEE_DISCLAIMER}
      </div>

      <div className="sch-banner sch-banner--privacy" role="note">
        <strong>{t('scholarshipReconciliation.privacyLabel', 'Privacy-by-Default:')}</strong>{' '}
        {PRIVACY_BY_DEFAULT_NOTICE}
      </div>

      {(isOffline || lowBandwidthMode) && (
        <div className="sch-banner sch-banner--offline" role="status">
          <strong>Low-Bandwidth / Offline Mode Active:</strong> Running 100% locally using bundled verified &amp;
          edge-case fixtures with minimal visual styling and zero background requests.
        </div>
      )}

      {serviceError && (
        <div className="sch-banner sch-banner--error" role="alert">
          <span>{serviceError}</span>{' '}
          <button type="button" className="sch-btn sch-btn--secondary" onClick={syncSnapshot}>
            <RefreshCw size={14} aria-hidden="true" /> Retry Live Sync
          </button>
        </div>
      )}

      {duplicateReport.length > 0 && (
        <div className="sch-banner sch-banner--error" role="alert">
          Duplicate scheme-year records detected ({duplicateReport.length}); maintainer review required.
        </div>
      )}

      {/* Jurisdiction, Scheme Year & Provenance Directory */}
      <section className="sch-card" aria-label="Jurisdiction and Scheme Year Selector">
        <h2>{t('scholarshipReconciliation.directoryHeading', '1. Select Jurisdiction, Scheme Year & Official Source Record')}</h2>
        <div className="sch-controls-grid">
          <div className="sch-field">
            <label htmlFor="sch-jurisdiction-select">
              {t('scholarshipReconciliation.jurisdictionLabel', 'Jurisdiction (State / UT / All India)')}
            </label>
            <select
              id="sch-jurisdiction-select"
              value={jurisdictionFilter}
              onChange={(e) => handleSelectJurisdiction(e.target.value)}
            >
              <option value="ALL">All Jurisdictions</option>
              {JURISDICTION_OPTIONS.map((j) => (
                <option key={j.code} value={j.code}>
                  {j.name} ({j.code})
                </option>
              ))}
            </select>
          </div>

          <div className="sch-field">
            <label htmlFor="sch-year-select">
              {t('scholarshipReconciliation.schemeYearLabel', 'Scheme / Exam Year')}
            </label>
            <select
              id="sch-year-select"
              value={schemeYearFilter}
              onChange={(e) => setSchemeYearFilter(e.target.value)}
            >
              <option value="ALL">All Scheme Years</option>
              {SCHEME_YEARS.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sch-field">
            <label htmlFor="sch-status-filter">Record Verification / Notice State</label>
            <select
              id="sch-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All States (Active, Changed, Missing, Conflict, Stale, Expired, Unavailable)</option>
              <option value={RECORD_STATUSES.CHANGED_NOTICE}>Changed Notice</option>
              <option value={RECORD_STATUSES.MISSING_DATA}>Missing Data</option>
              <option value={RECORD_STATUSES.CONFLICTING_RULES}>Conflicting Rules</option>
              <option value={RECORD_STATUSES.STALE_LINK}>Stale Link (&gt;90 days)</option>
              <option value={RECORD_STATUSES.EXPIRED}>Expired / Closed Cycle</option>
              <option value={RECORD_STATUSES.UNAVAILABLE}>Service Unavailable</option>
            </select>
          </div>

          <div className="sch-field">
            <label htmlFor="sch-search-input">Search Scheme or Authority</label>
            <input
              id="sch-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => {
                const v = e.target.value;
                if (!hasForbiddenScholarshipPII(v)) setSearchQuery(v);
              }}
              placeholder="e.g., NSP, SSP, MahaDBT, Oasis..."
            />
          </div>
        </div>

        {loading ? (
          <p role="status">Loading official scholarship workflow records...</p>
        ) : evaluatedRecords.length === 0 ? (
          <p role="status">
            No bundled records match that Jurisdiction + Scheme Year filter. Try selecting &ldquo;All Scheme Years&rdquo; or &ldquo;All Jurisdictions&rdquo;.
          </p>
        ) : (
          <div className="sch-record-grid">
            {evaluatedRecords.map((rec) => {
              const isSelected = selectedRecord?.id === rec.id;
              return (
                <article
                  key={rec.id}
                  className={`sch-record-card ${isSelected ? 'sch-record-card--selected' : ''}`}
                  aria-label={`${rec.schemeName} (${rec.jurisdictionCode}, ${rec.schemeYear})`}
                >
                  <div className="sch-context-badges">
                    <span className="sch-badge sch-badge--official">Official Record</span>
                    <span className="sch-badge sch-badge--info">{rec.jurisdictionCode}</span>
                    <span className="sch-badge sch-badge--info">{rec.schemeYear}</span>
                  </div>

                  <h3 style={{ margin: 0, fontSize: '1rem' }}>{rec.schemeName}</h3>
                  <p style={{ margin: 0, fontSize: '0.84rem' }}>
                    <strong>Status:</strong>{' '}
                    <span className={`sch-badge ${STATUS_BADGE_MAP[rec.effectiveStatus] || 'sch-badge--unverified'}`}>
                      {rec.statusLabel}
                    </span>
                  </p>
                  <p style={{ margin: 0, fontSize: '0.84rem' }}>
                    <strong>Issuing Authority:</strong> {rec.issuingAuthority}
                  </p>
                  <p style={{ margin: 0, fontSize: '0.82rem' }}>
                    <strong>Effective Window:</strong>{' '}
                    {rec.effectiveFrom || 'Not published on checked source'} to{' '}
                    {rec.effectiveUntil || 'Not published on checked source'}
                  </p>
                  <p style={{ margin: 0, fontSize: '0.82rem' }}>
                    <strong>Official Source:</strong>{' '}
                    {rec.provenanceValid ? (
                      <a href={rec.officialSourceUrl} target="_blank" rel="noopener noreferrer">
                        {rec.officialSourceUrl} <ExternalLink size={12} aria-hidden="true" />
                      </a>
                    ) : (
                      <span>Unverified / Stale URL ({rec.officialSourceUrl})</span>
                    )}
                    <br />
                    <strong>Last Verified:</strong> {rec.lastVerifiedAt || 'Missing'}
                  </p>

                  {rec.transparencyNotices.map((notice, idx) => (
                    <p key={idx} className="sch-banner sch-banner--disclaimer" style={{ margin: 0, padding: '0.5rem' }}>
                      {notice}
                    </p>
                  ))}

                  <button
                    type="button"
                    className={`sch-btn ${isSelected ? 'sch-btn--primary' : 'sch-btn--secondary'}`}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedRecordId(rec.id)}
                  >
                    {isSelected ? 'Active Workflow Record' : 'Inspect Workflow for This Scheme'}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Active Scheme Provenance & Edge-Case Detail Panel */}
      {selectedRecord && (
        <section className="sch-card" aria-label="Selected Scheme Provenance and Notices">
          <div className="sch-context-badges" style={{ marginBottom: '0.5rem' }}>
            <span className="sch-badge sch-badge--official">Official Provenance</span>
            <span className="sch-badge sch-badge--info">Jurisdiction: {selectedRecord.jurisdictionName}</span>
            <span className="sch-badge sch-badge--info">Scheme Year: {selectedRecord.schemeYear}</span>
            <span className="sch-badge sch-badge--info">Helpline: {selectedAuthority.helpline}</span>
          </div>

          <h2 style={{ marginTop: 0 }}>{selectedRecord.schemeName}</h2>
          <p>{plainLanguageEnabled ? selectedRecord.plainLanguageSummary : selectedRecord.feeRules?.note}</p>

          {selectedRecord.hasChangedNotice && (
            <div className="sch-banner sch-banner--privacy" role="note">
              <strong>Changed Notice ({selectedRecord.noticeReference}):</strong>{' '}
              <div>Previous: {selectedRecord.previousRuleSummary}</div>
              <div>Updated: {selectedRecord.changedRuleSummary}</div>
            </div>
          )}

          {selectedRecord.hasMissingData && selectedRecord.missingFields?.length > 0 && (
            <div className="sch-banner sch-banner--disclaimer" role="note">
              <strong>Explicit Missing Data Notice:</strong>
              <ul style={{ margin: '0.35rem 0 0 1.2rem' }}>
                {selectedRecord.missingFields.map((mf) => (
                  <li key={mf.field}>
                    <code>{mf.field}</code>: {mf.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {selectedRecord.hasConflict && selectedRecord.conflictDetails && (
            <div className="sch-banner sch-banner--disclaimer" role="note">
              <strong>Conflicting Rules Detected:</strong> {selectedRecord.conflictDetails.summary}
              <div className="sch-conflict-grid">
                <div className="sch-conflict-box">
                  <strong>{selectedRecord.conflictDetails.sourceA.label}</strong>
                  <p>{selectedRecord.conflictDetails.sourceA.claim}</p>
                  <small>
                    Source: {selectedRecord.conflictDetails.sourceA.url} (Verified:{' '}
                    {selectedRecord.conflictDetails.sourceA.verifiedAt})
                  </small>
                </div>
                <div className="sch-conflict-box">
                  <strong>{selectedRecord.conflictDetails.sourceB.label}</strong>
                  <p>{selectedRecord.conflictDetails.sourceB.claim}</p>
                  <small>
                    Source: {selectedRecord.conflictDetails.sourceB.url} (Verified:{' '}
                    {selectedRecord.conflictDetails.sourceB.verifiedAt})
                  </small>
                </div>
              </div>
              <p style={{ marginBottom: 0 }}>
                <strong>Guidance:</strong> {selectedRecord.conflictDetails.guidance}
              </p>
            </div>
          )}
        </section>
      )}

      {/* Keyboard-Navigable 4-Stage Workflow Tabs */}
      <section className="sch-card" aria-label="Scholarship Reconciliation Interactive Workflow">
        <div role="tablist" aria-label="Scholarship Workflow Stages" className="sch-tablist">
          {WORKFLOW_TABS.map((tab, idx) => (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              id={`sch-tab-${tab.id}`}
              aria-selected={activeTab === tab.id}
              aria-controls={`sch-panel-${tab.id}`}
              tabIndex={activeTab === tab.id ? 0 : -1}
              className="sch-tab"
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
            >
              {t(tab.labelKey, tab.fallback)}
            </button>
          ))}
        </div>

        {/* TAB 1: Stages, Checklist & Contextual Terminology */}
        <div
          id="sch-panel-stages"
          role="tabpanel"
          aria-labelledby="sch-tab-stages"
          hidden={activeTab !== 'stages'}
        >
          <h3>
            Scheme-Year Stages ({selectedRecord?.jurisdictionCode} &bull; {selectedRecord?.schemeYear})
          </h3>
          <div className="sch-table-wrap">
            <table className="sch-table">
              <caption className="sch-sr-only">
                Ordered scholarship disbursement stages, published SLA days, and official source verification
              </caption>
              <thead>
                <tr>
                  <th scope="col">Stage</th>
                  <th scope="col">Published SLA</th>
                  <th scope="col">Responsible Authority</th>
                  <th scope="col">Guidance</th>
                  <th scope="col">Official Source &amp; Verified At</th>
                </tr>
              </thead>
              <tbody>
                {SCHEME_YEAR_STAGES.map((st) => (
                  <tr key={st.id}>
                    <th scope="row">{plainLanguageEnabled ? st.plainLanguageTitle : st.title}</th>
                    <td>{st.expectedSlaDays} days</td>
                    <td>{st.responsibleRole}</td>
                    <td>{st.plainLanguageSummary}</td>
                    <td>
                      <a href={st.officialSourceUrl} target="_blank" rel="noopener noreferrer">
                        Official Link
                      </a>
                      <br />
                      <small>Verified: {st.lastVerifiedAt}</small>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="sch-split-panels" style={{ marginTop: '1.25rem' }}>
            <div>
              <h3>Document Checklist (Private Local Progress)</h3>
              <div className="sch-field" style={{ maxWidth: '280px', marginBottom: '0.75rem' }}>
                <label htmlFor="sch-app-mode">Application Mode</label>
                <select
                  id="sch-app-mode"
                  value={applicationMode}
                  onChange={(e) => setApplicationMode(e.target.value)}
                >
                  <option value="fresh">Fresh Application</option>
                  <option value="renewal">Renewal Application</option>
                </select>
              </div>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {activeChecklist.map((item) => {
                  const checked = completedChecklistIds.includes(item.id);
                  return (
                    <li key={item.id} style={{ marginBottom: '0.65rem' }}>
                      <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleChecklist(item.id)}
                        />
                        <span>
                          <strong>{item.title}</strong>
                          <br />
                          <small>
                            {item.validityRule} (Authority: {item.issuingAuthority}; Verified {item.lastVerifiedAt})
                          </small>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div>
              <h3>Contextual Terminology Glossary</h3>
              <dl style={{ margin: 0 }}>
                {CONTEXTUAL_GLOSSARY.map((term) => (
                  <div key={term.term} style={{ marginBottom: '0.75rem' }}>
                    <dt style={{ fontWeight: 700 }}>{term.term}</dt>
                    <dd style={{ margin: '0.2rem 0 0 0', fontSize: '0.86rem' }}>
                      {term.plainLanguage}{' '}
                      <small>
                        (<a href={term.officialSourceUrl} target="_blank" rel="noopener noreferrer">Source</a>, verified{' '}
                        {term.lastVerifiedAt})
                      </small>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>

        {/* TAB 2: Institution Verification */}
        <div
          id="sch-panel-institution"
          role="tabpanel"
          aria-labelledby="sch-tab-institution"
          hidden={activeTab !== 'institution'}
        >
          <h3>
            <Building2 size={18} aria-hidden="true" /> Institution &amp; INO Verification Check (
            {selectedRecord?.jurisdictionCode} &bull; {selectedRecord?.schemeYear})
          </h3>
          <div className="sch-controls-grid">
            <div className="sch-field">
              <label htmlFor="inst-listed">Institute Listed on Portal (AISHE / U-DISE)?</label>
              <select
                id="inst-listed"
                value={institutionCheck.instituteListed}
                onChange={(e) => setInstitutionCheck((p) => ({ ...p, instituteListed: e.target.value }))}
              >
                <option value="yes">Yes — Listed</option>
                <option value="no">No — Missing / Not Listed</option>
                <option value="unsure">Unsure</option>
              </select>
            </div>

            <div className="sch-field">
              <label htmlFor="inst-ino">Active Institute Nodal Officer (INO) KYC?</label>
              <select
                id="inst-ino"
                value={institutionCheck.inoActive}
                onChange={(e) => setInstitutionCheck((p) => ({ ...p, inoActive: e.target.value }))}
              >
                <option value="yes">Yes — Active INO</option>
                <option value="no">No — Vacant / Inactive INO</option>
                <option value="unsure">Unsure</option>
              </select>
            </div>

            <div className="sch-field">
              <label htmlFor="inst-fee">Course &amp; Fee Master Locked for {selectedRecord?.schemeYear}?</label>
              <select
                id="inst-fee"
                value={institutionCheck.feeMasterLocked}
                onChange={(e) => setInstitutionCheck((p) => ({ ...p, feeMasterLocked: e.target.value }))}
              >
                <option value="yes">Yes — Locked</option>
                <option value="no">No — Not Locked / Mismatch</option>
                <option value="unsure">Unsure</option>
              </select>
            </div>

            <div className="sch-field">
              <label htmlFor="inst-affil">Course Affiliation &amp; Promotion Valid?</label>
              <select
                id="inst-affil"
                value={institutionCheck.affiliationValid}
                onChange={(e) => setInstitutionCheck((p) => ({ ...p, affiliationValid: e.target.value }))}
              >
                <option value="yes">Yes — Valid</option>
                <option value="no">No — Expired / Pending</option>
                <option value="unsure">Unsure</option>
              </select>
            </div>

            <div className="sch-field">
              <label htmlFor="inst-defect">Returned as &ldquo;Defective&rdquo; by INO/DNO?</label>
              <select
                id="inst-defect"
                value={institutionCheck.defectReturned}
                onChange={(e) => setInstitutionCheck((p) => ({ ...p, defectReturned: e.target.value }))}
              >
                <option value="no">No</option>
                <option value="yes">Yes — Marked Defective</option>
              </select>
            </div>
          </div>

          <div style={{ marginTop: '0.75rem' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.85rem' }}>
              <input
                type="checkbox"
                checked={simulatePortalUnavailable}
                onChange={(e) => setSimulatePortalUnavailable(e.target.checked)}
              />
              Simulate portal lookup unavailable (degraded-mode test)
            </label>
          </div>

          <div className="sch-banner sch-banner--privacy" style={{ marginTop: '1rem' }} aria-live="polite">
            <div className="sch-context-badges" style={{ marginBottom: '0.35rem' }}>
              <span className="sch-badge sch-badge--info">{institutionEvaluation.jurisdictionCode}</span>
              <span className="sch-badge sch-badge--info">{institutionEvaluation.schemeYear}</span>
              <span className="sch-badge sch-badge--unverified">
                State: {institutionEvaluation.verificationState}
              </span>
            </div>
            <strong>{institutionEvaluation.headline}</strong>
            <p style={{ margin: '0.35rem 0' }}>{institutionEvaluation.plainLanguageSummary}</p>
            <ul style={{ margin: '0.35rem 0 0.35rem 1.2rem' }}>
              {institutionEvaluation.actionSteps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ul>
            <small>
              Responsible Authority: {institutionEvaluation.authorityRole} &bull; Source:{' '}
              {institutionEvaluation.officialSourceUrl} (Verified {institutionEvaluation.lastVerifiedAt})
            </small>
          </div>

          <h4>Official Institution Verification Criteria</h4>
          <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
            {INSTITUTION_VERIFICATION_CHECKS.map((chk) => (
              <li key={chk.id} style={{ marginBottom: '0.5rem' }}>
                <strong>{plainLanguageEnabled ? chk.plainLanguageTitle : chk.title}</strong> — {chk.failureExplanation}{' '}
                <small>
                  (Source: {chk.officialSourceUrl}, verified {chk.lastVerifiedAt})
                </small>
              </li>
            ))}
          </ul>
        </div>

        {/* TAB 3: Payment vs Bank Credit Reconciler */}
        <div
          id="sch-panel-payment"
          role="tabpanel"
          aria-labelledby="sch-tab-payment"
          hidden={activeTab !== 'payment'}
        >
          <h3>
            Payment Status vs Bank Credit Reconciler ({selectedRecord?.jurisdictionCode} &bull;{' '}
            {selectedRecord?.schemeYear})
          </h3>
          <p style={{ fontSize: '0.88rem' }}>
            Compare what the scholarship portal shows against PFMS and your actual bank passbook—without entering any
            bank account numbers, IFSC codes, or OTPs.
          </p>

          <div className="sch-controls-grid">
            <div className="sch-field">
              <label htmlFor="pay-portal">Scholarship Portal Status</label>
              <select
                id="pay-portal"
                value={paymentCheck.portalStatus}
                onChange={(e) => setPaymentCheck((p) => ({ ...p, portalStatus: e.target.value }))}
              >
                <option value="pending_nodal">Pending INO / Nodal Verification</option>
                <option value="sanctioned">Sanctioned / Approved</option>
                <option value="payment_initiated">Payment Initiated / Token Issued</option>
                <option value="disbursed_partial">Partially Disbursed (1 Tranche)</option>
                <option value="disbursed_full">Disbursed Full</option>
              </select>
            </div>

            <div className="sch-field">
              <label htmlFor="pay-pfms">PFMS &ldquo;Know Your Payment&rdquo; Status</label>
              <select
                id="pay-pfms"
                value={paymentCheck.pfmsStatus}
                onChange={(e) => setPaymentCheck((p) => ({ ...p, pfmsStatus: e.target.value }))}
              >
                <option value="not_found">No Record Found Yet</option>
                <option value="sent_to_bank">Sent to Bank / Under Processing</option>
                <option value="failed_at_bank">Failed / Rejected by Bank (NPCI / KYC / IFSC)</option>
                <option value="credited_partial">Credited Partial Share</option>
                <option value="credited_success">Credited Success</option>
              </select>
            </div>

            <div className="sch-field">
              <label htmlFor="pay-bank">Bank Passbook Credit Status</label>
              <select
                id="pay-bank"
                value={paymentCheck.bankCreditStatus}
                onChange={(e) => setPaymentCheck((p) => ({ ...p, bankCreditStatus: e.target.value }))}
              >
                <option value="not_credited">Not Credited in Expected Passbook</option>
                <option value="partial_credit">Partial Credit Received (e.g. 40% or 60%)</option>
                <option value="credited_full">Full Amount Credited</option>
              </select>
            </div>
          </div>

          <div className="sch-banner sch-banner--privacy" style={{ marginTop: '1rem' }} aria-live="polite">
            <div className="sch-context-badges" style={{ marginBottom: '0.35rem' }}>
              <span className="sch-badge sch-badge--info">{paymentReconciliation.jurisdictionCode}</span>
              <span className="sch-badge sch-badge--info">{paymentReconciliation.schemeYear}</span>
              <span className="sch-badge sch-badge--warning">
                Diagnosis: {paymentReconciliation.diagnosisCode}
              </span>
            </div>
            <strong>{paymentReconciliation.headline}</strong>
            <p style={{ margin: '0.35rem 0' }}>{paymentReconciliation.plainLanguageExplanation}</p>
            <p style={{ margin: '0.25rem 0', fontSize: '0.84rem' }}>
              <strong>Central / State Share Note:</strong> {paymentReconciliation.shareBreakdownNote}
            </p>
            <ul style={{ margin: '0.35rem 0 0.35rem 1.2rem' }}>
              {paymentReconciliation.nextSafeSteps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ul>
            <small>
              Responsible Authority: {paymentReconciliation.responsibleAuthority} &bull; Source:{' '}
              {paymentReconciliation.officialSourceUrl} (Verified {paymentReconciliation.lastVerifiedAt})
            </small>
          </div>

          <h4>Reference Reconciliation Matrix</h4>
          <div className="sch-table-wrap">
            <table className="sch-table">
              <caption className="sch-sr-only">
                Reference comparison of scholarship portal status, PFMS status, and bank credit outcomes
              </caption>
              <thead>
                <tr>
                  <th scope="col">Pattern</th>
                  <th scope="col">Portal</th>
                  <th scope="col">PFMS</th>
                  <th scope="col">Bank Passbook</th>
                  <th scope="col">Diagnosis Code</th>
                </tr>
              </thead>
              <tbody>
                {PAYMENT_RECONCILIATION_CASES.map((row) => (
                  <tr key={row.id}>
                    <th scope="row">{row.headline}</th>
                    <td>{row.portalStatus}</td>
                    <td>{row.pfmsStatus}</td>
                    <td>{row.bankCreditStatus}</td>
                    <td>
                      <code>{row.diagnosisCode}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* TAB 4: Grievance Chronology & Printable Evidence Summary */}
        <div
          id="sch-panel-grievance"
          role="tabpanel"
          aria-labelledby="sch-tab-grievance"
          hidden={activeTab !== 'grievance'}
        >
          <h3>
            <Clock size={18} aria-hidden="true" /> Grievance Chronology (Applicant-Recorded / Unverified)
          </h3>

          <form onSubmit={handleAddChronology} className="sch-controls-grid" style={{ marginBottom: '1rem' }}>
            <div className="sch-field">
              <label htmlFor="chron-stage">Workflow Stage</label>
              <select
                id="chron-stage"
                value={chronStageId}
                onChange={(e) => setChronStageId(e.target.value)}
              >
                {SCHEME_YEAR_STAGES.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="sch-field">
              <label htmlFor="chron-date">Event Date</label>
              <input
                id="chron-date"
                type="date"
                required
                value={chronDate}
                onChange={(e) => setChronDate(e.target.value)}
              />
            </div>

            <div className="sch-field">
              <label htmlFor="chron-ref">Masked Application / Batch Ref (No Aadhaar/Bank)</label>
              <input
                id="chron-ref"
                type="text"
                required
                value={chronMaskedRef}
                onChange={(e) => setChronMaskedRef(e.target.value)}
                placeholder="NSP-2026-XXXX-419"
              />
            </div>

            <div className="sch-field">
              <label htmlFor="chron-ticket">Grievance / CPGRAMS Ticket Ref (Optional)</label>
              <input
                id="chron-ticket"
                type="text"
                value={chronTicketRef}
                onChange={(e) => setChronTicketRef(e.target.value)}
                placeholder="CPG-2026-XXXX"
              />
            </div>

            <div className="sch-field" style={{ gridColumn: '1 / -1' }}>
              <label htmlFor="chron-note">Plain-Language Event Note (No PII)</label>
              <input
                id="chron-note"
                type="text"
                value={chronNote}
                onChange={(e) => setChronNote(e.target.value)}
                placeholder="e.g., INO confirmed bonafide on portal; awaiting District Nodal review"
              />
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              {chronError && (
                <p role="alert" className="sch-banner sch-banner--error">
                  {chronError}
                </p>
              )}
              <button type="submit" className="sch-btn sch-btn--primary">
                <FileCheck2 size={15} aria-hidden="true" /> Add Chronology Event
              </button>
            </div>
          </form>

          {evaluatedChronology.length === 0 ? (
            <p>No chronology events recorded yet. Add your dated milestones above.</p>
          ) : (
            <div className="sch-table-wrap" style={{ marginBottom: '1.25rem' }}>
              <table className="sch-table">
                <caption className="sch-sr-only">
                  Applicant-recorded grievance and disbursement chronology with SLA status
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    <th scope="col">Stage</th>
                    <th scope="col">Jurisdiction &amp; Year</th>
                    <th scope="col">Masked Ref</th>
                    <th scope="col">SLA &amp; Escalation</th>
                    <th scope="col">Provenance Label</th>
                  </tr>
                </thead>
                <tbody>
                  {evaluatedChronology.map((ev) => (
                    <tr key={ev.eventId}>
                      <th scope="row">{ev.eventDate}</th>
                      <td>{ev.sla.stageTitle}</td>
                      <td>
                        {ev.jurisdictionCode} / {ev.schemeYear}
                      </td>
                      <td>{ev.maskedRef}</td>
                      <td>
                        {ev.sla.elapsedDays}d elapsed (SLA: {ev.sla.expectedSlaDays}d)
                        {ev.sla.isOverdue && (
                          <div>
                            <strong>Overdue by {ev.sla.overdueDays}d</strong> &rarr; {ev.sla.escalationLevel}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className="sch-badge sch-badge--unverified">Applicant-Recorded (Unverified)</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="sch-no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '0.75rem' }}>
            <button
              type="button"
              className="sch-btn sch-btn--primary"
              onClick={() => typeof window !== 'undefined' && window.print?.()}
            >
              <Printer size={15} aria-hidden="true" /> Print Evidence &amp; Request Summary
            </button>
          </div>

          <h4>Printable Evidence &amp; Request Summary Preview</h4>
          <pre className="sch-print-pre" aria-label="Printable Evidence and Request Summary">
            {printableSummary.textSummary}
          </pre>
        </div>
      </section>

      {/* Private Local Progress & Consent Controls */}
      <section className="sch-card sch-no-print" aria-label="Private Progress Storage Controls">
        <h2>
          <ShieldCheck size={18} aria-hidden="true" /> Private Progress Tracking (Consent-Gated Local Storage)
        </h2>
        <p style={{ fontSize: '0.88rem' }}>
          Progress is saved in your browser only when consent is enabled. Nothing leaves your device.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
          <button
            type="button"
            className={`sch-btn ${consentGranted ? 'sch-btn--danger' : 'sch-btn--primary'}`}
            onClick={handleToggleConsent}
          >
            {consentGranted ? 'Withdraw Consent & Purge Local Data' : 'Enable Consent & Save Progress Locally'}
          </button>
          <button type="button" className="sch-btn sch-btn--secondary" onClick={handleExportProgress}>
            <Download size={15} aria-hidden="true" /> Export Sanitized Progress JSON
          </button>
          <button type="button" className="sch-btn sch-btn--secondary" onClick={handleResetProgress}>
            <Trash2 size={15} aria-hidden="true" /> Reset Local Progress
          </button>
        </div>
        {storageNotice && (
          <p role="status" className="sch-banner sch-banner--success" style={{ marginTop: '0.75rem' }}>
            {storageNotice}
          </p>
        )}
        {exportJsonPreview && (
          <pre className="sch-print-pre" style={{ marginTop: '0.75rem' }}>
            {exportJsonPreview}
          </pre>
        )}
      </section>

      {/* Separated User Reports, Human Verification Queue & Auditable Correction History */}
      <section className="sch-card sch-no-print" aria-label="User Reports and Human Verification Queue">
        <h2>
          <ShieldAlert size={18} aria-hidden="true" /> Unverified User Reports, Human Verification Queue &amp; Auditable Correction History
        </h2>
        <p className="sch-banner sch-banner--disclaimer" role="note">
          <strong>Strict Source Separation:</strong> Official scheme records (top) are strictly separated from
          user-submitted issue reports below. User reports never overwrite official rules until a human reviewer
          approves them with a valid <code>https://*.gov.in</code> or <code>*.nic.in</code> citation.
        </p>

        <div className="sch-split-panels">
          {/* Report Incorrect Entry Form */}
          <form onSubmit={handleSubmitReport} aria-label="Report incorrect or outdated entry">
            <h3>Report Incorrect, Stale, or Conflicting Entry</h3>
            <div className="sch-field" style={{ marginBottom: '0.65rem' }}>
              <label htmlFor="rep-cat">Discrepancy Type</label>
              <select
                id="rep-cat"
                value={reportCategory}
                onChange={(e) => setReportCategory(e.target.value)}
              >
                <option value="stale_link">Stale / Broken Official Link</option>
                <option value="changed_notice">Changed Circular / Deadline</option>
                <option value="conflicting_rules">Conflicting Central vs State Rule</option>
                <option value="missing_data">Missing Official Field</option>
                <option value="incorrect_rule">Incorrect Fee / Allowance / Authority</option>
                <option value="unavailable">Portal Service Unavailable</option>
              </select>
            </div>

            <div className="sch-field" style={{ marginBottom: '0.65rem' }}>
              <label htmlFor="rep-summary">What changed or looks wrong? (No personal info)</label>
              <textarea
                id="rep-summary"
                rows={3}
                required
                value={reportSummary}
                onChange={(e) => setReportSummary(e.target.value)}
                placeholder="Describe the discrepancy and cite the official circular number if known..."
              />
            </div>

            <div className="sch-field" style={{ marginBottom: '0.65rem' }}>
              <label htmlFor="rep-url">Official Supporting URL (.gov.in / .nic.in, optional)</label>
              <input
                id="rep-url"
                type="url"
                value={reportSourceUrl}
                onChange={(e) => setReportSourceUrl(e.target.value)}
                placeholder="https://scholarships.gov.in/..."
              />
            </div>

            {reportFeedback.error && (
              <p role="alert" className="sch-banner sch-banner--error">
                {reportFeedback.error}
              </p>
            )}
            {reportFeedback.success && (
              <p role="status" className="sch-banner sch-banner--success">
                {reportFeedback.success}
              </p>
            )}

            <button type="submit" className="sch-btn sch-btn--primary">
              <AlertTriangle size={15} aria-hidden="true" /> Submit to Verification Queue
            </button>
          </form>

          {/* Human Verification Queue */}
          <div aria-label="Human verification queue">
            <h3>Human Verification Queue ({pendingQueue.length} Pending)</h3>
            <div className="sch-controls-grid" style={{ marginBottom: '0.65rem' }}>
              <div className="sch-field">
                <label htmlFor="rev-role">Reviewer Role</label>
                <select
                  id="rev-role"
                  value={reviewerRole}
                  onChange={(e) => setReviewerRole(e.target.value)}
                >
                  {ALLOWED_REVIEWER_ROLES.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                  <option value="citizen">citizen (read-only — blocked from approving)</option>
                </select>
              </div>
              <div className="sch-field">
                <label htmlFor="rev-url">Verified Official URL (for approval)</label>
                <input
                  id="rev-url"
                  type="url"
                  value={reviewSourceUrl}
                  onChange={(e) => setReviewSourceUrl(e.target.value)}
                  placeholder="https://oasis.gov.in/"
                />
              </div>
              <div className="sch-field" style={{ gridColumn: '1 / -1' }}>
                <label htmlFor="rev-note">Reviewer Rationale (Required for Audit Log)</label>
                <input
                  id="rev-note"
                  type="text"
                  value={reviewDecisionNote}
                  onChange={(e) => setReviewDecisionNote(e.target.value)}
                  placeholder="e.g., Confirmed revised 2026-27 notice on official portal"
                />
              </div>
            </div>

            {reviewFeedback.error && (
              <p role="alert" className="sch-banner sch-banner--error">
                {reviewFeedback.error}
              </p>
            )}
            {reviewFeedback.success && (
              <p role="status" className="sch-banner sch-banner--success">
                {reviewFeedback.success}
              </p>
            )}

            {pendingQueue.length === 0 ? (
              <p>No pending user reports in the human verification queue.</p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {pendingQueue.map((item) => (
                  <li
                    key={item.reportId}
                    style={{
                      border: '1px solid var(--border-main, #cbd5e1)',
                      borderRadius: '8px',
                      padding: '0.75rem',
                      marginBottom: '0.65rem',
                    }}
                  >
                    <div className="sch-context-badges" style={{ marginBottom: '0.35rem' }}>
                      <span className="sch-badge sch-badge--unverified">Unverified User Report</span>
                      <span className="sch-badge sch-badge--info">{item.jurisdictionCode}</span>
                      <span className="sch-badge sch-badge--info">{item.schemeYear}</span>
                      <span className="sch-badge sch-badge--warning">{item.issueCategory}</span>
                    </div>
                    <p style={{ margin: '0.25rem 0', fontSize: '0.86rem' }}>{item.summary}</p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.5rem' }}>
                      <button
                        type="button"
                        className="sch-btn sch-btn--primary"
                        onClick={() => handleReviewQueueItem(item.reportId, 'approve_correction')}
                      >
                        <CheckCircle2 size={14} aria-hidden="true" /> Approve Official Correction
                      </button>
                      <button
                        type="button"
                        className="sch-btn sch-btn--secondary"
                        onClick={() => handleReviewQueueItem(item.reportId, 'mark_needs_reverification')}
                      >
                        Flag Needs Re-verification
                      </button>
                      <button
                        type="button"
                        className="sch-btn sch-btn--danger"
                        onClick={() => handleReviewQueueItem(item.reportId, 'reject_report')}
                      >
                        Reject Report
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <h3 style={{ marginTop: '1.25rem' }}>Auditable Correction History</h3>
        <div className="sch-table-wrap">
          <table className="sch-table">
            <caption className="sch-sr-only">
              Append-only auditable correction history for scholarship rules and source verification
            </caption>
            <thead>
              <tr>
                <th scope="col">Timestamp</th>
                <th scope="col">Record &amp; Jurisdiction / Year</th>
                <th scope="col">Action</th>
                <th scope="col">Actor Role</th>
                <th scope="col">Official Source &amp; Rationale</th>
              </tr>
            </thead>
            <tbody>
              {correctionHistory.map((hist) => (
                <tr key={hist.correctionId}>
                  <th scope="row">{hist.timestamp}</th>
                  <td>
                    {hist.schemeRecordId}
                    <br />
                    <small>
                      {hist.jurisdictionCode} / {hist.schemeYear}
                    </small>
                  </td>
                  <td>{hist.action}</td>
                  <td>{hist.actorRole}</td>
                  <td>
                    {hist.rationale}
                    {hist.officialSourceUrl && (
                      <div>
                        <small>{hist.officialSourceUrl}</small>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
