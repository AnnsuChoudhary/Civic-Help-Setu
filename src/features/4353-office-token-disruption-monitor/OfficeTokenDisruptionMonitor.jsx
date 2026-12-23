import { useCallback, useContext, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Download,
  ExternalLink,
  FileText,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { LanguageContext } from '../../context/LanguageContext';
import { useOptionalAuth } from '../../context/AuthContext';
import { useNetwork } from '../../context/NetworkContext';
import { safeHttpUrl } from '../../utils/safeContent';
import { getServiceFallbackStatus } from '../../utils/translationCoverage';
import { PLAIN_LANGUAGE_GLOSSARY } from './__fixtures__/officeTokenRecords.js';
import {
  AUTHORITY_LEVELS,
  DISRUPTION_CATEGORIES,
  MONITOR_SCHEMA_VERSION,
  REVIEW_STATES,
  buildChecklistExportText,
  buildEvidenceIndexJson,
  buildStructuredSummary,
  clearPrivateMonitorWorkspace,
  createInitialMonitorState,
  filterAndSortMonitorRecords,
  hasSensitiveMonitorPii,
  loadPrivateMonitorWorkspace,
  resolveCorrectionOrAppeal,
  savePrivateMonitorWorkspace,
  submitCorrectionOrAppeal,
  submitDisruptionReport,
  transitionSourceReviewState,
  validateAndStripEvidenceFile,
} from './officeTokenMonitorService.js';
import './OfficeTokenDisruptionMonitor.css';

const TABS = [
  { id: 'browse', labelKey: 'otm.tabs.browse', fallback: 'Office Timings & Notices' },
  { id: 'report', labelKey: 'otm.tabs.report', fallback: 'Report Disruption (Private)' },
  { id: 'checklist', labelKey: 'otm.tabs.checklist', fallback: 'Checklist & Summary' },
  { id: 'moderation', labelKey: 'otm.tabs.moderation', fallback: 'Source Review & Appeals' },
];

const STATUS_BADGE = {
  operational: { label: 'Operational', cls: 'otm-badge--ok' },
  token_limited: { label: 'Token Limited / Cutoff Risk', cls: 'otm-badge--warn' },
  disrupted: { label: 'Counter Disrupted', cls: 'otm-badge--danger' },
  suspended: { label: 'Counter Suspended', cls: 'otm-badge--danger' },
};

const DEFAULT_FILTERS = {
  query: '',
  authorityLevel: 'all',
  jurisdiction: 'all',
  activeDate: '',
  counterStatus: 'all',
  reviewState: 'all',
  sortBy: 'relevance',
};

function triggerTextDownload(filename, content, mimeType) {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

export default function OfficeTokenDisruptionMonitor({
  initialState = null,
  initialLoading = false,
  initialError = '',
  initialPartial = false,
  offlineOverride,
  storage,
  referenceNow = '2026-12-23T09:00:00.000Z',
}) {
  const langCtx = useContext(LanguageContext);
  const language = langCtx?.language || 'en';
  const isPlainLanguage = langCtx?.isPlainLanguage ?? true;
  const t = useCallback(
    (key, fallback) => (langCtx?.t ? langCtx.t(key, fallback) : fallback || key),
    [langCtx]
  );

  const auth = useOptionalAuth();
  const network = useNetwork();
  const isOffline =
    offlineOverride !== undefined ? Boolean(offlineOverride) : !(network?.isOnline ?? true);

  const actorId = auth?.user?.id || 'citizen_anon';
  const actorRole = auth?.user?.role || 'citizen';
  const isModerator = actorRole === 'admin' || actorRole === 'reviewer';
  const actor = useMemo(
    () => ({ actorId, role: actorRole, jurisdiction: auth?.user?.jurisdiction || '*' }),
    [actorId, actorRole, auth?.user?.jurisdiction]
  );

  const [monitorState, setMonitorState] = useState(
    () => initialState || createInitialMonitorState({ now: referenceNow })
  );
  const [loading, setLoading] = useState(Boolean(initialLoading));
  const [loadError, setLoadError] = useState(initialError);
  const [partialNotice, setPartialNotice] = useState(
    initialPartial
      ? 'Partial data mode: some primary notices are awaiting re-verification or missing fields.'
      : ''
  );
  const [lowBandwidth, setLowBandwidth] = useState(false);
  const [showGlossary, setShowGlossary] = useState(isPlainLanguage);

  const [activeTab, setActiveTab] = useState('browse');
  const tabRefs = useRef([]);

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [selectedRecordId, setSelectedRecordId] = useState(
    () => (initialState?.records || monitorState.records)[0]?.id || ''
  );

  // Private account-scoped drafts and evidence (derived per actorId so accounts never mix)
  const [workspaceState, setWorkspaceState] = useState(() =>
    loadPrivateMonitorWorkspace(actorId, storage)
  );
  const privateWorkspace =
    workspaceState?.ownerId === actorId
      ? workspaceState
      : loadPrivateMonitorWorkspace(actorId, storage);
  const setPrivateWorkspace = setWorkspaceState;

  const [statusAnnouncement, setStatusAnnouncement] = useState('');

  // Report disruption form state
  const [reportVisitDate, setReportVisitDate] = useState(referenceNow.slice(0, 10));
  const [reportCategory, setReportCategory] = useState(DISRUPTION_CATEGORIES[0].id);
  const [reportSummary, setReportSummary] = useState('');
  const [uploadStatus, setUploadStatus] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [reportFeedback, setReportFeedback] = useState('');
  const [reportError, setReportError] = useState('');

  // Editable checklist summary state
  const [summaryNotes, setSummaryNotes] = useState('');
  const [reviewedConfirmed, setReviewedConfirmed] = useState(false);
  const [exportStatus, setExportStatus] = useState('');

  // Correction / Appeal & Moderation state
  const [correctionKind, setCorrectionKind] = useState('correction');
  const [correctionMsg, setCorrectionMsg] = useState('');
  const [moderationReason, setModerationReason] = useState('');
  const [moderationFeedback, setModerationFeedback] = useState('');

  const translationStatus = useMemo(() => getServiceFallbackStatus(language), [language]);

  const jurisdictions = useMemo(() => {
    const vals = new Set((monitorState.records || []).map((r) => r.jurisdiction).filter(Boolean));
    return ['all', ...Array.from(vals).sort()];
  }, [monitorState.records]);

  const searchResult = useMemo(
    () => filterAndSortMonitorRecords(monitorState.records || [], filters, referenceNow),
    [monitorState.records, filters, referenceNow]
  );

  const selectedRecord = useMemo(
    () =>
      (monitorState.records || []).find((r) => r.id === selectedRecordId) ||
      searchResult.items[0] ||
      monitorState.records[0] ||
      null,
    [monitorState.records, selectedRecordId, searchResult.items]
  );

  const livePiiCheck = useMemo(() => hasSensitiveMonitorPii(reportSummary), [reportSummary]);

  const summary = useMemo(
    () =>
      buildStructuredSummary({
        record: selectedRecord,
        visitDate: reportVisitDate,
        customNotes: summaryNotes,
        evidenceItems: privateWorkspace.evidenceItems || [],
        nowIso: referenceNow,
      }),
    [selectedRecord, reportVisitDate, summaryNotes, privateWorkspace.evidenceItems, referenceNow]
  );

  const summaryPreviewText = useMemo(() => buildChecklistExportText(summary), [summary]);

  const handleRefresh = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    if (isOffline) {
      setPartialNotice('Offline mode: showing cached local primary-source records.');
      setLoading(false);
      setStatusAnnouncement('Offline: loaded cached local office records.');
      return;
    }
    try {
      if (typeof fetch === 'function') {
        const res = await fetch('/api/office-token-disruption-monitor/records');
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data?.items) && data.items.length > 0) {
            setMonitorState((prev) => ({ ...prev, records: data.items }));
            setPartialNotice('');
            setStatusAnnouncement(`Refreshed ${data.items.length} official office records.`);
            setLoading(false);
            return;
          }
        }
      }
      setPartialNotice('Live endpoint unavailable; displaying verified local fixture catalog.');
    } catch {
      setPartialNotice('Live endpoint unavailable; displaying verified local fixture catalog.');
    } finally {
      setLoading(false);
    }
  }, [isOffline]);

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setStatusAnnouncement('All search and filter controls reset.');
  };

  const handleTabKeyDown = (event, index) => {
    let nextIdx = null;
    if (event.key === 'ArrowRight') nextIdx = (index + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') nextIdx = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') nextIdx = 0;
    else if (event.key === 'End') nextIdx = TABS.length - 1;
    if (nextIdx !== null) {
      event.preventDefault();
      setActiveTab(TABS[nextIdx].id);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  const handleEvidenceUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    setUploadError('');
    setUploadStatus('');
    if (!file) return;

    const result = await validateAndStripEvidenceFile(file);
    if (!result.ok) {
      setUploadError(result.error);
      setStatusAnnouncement(`Upload rejected: ${result.error}`);
      return;
    }

    const nextItems = [
      result,
      ...(privateWorkspace.evidenceItems || []).filter((e) => e.evidenceId !== result.evidenceId),
    ].slice(0, 10);
    const nextWs = { ...privateWorkspace, evidenceItems: nextItems };
    setPrivateWorkspace(nextWs);
    savePrivateMonitorWorkspace(actorId, nextWs, storage);
    setReviewedConfirmed(false);
    setUploadStatus(
      `Private evidence "${result.sanitizedName}" validated and stored locally (${result.strippedDetails}). ${result.residualRisk}`
    );
    setStatusAnnouncement(`Added private evidence ${result.sanitizedName}.`);
  };

  const handleSubmitDisruption = (event) => {
    event.preventDefault();
    setReportError('');
    setReportFeedback('');
    try {
      const out = submitDisruptionReport(
        monitorState,
        {
          recordId: selectedRecord?.id,
          visitDate: reportVisitDate,
          category: reportCategory,
          summary: reportSummary,
          evidenceIndexIds: (privateWorkspace.evidenceItems || []).map((e) => e.evidenceId),
        },
        actor,
        { now: referenceNow }
      );
      setMonitorState(out.state);
      setReportSummary('');
      setReportFeedback(
        'Unverified resident disruption signal recorded locally for aggregation and review. No official portal submission occurred.'
      );
      setStatusAnnouncement('Disruption signal saved locally. No official submission occurred.');
    } catch (err) {
      setReportError(err?.details?.join(' ') || err?.message || 'Unable to log disruption report.');
    }
  };

  const handleExportAction = async (kind) => {
    if (!reviewedConfirmed || !summary) return;
    try {
      if (kind === 'copy') {
        await navigator.clipboard.writeText(summaryPreviewText);
        setExportStatus('Reviewed summary copied. Clear clipboard on shared devices. Nothing submitted externally.');
      } else if (kind === 'txt') {
        triggerTextDownload('office-token-checklist.txt', summaryPreviewText, 'text/plain;charset=utf-8');
        setExportStatus('Checklist exported with source citations. Nothing submitted externally.');
      } else if (kind === 'json') {
        triggerTextDownload(
          'office-evidence-index.json',
          buildEvidenceIndexJson(summary),
          'application/json;charset=utf-8'
        );
        setExportStatus('Evidence index JSON exported with source citations.');
      } else if (kind === 'print') {
        window.print();
        setExportStatus('Print dialog opened. Source citations are included in print view.');
      }
    } catch {
      setExportStatus('Export unavailable in this browser context.');
    }
  };

  const handleCorrectionSubmit = (event) => {
    event.preventDefault();
    setModerationFeedback('');
    if (!selectedRecord) return;
    try {
      const out = submitCorrectionOrAppeal(
        monitorState,
        { targetId: selectedRecord.id, kind: correctionKind, message: correctionMsg },
        actor,
        { now: referenceNow }
      );
      setMonitorState(out.state);
      setCorrectionMsg('');
      setModerationFeedback(`Submitted ${correctionKind} for moderator review.`);
    } catch (err) {
      setModerationFeedback(err?.message || 'Unable to submit correction or appeal.');
    }
  };

  const handleModerationTransition = (recordId, nextState) => {
    setModerationFeedback('');
    try {
      const out = transitionSourceReviewState(
        monitorState,
        recordId,
        {
          nextState,
          reason: moderationReason || `Moderator transitioned to ${nextState}`,
          resolutionNote: nextState === 'approved' ? moderationReason : '',
        },
        actor,
        { now: referenceNow }
      );
      setMonitorState(out.state);
      setModerationReason('');
      setModerationFeedback(`Updated "${recordId}" to ${nextState}.`);
    } catch (err) {
      setModerationFeedback(err?.message || 'Moderation action failed.');
    }
  };

  const handleResolveAppeal = (itemId, decision) => {
    setModerationFeedback('');
    try {
      const out = resolveCorrectionOrAppeal(
        monitorState,
        itemId,
        { decision, note: moderationReason || `Resolved as ${decision}` },
        actor,
        { now: referenceNow }
      );
      setMonitorState(out.state);
      setModerationReason('');
      setModerationFeedback(`Marked item ${itemId} as ${decision}.`);
    } catch (err) {
      setModerationFeedback(err?.message || 'Could not resolve appeal.');
    }
  };

  const handleClearPrivate = () => {
    clearPrivateMonitorWorkspace(actorId, storage);
    setPrivateWorkspace({ ok: true, ownerId: actorId, drafts: [], evidenceItems: [], retentionDays: 30 });
    setSummaryNotes('');
    setReviewedConfirmed(false);
    setUploadStatus('Private workspace and local evidence references cleared.');
  };

  return (
    <main className="otm-page" aria-labelledby="otm-title">
      <header className="otm-header">
        <div>
          <h1 id="otm-title">
            {t('otm.title', 'Public Office Appointment Token & Counter Disruption Monitor')}
          </h1>
          <p>
            {t(
              'otm.subtitle',
              'Check published office timings, appointment or token requirements, counter availability notices, and safely log repeated service disruptions.'
            )}
          </p>
        </div>
        <div className="otm-header-actions">
          <button
            type="button"
            className="otm-btn"
            aria-pressed={lowBandwidth}
            onClick={() => setLowBandwidth((v) => !v)}
          >
            {lowBandwidth ? 'Standard View' : 'Low-Bandwidth Mode'}
          </button>
          <button
            type="button"
            className="otm-btn"
            aria-expanded={showGlossary}
            onClick={() => setShowGlossary((v) => !v)}
          >
            {showGlossary ? 'Hide Plain-Language Guide' : 'Plain-Language Guide'}
          </button>
          <button type="button" className="otm-btn" onClick={handleRefresh} disabled={loading}>
            <RefreshCw size={16} aria-hidden="true" />
            {loading ? 'Refreshing...' : 'Refresh Notices'}
          </button>
        </div>
      </header>

      <div aria-live="polite" className="sr-only" role="status">
        {statusAnnouncement}
      </div>

      {translationStatus.usesEnglishServiceFallback && (
        <div className="otm-banner otm-banner--info" role="note">
          <strong>Translation notice:</strong> Interface labels may use unofficial UI translations (
          {translationStatus.interfaceCoverage.percent}% coverage). Authoritative government office notices,
          dates, and source URLs remain in English.
        </div>
      )}

      {isOffline && (
        <div className="otm-banner otm-banner--warn" role="status">
          <WifiOff size={16} aria-hidden="true" /> <strong>Offline mode:</strong> Live updates are paused.
          Showing locally cached primary-source records (schema v{MONITOR_SCHEMA_VERSION}).
        </div>
      )}

      {partialNotice && !isOffline && (
        <div className="otm-banner otm-banner--warn" role="status">
          <strong>Partial availability:</strong> {partialNotice}
        </div>
      )}

      {loadError && (
        <div className="otm-banner otm-banner--danger" role="alert">
          <span>{loadError}</span>{' '}
          <button type="button" className="otm-btn" onClick={handleRefresh}>
            Retry
          </button>
        </div>
      )}

      {showGlossary && !lowBandwidth && (
        <section className="otm-section-box" aria-label="Plain-language terms" style={{ marginBottom: '1rem' }}>
          <h2>Plain-language guide to office token terms</h2>
          <ul>
            {PLAIN_LANGUAGE_GLOSSARY.map((item) => (
              <li key={item.term}>
                <strong>{item.term}:</strong> {item.plainMeaning}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="otm-tablist" role="tablist" aria-label="Monitor workspaces">
        {TABS.map((tab, index) => (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            id={`otm-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`otm-panel-${tab.id}`}
            tabIndex={activeTab === tab.id ? 0 : -1}
            className="otm-tab"
            onClick={() => setActiveTab(tab.id)}
            onKeyDown={(e) => handleTabKeyDown(e, index)}
          >
            {t(tab.labelKey, tab.fallback)}
          </button>
        ))}
      </div>

      {activeTab === 'browse' && (
        <section id="otm-panel-browse" role="tabpanel" aria-labelledby="otm-tab-browse">
          <div className="otm-filters" aria-label="Search and filter office records">
            <label className="otm-field">
              Search office, counter, or rule
              <input
                type="search"
                className="otm-input"
                value={filters.query}
                placeholder="e.g., Passport, RTO, e-District, token"
                onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
              />
            </label>

            <label className="otm-field">
              Authority level
              <select
                className="otm-select"
                value={filters.authorityLevel}
                onChange={(e) => setFilters((f) => ({ ...f, authorityLevel: e.target.value }))}
              >
                <option value="all">All authority levels</option>
                {Object.values(AUTHORITY_LEVELS).map((lvl) => (
                  <option key={lvl.id} value={lvl.id}>
                    {lvl.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="otm-field">
              Jurisdiction / Place
              <select
                className="otm-select"
                value={filters.jurisdiction}
                onChange={(e) => setFilters((f) => ({ ...f, jurisdiction: e.target.value }))}
              >
                {jurisdictions.map((j) => (
                  <option key={j} value={j}>
                    {j === 'all' ? 'All jurisdictions' : j}
                  </option>
                ))}
              </select>
            </label>

            <label className="otm-field">
              Effective on date
              <input
                type="date"
                className="otm-input"
                value={filters.activeDate}
                onChange={(e) => setFilters((f) => ({ ...f, activeDate: e.target.value }))}
              />
            </label>

            <label className="otm-field">
              Counter status
              <select
                className="otm-select"
                value={filters.counterStatus}
                onChange={(e) => setFilters((f) => ({ ...f, counterStatus: e.target.value }))}
              >
                <option value="all">All counter statuses</option>
                <option value="operational">Operational</option>
                <option value="token_limited">Token Limited / Cutoff Risk</option>
                <option value="disrupted">Counter Disrupted</option>
                <option value="suspended">Counter Suspended</option>
                <option value="stale_only">Stale sources only</option>
              </select>
            </label>

            <label className="otm-field">
              Source review state
              <select
                className="otm-select"
                value={filters.reviewState}
                onChange={(e) => setFilters((f) => ({ ...f, reviewState: e.target.value }))}
              >
                <option value="all">All review states</option>
                {REVIEW_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
                <option value="conflicting">Conflicting notices</option>
              </select>
            </label>

            <label className="otm-field">
              Sort results
              <select
                className="otm-select"
                value={filters.sortBy}
                onChange={(e) => setFilters((f) => ({ ...f, sortBy: e.target.value }))}
              >
                <option value="relevance">Relevance & recent check</option>
                <option value="stalest_first">Stalest verification first</option>
                <option value="most_recent_checked">Most recently verified</option>
                <option value="disruption_reports">Most disruption reports</option>
                <option value="office_name">Office name (A-Z)</option>
              </select>
            </label>

            <div className="otm-field" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="otm-btn" onClick={handleResetFilters}>
                <RotateCcw size={16} aria-hidden="true" />
                Reset all filters
              </button>
            </div>
          </div>

          <p className="otm-banner" role="status">
            <strong>{searchResult.items.length}</strong> record(s) found. {searchResult.orderingExplanation}
          </p>

          {loading ? (
            <div className="otm-banner" role="status" aria-busy="true">
              Loading official office timings and disruption notices...
            </div>
          ) : searchResult.items.length === 0 ? (
            <div className="otm-section-box" role="status">
              <p>No published office counter records matched your active filters.</p>
              <button type="button" className="otm-btn otm-btn--primary" onClick={handleResetFilters}>
                Reset all filters
              </button>
            </div>
          ) : (
            <div className="otm-grid">
              {searchResult.items.map((item) => {
                const statusMeta = STATUS_BADGE[item.counterStatus] || {
                  label: item.counterStatus,
                  cls: 'otm-badge--neutral',
                };
                const safeSourceHref = safeHttpUrl(item.source.url);
                return (
                  <article key={item.id} className="otm-card" aria-label={item.officeName}>
                    <div>
                      <div className="otm-badges">
                        <span className={`otm-badge ${statusMeta.cls}`}>{statusMeta.label}</span>
                        <span className="otm-badge otm-badge--neutral">{item.authorityLabel}</span>
                        <span className="otm-badge otm-badge--neutral">Review: {item.reviewState}</span>
                      </div>
                      <h3 style={{ margin: '0.5rem 0 0.25rem' }}>{item.officeName}</h3>
                      <p style={{ margin: 0, fontWeight: 600 }}>{item.counterName}</p>
                      <p style={{ margin: '0.2rem 0 0', fontSize: '0.9rem' }}>
                        {item.authority} • {item.jurisdiction} ({item.district})
                      </p>
                    </div>

                    {item.certainty.uncertaintyBadges.length > 0 && (
                      <div className="otm-banner otm-banner--warn" role="note" style={{ marginBottom: 0 }}>
                        <AlertTriangle size={15} aria-hidden="true" />{' '}
                        <strong>Source warning:</strong> {item.certainty.uncertaintyBadges.join(' | ')}
                      </div>
                    )}

                    {item.conflict?.hasConflict && (
                      <div className="otm-banner otm-banner--danger" role="note" style={{ marginBottom: 0 }}>
                        <strong>Conflicting primary sources:</strong> {item.conflict.summary}
                      </div>
                    )}

                    <div>
                      <p style={{ margin: '0 0 0.25rem' }}>
                        <strong>Timings:</strong> {item.timings.workingDays}, {item.timings.openTime}–
                        {item.timings.closeTime}
                      </p>
                      <p style={{ margin: '0 0 0.25rem' }}>
                        <strong>Token window:</strong>{' '}
                        {item.timings.tokenIssueWindow || 'Not published in primary source'}
                      </p>
                      <p style={{ margin: '0 0 0.25rem' }}>
                        <strong>Lunch / break:</strong>{' '}
                        {item.timings.lunchBreak || 'Not published in primary source'}
                      </p>
                      <p style={{ margin: 0 }}>
                        <strong>Appointment / token rule:</strong> {item.appointmentRule.summary}
                      </p>
                    </div>

                    {!lowBandwidth && (
                      <div className="otm-section-box">
                        <p style={{ margin: '0 0 0.35rem' }}>
                          <strong>Binding requirements (Primary source):</strong>
                        </p>
                        <ul style={{ margin: '0 0 0.5rem', paddingLeft: '1.2rem' }}>
                          {item.bindingRequirements.map((reqText, i) => (
                            <li key={i}>{reqText}</li>
                          ))}
                        </ul>
                        <p style={{ margin: '0 0 0.35rem' }}>
                          <strong>Explanatory notes (Non-binding):</strong>
                        </p>
                        <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
                          {item.explanatoryNotes.map((noteText, i) => (
                            <li key={i}>{noteText}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="otm-section-box">
                      <p style={{ margin: '0 0 0.25rem' }}>
                        <strong>Disruption status:</strong> Verified findings:{' '}
                        {item.disruptionSummary.verifiedFindingsCount} | Unverified resident reports:{' '}
                        {item.disruptionSummary.unverifiedReportCount}
                      </p>
                      <p style={{ margin: 0, fontSize: '0.88rem' }}>
                        {item.disruptionSummary.recentPattern} ({item.disruptionSummary.disclaimer})
                      </p>
                    </div>

                    <div style={{ fontSize: '0.85rem' }}>
                      <div>
                        <strong>Primary source:</strong> {item.source.sourceName} (Issued:{' '}
                        {item.source.issueDate}, Last checked: {item.source.lastCheckedAt.slice(0, 10)},
                        Review every {item.source.reviewIntervalDays}d)
                      </div>
                      {safeSourceHref && (
                        <div>
                          <a href={safeSourceHref} target="_blank" rel="noopener noreferrer">
                            Official source link <ExternalLink size={13} aria-hidden="true" />
                          </a>
                        </div>
                      )}
                      <div>
                        <strong>Why shown:</strong> {item.matchReasons.join('; ')}
                      </div>
                    </div>

                    {item.officialHandoffLinks.length > 0 && (
                      <div style={{ fontSize: '0.85rem' }}>
                        <strong>Official next-step links (external portal — no Civic Help Setu submission):</strong>
                        <ul style={{ margin: '0.25rem 0 0', paddingLeft: '1.2rem' }}>
                          {item.officialHandoffLinks.map((link) => {
                            const safeUrl = safeHttpUrl(link.url);
                            return safeUrl ? (
                              <li key={safeUrl}>
                                <a href={safeUrl} target="_blank" rel="noopener noreferrer">
                                  {link.label} (external)
                                </a>
                              </li>
                            ) : null;
                          })}
                        </ul>
                      </div>
                    )}

                    <div className="otm-actions-row">
                      <button
                        type="button"
                        className="otm-btn otm-btn--primary"
                        onClick={() => {
                          setSelectedRecordId(item.id);
                          setReviewedConfirmed(false);
                          setActiveTab('checklist');
                        }}
                      >
                        <ClipboardCheck size={16} aria-hidden="true" />
                        Prepare Checklist
                      </button>
                      <button
                        type="button"
                        className="otm-btn"
                        onClick={() => {
                          setSelectedRecordId(item.id);
                          setActiveTab('report');
                        }}
                      >
                        <ShieldAlert size={16} aria-hidden="true" />
                        Report Disruption
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {activeTab === 'report' && (
        <section id="otm-panel-report" role="tabpanel" aria-labelledby="otm-tab-report">
          <div className="otm-banner otm-banner--info" role="note">
            <strong>Privacy & Non-Submission Guarantee:</strong> Reporting here logs an anonymized,
            unverified signal for moderation and pattern detection. It does <strong>not</strong> file a
            complaint with any government portal. Personal identifiers (Aadhaar, PAN, phone, email, OTP,
            token numbers) are rejected.
          </div>

          <form onSubmit={handleSubmitDisruption} className="otm-section-box" style={{ marginBottom: '1rem' }}>
            <h2>Log a repeated counter service disruption</h2>
            <div className="otm-grid">
              <label className="otm-field">
                Office & counter
                <select
                  className="otm-select"
                  value={selectedRecord?.id || ''}
                  onChange={(e) => setSelectedRecordId(e.target.value)}
                >
                  {(monitorState.records || []).map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.officeName} — {r.counterName}
                    </option>
                  ))}
                </select>
              </label>

              <label className="otm-field">
                Date observed
                <input
                  type="date"
                  className="otm-input"
                  value={reportVisitDate}
                  max={referenceNow.slice(0, 10)}
                  onChange={(e) => setReportVisitDate(e.target.value)}
                  required
                />
              </label>

              <label className="otm-field">
                Disruption category
                <select
                  className="otm-select"
                  value={reportCategory}
                  onChange={(e) => setReportCategory(e.target.value)}
                >
                  {DISRUPTION_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="otm-field" style={{ marginTop: '0.75rem' }}>
              Neutral, factual description (no names, phone numbers, Aadhaar, or token IDs)
              <textarea
                className="otm-textarea"
                maxLength={500}
                value={reportSummary}
                onChange={(e) => setReportSummary(e.target.value)}
                placeholder="Example: Token counter closed at 11:45 AM with board stating biometric server unavailable."
                required
              />
            </label>

            {livePiiCheck.hasSensitiveData && (
              <div className="otm-banner otm-banner--danger" role="alert" style={{ marginTop: '0.75rem' }}>
                Remove personal details before submitting: {livePiiCheck.matches.join(', ')}.
              </div>
            )}

            {reportError && (
              <div className="otm-banner otm-banner--danger" role="alert" style={{ marginTop: '0.75rem' }}>
                {reportError}
              </div>
            )}

            {reportFeedback && (
              <div className="otm-banner otm-banner--ok" role="status" style={{ marginTop: '0.75rem' }}>
                <CheckCircle2 size={16} aria-hidden="true" /> {reportFeedback}
              </div>
            )}

            <div className="otm-actions-row" style={{ marginTop: '0.75rem' }}>
              <button
                type="submit"
                className="otm-btn otm-btn--primary"
                disabled={livePiiCheck.hasSensitiveData}
              >
                Save Unverified Disruption Signal
              </button>
            </div>
          </form>

          <section className="otm-section-box" aria-label="Private evidence attachment">
            <h3>Optional Private Evidence Attachment (Never Published)</h3>
            <p className="otm-banner otm-banner--warn" role="note">
              <strong>Storage, Retention & Sharing Disclosure:</strong> Files are validated locally in your
              browser, kept private under your current workspace scope ({actorId}) for up to{' '}
              {privateWorkspace.retentionDays} days, and are <strong>never</strong> published or shared in
              public views. Allowed formats: <code>.txt</code>, <code>.png</code>, <code>.jpg/.jpeg</code>,{' '}
              <code>.pdf</code> (max 2 MB). EXIF/PNG metadata and filenames are stripped automatically; PDF
              internal metadata carries residual risk until inspected manually.
            </p>
            <label className="otm-field">
              Attach private notice photo, slip, or plain-text note
              <input
                type="file"
                accept=".txt,.png,.jpg,.jpeg,.pdf"
                onChange={handleEvidenceUpload}
                className="otm-input"
              />
            </label>
            {uploadError && (
              <p className="otm-banner otm-banner--danger" role="alert" style={{ marginTop: '0.5rem' }}>
                {uploadError}
              </p>
            )}
            {uploadStatus && (
              <p className="otm-banner otm-banner--ok" role="status" style={{ marginTop: '0.5rem' }}>
                {uploadStatus}
              </p>
            )}
            {(privateWorkspace.evidenceItems || []).length > 0 && (
              <div style={{ marginTop: '0.75rem' }}>
                <h4>Private Evidence Index ({privateWorkspace.evidenceItems.length})</h4>
                <ul>
                  {privateWorkspace.evidenceItems.map((ev) => (
                    <li key={ev.evidenceId}>
                      <code>{ev.sanitizedName}</code> — {ev.mimeType}, {ev.strippedSize} bytes (metadata:{' '}
                      {ev.metadataStripped})
                    </li>
                  ))}
                </ul>
                <button type="button" className="otm-btn" onClick={handleClearPrivate}>
                  Clear Private Workspace & Evidence
                </button>
              </div>
            )}
          </section>
        </section>
      )}

      {activeTab === 'checklist' && (
        <section id="otm-panel-checklist" role="tabpanel" aria-labelledby="otm-tab-checklist">
          <div className="otm-banner otm-banner--info" role="note">
            <strong>No Registration Required:</strong> You can prepare, review, print, and export this
            checklist and evidence index without creating an account. Source citations and verification dates
            are embedded automatically.
          </div>

          <div className="otm-section-box" style={{ marginBottom: '1rem' }}>
            <div className="otm-grid">
              <label className="otm-field">
                Selected office & counter
                <select
                  className="otm-select"
                  value={selectedRecord?.id || ''}
                  onChange={(e) => {
                    setSelectedRecordId(e.target.value);
                    setReviewedConfirmed(false);
                  }}
                >
                  {(monitorState.records || []).map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.officeName} — {r.counterName}
                    </option>
                  ))}
                </select>
              </label>

              <label className="otm-field">
                Planned visit / reference date
                <input
                  type="date"
                  className="otm-input"
                  value={reportVisitDate}
                  onChange={(e) => {
                    setReportVisitDate(e.target.value);
                    setReviewedConfirmed(false);
                  }}
                />
              </label>
            </div>

            <label className="otm-field" style={{ marginTop: '0.75rem' }}>
              Editable preparation or escalation notes
              <textarea
                className="otm-textarea"
                value={summaryNotes}
                maxLength={1200}
                onChange={(e) => {
                  setSummaryNotes(e.target.value);
                  setReviewedConfirmed(false);
                }}
                placeholder="Add questions for the helpdesk, documents packed, or neutral dates of repeated disruptions."
              />
            </label>
          </div>

          <h3>Structured Summary Preview</h3>
          <pre className="otm-pre">{summaryPreviewText}</pre>

          <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', margin: '0.75rem 0' }}>
            <input
              type="checkbox"
              checked={reviewedConfirmed}
              onChange={(e) => setReviewedConfirmed(e.target.checked)}
            />
            <span>
              I have reviewed the generated dates, source citations, and wording, and removed any personal
              details before copying or exporting.
            </span>
          </label>

          <div className="otm-actions-row">
            <button
              type="button"
              className="otm-btn otm-btn--primary"
              disabled={!reviewedConfirmed}
              onClick={() => handleExportAction('copy')}
            >
              <FileText size={16} aria-hidden="true" />
              Copy Summary
            </button>
            <button
              type="button"
              className="otm-btn"
              disabled={!reviewedConfirmed}
              onClick={() => handleExportAction('txt')}
            >
              <Download size={16} aria-hidden="true" />
              Export Checklist (.txt)
            </button>
            <button
              type="button"
              className="otm-btn"
              disabled={!reviewedConfirmed}
              onClick={() => handleExportAction('json')}
            >
              <Download size={16} aria-hidden="true" />
              Export Evidence Index (.json)
            </button>
            <button
              type="button"
              className="otm-btn"
              disabled={!reviewedConfirmed}
              onClick={() => handleExportAction('print')}
            >
              <Printer size={16} aria-hidden="true" />
              Print Summary
            </button>
          </div>

          {exportStatus && (
            <p className="otm-banner otm-banner--ok" role="status" style={{ marginTop: '0.75rem' }}>
              {exportStatus}
            </p>
          )}
        </section>
      )}

      {activeTab === 'moderation' && (
        <section id="otm-panel-moderation" role="tabpanel" aria-labelledby="otm-tab-moderation">
          <form onSubmit={handleCorrectionSubmit} className="otm-section-box" style={{ marginBottom: '1rem' }}>
            <h2>Submit a Correction or Moderation Appeal</h2>
            <p>
              Corrections and appeals enter a review queue. Published official notices do not change until a
              moderator verifies the primary source.
            </p>
            <div className="otm-grid">
              <label className="otm-field">
                Office record
                <select
                  className="otm-select"
                  value={selectedRecord?.id || ''}
                  onChange={(e) => setSelectedRecordId(e.target.value)}
                >
                  {(monitorState.records || []).map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.officeName} ({r.reviewState})
                    </option>
                  ))}
                </select>
              </label>

              <label className="otm-field">
                Request type
                <select
                  className="otm-select"
                  value={correctionKind}
                  onChange={(e) => setCorrectionKind(e.target.value)}
                >
                  <option value="correction">Source correction</option>
                  <option value="appeal">Moderation appeal</option>
                </select>
              </label>
            </div>

            <label className="otm-field" style={{ marginTop: '0.75rem' }}>
              Details & official reference note (no personal identifiers)
              <textarea
                className="otm-textarea"
                value={correctionMsg}
                onChange={(e) => setCorrectionMsg(e.target.value)}
                placeholder="Describe what changed in the official office notice or why a decision should be reviewed."
                required
              />
            </label>

            <div className="otm-actions-row" style={{ marginTop: '0.75rem' }}>
              <button type="submit" className="otm-btn otm-btn--primary">
                Submit to Review Queue
              </button>
            </div>
          </form>

          {moderationFeedback && (
            <div className="otm-banner otm-banner--info" role="status">
              {moderationFeedback}
            </div>
          )}

          {!isModerator ? (
            <div className="otm-banner" role="note">
              <ShieldCheck size={16} aria-hidden="true" /> Moderator source-review actions (approve, request
              correction, reject, retire) and audit logs are restricted to authorized reviewers/administrators.
            </div>
          ) : (
            <div className="otm-section-box">
              <h3>Moderator Source-Review Queue & Audit Log</h3>
              <label className="otm-field" style={{ marginBottom: '0.75rem' }}>
                Moderation / conflict-resolution note
                <input
                  type="text"
                  className="otm-input"
                  value={moderationReason}
                  onChange={(e) => setModerationReason(e.target.value)}
                  placeholder="Required when approving a conflicting source or resolving an appeal"
                />
              </label>

              <div className="otm-grid">
                {(monitorState.records || []).map((rec) => (
                  <div key={rec.id} className="otm-card">
                    <strong>{rec.officeName}</strong>
                    <span>
                      State: <strong>{rec.reviewState}</strong> | Authority: {rec.authorityLevel}
                    </span>
                    <div className="otm-actions-row">
                      <button
                        type="button"
                        className="otm-btn"
                        onClick={() => handleModerationTransition(rec.id, 'approved')}
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        className="otm-btn"
                        onClick={() => handleModerationTransition(rec.id, 'correction_needed')}
                      >
                        Request Correction
                      </button>
                      <button
                        type="button"
                        className="otm-btn"
                        onClick={() => handleModerationTransition(rec.id, 'rejected')}
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        className="otm-btn"
                        onClick={() => handleModerationTransition(rec.id, 'retired')}
                      >
                        Retire
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {(monitorState.correctionsAndAppeals || []).length > 0 && (
                <div style={{ marginTop: '1rem' }}>
                  <h4>Open Corrections & Appeals</h4>
                  {monitorState.correctionsAndAppeals.map((item) => (
                    <div key={item.itemId} className="otm-banner">
                      <div>
                        <strong>{item.kind.toUpperCase()}</strong> ({item.status}) on <code>{item.targetId}</code>:{' '}
                        {item.message}
                      </div>
                      {item.status === 'open' && (
                        <div className="otm-actions-row" style={{ marginTop: '0.5rem' }}>
                          <button
                            type="button"
                            className="otm-btn"
                            onClick={() => handleResolveAppeal(item.itemId, 'accepted')}
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            className="otm-btn"
                            onClick={() => handleResolveAppeal(item.itemId, 'rejected')}
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div style={{ marginTop: '1rem' }}>
                <h4>Audit Log ({(monitorState.auditLog || []).length})</h4>
                <ul>
                  {(monitorState.auditLog || []).slice(0, 15).map((entry) => (
                    <li key={entry.auditId}>
                      [{entry.timestamp}] <strong>{entry.action}</strong> ({entry.actorRole}) on{' '}
                      <code>{entry.targetId}</code>: {entry.reason}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
