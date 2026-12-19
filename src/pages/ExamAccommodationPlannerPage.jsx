import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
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
import {
  ACCOMMODATION_SERVICE_TYPES,
  EXAM_ACCOMMODATION_RULES,
  EXAM_AUTHORITIES,
  JOURNEY_STAGES,
  NON_GUARANTEE_DISCLAIMER,
  OFFICIAL_CORRECTION_HISTORY,
  PRIVACY_BY_DEFAULT_NOTICE,
  RULE_STATUS_META,
  TERMINOLOGY_GLOSSARY,
} from '../data/examAccommodationData';
import {
  getPlannerLanguageStatus,
  translatePlannerMessage,
} from '../data/examAccommodationMessages';
import {
  ALLOWED_REPORT_TYPES,
  buildJourneyPlan,
  buildLowBandwidthDirectoryText,
  buildShareablePlannerUrl,
  filterExamRules,
  formatPrintableRequestSummary,
  getAuthorityCoverageSummary,
  hasForbiddenSensitiveData,
  listExamYears,
  listJurisdictionStates,
  parsePlannerSearchParams,
  TRACKER_REQUEST_STAGES,
  validateCorrectionReport,
} from '../services/examAccommodationService';
import {
  clearAllTrackerData,
  deleteTrackerCase,
  exportTrackerJson,
  readTrackerState,
  saveTrackerCase,
  setTrackerConsent,
} from '../services/examAccommodationStorage';
import { safeHttpUrl } from '../utils/safeContent';
import './ExamAccommodationPlannerPage.css';

const INITIAL_REPORT = {
  authorityId: 'cbse',
  jurisdictionState: 'All India',
  examBoard: 'CBSE Board Exams (Class X / XII)',
  examYear: '2026-27',
  reportType: 'incorrect_rule',
  proposedChange: '',
  officialSourceUrl: '',
  sourceDate: '',
  sourceUnavailableConfirmed: false,
  website_trap: '',
};

const SERVICE_LABEL_BY_ID = Object.fromEntries(
  ACCOMMODATION_SERVICE_TYPES.map((s) => [s.id, s.label])
);

