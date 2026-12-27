import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Flag,
  Landmark,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import StandardPageHeader from '../../components/common/StandardPageHeader';
import UntranslatedBadge from '../../components/common/UntranslatedBadge';
import { LanguageContext } from '../../context/LanguageContext';
import { useOptionalAuth } from '../../context/AuthContext';
import {
  APPEAL_TARGETS,
  APPEAL_TARGET_LABELS,
  AUTHORITY_LEVELS,
  AUTHORITY_LEVEL_LABELS,
  BARRIER_LABELS,
  BARRIER_OPTIONS,
  COMPLETION_RECORD_LABELS,
  COMPLETION_RECORD_OPTIONS,
  CORRECTION_REASONS,
  CORRECTION_REASON_LABELS,
  DEFAULT_CHECKLIST_ITEMS,
  PERMIT_SOURCE_LABELS,
  PERMIT_SOURCE_OPTIONS,
  PRIVACY_AND_BOUNDARY_NOTICES,
  RECORD_CATEGORIES,
  RECORD_CATEGORY_LABELS,
  ROAD_EXCAVATION_ISSUE_LABELS,
  ROAD_EXCAVATION_ISSUE_TYPES,
  ROAD_OWNER_LABELS,
  ROAD_OWNER_OPTIONS,
  SORT_OPTIONS,
  SORT_OPTION_LABELS,
  STRETCH_MATCH_LABELS,
  STRETCH_MATCH_OPTIONS,
  SUBMISSION_KINDS,
  SUBMISSION_KIND_LABELS,
  SURFACE_LABELS,
  SURFACE_OPTIONS,
  USER_JOURNEY_STEPS,
  UTILITY_LABELS,
  UTILITY_OPTIONS,
  VERIFICATION_STATUSES,
  VERIFICATION_STATUS_LABELS,
  WORK_STAGE_LABELS,
  WORK_STAGE_OPTIONS,
} from '../../constants/roadExcavationTracker';
import {
  ROAD_EXCAVATION_SOURCE_CATALOG,
  ROAD_EXCAVATION_SUPPORTED_STATES,
} from '../../data/roadExcavationCatalog';
import {
  evaluateRoadExcavationComparison,
  generateRoadExcavationSummary,
  getRoadExcavationCatalog,
  mapRoadExcavationToAuthorities,
  scanForSensitiveInput,
  searchRoadExcavationRecords,
} from '../../services/roadExcavationEngine';
import {
  buildJsonChecklistExport,
  clearPrivateDraft,
  loadPrivateDraft,
  parseChecklistImport,
  revokeEvidencePreviewUrls,
  savePrivateDraft,
  triggerSafeDownload,
  validateAndPrepareEvidenceFile,
} from '../../services/roadExcavationEvidenceService';
import {
  fetchRoadExcavationCatalog,
  submitRoadExcavationCorrection,
} from '../../services/roadExcavationClient';
import { safeHttpUrl } from '../../utils/safeContent';
import Checklist from './Checklist';
import RoadExcavationSourceReviewQueue from './RoadExcavationSourceReviewQueue';
import './navigator.css';

const TABS = [
  { id: 'builder', key: 'roadExcavation.tabs.builder', fallback: '1. Observation & Authority Map' },
  { id: 'sources', key: 'roadExcavation.tabs.sources', fallback: '2. Official Sources & Appeals' },
  { id: 'evidence', key: 'roadExcavation.tabs.evidence', fallback: '3. Private Evidence & Checklist' },
  { id: 'summary', key: 'roadExcavation.tabs.summary', fallback: '4. Editable Summary & Export' },
];

const STATE_OPTIONS = [...ROAD_EXCAVATION_SUPPORTED_STATES, 'Other / Unlisted State or UT'];

const INITIAL_FORM = {
  state: 'Maharashtra',
  roadOwner: 'municipal',
  issueType: 'not_selected',
  corridorNote: '',
  permitReference: '',
  permitSource: 'not_checked',
  stretchMatch: 'unchecked',
  permitUtility: 'unknown',
  observedUtility: 'unknown',
  permitStartDate: '',
  excavationEndDate: '',
  restorationDeadlineDate: '',
  observationDate: '',
  workStage: 'unknown',
  barrierCondition: 'unknown',
  surfaceCondition: 'unknown',
  completionRecord: 'not_checked',
  completionDate: '',
  nearSchoolOrHospital: false,
  mainArterialRoad: false,
  deepTrenchObserved: false,
  userNotes: '',
};

const INITIAL_FILTERS = {
  query: '',
  state: '',
  authorityLevel: '',
  category: '',
  recordId: '',
  verificationStatus: '',
  freshnessState: '',
  sortBy: 'relevance',
};

export default function Navigator(props) {
  const auth = useOptionalAuth();
  const userId = auth?.user?.id || null;
  return <NavigatorWorkspace key={userId || 'guest'} userId={userId} {...props} />;
}