function detectInitialLowBandwidth() {
  if (typeof navigator === 'undefined') return false;
  const conn = navigator.connection;
  if (!conn) return false;
  return Boolean(conn.saveData || conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g');
}

export default function ExamAccommodationPlannerPage({ fetchImpl } = {}) {
  const { language, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const { isOnline: contextIsOnline } = useNetwork();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialFilters = useMemo(() => parsePlannerSearchParams(searchParams), [searchParams]);

  const [jurisdictionState, setJurisdictionState] = useState(initialFilters.jurisdictionState);
  const [authorityId, setAuthorityId] = useState(initialFilters.authorityId);
  const [examYear, setExamYear] = useState(initialFilters.examYear);
  const [serviceType, setServiceType] = useState(initialFilters.serviceType);
  const [statusFilter, setStatusFilter] = useState(initialFilters.status);
  const [query, setQuery] = useState(initialFilters.query);

  const [lowBandwidthMode, setLowBandwidthMode] = useState(detectInitialLowBandwidth);
  const [selectedRuleId, setSelectedRuleId] = useState(EXAM_ACCOMMODATION_RULES[0]?.id || '');
  const [activeStageId, setActiveStageId] = useState(JOURNEY_STAGES[0]?.id || 'discover_rules');
  const [piiQueryNotice, setPiiQueryNotice] = useState('');
  const [shareFeedback, setShareFeedback] = useState('');

  const [isOffline, setIsOffline] = useState(() => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
    return !contextIsOnline;
  });
  const [loading, setLoading] = useState(true);
  const [serviceError, setServiceError] = useState('');
  const [remoteRules, setRemoteRules] = useState(EXAM_ACCOMMODATION_RULES);
  const [remoteAuthorities, setRemoteAuthorities] = useState(EXAM_AUTHORITIES);
  const [remoteHistory, setRemoteHistory] = useState(OFFICIAL_CORRECTION_HISTORY);
  const [communityReports, setCommunityReports] = useState([]);

  const [trackerState, setTrackerState] = useState(() => {
    try {
      return readTrackerState();
    } catch {
      return { consentGranted: false, cases: {} };
    }
  });
  const [activeCaseId, setActiveCaseId] = useState('case-primary');
  const [caseDraft, setCaseDraft] = useState(() => {
    try {
      const loaded = readTrackerState();
      if (loaded.cases && loaded.cases['case-primary']) {
        return loaded.cases['case-primary'];
      }
    } catch {
      // ignore initial storage parse errors
    }
    return {
      ruleId: EXAM_ACCOMMODATION_RULES[0]?.id || '',
      examBoardLabel: 'CBSE Board Exams (Class X / XII)',
      jurisdictionState: 'All India',
      examYear: '2026-27',
      serviceType: 'extra_time',
      requestStage: 'drafting',
      requestDate: '',
      decisionDate: '',
      appealDeadlineDate: '',
      evidenceRefLabels: '',
      notes: '',
      checklistCompleted: {},
    };
  });
  const [trackerError, setTrackerError] = useState('');
  const [trackerMsg, setTrackerMsg] = useState('');
  const [exportedTrackerJson, setExportedTrackerJson] = useState('');

  const [report, setReport] = useState(INITIAL_REPORT);
  const [reportErrors, setReportErrors] = useState([]);
  const [reportStatus, setReportStatus] = useState({ submitting: false, success: '', error: '' });

  const tabRefs = useRef([]);

  const tr = useCallback((key) => translatePlannerMessage(language, key).text, [language]);
  const langStatus = useMemo(() => getPlannerLanguageStatus(language), [language]);

  const activeFilters = useMemo(
    () => ({
      jurisdictionState,
      authorityId,
      examYear,
      serviceType,
      status: statusFilter,
      query,
    }),
    [jurisdictionState, authorityId, examYear, serviceType, statusFilter, query]
  );

  const syncUrlParams = useCallback(
    (nextFilters) => {
      const { path } = buildShareablePlannerUrl(nextFilters, '');
      const queryPart = path.startsWith('?') ? path.slice(1) : '';
      setSearchParams(new URLSearchParams(queryPart), { replace: true });
    },
    [setSearchParams]
  );

  const loadPlannerData = useCallback(async () => {
    setLoading(true);
    setServiceError('');

    const offlineNow = typeof navigator !== 'undefined' && navigator.onLine === false;
    if (offlineNow) {
      setIsOffline(true);
      setRemoteRules(EXAM_ACCOMMODATION_RULES);
      setRemoteAuthorities(EXAM_AUTHORITIES);
      setRemoteHistory(OFFICIAL_CORRECTION_HISTORY);
      setLoading(false);
      return;
    }

    const doFetch = fetchImpl || (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null);
    if (!doFetch) {
      setLoading(false);
      return;
    }

    try {
      const res = await doFetch('/api/exam-accommodation-planner');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (Array.isArray(data?.rules) && data.rules.length > 0) {
        setRemoteRules(data.rules);
      }
      if (Array.isArray(data?.authorities) && data.authorities.length > 0) {
        setRemoteAuthorities(data.authorities);
      }
      if (Array.isArray(data?.correctionHistory)) {
        setRemoteHistory(data.correctionHistory);
      }
      if (Array.isArray(data?.communityReports)) {
        setCommunityReports(data.communityReports);
      }
      setIsOffline(false);
    } catch {
      setRemoteRules(EXAM_ACCOMMODATION_RULES);
      setRemoteAuthorities(EXAM_AUTHORITIES);
      setRemoteHistory(OFFICIAL_CORRECTION_HISTORY);
      setServiceError(tr('states.unavailable'));
    } finally {
      setLoading(false);
    }
  }, [fetchImpl, tr]);

  useEffect(() => {
    let active = true;

    async function loadInitial() {
      const offlineNow = typeof navigator !== 'undefined' && navigator.onLine === false;
      if (offlineNow) {
        if (active) {
          setIsOffline(true);
          setRemoteRules(EXAM_ACCOMMODATION_RULES);
          setRemoteAuthorities(EXAM_AUTHORITIES);
          setRemoteHistory(OFFICIAL_CORRECTION_HISTORY);
          setLoading(false);
        }
        return;
      }

      const doFetch = fetchImpl || (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null);
      if (!doFetch) {
        if (active) setLoading(false);
        return;
      }

      try {
        const res = await doFetch('/api/exam-accommodation-planner');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!active) return;
        if (Array.isArray(data?.rules) && data.rules.length > 0) {
          setRemoteRules(data.rules);
        }
        if (Array.isArray(data?.authorities) && data.authorities.length > 0) {
          setRemoteAuthorities(data.authorities);
        }
        if (Array.isArray(data?.correctionHistory)) {
          setRemoteHistory(data.correctionHistory);
        }
        if (Array.isArray(data?.communityReports)) {
          setCommunityReports(data.communityReports);
        }
        setIsOffline(false);
      } catch {
        if (!active) return;
        setRemoteRules(EXAM_ACCOMMODATION_RULES);
        setRemoteAuthorities(EXAM_AUTHORITIES);
        setRemoteHistory(OFFICIAL_CORRECTION_HISTORY);
        setServiceError(tr('states.unavailable'));
      } finally {
        if (active) setLoading(false);
      }
    }

    loadInitial();
    return () => {
      active = false;
    };
  }, [fetchImpl, tr]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onOnline = () => {
      setIsOffline(false);
      loadPlannerData();
    };
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [loadPlannerData]);

  const jurisdictionStates = useMemo(
    () => listJurisdictionStates(remoteAuthorities),
    [remoteAuthorities]
  );
  const examYears = useMemo(() => listExamYears(remoteRules), [remoteRules]);

  const filteredRules = useMemo(
    () => filterExamRules(activeFilters, remoteRules, remoteAuthorities),
    [activeFilters, remoteRules, remoteAuthorities]
  );

  const coverageSummary = useMemo(
    () => getAuthorityCoverageSummary(remoteAuthorities, remoteRules),
    [remoteAuthorities, remoteRules]
  );

  const selectedRule = useMemo(
    () =>
      filteredRules.find((r) => r.id === selectedRuleId) ||
      filteredRules[0] ||
      remoteRules[0] ||
      null,
    [filteredRules, selectedRuleId, remoteRules]
  );

  const journeyPlan = useMemo(
    () => buildJourneyPlan({ rule: selectedRule, stageId: activeStageId, isPlainLanguage }),
    [selectedRule, activeStageId, isPlainLanguage]
  );

  const printableSummaryText = useMemo(
    () =>
      formatPrintableRequestSummary({
        caseRecord: caseDraft,
        rule: selectedRule,
        nowIso: new Date().toISOString().slice(0, 10),
      }),
    [caseDraft, selectedRule]
  );

  const lowBandwidthText = useMemo(
    () => buildLowBandwidthDirectoryText(filteredRules, activeFilters),
    [filteredRules, activeFilters]
  );

  const handleQueryChange = (val) => {
    if (hasForbiddenSensitiveData(val)) {
      setPiiQueryNotice(
        'Search blocked: never enter OTPs, passwords, Aadhaar, PAN, phone numbers, emails, roll numbers, or clinical diagnoses.'
      );
      return;
    }
    setPiiQueryNotice('');
    setQuery(val);
    syncUrlParams({ ...activeFilters, query: val });
  };

  const updateFilter = (key, value) => {
    const next = { ...activeFilters, [key]: value };
    if (key === 'jurisdictionState') setJurisdictionState(value);
    if (key === 'authorityId') setAuthorityId(value);
    if (key === 'examYear') setExamYear(value);
    if (key === 'serviceType') setServiceType(value);
    if (key === 'status') setStatusFilter(value);
    syncUrlParams(next);
  };

  const handleResetFilters = () => {
    const reset = {
      jurisdictionState: 'all',
      authorityId: 'all',
      examYear: 'all',
      serviceType: 'all',
      status: 'all',
      query: '',
    };
    setJurisdictionState('all');
    setAuthorityId('all');
    setExamYear('all');
    setServiceType('all');
    setStatusFilter('all');
    setQuery('');
    setPiiQueryNotice('');
    setShareFeedback('');
    syncUrlParams(reset);
  };

  const handleCopyShareLink = async () => {
    const { path, strippedSensitiveQuery } = buildShareablePlannerUrl(activeFilters);
    const fullUrl = typeof window !== 'undefined' ? `${window.location.origin}${path}` : path;
    let message = `Shareable filter-only link ready: ${path}`;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullUrl);
        message = `Copied safe filter-only link (${path}). Private tracker data is never included.`;
      }
    } catch {
      message = `Filter-only link ready: ${path}`;
    }
    if (strippedSensitiveQuery) {
      message += ' Sensitive query content was stripped.';
    }
    setShareFeedback(message);
  };

  const handleSelectRule = (rule) => {
    setSelectedRuleId(rule.id);
    setCaseDraft((prev) => ({
      ...prev,
      ruleId: rule.id,
      examBoardLabel: rule.jurisdiction?.examBoard || prev.examBoardLabel,
      jurisdictionState: rule.jurisdiction?.state || prev.jurisdictionState,
      examYear: rule.examYear || prev.examYear,
      serviceType: rule.serviceType || prev.serviceType,
    }));
  };

  const handleTabKeyDown = (event, index) => {
    const count = JOURNEY_STAGES.length;
    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % count;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + count) % count;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = count - 1;

    if (nextIndex !== null) {
      event.preventDefault();
      const nextStage = JOURNEY_STAGES[nextIndex];
      setActiveStageId(nextStage.id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  const handleToggleConsent = (enabled) => {
    setTrackerError('');
    setTrackerMsg('');
    try {
      const next = setTrackerConsent(enabled);
      setTrackerState(next);
      setTrackerMsg(
        enabled
          ? 'Device-only tracker storage enabled.'
          : 'Consent withdrawn and all device-only tracker data purged.'
      );
    } catch (err) {
      setTrackerError(err.message);
    }
  };

  const handleSaveTracker = (event) => {
    event.preventDefault();
    setTrackerError('');
    setTrackerMsg('');
    try {
      const saved = saveTrackerCase(activeCaseId, caseDraft);
      setTrackerState((prev) => ({
        consentGranted: true,
        cases: { ...prev.cases, [activeCaseId]: saved },
      }));
      setTrackerMsg('Progress saved locally on this device only.');
    } catch (err) {
      setTrackerError(err.message);
    }
  };

  const handleDeleteCase = () => {
    setTrackerError('');
    setTrackerMsg('');
    try {
      const next = deleteTrackerCase(activeCaseId);
      setTrackerState(next);
      setTrackerMsg('Selected case deleted from this device.');
    } catch (err) {
      setTrackerError(err.message);
    }
  };

  const handleClearAllTracker = () => {
    setTrackerError('');
    setTrackerMsg('');
    try {
      clearAllTrackerData();
      setTrackerState({ consentGranted: false, cases: {} });
      setExportedTrackerJson('');
      setTrackerMsg('All device-only tracker records purged.');
    } catch (err) {
      setTrackerError(err.message);
    }
  };

  const handleExportTracker = () => {
    setTrackerError('');
    try {
      setExportedTrackerJson(exportTrackerJson());
    } catch (err) {
      setTrackerError(err.message);
    }
  };

  const handleSubmitReport = async (event) => {
    event.preventDefault();
    setReportErrors([]);
    setReportStatus({ submitting: false, success: '', error: '' });

    const errors = validateCorrectionReport(report);
    if (errors.length > 0) {
      setReportErrors(errors);
      return;
    }

    const doFetch = fetchImpl || (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null);
    if (!doFetch) {
      setReportStatus({ submitting: false, success: '', error: 'Network client unavailable.' });
      return;
    }

    setReportStatus({ submitting: true, success: '', error: '' });
    try {
      const response = await doFetch('/api/exam-accommodation-planner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(report),
      });
      const result = await response.json();
      if (!response.ok) {
        setReportStatus({
          submitting: false,
          success: '',
          error: Array.isArray(result?.details)
            ? result.details.join(' ')
            : result?.error || 'Could not submit report.',
        });
        return;
      }
      setReportStatus({
        submitting: false,
        success: `Submitted for human moderation (Ref: ${result.id || 'queued'}). Official rules remain unchanged until a reviewer verifies the circular.`,
        error: '',
      });
      if (result.record) {
        setCommunityReports((prev) => [result.record, ...prev]);
      }
      setReport(INITIAL_REPORT);
    } catch {
      setReportStatus({
        submitting: false,
        success: '',
        error: 'Live submission unavailable offline; verify official sources directly before acting.',
      });
    }
  };

  return (
    <div className="eap-page">
      <div className="eap-container">
        <StandardPageHeader
          eyebrow={tr('header.eyebrow')}
          title={tr('header.title')}
          subtitle={tr('header.subtitle')}
          badgeText="Official Source Provenance + Human Verification"
          badgeType="accent"
        />

        {langStatus.usesFallback && (
          <div className="eap-banner eap-banner--info" role="status">
            <BookOpen size={18} aria-hidden="true" />
            <span>{langStatus.fallbackBanner}</span>
          </div>
        )}

        <div className="eap-banner eap-banner--warn" role="region" aria-label="Non-guarantee and privacy notice">
          <ShieldAlert size={18} aria-hidden="true" />
          <div>
            <strong>{NON_GUARANTEE_DISCLAIMER}</strong>
            <p style={{ margin: '0.35rem 0 0' }}>{tr('privacy.banner')}</p>
          </div>
        </div>

        {isOffline && (
          <div className="eap-banner eap-banner--warn" role="status">
            <WifiOff size={18} aria-hidden="true" />
            <span>{tr('states.offline')}</span>
          </div>
        )}

        {serviceError && (
          <div className="eap-banner eap-banner--error" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <span>{serviceError}</span>
            <button type="button" className="eap-btn" onClick={loadPlannerData}>
              <RefreshCw size={14} aria-hidden="true" /> Retry
            </button>
          </div>
        )}

        <div className="eap-toolbar eap-no-print" role="toolbar" aria-label="Accessibility and bandwidth controls">
          <button
            type="button"
            className="eap-btn"
            aria-pressed={isPlainLanguage}
            onClick={togglePlainLanguage}
          >
            <span>{tr('controls.plainLanguage')}</span>
          </button>
          <button
            type="button"
            className="eap-btn"
            aria-pressed={lowBandwidthMode}
            onClick={() => setLowBandwidthMode((prev) => !prev)}
          >
            <span>{tr('controls.lowBandwidth')}</span>
          </button>
          <button type="button" className="eap-btn" onClick={handleCopyShareLink}>
            <Share2 size={15} aria-hidden="true" />
            <span>{tr('controls.copyShareLink')}</span>
          </button>
          <button
            type="button"
            className="eap-btn eap-btn--primary"
            onClick={() => typeof window !== 'undefined' && window.print?.()}
          >
            <Printer size={15} aria-hidden="true" />
            <span>{tr('controls.printSummary')}</span>
          </button>
        </div>

        {shareFeedback && (
          <p role="status" className="eap-banner eap-banner--info">
            {shareFeedback}
          </p>
        )}

        {/* Filters */}
        <section className="eap-panel eap-no-print" aria-labelledby="eap-filters-heading">
          <h2 id="eap-filters-heading">{tr('filters.heading')}</h2>
          <div className="eap-grid-filters">
            <div className="eap-field">
              <label htmlFor="eap-filter-jurisdiction">{tr('filters.jurisdiction')}</label>
              <select
                id="eap-filter-jurisdiction"
                value={jurisdictionState}
                onChange={(e) => updateFilter('jurisdictionState', e.target.value)}
              >
                <option value="all">All Jurisdictions</option>
                {jurisdictionStates.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="eap-field">
              <label htmlFor="eap-filter-board">{tr('filters.board')}</label>
              <select
                id="eap-filter-board"
                value={authorityId}
                onChange={(e) => updateFilter('authorityId', e.target.value)}
              >
                <option value="all">All Examination Authorities</option>
                {remoteAuthorities.map((auth) => (
                  <option key={auth.id} value={auth.id}>
                    {auth.shortName} ({auth.jurisdiction?.state})
                  </option>
                ))}
              </select>
            </div>

            <div className="eap-field">
              <label htmlFor="eap-filter-year">{tr('filters.examYear')}</label>
              <select
                id="eap-filter-year"
                value={examYear}
                onChange={(e) => updateFilter('examYear', e.target.value)}
              >
                <option value="all">All Exam Years</option>
                {examYears.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>

            <div className="eap-field">
              <label htmlFor="eap-filter-service">{tr('filters.serviceType')}</label>
              <select
                id="eap-filter-service"
                value={serviceType}
                onChange={(e) => updateFilter('serviceType', e.target.value)}
              >
                <option value="all">All Accommodation Types</option>
                {ACCOMMODATION_SERVICE_TYPES.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="eap-field">
              <label htmlFor="eap-filter-status">{tr('filters.status')}</label>
              <select
                id="eap-filter-status"
                value={statusFilter}
                onChange={(e) => updateFilter('status', e.target.value)}
              >
                <option value="all">All Provenance Statuses</option>
                {Object.values(RULE_STATUS_META).map((meta) => (
                  <option key={meta.id} value={meta.id}>
                    {meta.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="eap-field">
              <label htmlFor="eap-filter-search">{tr('filters.search')}</label>
              <input
                id="eap-filter-search"
                type="search"
                value={query}
                maxLength={100}
                onChange={(e) => handleQueryChange(e.target.value)}
                placeholder="e.g. CBSE, scribe, NTA, 2026-27"
              />
            </div>
          </div>

          {piiQueryNotice && (
            <p role="alert" className="eap-banner eap-banner--error" style={{ marginTop: '0.75rem' }}>
              {piiQueryNotice}
            </p>
          )}

          <div className="eap-actions-row">
            <button type="button" className="eap-btn" onClick={handleResetFilters}>
              {tr('filters.reset')}
            </button>
          </div>
        </section>

        {/* Conflict & Coverage Advisory */}
        {coverageSummary.conflicts.length > 0 && (
          <section className="eap-banner eap-banner--warn" aria-label="Conflicting rule advisory">
            <AlertTriangle size={18} aria-hidden="true" />
            <div>
              <strong>Conflicting Rules Detected:</strong>{' '}
              {coverageSummary.conflicts.map((c) => c.advisory).join(' ')}
            </div>
          </section>
        )}

        {/* Official Rules Section */}
        <section
          className="eap-panel"
          aria-labelledby="eap-rules-heading"
          aria-busy={loading ? 'true' : 'false'}
        >
          <h2 id="eap-rules-heading">{tr('sections.officialRules')}</h2>
          {loading ? (
            <p role="status">{tr('states.loading')}</p>
          ) : lowBandwidthMode ? (
            <pre className="eap-lowbw-pre" aria-label="Low-bandwidth official rules text directory">
              {lowBandwidthText}
            </pre>
          ) : filteredRules.length === 0 ? (
            <div className="eap-banner eap-banner--info" role="status">
              <div>
                <strong>{tr('states.emptyTitle')}</strong>
                <p style={{ margin: '0.35rem 0 0' }}>{tr('states.emptyBody')}</p>
              </div>
            </div>
          ) : (
            <div className="eap-rule-list">
              {filteredRules.map((rule) => {
                const statusMeta = RULE_STATUS_META[rule.effectiveStatus] || RULE_STATUS_META.unavailable;
                const sourceUrl = safeHttpUrl(rule.officialSource?.url);
                const isSelected = selectedRule?.id === rule.id;

                return (
                  <article
                    key={rule.id}
                    className={`eap-rule-card${isSelected ? ' eap-rule-card--selected' : ''}`}
                    aria-labelledby={`rule-title-${rule.id}`}
                  >
                    <div className="eap-rule-header">
                      <div>
                        <h3 id={`rule-title-${rule.id}`}>{rule.title}</h3>
                        <p style={{ margin: '0.25rem 0 0', fontSize: '0.88rem' }}>
                          <strong>Jurisdiction:</strong> {rule.jurisdiction?.state} ({rule.jurisdiction?.level}) ·{' '}
                          <strong>Board:</strong> {rule.jurisdiction?.examBoard} ·{' '}
                          <strong>Exam Year:</strong> {rule.examYear} ·{' '}
                          <strong>Service:</strong> {SERVICE_LABEL_BY_ID[rule.serviceType] || rule.serviceType}
                        </p>
                      </div>
                      <div className="eap-badge-row">
                        <span className={`eap-badge eap-badge--${rule.effectiveStatus}`}>
                          {rule.effectiveStatus === 'verified' ? (
                            <ShieldCheck size={13} aria-hidden="true" />
                          ) : (
                            <AlertTriangle size={13} aria-hidden="true" />
                          )}
                          <span>{statusMeta.label}</span>
                        </span>
                      </div>
                    </div>

                    <p>{rule.plainLanguageSummary}</p>

                    {rule.changedNotice && (
                      <div className="eap-banner eap-banner--warn" role="note">
                        <AlertTriangle size={16} aria-hidden="true" />
                        <div>
                          <strong>Changed Notice ({rule.changedNotice.changedOn}):</strong>{' '}
                          {rule.changedNotice.summary} (Supersedes {rule.changedNotice.previousCircularRef})
                        </div>
                      </div>
                    )}

                    {rule.effectiveStatus === 'conflicting' && rule.conflictSummary && (
                      <div className="eap-banner eap-banner--warn" role="note">
                        <AlertTriangle size={16} aria-hidden="true" />
                        <div>
                          <strong>Conflicting Rule:</strong> {rule.conflictSummary}
                        </div>
                      </div>
                    )}

                    {rule.provenance.isStaleLink && (
                      <div className="eap-banner eap-banner--error" role="note">
                        <AlertTriangle size={16} aria-hidden="true" />
                        <div>
                          <strong>Stale / Unverified Link Flagged:</strong> Verify directly on the Examination Authority homepage before relying on this circular link.
                        </div>
                      </div>
                    )}

                    {rule.provenance.missingFields.length > 0 && (
                      <div className="eap-banner eap-banner--info" role="note">
                        <div>
                          <strong>Missing Data / Coverage Gaps:</strong> {rule.provenance.missingFields.join('; ')}
                        </div>
                      </div>
                    )}

                    <dl className="eap-meta-list">
                      <div>
                        <dt>Effective Window</dt>
                        <dd>
                          {rule.effectiveFrom || 'Unverified'} to {rule.effectiveTo || 'Ongoing / Not specified'}
                        </dd>
                      </div>
                      <div>
                        <dt>Fee Rule</dt>
                        <dd>{rule.feeRule?.summary || 'Unavailable'}</dd>
                      </div>
                      <div>
                        <dt>Official Source &amp; Circular</dt>
                        <dd>
                          {rule.officialSource?.circularRef || 'No circular ref'} ·{' '}
                          {sourceUrl && !rule.provenance.isStaleLink ? (
                            <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
                              Official Circular <ExternalLink size={13} aria-hidden="true" />
                            </a>
                          ) : (
                            'Official circular link unavailable / stale'
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt>Verification Timestamp</dt>
                        <dd>{rule.officialSource?.verifiedAt || 'Unverified'}</dd>
                      </div>
                    </dl>

                    <div className="eap-actions-row eap-no-print">
                      <button
                        type="button"
                        className="eap-btn eap-btn--primary"
                        aria-pressed={isSelected}
                        onClick={() => handleSelectRule(rule)}
                      >
                        {isSelected ? 'Selected in Journey Planner' : 'Plan Journey & Checklist for This Board'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Keyboard-Navigable 5-Stage Journey Planner & Contextual Terminology */}
        <section className="eap-panel eap-no-print" aria-labelledby="eap-journey-heading">
          <h2 id="eap-journey-heading">{tr('sections.journeyPlanner')}</h2>
          <p>
            <strong>Active Context:</strong> {journeyPlan.boardLabel} · {journeyPlan.jurisdictionLabel} · Exam Year:{' '}
            <strong>{journeyPlan.examYear}</strong>
          </p>

          <div
            className="eap-tablist"
            role="tablist"
            aria-label="Accommodation request and appeal journey stages"
          >
            {JOURNEY_STAGES.map((stage, idx) => {
              const selected = stage.id === activeStageId;
              return (
                <button
                  key={stage.id}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  id={`eap-tab-${stage.id}`}
                  type="button"
                  role="tab"
                  className="eap-tab"
                  aria-selected={selected}
                  aria-controls={`eap-panel-${stage.id}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActiveStageId(stage.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                >
                  {stage.label}
                </button>
              );
            })}
          </div>

          <div
            id={`eap-panel-${journeyPlan.stage.id}`}
            role="tabpanel"
            aria-labelledby={`eap-tab-${journeyPlan.stage.id}`}
            className="eap-tabpanel"
          >
            <h3>{journeyPlan.stage.label}</h3>
            <p>{journeyPlan.stage.plainSummary}</p>
            <ol>
              {journeyPlan.stageSteps.map((step, i) => (
                <li key={i} style={{ marginBottom: '0.4rem' }}>
                  {step}
                </li>
              ))}
            </ol>

            <h4>Document Checklist ({journeyPlan.boardLabel} — {journeyPlan.examYear})</h4>
            {journeyPlan.checklist.length === 0 ? (
              <p>No verified document checklist available for this board; consult the Examination Controller.</p>
            ) : (
              <div>
                {journeyPlan.checklist.map((item, idx) => {
                  const key = `doc_${idx}`;
                  return (
                    <label key={key} className="eap-checkbox-label" htmlFor={`eap-chk-${key}`}>
                      <input
                        id={`eap-chk-${key}`}
                        type="checkbox"
                        checked={caseDraft.checklistCompleted?.[key] === true}
                        onChange={(e) =>
                          setCaseDraft((prev) => ({
                            ...prev,
                            checklistCompleted: {
                              ...prev.checklistCompleted,
                              [key]: e.target.checked,
                            },
                          }))
                        }
                      />
                      <span>{item}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <details style={{ marginTop: '1rem' }}>
            <summary style={{ cursor: 'pointer', fontWeight: 700 }}>
              Contextual Terminology (Plain-Language Glossary)
            </summary>
            <dl className="eap-meta-list" style={{ marginTop: '0.75rem' }}>
              {TERMINOLOGY_GLOSSARY.map((item) => (
                <div key={item.term}>
                  <dt>{item.term}</dt>
                  <dd>{item.plainMeaning}</dd>
                </div>
              ))}
            </dl>
          </details>
        </section>

        {/* Device-Only Private Progress & Appeal Tracker */}
        <section className="eap-panel eap-no-print" aria-labelledby="eap-tracker-heading">
          <h2 id="eap-tracker-heading">{tr('sections.privateTracker')}</h2>
          <p>{PRIVACY_BY_DEFAULT_NOTICE}</p>

          <label className="eap-checkbox-label" htmlFor="eap-tracker-consent">
            <input
              id="eap-tracker-consent"
              type="checkbox"
              checked={trackerState.consentGranted}
              onChange={(e) => handleToggleConsent(e.target.checked)}
            />
            <span>
              I consent to storing my non-sensitive accommodation request &amp; appeal progress in this browser only (localStorage). Unchecking purges saved progress.
            </span>
          </label>

          <form onSubmit={handleSaveTracker} style={{ marginTop: '0.85rem' }}>
            <div className="eap-grid-filters">
              <div className="eap-field">
                <label htmlFor="eap-case-id">Local Case Label</label>
                <input
                  id="eap-case-id"
                  type="text"
                  maxLength={80}
                  value={activeCaseId}
                  onChange={(e) => setActiveCaseId(e.target.value)}
                />
              </div>

              <div className="eap-field">
                <label htmlFor="eap-case-stage">Request / Decision / Appeal Stage</label>
                <select
                  id="eap-case-stage"
                  value={caseDraft.requestStage}
                  onChange={(e) => setCaseDraft((prev) => ({ ...prev, requestStage: e.target.value }))}
                >
                  {TRACKER_REQUEST_STAGES.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="eap-field">
                <label htmlFor="eap-case-req-date">Request Submitted Date</label>
                <input
                  id="eap-case-req-date"
                  type="date"
                  value={caseDraft.requestDate}
                  onChange={(e) => setCaseDraft((prev) => ({ ...prev, requestDate: e.target.value }))}
                />
              </div>

              <div className="eap-field">
                <label htmlFor="eap-case-dec-date">Decision / Admit Card Check Date</label>
                <input
                  id="eap-case-dec-date"
                  type="date"
                  value={caseDraft.decisionDate}
                  onChange={(e) => setCaseDraft((prev) => ({ ...prev, decisionDate: e.target.value }))}
                />
              </div>

              <div className="eap-field">
                <label htmlFor="eap-case-appeal-date">Appeal Target / Deadline Date</label>
                <input
                  id="eap-case-appeal-date"
                  type="date"
                  value={caseDraft.appealDeadlineDate}
                  onChange={(e) => setCaseDraft((prev) => ({ ...prev, appealDeadlineDate: e.target.value }))}
                />
              </div>

              <div className="eap-field">
                <label htmlFor="eap-case-refs">Non-Sensitive Evidence Ref Labels (no IDs/OTPs)</label>
                <input
                  id="eap-case-refs"
                  type="text"
                  maxLength={240}
                  value={caseDraft.evidenceRefLabels}
                  onChange={(e) => setCaseDraft((prev) => ({ ...prev, evidenceRefLabels: e.target.value }))}
                  placeholder="e.g. School CWSN slip, sealed UDID physical copy"
                />
              </div>
            </div>

            <div className="eap-field" style={{ marginTop: '0.75rem' }}>
              <label htmlFor="eap-case-notes">Private Journey Notes (device-only; no OTPs, passwords, or diagnoses)</label>
              <textarea
                id="eap-case-notes"
                maxLength={1000}
                value={caseDraft.notes}
                onChange={(e) => setCaseDraft((prev) => ({ ...prev, notes: e.target.value }))}
                placeholder="e.g. Confirm ground-floor room allotment with centre superintendent 5 days before exam."
              />
            </div>

            {trackerError && (
              <p role="alert" className="eap-banner eap-banner--error" style={{ marginTop: '0.75rem' }}>
                {trackerError}
              </p>
            )}
            {trackerMsg && (
              <p role="status" className="eap-banner eap-banner--success" style={{ marginTop: '0.75rem' }}>
                <CheckCircle2 size={16} aria-hidden="true" />
                <span>{trackerMsg}</span>
              </p>
            )}

            <div className="eap-actions-row">
              <button type="submit" className="eap-btn eap-btn--primary">
                Save Progress Locally
              </button>
              <button type="button" className="eap-btn" onClick={handleExportTracker}>
                <Download size={15} aria-hidden="true" /> Export Tracker JSON
              </button>
              <button type="button" className="eap-btn eap-btn--danger" onClick={handleDeleteCase}>
                <Trash2 size={15} aria-hidden="true" /> Delete Case
              </button>
              <button type="button" className="eap-btn eap-btn--danger" onClick={handleClearAllTracker}>
                <Trash2 size={15} aria-hidden="true" /> Clear All Device Data
              </button>
            </div>
          </form>

          {exportedTrackerJson && (
            <pre className="eap-summary-pre" aria-label="Exported private tracker JSON" style={{ marginTop: '0.85rem' }}>
              {exportedTrackerJson}
            </pre>
          )}
        </section>

        {/* Printable Evidence / Request Summary */}
        <section
          className="eap-panel eap-printable-section"
          aria-labelledby="eap-print-heading"
        >
          <h2 id="eap-print-heading">{tr('sections.printableSummary')}</h2>
          <pre className="eap-summary-pre" aria-label="Printable evidence and request summary">
            {printableSummaryText}
          </pre>
          <div className="eap-actions-row eap-no-print">
            <button
              type="button"
              className="eap-btn eap-btn--primary"
              onClick={() => typeof window !== 'undefined' && window.print?.()}
            >
              <Printer size={15} aria-hidden="true" />
              <span>{tr('controls.printSummary')}</span>
            </button>
          </div>
        </section>

        {/* Community Reports & Auditable Correction History (Separated from Official Rules) */}
        <section className="eap-panel eap-no-print" aria-labelledby="eap-community-heading">
          <h2 id="eap-community-heading">{tr('sections.communityReports')}</h2>
          <p>
            Official board rules above are strictly separated from unverified user reports below. Community submissions enter a human verification queue before any official dataset update.
          </p>

          <h3>Auditable Correction History</h3>
          <ul>
            {remoteHistory.map((item) => (
              <li key={item.id} style={{ marginBottom: '0.4rem' }}>
                <strong>{item.examBoard} ({item.examYear})</strong> [{item.changeType}] — {item.summary} ({item.changedAt})
              </li>
            ))}
          </ul>

          {communityReports.length > 0 && (
            <>
              <h3>Recent Community Reports (Unverified / Pending Human Review)</h3>
              <ul>
                {communityReports.map((item) => (
                  <li key={item.id} style={{ marginBottom: '0.4rem' }}>
                    <strong>[UNVERIFIED: {item.status}]</strong> {item.examBoard} ({item.examYear}) — {item.proposedChange}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        {/* Report Incorrect Entry / Changed Notice / Stale Link */}
        <section className="eap-panel eap-no-print" aria-labelledby="eap-report-heading">
          <h2 id="eap-report-heading">{tr('sections.reportForm')}</h2>
          <form onSubmit={handleSubmitReport}>
            <div className="eap-grid-filters">
              <div className="eap-field">
                <label htmlFor="eap-rep-jurisdiction">Jurisdiction</label>
                <input
                  id="eap-rep-jurisdiction"
                  type="text"
                  required
                  value={report.jurisdictionState}
                  onChange={(e) => setReport((prev) => ({ ...prev, jurisdictionState: e.target.value }))}
                />
              </div>

              <div className="eap-field">
                <label htmlFor="eap-rep-board">Exam Board / Authority</label>
                <input
                  id="eap-rep-board"
                  type="text"
                  required
                  value={report.examBoard}
                  onChange={(e) => setReport((prev) => ({ ...prev, examBoard: e.target.value }))}
                />
              </div>

              <div className="eap-field">
                <label htmlFor="eap-rep-year">Exam Year</label>
                <input
                  id="eap-rep-year"
                  type="text"
                  required
                  value={report.examYear}
                  onChange={(e) => setReport((prev) => ({ ...prev, examYear: e.target.value }))}
                />
              </div>

              <div className="eap-field">
                <label htmlFor="eap-rep-type">Report Type</label>
                <select
                  id="eap-rep-type"
                  value={report.reportType}
                  onChange={(e) => setReport((prev) => ({ ...prev, reportType: e.target.value }))}
                >
                  {ALLOWED_REPORT_TYPES.map((rt) => (
                    <option key={rt} value={rt}>
                      {rt.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </div>

              <div className="eap-field">
                <label htmlFor="eap-rep-url">Official Circular URL (.gov.in / .nic.in / .ac.in)</label>
                <input
                  id="eap-rep-url"
                  type="url"
                  value={report.officialSourceUrl}
                  onChange={(e) => setReport((prev) => ({ ...prev, officialSourceUrl: e.target.value }))}
                  placeholder="https://www.cbse.gov.in/..."
                />
              </div>

              <div className="eap-field">
                <label htmlFor="eap-rep-date">Source Publication Date</label>
                <input
                  id="eap-rep-date"
                  type="date"
                  value={report.sourceDate}
                  onChange={(e) => setReport((prev) => ({ ...prev, sourceDate: e.target.value }))}
                />
              </div>
            </div>

            <label className="eap-checkbox-label" htmlFor="eap-rep-unavail" style={{ marginTop: '0.65rem' }}>
              <input
                id="eap-rep-unavail"
                type="checkbox"
                checked={report.sourceUnavailableConfirmed}
                onChange={(e) =>
                  setReport((prev) => ({ ...prev, sourceUnavailableConfirmed: e.target.checked }))
                }
              />
              <span>Confirm no official circular link is available yet (for coverage gaps or broken links)</span>
            </label>

            <div className="eap-field" style={{ marginTop: '0.65rem' }}>
              <label htmlFor="eap-rep-details">Describe the Discrepancy or Changed Notice (no personal data, OTPs, or roll numbers)</label>
              <textarea
                id="eap-rep-details"
                required
                minLength={12}
                maxLength={1200}
                value={report.proposedChange}
                onChange={(e) => setReport((prev) => ({ ...prev, proposedChange: e.target.value }))}
                placeholder="Describe the updated circular, fee discrepancy, broken URL, or conflicting rule using public board details only."
              />
            </div>

            <label className="eap-honeypot" aria-hidden="true" htmlFor="eap-website-trap">
              Leave this field empty
              <input
                id="eap-website-trap"
                tabIndex={-1}
                autoComplete="off"
                value={report.website_trap}
                onChange={(e) => setReport((prev) => ({ ...prev, website_trap: e.target.value }))}
              />
            </label>

            {reportErrors.length > 0 && (
              <div role="alert" className="eap-banner eap-banner--error">
                <ul style={{ margin: 0, paddingLeft: '1.1rem' }}>
                  {reportErrors.map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            {reportStatus.error && (
              <p role="alert" className="eap-banner eap-banner--error">
                {reportStatus.error}
              </p>
            )}
            {reportStatus.success && (
              <p role="status" className="eap-banner eap-banner--success">
                <FileText size={16} aria-hidden="true" />
                <span>{reportStatus.success}</span>
              </p>
            )}

            <div className="eap-actions-row">
              <button type="submit" className="eap-btn eap-btn--primary" disabled={reportStatus.submitting}>
                {reportStatus.submitting ? 'Submitting…' : 'Submit to Human Verification Queue'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