function NavigatorWorkspace({
  userId,
  initialTab = 'builder',
  skipLiveFetch = false,
  initialRecords = null,
}) {
  const langCtx = useContext(LanguageContext);
  const t = useCallback(
    (key, fallback) => (langCtx?.t ? langCtx.t(key, fallback) : fallback),
    [langCtx]
  );

  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine !== false : true
  );
  const [lowBandwidth, setLowBandwidth] = useState(() =>
    typeof navigator !== 'undefined' ? Boolean(navigator.connection?.saveData) : false
  );
  const [plainMode, setPlainMode] = useState(() => Boolean(langCtx?.isPlainLanguage));

  const initialDraft = useMemo(() => loadPrivateDraft(userId), [userId]);

  const [activeTab, setActiveTab] = useState(initialTab);
  const tabRefs = useRef([]);
  const evidenceRef = useRef([]);

  const [catalogRecords, setCatalogRecords] = useState(() =>
    initialRecords || getRoadExcavationCatalog({ records: ROAD_EXCAVATION_SOURCE_CATALOG })
  );
  const [catalogLoadState, setCatalogLoadState] = useState(
    skipLiveFetch ? 'partial_offline' : !isOnline ? 'partial_offline' : 'loading'
  );
  const [catalogNotice, setCatalogNotice] = useState(() =>
    !isOnline
      ? 'Offline mode: showing bundled authoritative road-cut sources. Live review updates are unavailable.'
      : ''
  );

  const [caseForm, setCaseForm] = useState(() => ({
    ...INITIAL_FORM,
    ...(initialDraft?.caseForm || {}),
  }));
  const [checkedIds, setCheckedIds] = useState(() => initialDraft?.checkedIds || {});
  const [evidenceItems, setEvidenceItems] = useState(() => initialDraft?.evidenceItems || []);
  const [evidenceError, setEvidenceError] = useState('');
  const [summaryDraft, setSummaryDraft] = useState(() => initialDraft?.customSummary || '');
  const [summaryEdited, setSummaryEdited] = useState(() => Boolean(initialDraft?.customSummary));
  const [reviewConfirmed, setReviewConfirmed] = useState(false);
  const [announcement, setAnnouncement] = useState(() =>
    initialDraft ? 'Loaded saved private draft for your current session.' : ''
  );

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [submissionKind, setSubmissionKind] = useState('source_correction');
  const [appealTarget, setAppealTarget] = useState('authority_mapping');
  const [correctionRecordId, setCorrectionRecordId] = useState('REX-MH-BMC-006');
  const [correctionReason, setCorrectionReason] = useState('broken_official_link');
  const [correctionNote, setCorrectionNote] = useState('');
  const [correctionUrl, setCorrectionUrl] = useState('');
  const [correctionStatus, setCorrectionStatus] = useState(null);
  const [correctionSubmitting, setCorrectionSubmitting] = useState(false);

  useEffect(() => {
    evidenceRef.current = evidenceItems;
  }, [evidenceItems]);

  useEffect(
    () => () => {
      revokeEvidencePreviewUrls(evidenceRef.current);
    },
    []
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const applyCatalogData = useCallback((data) => {
    if (Array.isArray(data?.items) && data.items.length > 0) {
      setCatalogRecords(data.items);
      setCatalogLoadState(data.liveReviewStatus === 'connected' ? 'live' : 'partial_offline');
      setCatalogNotice(
        data.liveReviewStatus === 'connected'
          ? `Loaded ${data.items.length} authoritative source records with live maintainer review status.`
          : 'Partial data: bundled official sources loaded while live review store is unavailable. Confirm directly with the road authority.'
      );
    } else {
      setCatalogLoadState('partial_offline');
      setCatalogNotice(
        'Partial data returned; displaying bundled official references. Verify directly with the road authority.'
      );
    }
  }, []);

  const handleCatalogError = useCallback((err) => {
    setCatalogRecords(getRoadExcavationCatalog({ records: ROAD_EXCAVATION_SOURCE_CATALOG }));
    if (err?.status >= 500) {
      setCatalogLoadState('server_error');
      setCatalogNotice(
        `Server error (${err.status}) while checking live reviews. Showing verified bundled sources with safe fallback.`
      );
    } else {
      setCatalogLoadState('network_error');
      setCatalogNotice(
        'Network error while checking live review updates. Showing bundled authoritative sources locally.'
      );
    }
  }, []);

  const refreshCatalog = useCallback(async () => {
    if (initialRecords) return;
    if (!isOnline) {
      setCatalogRecords(getRoadExcavationCatalog({ records: ROAD_EXCAVATION_SOURCE_CATALOG }));
      setCatalogLoadState('partial_offline');
      setCatalogNotice(
        'Offline mode: showing bundled authoritative road-cut sources. Live review updates are unavailable.'
      );
      return;
    }
    setCatalogLoadState('loading');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const data = await fetchRoadExcavationCatalog({ signal: controller.signal });
      applyCatalogData(data);
    } catch (err) {
      handleCatalogError(err);
    } finally {
      clearTimeout(timer);
    }
  }, [initialRecords, isOnline, applyCatalogData, handleCatalogError]);

  useEffect(() => {
    if (skipLiveFetch || initialRecords || !isOnline) return undefined;
    let active = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    fetchRoadExcavationCatalog({ signal: controller.signal })
      .then((data) => {
        if (active) applyCatalogData(data);
      })
      .catch((err) => {
        if (!active || err?.name === 'AbortError') return;
        handleCatalogError(err);
      })
      .finally(() => {
        clearTimeout(timer);
      });
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [skipLiveFetch, initialRecords, isOnline, applyCatalogData, handleCatalogError]);

  const comparison = useMemo(
    () => evaluateRoadExcavationComparison(caseForm),
    [caseForm]
  );

  const authorityMap = useMemo(
    () => mapRoadExcavationToAuthorities(caseForm, catalogRecords),
    [caseForm, catalogRecords]
  );

  const searchOutcome = useMemo(
    () => searchRoadExcavationRecords(catalogRecords, filters),
    [catalogRecords, filters]
  );

  const staleCount = useMemo(
    () => catalogRecords.filter((rec) => rec.freshness?.isStale).length,
    [catalogRecords]
  );

  const generatedSummary = useMemo(
    () =>
      generateRoadExcavationSummary({
        caseForm,
        comparison,
        authorityMap,
        evidenceItems,
        checkedItems: checkedIds,
        checklistItems: DEFAULT_CHECKLIST_ITEMS,
        catalog: catalogRecords,
      }),
    [caseForm, comparison, authorityMap, evidenceItems, checkedIds, catalogRecords]
  );

  const activeSummaryText = summaryEdited ? summaryDraft : generatedSummary;
  const summaryPiiCheck = useMemo(() => scanForSensitiveInput(activeSummaryText), [activeSummaryText]);
  const summaryAllowed =
    comparison.valid &&
    !summaryPiiCheck.hasSensitive &&
    reviewConfirmed &&
    activeSummaryText.trim().length > 0;

  const updateForm = (patch) => {
    setCaseForm((prev) => ({ ...prev, ...patch }));
    setReviewConfirmed(false);
    if (!summaryEdited) setSummaryDraft('');
  };

  const handleTabKeyDown = (event, idx) => {
    let next;
    if (event.key === 'ArrowRight') next = (idx + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') next = (idx - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = TABS.length - 1;
    else return;
    event.preventDefault();
    setActiveTab(TABS[next].id);
    tabRefs.current[next]?.focus();
  };

  const handleSelectEvidenceFile = async (file) => {
    setEvidenceError('');
    const result = await validateAndPrepareEvidenceFile(file, {
      existingCount: evidenceItems.length,
    });
    if (!result.ok) {
      setEvidenceError(result.error);
      setAnnouncement(result.error);
      return;
    }
    setEvidenceItems((prev) => [...prev, result.item]);
    setReviewConfirmed(false);
    setAnnouncement(`Added local evidence metadata for ${result.item.fileName}.`);
  };

  const handleRemoveEvidenceItem = (id) => {
    setEvidenceItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) revokeEvidencePreviewUrls([target]);
      return prev.filter((i) => i.id !== id);
    });
    setReviewConfirmed(false);
    setAnnouncement('Removed local evidence item.');
  };

  const handleSaveDraft = () => {
    const res = savePrivateDraft(
      {
        caseForm,
        checkedIds,
        evidenceItems,
        customSummary: summaryEdited ? summaryDraft : '',
      },
      userId
    );
    setAnnouncement(
      res.ok
        ? 'Private draft saved locally for your current account/session.'
        : res.error
    );
  };

  const handleDownloadJson = () => {
    const refs = catalogRecords
      .filter((r) => !r.freshness?.isStale)
      .map((r) => ({
        id: r.id,
        title: r.source?.title,
        authority: r.source?.issuingAuthority,
        url: r.source?.url,
        lastVerifiedDate: r.source?.lastVerifiedDate,
      }));
    const payload = buildJsonChecklistExport({
      caseForm,
      checkedIds,
      evidenceItems,
      sourceRefs: refs,
    });
    triggerSafeDownload(payload, 'road-excavation-checklist.json', 'application/json');
    setAnnouncement('Exported JSON checklist with current source citations.');
  };

  const handleImportJson = async (file) => {
    try {
      const text = await file.text();
      const parsed = parseChecklistImport(text);
      if (!parsed.ok) {
        setAnnouncement(parsed.error);
        return;
      }
      setCaseForm({ ...INITIAL_FORM, ...parsed.caseForm });
      setCheckedIds(parsed.checkedIds);
      setEvidenceItems(parsed.evidenceItems);
      setSummaryEdited(false);
      setSummaryDraft('');
      setReviewConfirmed(false);
      setAnnouncement('Checklist restored. Review current official sources before sharing.');
    } catch {
      setAnnouncement('Unable to read the selected JSON checklist.');
    }
  };

  const handleClearDraft = () => {
    revokeEvidencePreviewUrls(evidenceItems);
    clearPrivateDraft(userId);
    setCaseForm(INITIAL_FORM);
    setCheckedIds({});
    setEvidenceItems([]);
    setSummaryEdited(false);
    setSummaryDraft('');
    setReviewConfirmed(false);
    setEvidenceError('');
    setAnnouncement('Cleared private draft and local evidence list.');
  };

  const handleCopySummary = async () => {
    if (!summaryAllowed) return;
    try {
      await navigator.clipboard?.writeText(activeSummaryText);
      setAnnouncement('Reviewed observation summary copied to clipboard.');
    } catch {
      setAnnouncement('Clipboard copy failed; download the .txt summary instead.');
    }
  };

  const handleSubmitCorrection = async (e) => {
    e.preventDefault();
    setCorrectionSubmitting(true);
    setCorrectionStatus(null);
    try {
      const payload = {
        submissionKind,
        appealTarget: submissionKind === 'classification_appeal' ? appealTarget : undefined,
        recordId:
          submissionKind === 'classification_appeal'
            ? 'CASE-CLASSIFICATION'
            : correctionRecordId,
        reason: correctionReason,
        note: correctionNote,
        suggestedUrl: correctionUrl.trim() || undefined,
      };
      const res = await submitRoadExcavationCorrection(payload);
      setCorrectionStatus({
        ok: true,
        text: `${res.message} Receipt: ${res.receiptCode}`,
      });
      setCorrectionNote('');
      setCorrectionUrl('');
    } catch (err) {
      setCorrectionStatus({
        ok: false,
        text: err?.message || 'Unable to submit correction or appeal right now.',
      });
    } finally {
      setCorrectionSubmitting(false);
    }
  };

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <main className={`rex-trk-page${lowBandwidth ? ' rex-trk-low-bandwidth' : ''}`}>
      <div className="rex-trk-top-links rex-trk-no-print">
        <Link to="/services">{t('roadExcavation.backServices', 'All Services')}</Link>
        <span aria-hidden="true"> · </span>
        <Link to="/roadworks">Roadwork noticeboard (demo schedules)</Link>
        <span aria-hidden="true"> · </span>
        <Link to="/learn/road-excavation-utility-restoration-explorer">
          Utility restoration explorer
        </Link>
      </div>

      <StandardPageHeader
        align="left"
        eyebrow={t('roadExcavation.eyebrow', 'Public Works & Road Restoration Compliance')}
        badgeText={t('roadExcavation.badge', 'No account required · Local-only evidence')}
        badgeType="info"
        title={t(
          'roadExcavation.title',
          'Road Excavation Permit and Post-Work Restoration Compliance Tracker'
        )}
        subtitle={
          plainMode
            ? t(
                'roadExcavation.subtitlePlain',
                'Compare visible road digging, barriers, and repair work with published permits and official portals. Keep personal details and Aadhaar out of this tool.'
              )
            : t(
                'roadExcavation.subtitle',
                'Compare visible roadworks against published permits, restoration timelines, utility ownership, safety barriers, and documented completion — with separated 5-tier authority mapping and zero automatic filing.'
              )
        }
        maxWidth="920px"
      >
        <div className="rex-trk-toolbar rex-trk-no-print">
          <button
            type="button"
            className="rex-trk-btn rex-trk-btn-ghost"
            aria-pressed={plainMode}
            onClick={() => setPlainMode((v) => !v)}
          >
            {plainMode ? 'Standard view: ON' : 'Plain-language mode'}
          </button>
          <button
            type="button"
            className="rex-trk-btn rex-trk-btn-ghost"
            aria-pressed={lowBandwidth}
            onClick={() => setLowBandwidth((v) => !v)}
          >
            {lowBandwidth ? 'Low-bandwidth mode: ON' : 'Low-bandwidth mode'}
          </button>
        </div>
      </StandardPageHeader>

      {langCtx && <UntranslatedBadge />}

      <section className="rex-trk-banner rex-trk-banner-caution" role="note" aria-label="Scope and privacy disclaimer">
        <strong>Independent resident preparation tool — not a government filing portal</strong>
        <p>
          {PRIVACY_AND_BOUNDARY_NOTICES.noAutoSubmit}{' '}
          {PRIVACY_AND_BOUNDARY_NOTICES.observationsNotFindings}{' '}
          {PRIVACY_AND_BOUNDARY_NOTICES.unofficialTranslation}
        </p>
      </section>

      {staleCount > 0 && (
        <div className="rex-trk-banner rex-trk-banner-danger" role="alert">
          <AlertTriangle size={16} aria-hidden="true" />{' '}
          <strong>Stale-source notice:</strong> {staleCount} catalog entry/entries exceeded their
          volatility review window and are blocked from appearing as current verified facts.
        </div>
      )}

      {catalogNotice && (
        <div
          className={`rex-trk-banner ${
            catalogLoadState === 'server_error' || catalogLoadState === 'network_error'
              ? 'rex-trk-banner-danger'
              : 'rex-trk-banner-info'
          }`}
          role={catalogLoadState === 'server_error' || catalogLoadState === 'network_error' ? 'alert' : 'status'}
        >
          <div className="rex-trk-row-between">
            <span>{catalogNotice}</span>
            <button
              type="button"
              className="rex-trk-btn rex-trk-btn-ghost"
              onClick={refreshCatalog}
            >
              <RefreshCw size={14} aria-hidden="true" /> Retry live sync
            </button>
          </div>
        </div>
      )}

      {announcement && (
        <p className="rex-trk-status-line" role="status" aria-live="polite">
          {announcement}
        </p>
      )}

      {/* Accessible 4-tab navigation */}
      <div className="rex-trk-tablist rex-trk-no-print" role="tablist" aria-label="Tracker sections">
        {TABS.map((tab, idx) => (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[idx] = el;
            }}
            id={`rex-tab-${tab.id}`}
            type="button"
            role="tab"
            className={`rex-trk-tab${activeTab === tab.id ? ' is-active' : ''}`}
            aria-selected={activeTab === tab.id}
            aria-controls={`rex-panel-${tab.id}`}
            tabIndex={activeTab === tab.id ? 0 : -1}
            onClick={() => setActiveTab(tab.id)}
            onKeyDown={(e) => handleTabKeyDown(e, idx)}
          >
            {t(tab.key, tab.fallback)}
          </button>
        ))}
      </div>

      {/* TAB 1: Observation, Permit Comparison & 5-Tier Authority Map */}
      {activeTab === 'builder' && (
        <div id="rex-panel-builder" role="tabpanel" aria-labelledby="rex-tab-builder" className="rex-trk-stack">
          {!lowBandwidth && (
            <section className="rex-trk-card" aria-labelledby="rex-journey-title">
              <h2 id="rex-journey-title">5-step resident compliance comparison journey</h2>
              <ol className="rex-trk-journey-grid">
                {USER_JOURNEY_STEPS.map((s) => (
                  <li key={s.id} className="rex-trk-mini-card">
                    <span className="rex-trk-badge rex-trk-badge-info">Step {s.step}</span>
                    <h3>{s.title}</h3>
                    <p>{s.detail}</p>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section className="rex-trk-card" aria-labelledby="rex-compare-title">
            <h2 id="rex-compare-title">Compare visible roadworks against published permit &amp; restoration records</h2>
            <p className="rex-trk-muted">{PRIVACY_AND_BOUNDARY_NOTICES.piiMinimization}</p>

            <div className="rex-trk-grid-2">
              <div>
                <label htmlFor="rex-state">State / UT</label>
                <select
                  id="rex-state"
                  value={caseForm.state}
                  onChange={(e) => updateForm({ state: e.target.value })}
                >
                  {STATE_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="rex-road-owner">Road owner / custodian</label>
                <select
                  id="rex-road-owner"
                  value={caseForm.roadOwner}
                  onChange={(e) => updateForm({ roadOwner: e.target.value })}
                >
                  {ROAD_OWNER_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {ROAD_OWNER_LABELS[opt]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="rex-trk-grid-2">
              <div>
                <label htmlFor="rex-issue-type">Primary observation / issue category</label>
                <select
                  id="rex-issue-type"
                  value={caseForm.issueType}
                  onChange={(e) => updateForm({ issueType: e.target.value })}
                >
                  {ROAD_EXCAVATION_ISSUE_TYPES.map((opt) => (
                    <option key={opt} value={opt}>
                      {ROAD_EXCAVATION_ISSUE_LABELS[opt]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="rex-permit-ref">Public permit / work-order reference (optional, no personal IDs)</label>
                <input
                  id="rex-permit-ref"
                  type="text"
                  maxLength={48}
                  value={caseForm.permitReference}
                  onChange={(e) => updateForm({ permitReference: e.target.value })}
                  placeholder="e.g. GCC/RD/2026-14"
                />
              </div>
            </div>

            <div className="rex-trk-grid-2">
              <div>
                <label htmlFor="rex-permit-source">Permit record status</label>
                <select
                  id="rex-permit-source"
                  value={caseForm.permitSource}
                  onChange={(e) => updateForm({ permitSource: e.target.value })}
                >
                  {PERMIT_SOURCE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {PERMIT_SOURCE_LABELS[opt]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="rex-stretch-match">Road stretch comparison</label>
                <select
                  id="rex-stretch-match"
                  value={caseForm.stretchMatch}
                  onChange={(e) => updateForm({ stretchMatch: e.target.value })}
                >
                  {STRETCH_MATCH_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {STRETCH_MATCH_LABELS[opt]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="rex-trk-grid-2">
              <div>
                <label htmlFor="rex-permit-utility">Utility named on permit</label>
                <select
                  id="rex-permit-utility"
                  value={caseForm.permitUtility}
                  onChange={(e) => updateForm({ permitUtility: e.target.value })}
                >
                  {UTILITY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {UTILITY_LABELS[opt]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="rex-observed-utility">Utility agency / signage seen at site</label>
                <select
                  id="rex-observed-utility"
                  value={caseForm.observedUtility}
                  onChange={(e) => updateForm({ observedUtility: e.target.value })}
                >
                  {UTILITY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {UTILITY_LABELS[opt]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <fieldset className="rex-trk-fieldset">
              <legend>Dates — keep excavation end separate from restoration due date</legend>
              <div className="rex-trk-grid-3">
                <div>
                  <label htmlFor="rex-permit-start">Permit start date</label>
                  <input
                    id="rex-permit-start"
                    type="date"
                    value={caseForm.permitStartDate}
                    onChange={(e) => updateForm({ permitStartDate: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="rex-excav-end">Excavation end on permit</label>
                  <input
                    id="rex-excav-end"
                    type="date"
                    value={caseForm.excavationEndDate}
                    onChange={(e) => updateForm({ excavationEndDate: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="rex-restoration-due">Restoration deadline on record</label>
                  <input
                    id="rex-restoration-due"
                    type="date"
                    value={caseForm.restorationDeadlineDate}
                    onChange={(e) => updateForm({ restorationDeadlineDate: e.target.value })}
                  />
                </div>
              </div>
              <div className="rex-trk-grid-2">
                <div>
                  <label htmlFor="rex-observed-date">Site observation date</label>
                  <input
                    id="rex-observed-date"
                    type="date"
                    max={todayIso}
                    value={caseForm.observationDate}
                    onChange={(e) => updateForm({ observationDate: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="rex-completed-date">Documented completion date</label>
                  <input
                    id="rex-completed-date"
                    type="date"
                    max={todayIso}
                    value={caseForm.completionDate}
                    onChange={(e) => updateForm({ completionDate: e.target.value })}
                  />
                </div>
              </div>
            </fieldset>

            <div className="rex-trk-grid-2">
              <div>
                <label htmlFor="rex-work-stage">Observed work stage</label>
                <select
                  id="rex-work-stage"
                  value={caseForm.workStage}
                  onChange={(e) => updateForm({ workStage: e.target.value })}
                >
                  {WORK_STAGE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {WORK_STAGE_LABELS[opt]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="rex-barrier">Safety barriers &amp; warning signage</label>
                <select
                  id="rex-barrier"
                  value={caseForm.barrierCondition}
                  onChange={(e) => updateForm({ barrierCondition: e.target.value })}
                >
                  {BARRIER_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {BARRIER_LABELS[opt]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="rex-trk-grid-2">
              <div>
                <label htmlFor="rex-surface">Road surface condition observed</label>
                <select
                  id="rex-surface"
                  value={caseForm.surfaceCondition}
                  onChange={(e) => updateForm({ surfaceCondition: e.target.value })}
                >
                  {SURFACE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {SURFACE_LABELS[opt]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="rex-completion-doc">Completion / inspection document</label>
                <select
                  id="rex-completion-doc"
                  value={caseForm.completionRecord}
                  onChange={(e) => updateForm({ completionRecord: e.target.value })}
                >
                  {COMPLETION_RECORD_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {COMPLETION_RECORD_LABELS[opt]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="rex-trk-grid-2">
              <div>
                <label htmlFor="rex-corridor-note">General road stretch or ward label (no house numbers or personal info)</label>
                <input
                  id="rex-corridor-note"
                  type="text"
                  maxLength={140}
                  value={caseForm.corridorNote}
                  onChange={(e) => updateForm({ corridorNote: e.target.value })}
                  placeholder="e.g. Ward 12, Station Market Road near junction"
                />
              </div>
              <div>
                <label htmlFor="rex-user-notes">Editable observation note (neutral facts only)</label>
                <textarea
                  id="rex-user-notes"
                  rows={2}
                  maxLength={600}
                  value={caseForm.userNotes}
                  onChange={(e) => updateForm({ userNotes: e.target.value })}
                  placeholder="Describe trench condition, barrier status, and questions for the road custodian."
                />
              </div>
            </div>

            {!comparison.valid ? (
              <div role="alert" className="rex-trk-banner rex-trk-banner-danger">
                <strong>Check entered fields:</strong> {comparison.validationErrors.join(' ')}
              </div>
            ) : (
              <div className="rex-trk-banner rex-trk-banner-info" role="status" aria-live="polite">
                <strong>Comparison notes (resident observations — not an official ruling):</strong>
                <ul className="rex-trk-bullet-list">
                  {comparison.findings.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
                {comparison.safetyCue && (
                  <p className="rex-trk-muted">
                    Safety awareness cue (non-binding): {comparison.safetyCue.requiredImmediateAction}
                  </p>
                )}
              </div>
            )}
          </section>

          <section className="rex-trk-card" aria-labelledby="rex-authority-map-title">
            <h2 id="rex-authority-map-title">
              <Landmark size={18} aria-hidden="true" /> 5-tier jurisdiction &amp; responsibility map
            </h2>
            <p className="rex-trk-muted">
              Central, State, District, Municipal, and Institutional duties stay strictly separated.
              Unavailable local directories are flagged rather than invented.
            </p>
            <div className="rex-trk-tier-grid">
              {authorityMap.tiers.map((tier) => (
                <article
                  key={tier.level}
                  className={`rex-trk-mini-card${tier.appliesNow ? ' rex-trk-tier-active' : ''}`}
                >
                  <div className="rex-trk-row-between">
                    <span className="rex-trk-badge rex-trk-badge-tier">{tier.level.toUpperCase()}</span>
                    <span className={`rex-trk-badge rex-trk-status-${tier.availability}`}>
                      {tier.availability.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <h3>{tier.title}</h3>
                  <p>{tier.responsibility}</p>
                  <p className="rex-trk-muted">{tier.note}</p>
                  {tier.linkedRecord?.source?.url && !tier.linkedRecord?.freshness?.isStale && (
                    <a
                      href={safeHttpUrl(tier.linkedRecord.source.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rex-trk-ext-link"
                    >
                      Open {tier.linkedRecord.source.issuingAuthority} (leaves Civic Help Setu){' '}
                      <ExternalLink size={13} aria-hidden="true" />
                    </a>
                  )}
                </article>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: Official Sources, Freshness Policy & Appeals */}
      {activeTab === 'sources' && (
        <div id="rex-panel-sources" role="tabpanel" aria-labelledby="rex-tab-sources" className="rex-trk-stack">
          <section className="rex-trk-card" aria-labelledby="rex-sources-heading">
            <h2 id="rex-sources-heading">Authoritative public sources &amp; freshness verification</h2>
            <p className="rex-trk-muted">
              Official requirements, practical tips, maintainer notes, and limitations are separated
              explicitly. Stale records cannot appear as current verified facts.
            </p>

            <div className="rex-trk-filter-grid">
              <div>
                <label htmlFor="rex-search-q">Search phrase, authority, location, or ID</label>
                <input
                  id="rex-search-q"
                  type="search"
                  maxLength={100}
                  value={filters.query}
                  onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
                  placeholder="e.g. trench, barricade, BMC, Chennai, 1916, REX-MH-BMC-006"
                />
              </div>
              <div>
                <label htmlFor="rex-filter-state">State / UT</label>
                <select
                  id="rex-filter-state"
                  value={filters.state}
                  onChange={(e) => setFilters((f) => ({ ...f, state: e.target.value }))}
                >
                  <option value="">All states &amp; central references</option>
                  {ROAD_EXCAVATION_SUPPORTED_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="rex-filter-tier">Authority tier</label>
                <select
                  id="rex-filter-tier"
                  value={filters.authorityLevel}
                  onChange={(e) => setFilters((f) => ({ ...f, authorityLevel: e.target.value }))}
                >
                  <option value="">All 5 tiers</option>
                  {AUTHORITY_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {AUTHORITY_LEVEL_LABELS[lvl]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="rex-filter-cat">Category</label>
                <select
                  id="rex-filter-cat"
                  value={filters.category}
                  onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
                >
                  <option value="">All categories</option>
                  {RECORD_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {RECORD_CATEGORY_LABELS[c]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="rex-filter-status">Verification state</label>
                <select
                  id="rex-filter-status"
                  value={filters.verificationStatus}
                  onChange={(e) => setFilters((f) => ({ ...f, verificationStatus: e.target.value }))}
                >
                  <option value="">All states</option>
                  {VERIFICATION_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {VERIFICATION_STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="rex-filter-sort">Deterministic ordering</label>
                <select
                  id="rex-filter-sort"
                  value={filters.sortBy}
                  onChange={(e) => setFilters((f) => ({ ...f, sortBy: e.target.value }))}
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {SORT_OPTION_LABELS[opt]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="rex-trk-row-between rex-trk-toolbar-spaced">
              <p role="status" aria-live="polite" className="rex-trk-muted">
                Showing {searchOutcome.items.length} of {catalogRecords.length} sources ·{' '}
                {searchOutcome.rankingExplanation}
              </p>
              <button
                type="button"
                className="rex-trk-btn rex-trk-btn-ghost"
                onClick={() => {
                  setFilters(INITIAL_FILTERS);
                  setAnnouncement('Source filters reset; your private checklist draft was preserved.');
                }}
              >
                <RotateCcw size={14} aria-hidden="true" />{' '}
                {t('roadExcavation.resetFilters', 'Reset filters')}
              </button>
            </div>

            {searchOutcome.items.length === 0 ? (
              <div className="rex-trk-banner rex-trk-banner-info" role="status">
                <strong>No official source matched your current filters.</strong> Try clearing one
                or more filters, or verify directly with your local municipal or PWD office.
              </div>
            ) : (
              <div className="rex-trk-stack">
                {searchOutcome.items.map((rec) => {
                  const safeUrl = safeHttpUrl(rec.source?.url);
                  const isCurrentVerified = Boolean(rec.freshness?.canPresentAsCurrentVerified);
                  return (
                    <article
                      key={rec.id}
                      className={`rex-trk-source-card${rec.freshness?.isStale ? ' is-stale' : ''}`}
                    >
                      <div className="rex-trk-badge-row">
                        <span className="rex-trk-badge rex-trk-badge-tier">
                          {rec.authorityLevel.toUpperCase()}
                        </span>
                        <span className={`rex-trk-badge rex-trk-status-${rec.verificationStatus}`}>
                          {isCurrentVerified
                            ? 'Verified current source'
                            : VERIFICATION_STATUS_LABELS[rec.verificationStatus] || rec.verificationStatus}
                        </span>
                        {rec.freshness?.isStale && (
                          <span className="rex-trk-badge rex-trk-badge-danger">
                            Stale — not verified current
                          </span>
                        )}
                        <span className="rex-trk-muted">
                          ID: <code>{rec.id}</code> · v{rec.recordVersion}
                        </span>
                      </div>

                      <h3>{rec.title}</h3>
                      <p className="rex-trk-muted">
                        <strong>Issuing authority:</strong> {rec.source?.issuingAuthority} ·{' '}
                        <strong>Jurisdiction:</strong> {rec.source?.jurisdiction} ·{' '}
                        <strong>Published:</strong> {rec.source?.publicationDate || 'Unavailable'} ·{' '}
                        <strong>Last verified:</strong> {rec.source?.lastVerifiedDate} (policy:{' '}
                        {rec.freshness?.maxAgeDays}d)
                      </p>

                      {rec.freshness && !rec.freshness.canPresentAsCurrentVerified && (
                        <p className="rex-trk-banner rex-trk-banner-caution" role="note">
                          {rec.freshness.bannerMessage}
                        </p>
                      )}

                      <dl className="rex-trk-dl">
                        <dt>Official requirement (from source)</dt>
                        <dd>{rec.officialRequirement}</dd>
                        <dt>Resident preparation tip (non-statutory)</dt>
                        <dd>{rec.explanatoryTip}</dd>
                        <dt>Maintainer provenance note</dt>
                        <dd>{rec.maintainerNote}</dd>
                        <dt>Scope limitation</dt>
                        <dd>{rec.limitationNotice}</dd>
                      </dl>

                      {safeUrl ? (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rex-trk-ext-link"
                        >
                          Official destination: {rec.source?.title} (leaves Civic Help Setu){' '}
                          <ExternalLink size={14} aria-hidden="true" />
                        </a>
                      ) : (
                        <p className="rex-trk-muted">
                          Official portal URL unavailable in catalog — confirm directly with the
                          responsible road custodian.
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rex-trk-card" aria-labelledby="rex-appeal-heading">
            <h2 id="rex-appeal-heading">
              <Flag size={18} aria-hidden="true" /> Report source error or appeal automated comparison
            </h2>
            <p className="rex-trk-muted">
              Only the source ID, issue type, and a short non-personal explanation are sent to
              Civic Help Setu maintainers. Never include names, phone numbers, house numbers, or
              Aadhaar.
            </p>
            <form onSubmit={handleSubmitCorrection} className="rex-trk-form-stack">
              <div className="rex-trk-grid-2">
                <div>
                  <label htmlFor="rex-sub-kind">Request type</label>
                  <select
                    id="rex-sub-kind"
                    value={submissionKind}
                    onChange={(e) => setSubmissionKind(e.target.value)}
                  >
                    {SUBMISSION_KINDS.map((k) => (
                      <option key={k} value={k}>
                        {SUBMISSION_KIND_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
                {submissionKind === 'source_correction' ? (
                  <div>
                    <label htmlFor="rex-cor-record">Catalog record</label>
                    <select
                      id="rex-cor-record"
                      value={correctionRecordId}
                      onChange={(e) => setCorrectionRecordId(e.target.value)}
                    >
                      {catalogRecords.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.id} — {r.title}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label htmlFor="rex-appeal-target">Classification / comparison target</label>
                    <select
                      id="rex-appeal-target"
                      value={appealTarget}
                      onChange={(e) => setAppealTarget(e.target.value)}
                    >
                      {APPEAL_TARGETS.map((tgt) => (
                        <option key={tgt} value={tgt}>
                          {APPEAL_TARGET_LABELS[tgt]}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="rex-trk-grid-2">
                <div>
                  <label htmlFor="rex-cor-reason-select">Reason</label>
                  <select
                    id="rex-cor-reason-select"
                    value={correctionReason}
                    onChange={(e) => setCorrectionReason(e.target.value)}
                  >
                    {CORRECTION_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {CORRECTION_REASON_LABELS[r]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="rex-cor-url">Suggested official HTTPS URL (optional)</label>
                  <input
                    id="rex-cor-url"
                    type="url"
                    value={correctionUrl}
                    onChange={(e) => setCorrectionUrl(e.target.value)}
                    placeholder="https://..."
                  />
                </div>
              </div>

              <div>
                <label htmlFor="rex-cor-note">Non-personal explanation (min 8 chars)</label>
                <textarea
                  id="rex-cor-note"
                  rows={2}
                  required
                  minLength={8}
                  maxLength={400}
                  value={correctionNote}
                  onChange={(e) => setCorrectionNote(e.target.value)}
                  placeholder="Describe the broken official link, circular update, or automated comparison mismatch without any personal info."
                />
              </div>

              <button
                type="submit"
                className="rex-trk-btn rex-trk-btn-primary"
                disabled={correctionSubmitting}
              >
                {correctionSubmitting ? 'Submitting…' : 'Send to maintainer queue'}
              </button>
            </form>

            {correctionStatus && (
              <p
                role={correctionStatus.ok ? 'status' : 'alert'}
                className={`rex-trk-banner ${
                  correctionStatus.ok ? 'rex-trk-banner-success' : 'rex-trk-banner-danger'
                }`}
              >
                {correctionStatus.text}
              </p>
            )}
          </section>

          <RoadExcavationSourceReviewQueue onCatalogUpdated={refreshCatalog} />
        </div>
      )}

      {/* TAB 3: Private Evidence & Checklist */}
      {activeTab === 'evidence' && (
        <div id="rex-panel-evidence" role="tabpanel" aria-labelledby="rex-tab-evidence">
          <Checklist
            caseForm={caseForm}
            checkedIds={checkedIds}
            onToggleCheck={(id) => {
              setCheckedIds((prev) => ({ ...prev, [id]: !prev[id] }));
              setReviewConfirmed(false);
            }}
            evidenceItems={evidenceItems}
            evidenceError={evidenceError}
            onSelectEvidenceFile={handleSelectEvidenceFile}
            onRemoveEvidenceItem={handleRemoveEvidenceItem}
            onSaveDraft={handleSaveDraft}
            onDownloadJson={handleDownloadJson}
            onImportJson={handleImportJson}
            onClearDraft={handleClearDraft}
            statusNotice={announcement}
          />
        </div>
      )}

      {/* TAB 4: Editable Summary & Official Submission Handoff */}
      {activeTab === 'summary' && (
        <div id="rex-panel-summary" role="tabpanel" aria-labelledby="rex-tab-summary" className="rex-trk-stack">
          <section className="rex-trk-card" aria-labelledby="rex-summary-heading">
            <h2 id="rex-summary-heading">Review &amp; edit summary before copying or exporting</h2>
            <p className="rex-trk-muted">
              Generated summaries include your issue category, permit/restoration/observation dates,
              evidence metadata inventory, and current verified official sources. Edit freely and
              confirm review before copying, downloading, or printing.
            </p>

            {!comparison.valid && (
              <div role="alert" className="rex-trk-banner rex-trk-banner-danger">
                Fix the validation issues in Tab 1 first: {comparison.validationErrors.join(' ')}
              </div>
            )}
            {summaryPiiCheck.hasSensitive && (
              <div role="alert" className="rex-trk-banner rex-trk-banner-danger">
                Remove personal identifiers ({summaryPiiCheck.hits.map((h) => h.label).join(', ')})
                from your edited summary before copying or downloading.
              </div>
            )}

            <div className="rex-trk-stack">
              <label htmlFor="rex-editable-summary">Editable observation summary</label>
              <textarea
                id="rex-editable-summary"
                rows={16}
                value={activeSummaryText}
                onChange={(e) => {
                  setSummaryDraft(e.target.value);
                  setSummaryEdited(true);
                  setReviewConfirmed(false);
                }}
                onCopy={(e) => {
                  if (!summaryAllowed) {
                    e.preventDefault();
                    setAnnouncement('Confirm the review checkbox before copying this summary.');
                  }
                }}
              />
              {summaryEdited && (
                <button
                  type="button"
                  className="rex-trk-btn rex-trk-btn-ghost"
                  onClick={() => {
                    setSummaryEdited(false);
                    setSummaryDraft('');
                    setReviewConfirmed(false);
                    setAnnouncement('Restored automatically generated summary.');
                  }}
                >
                  <RotateCcw size={14} aria-hidden="true" /> Reset summary text to current form
                </button>
              )}
            </div>

            <div className="rex-trk-confirm-box">
              <label htmlFor="rex-review-confirm" className="rex-trk-check-label">
                <input
                  id="rex-review-confirm"
                  type="checkbox"
                  checked={reviewConfirmed}
                  disabled={!comparison.valid || summaryPiiCheck.hasSensitive}
                  onChange={(e) => setReviewConfirmed(e.target.checked)}
                />
                <span>
                  <CheckCircle2 size={15} aria-hidden="true" /> I reviewed this summary, verified
                  the source citations, and removed any personal identifying information.
                </span>
              </label>
            </div>

            <div className="rex-trk-btn-row rex-trk-no-print">
              <button
                type="button"
                className="rex-trk-btn rex-trk-btn-primary"
                disabled={!summaryAllowed}
                onClick={handleCopySummary}
              >
                <Copy size={15} aria-hidden="true" /> Copy reviewed summary
              </button>
              <button
                type="button"
                className="rex-trk-btn rex-trk-btn-secondary"
                disabled={!summaryAllowed}
                onClick={() => {
                  triggerSafeDownload(activeSummaryText, 'road-excavation-summary.txt', 'text/plain;charset=utf-8');
                  setAnnouncement('Downloaded reviewed road excavation summary (.txt).');
                }}
              >
                <Download size={15} aria-hidden="true" /> Download summary (.txt)
              </button>
              <button
                type="button"
                className="rex-trk-btn rex-trk-btn-ghost"
                disabled={!summaryAllowed}
                onClick={() => window.print()}
              >
                <Printer size={15} aria-hidden="true" /> Print summary
              </button>
            </div>

            <div className="rex-trk-banner rex-trk-banner-caution" role="note">
              <ShieldAlert size={16} aria-hidden="true" />{' '}
              <strong>Official submission happens outside Civic Help Setu:</strong> Open the
              responsible municipal, PWD, or state portal in Tab 2 to submit your request directly
              and retain your complaint number privately.
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
