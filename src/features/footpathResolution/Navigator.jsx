import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  Flag,
  Landmark,
  MapPin,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { LanguageContext } from '../../context/LanguageContext';
import { useOptionalAuth } from '../../context/AuthContext';
import { getServiceFallbackStatus } from '../../utils/translationCoverage';
import {
  APPEAL_TARGETS,
  APPEAL_TARGET_LABELS,
  AUTHORITY_LEVELS,
  AUTHORITY_LEVEL_LABELS,
  CORRECTION_REASONS,
  CORRECTION_REASON_LABELS,
  DEFAULT_CHECKLIST_ITEMS,
  DETOUR_ACCESS_CHECKS,
  EVIDENCE_CHECKLIST_TAGS,
  FOOTPATH_ISSUE_LABELS,
  FOOTPATH_ISSUE_TYPES,
  LINK_CONDITIONS,
  LINK_SEGMENTS,
  MOBILITY_NEEDS_LABELS,
  MOBILITY_NEEDS_OPTIONS,
  PRIVACY_AND_BOUNDARY_NOTICES,
  RECORD_CATEGORIES,
  RECORD_CATEGORY_LABELS,
  ROAD_OWNER_LABELS,
  ROAD_OWNER_OPTIONS,
  SORT_OPTIONS,
  SORT_OPTION_LABELS,
  SUBMISSION_KINDS,
  SUBMISSION_KIND_LABELS,
  USER_JOURNEY_STEPS,
  VERIFICATION_STATUSES,
  VERIFICATION_STATUS_LABELS,
  WORK_PROGRESS_STAGES,
} from '../../constants/footpathResolution';
import {
  FOOTPATH_SOURCE_CATALOG,
  FOOTPATH_SUPPORTED_STATES,
} from '../../data/footpathResolutionCatalog';
import {
  evaluateFootpathRoutePlan,
  generateFootpathSummary,
  getFootpathCatalog,
  mapFootpathIssueToAuthorities,
  scanForSensitiveInput,
  searchFootpathRecords,
} from '../../services/footpathResolutionEngine';
import {
  buildJsonChecklistExport,
  clearPrivateDraft,
  loadPrivateDraft,
  parseChecklistImport,
  revokeEvidencePreviewUrls,
  savePrivateDraft,
  triggerSafeDownload,
  validateAndPrepareEvidenceFile,
} from '../../services/footpathResolutionEvidenceService';
import {
  fetchFootpathCatalog,
  submitFootpathCorrection,
} from '../../services/footpathResolutionClient';
import { safeHttpUrl } from '../../utils/safeContent';
import Checklist from './Checklist';
import FootpathSourceReviewQueue from './FootpathSourceReviewQueue';
import './navigator.css';

const TABS = [
  { id: 'builder', key: 'footpathResolution.tabs.builder', fallback: '1. Route Sketch & Authority Map' },
  { id: 'sources', key: 'footpathResolution.tabs.sources', fallback: '2. Official Sources & Appeals' },
  { id: 'evidence', key: 'footpathResolution.tabs.evidence', fallback: '3. Private Evidence & Checklist' },
  { id: 'summary', key: 'footpathResolution.tabs.summary', fallback: '4. Editable Summary & Export' },
];

const STATE_OPTIONS = [...FOOTPATH_SUPPORTED_STATES, 'Other / Unlisted State or UT'];

const INITIAL_FORM = {
  state: 'Maharashtra',
  roadOwner: 'municipal',
  issueType: 'not_selected',
  mobilityNeed: 'wheelchair_or_wheeled',
  corridorNote: '',
  ab: 'Unchecked',
  bc: 'Unchecked',
  cd: 'Unchecked',
  ae: 'Unchecked',
  ed: 'Unchecked',
  detourChecks: [],
  evidenceTags: [],
  progress: 'Preparing',
  observationDate: '',
  reportedDate: '',
  recheckedDate: '',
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

const SKETCH_POINTS = {
  a: [28, 34],
  b: [144, 34],
  c: [260, 34],
  d: [376, 34],
  e: [202, 134],
};

function RouteSketchDiagram({ draft }) {
  const description = LINK_SEGMENTS.map(
    (seg) => `${seg.label}: ${draft[seg.key] || 'Unchecked'}`
  ).join('; ');

  return (
    <figure className="fpr-sketch-box">
      <svg viewBox="0 0 404 166" role="img" aria-label={`Schematic walking route sketch. ${description}`}>
        {LINK_SEGMENTS.map((seg) => {
          const [x1, y1] = SKETCH_POINTS[seg.key[0]];
          const [x2, y2] = SKETCH_POINTS[seg.key[1]];
          const val = draft[seg.key] || 'Unchecked';
          const isUnchecked = val === 'Unchecked';
          const isClear = val === 'Passage observed';
          const stroke = isUnchecked ? '#475569' : isClear ? '#047857' : '#b91c1c';
          return (
            <g key={seg.key}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={stroke}
                strokeWidth="5"
                strokeDasharray={seg.group === 'alt' || isUnchecked ? '7 5' : undefined}
              />
              <g transform={`translate(${(x1 + x2) / 2} ${(y1 + y2) / 2})`}>
                <circle r="13" fill="#ffffff" stroke={stroke} strokeWidth="2" />
                <text textAnchor="middle" y="5" fontSize="16" fontWeight="700" fill={stroke}>
                  {isUnchecked ? '?' : isClear ? '✓' : '×'}
                </text>
              </g>
            </g>
          );
        })}
        {Object.entries(SKETCH_POINTS).map(([id, [x, y]]) => (
          <g key={id}>
            <circle cx={x} cy={y} r="17" fill="#0f172a" />
            <text x={x} y={y + 5} fill="#ffffff" textAnchor="middle" fontSize="15" fontWeight="700">
              {id.toUpperCase()}
            </text>
          </g>
        ))}
      </svg>
      <figcaption>
        Schematic planner only (no GPS tracking) · A–B–C–D main path · A–E–D candidate detour · ?
        unchecked · ✓ passage observed · × barrier observed
      </figcaption>
    </figure>
  );
}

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
  const fallbackStatus = useMemo(
    () => getServiceFallbackStatus(langCtx?.language || 'en'),
    [langCtx?.language]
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
    initialRecords || getFootpathCatalog({ records: FOOTPATH_SOURCE_CATALOG })
  );
  const [catalogLoadState, setCatalogLoadState] = useState(
    skipLiveFetch ? 'partial_offline' : !isOnline ? 'partial_offline' : 'loading'
  );
  const [catalogNotice, setCatalogNotice] = useState(() =>
    !isOnline
      ? 'Offline mode: showing bundled authoritative footpath sources. Live review updates are unavailable.'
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
  const [correctionRecordId, setCorrectionRecordId] = useState('FPR-MH-BMC-006');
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
    setCatalogRecords(getFootpathCatalog({ records: FOOTPATH_SOURCE_CATALOG }));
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
      setCatalogRecords(getFootpathCatalog({ records: FOOTPATH_SOURCE_CATALOG }));
      setCatalogLoadState('partial_offline');
      setCatalogNotice(
        'Offline mode: showing bundled authoritative footpath sources. Live review updates are unavailable.'
      );
      return;
    }
    setCatalogLoadState('loading');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const data = await fetchFootpathCatalog({ signal: controller.signal });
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
    fetchFootpathCatalog({ signal: controller.signal })
      .then((data) => {
        if (active) applyCatalogData(data);
      })
      .catch((err) => {
        if (active) handleCatalogError(err);
      })
      .finally(() => clearTimeout(timer));
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [skipLiveFetch, initialRecords, isOnline, applyCatalogData, handleCatalogError]);

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const authorityMap = useMemo(
    () => mapFootpathIssueToAuthorities(caseForm, catalogRecords),
    [caseForm, catalogRecords]
  );
  const evaluation = useMemo(() => evaluateFootpathRoutePlan(caseForm), [caseForm]);
  const searchResult = useMemo(
    () => searchFootpathRecords(catalogRecords, filters),
    [catalogRecords, filters]
  );

  const generatedSummary = useMemo(
    () =>
      generateFootpathSummary({
        caseForm,
        evaluation,
        authorityMap,
        evidenceItems,
        checkedItems: checkedIds,
        checklistItems: DEFAULT_CHECKLIST_ITEMS,
        catalog: catalogRecords,
        generatedDate: todayIso,
      }),
    [caseForm, evaluation, authorityMap, evidenceItems, checkedIds, catalogRecords, todayIso]
  );

  const activeSummaryText = summaryEdited ? summaryDraft : generatedSummary;
  const summaryPiiCheck = useMemo(() => scanForSensitiveInput(activeSummaryText), [activeSummaryText]);
  const summaryAllowed = reviewConfirmed && evaluation.valid && !summaryPiiCheck.hasSensitive;

  const updateForm = (patch) => {
    setCaseForm((prev) => ({ ...prev, ...patch }));
    setReviewConfirmed(false);
  };

  const toggleFormArray = (field, value) => {
    setCaseForm((prev) => {
      const current = Array.isArray(prev[field]) ? prev[field] : [];
      const next = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value];
      return { ...prev, [field]: next };
    });
    setReviewConfirmed(false);
  };

  const handleTabKeyDown = (event, index) => {
    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TABS.length - 1;
    if (nextIndex !== null) {
      event.preventDefault();
      setActiveTab(TABS[nextIndex].id);
      tabRefs.current[nextIndex]?.focus();
    }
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
    setAnnouncement(`Added local evidence item "${result.item.fileName}". Raw bytes remain in your browser.`);
  };

  const handleRemoveEvidenceItem = (id) => {
    setEvidenceItems((prev) => {
      const removed = prev.filter((item) => item.id === id);
      revokeEvidencePreviewUrls(removed);
      return prev.filter((item) => item.id !== id);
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
        ? 'Private draft saved locally in this browser (isolated per account/guest).'
        : res.error || 'Could not save draft.'
    );
  };

  const handleClearDraft = () => {
    revokeEvidencePreviewUrls(evidenceItems);
    clearPrivateDraft(userId);
    setCaseForm(INITIAL_FORM);
    setCheckedIds({});
    setEvidenceItems([]);
    setEvidenceError('');
    setSummaryDraft('');
    setSummaryEdited(false);
    setReviewConfirmed(false);
    setAnnouncement('Cleared your local draft and evidence inventory.');
  };

  const handleImportJson = async (file) => {
    const res = await parseChecklistImport(file);
    if (!res.ok) {
      setEvidenceError(res.error);
      setAnnouncement(res.error);
      return;
    }
    setEvidenceError('');
    setCaseForm({ ...INITIAL_FORM, ...res.draft.caseForm });
    setCheckedIds(res.draft.checkedIds || {});
    setSummaryEdited(false);
    setReviewConfirmed(false);
    setAnnouncement('Restored saved checklist with current authoritative source citations.');
  };

  const handleCopySummary = async () => {
    if (!summaryAllowed) return;
    try {
      await navigator.clipboard?.writeText(activeSummaryText);
      setAnnouncement('Reviewed observation summary copied to clipboard.');
    } catch {
      setAnnouncement('Clipboard copy unavailable; use Download summary (.txt) instead.');
    }
  };

  const handleCorrectionSubmit = async (e) => {
    e.preventDefault();
    setCorrectionSubmitting(true);
    setCorrectionStatus(null);
    try {
      const res = await submitFootpathCorrection({
        submissionKind,
        appealTarget,
        recordId: submissionKind === 'classification_appeal' ? 'CASE-CLASSIFICATION' : correctionRecordId,
        reason: correctionReason,
        note: correctionNote,
        suggestedUrl: correctionUrl || null,
      });
      setCorrectionStatus({
        ok: true,
        text: `${res.message} Reference receipt: ${res.receiptCode}.`,
      });
      setCorrectionNote('');
      setCorrectionUrl('');
      setAnnouncement(`Queued request with receipt ${res.receiptCode}.`);
    } catch (err) {
      setCorrectionStatus({
        ok: false,
        text: err?.message || 'Unable to submit correction or appeal.',
      });
    } finally {
      setCorrectionSubmitting(false);
    }
  };

  return (
    <main className="fpr-root" aria-labelledby="fpr-page-title">
      <div className="fpr-top-nav">
        <div className="fpr-nav-links">
          <Link to="/services" className="fpr-back-link">
            ← {t('footpathResolution.backServices', 'All Services')}
          </Link>
          <Link to="/pedestrian-barrier-map" className="fpr-back-link">
            {t('footpathResolution.barrierMapLink', 'Interactive Pedestrian Barrier Map')}
          </Link>
          <Link to="/municipal-footpath-obstruction-complaint" className="fpr-back-link">
            {t('footpathResolution.guideLink', 'Static Preparation Guide')}
          </Link>
        </div>
        <div className="fpr-mode-controls">
          <label htmlFor="fpr-plain-toggle" className="fpr-toggle-pill">
            <input
              id="fpr-plain-toggle"
              type="checkbox"
              checked={plainMode}
              onChange={(e) => setPlainMode(e.target.checked)}
            />
            <span>Plain language</span>
          </label>
          <label htmlFor="fpr-lowbw-toggle" className="fpr-toggle-pill">
            <input
              id="fpr-lowbw-toggle"
              type="checkbox"
              checked={lowBandwidth}
              onChange={(e) => setLowBandwidth(e.target.checked)}
            />
            <span>Low-bandwidth mode</span>
          </label>
        </div>
      </div>

      <header className="fpr-hero">
        <p className="fpr-eyebrow">
          <MapPin size={15} aria-hidden="true" />{' '}
          {t('footpathResolution.eyebrow', 'Pedestrian Access & Municipal Accountability')}
        </p>
        <span className="fpr-badge">
          {t('footpathResolution.badge', 'No account required · Local-only evidence')}
        </span>
        <h1 id="fpr-page-title">
          {t(
            'footpathResolution.title',
            'Footpath Encroachment & Accessible Walking Route Resolution Planner'
          )}
        </h1>
        <p className="fpr-subtitle">
          {plainMode
            ? t(
                'footpathResolution.subtitlePlain',
                'Mark blocked footpath segments and check a step-free detour safely, keep personal details and Aadhaar out of this page, strip photo location tags on your device, and find the right municipal, PWD, state, or campus office.'
              )
            : t(
                'footpathResolution.subtitle',
                'Sketch blocked pedestrian links, verify accessible detour conditions, separate Central, State, District, Municipal, and Institutional custodians, and prepare privacy-safe complaint summaries without auto-filing.'
              )}
        </p>
      </header>

      {fallbackStatus.usesEnglishServiceFallback && (
        <aside
          className="untranslated-badge"
          role="note"
          aria-label={`Service guidance remains in English. ${fallbackStatus.interfaceCoverage.percent}% of interface labels are available in the selected language.`}
        >
          <strong>Service guidance shown in English</strong>
          <span aria-hidden="true"> · </span>
          <span>{fallbackStatus.interfaceCoverage.percent}% interface translation coverage.</span>{' '}
          <span>Original official wording is not replaced by an unreviewed translation.</span>
        </aside>
      )}

      <div className="fpr-banner fpr-banner-caution" role="note">
        <ShieldAlert size={16} aria-hidden="true" />{' '}
        <div>
          <strong>Boundary &amp; Privacy Notice:</strong> {PRIVACY_AND_BOUNDARY_NOTICES.nonSubmission}{' '}
          {PRIVACY_AND_BOUNDARY_NOTICES.privacyMinimization}{' '}
          {PRIVACY_AND_BOUNDARY_NOTICES.translationBoundary}
        </div>
      </div>

      <ol className="fpr-journey-strip" aria-label="4-step resolution workflow">
        {USER_JOURNEY_STEPS.map((item) => (
          <li key={item.step} className="fpr-journey-step">
            <span className="fpr-step-num">Step {item.step}</span>
            <strong>{item.title}</strong>
            <span>{item.description}</span>
          </li>
        ))}
      </ol>

      <div className="fpr-sr-live" role="status" aria-live="polite">
        {announcement}
      </div>

      <div className="fpr-tablist" role="tablist" aria-label="Footpath resolution planner sections">
        {TABS.map((tab, index) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              id={`fpr-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`fpr-panel-${tab.id}`}
              tabIndex={isSelected ? 0 : -1}
              className={`fpr-tab-btn${isSelected ? ' is-active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
            >
              {t(tab.key, tab.fallback)}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Route Sketch & 5-Tier Authority Map */}
      {activeTab === 'builder' && (
        <div
          id="fpr-panel-builder"
          role="tabpanel"
          aria-labelledby="fpr-tab-builder"
          className="fpr-stack"
        >
          <section className="fpr-card fpr-stack" aria-labelledby="fpr-sketch-heading">
            <h2 id="fpr-sketch-heading">
              <ClipboardCheck size={18} aria-hidden="true" /> Sketch blocked footpath &amp; evaluate
              accessible detour
            </h2>
            <p className="fpr-muted">
              {PRIVACY_AND_BOUNDARY_NOTICES.neutralObservation} Use public intersections as landmarks
              and keep home addresses and people’s names out of the sketch.
            </p>

            <div className="fpr-grid-2">
              <div>
                <label htmlFor="fpr-state">State / UT</label>
                <select
                  id="fpr-state"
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
                <label htmlFor="fpr-road-owner">Road / walkway custodian</label>
                <select
                  id="fpr-road-owner"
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

            <div className="fpr-grid-2">
              <div>
                <label htmlFor="fpr-issue-type">Footpath barrier or encroachment category</label>
                <select
                  id="fpr-issue-type"
                  value={caseForm.issueType}
                  onChange={(e) => updateForm({ issueType: e.target.value })}
                >
                  {FOOTPATH_ISSUE_TYPES.map((opt) => (
                    <option key={opt} value={opt}>
                      {FOOTPATH_ISSUE_LABELS[opt]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="fpr-mobility-need">Accessibility focus</label>
                <select
                  id="fpr-mobility-need"
                  value={caseForm.mobilityNeed}
                  onChange={(e) => updateForm({ mobilityNeed: e.target.value })}
                >
                  {MOBILITY_NEEDS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {MOBILITY_NEEDS_LABELS[opt]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {!authorityMap.isKnownState && (
              <div className="fpr-banner fpr-banner-warning" role="alert">
                <AlertTriangle size={16} aria-hidden="true" />{' '}
                <strong>Unlisted State / UT:</strong> No verified municipal destination is bundled
                for this selection. Confirm your local municipal or State PWD portal directly instead
                of filing under another city.
              </div>
            )}

            <RouteSketchDiagram draft={caseForm} />

            <fieldset className="fpr-fieldset">
              <legend>Link-by-link observations (A–B–C–D main path &amp; A–E–D detour)</legend>
              <div className="fpr-links-grid">
                {LINK_SEGMENTS.map((seg) => {
                  const id = `fpr-link-${seg.key}`;
                  return (
                    <div key={seg.key}>
                      <label htmlFor={id}>{seg.label}</label>
                      <select
                        id={id}
                        value={caseForm[seg.key]}
                        onChange={(e) => updateForm({ [seg.key]: e.target.value })}
                      >
                        {LINK_CONDITIONS.map((cond) => (
                          <option key={cond} value={cond}>
                            {cond}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="fpr-fieldset">
              <legend>Alternative route A → E → D accessibility checks (both links)</legend>
              <div className="fpr-checks-grid">
                {DETOUR_ACCESS_CHECKS.map((chk) => {
                  const chkId = `fpr-detour-${chk.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
                  return (
                    <label key={chk} htmlFor={chkId} className="fpr-check-label">
                      <input
                        id={chkId}
                        type="checkbox"
                        checked={caseForm.detourChecks.includes(chk)}
                        onChange={() => toggleFormArray('detourChecks', chk)}
                      />
                      <span>{chk}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="fpr-grid-4">
              <div>
                <label htmlFor="fpr-progress">Complaint progress stage</label>
                <select
                  id="fpr-progress"
                  value={caseForm.progress}
                  onChange={(e) => updateForm({ progress: e.target.value })}
                >
                  {WORK_PROGRESS_STAGES.map((stage) => (
                    <option key={stage} value={stage}>
                      {stage}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="fpr-observed-date">Observation date</label>
                <input
                  id="fpr-observed-date"
                  type="date"
                  max={todayIso}
                  value={caseForm.observationDate}
                  onChange={(e) => updateForm({ observationDate: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="fpr-reported-date">Complaint date</label>
                <input
                  id="fpr-reported-date"
                  type="date"
                  max={todayIso}
                  value={caseForm.reportedDate}
                  onChange={(e) => updateForm({ reportedDate: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="fpr-rechecked-date">Revisit date</label>
                <input
                  id="fpr-rechecked-date"
                  type="date"
                  max={todayIso}
                  value={caseForm.recheckedDate}
                  onChange={(e) => updateForm({ recheckedDate: e.target.value })}
                />
              </div>
            </div>

            <fieldset className="fpr-fieldset">
              <legend>Evidence types you have gathered locally</legend>
              <div className="fpr-checks-grid">
                {EVIDENCE_CHECKLIST_TAGS.map((tag) => {
                  const tagId = `fpr-evtag-${tag.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
                  return (
                    <label key={tag} htmlFor={tagId} className="fpr-check-label">
                      <input
                        id={tagId}
                        type="checkbox"
                        checked={caseForm.evidenceTags.includes(tag)}
                        onChange={() => toggleFormArray('evidenceTags', tag)}
                      />
                      <span>{tag}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="fpr-grid-2">
              <div>
                <label htmlFor="fpr-corridor-note">
                  Public junction / ward label (no house numbers or names)
                </label>
                <input
                  id="fpr-corridor-note"
                  type="text"
                  maxLength={140}
                  value={caseForm.corridorNote}
                  onChange={(e) => updateForm({ corridorNote: e.target.value })}
                  placeholder="e.g. Ward 14, Market Bus Stop junction toward Primary School"
                />
              </div>
              <div>
                <label htmlFor="fpr-user-notes">
                  Editable observation note (neutral physical facts only)
                </label>
                <textarea
                  id="fpr-user-notes"
                  rows={2}
                  maxLength={600}
                  value={caseForm.userNotes}
                  onChange={(e) => updateForm({ userNotes: e.target.value })}
                  placeholder="Describe blocked curb ramp, debris, or broken pavers without naming individuals."
                />
              </div>
            </div>

            {!evaluation.valid ? (
              <div role="alert" className="fpr-banner fpr-banner-danger">
                <strong>Check entered fields:</strong> {evaluation.validationErrors.join(' ')}
              </div>
            ) : (
              <div className="fpr-banner fpr-banner-info" role="status" aria-live="polite">
                <div>
                  <strong>
                    Route &amp; detour evaluation (resident observation — not an official ruling):
                  </strong>
                  <ul className="fpr-bullet-list">
                    {evaluation.findings.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                  <p className="fpr-muted">
                    Indicative walkability snapshot — General:{' '}
                    {evaluation.continuityCue.generalWalkingIndicator}/100 · Step-free:{' '}
                    {evaluation.continuityCue.stepFreeIndicator}/100 ({evaluation.continuityCue.disclaimer})
                  </p>
                </div>
              </div>
            )}
          </section>

          <section className="fpr-card" aria-labelledby="fpr-authority-map-title">
            <h2 id="fpr-authority-map-title">
              <Landmark size={18} aria-hidden="true" /> 5-tier jurisdiction &amp; responsibility map
            </h2>
            <p className="fpr-muted">
              Central, State, District, Municipal, and Institutional responsibilities stay strictly
              separated. Missing local directories are flagged explicitly rather than invented.
            </p>
            <div className="fpr-tier-grid">
              {authorityMap.tiers.map((tier) => (
                <article
                  key={tier.level}
                  className={`fpr-mini-card${tier.appliesNow ? ' fpr-tier-active' : ''}`}
                >
                  <div className="fpr-row-between">
                    <span className="fpr-badge-tier">{tier.level.toUpperCase()}</span>
                    <span className={`fpr-badge-status fpr-status-${tier.availability}`}>
                      {tier.availability.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <h3>{tier.title}</h3>
                  <p>{tier.responsibility}</p>
                  <p className="fpr-muted">{tier.note}</p>
                  {tier.linkedRecord?.source?.url &&
                    tier.linkedRecord?.freshness?.canPresentAsCurrentVerified && (
                      <a
                        href={safeHttpUrl(tier.linkedRecord.source.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="fpr-ext-link"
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
        <div
          id="fpr-panel-sources"
          role="tabpanel"
          aria-labelledby="fpr-tab-sources"
          className="fpr-stack"
        >
          <section className="fpr-card fpr-stack" aria-labelledby="fpr-sources-heading">
            <div className="fpr-row-between">
              <div>
                <h2 id="fpr-sources-heading">Authoritative public sources &amp; freshness policy</h2>
                <p className="fpr-muted">
                  Official requirements, planning tips, maintainer notes, and limitations are
                  separated. Stale records cannot appear as current verified facts.
                </p>
              </div>
              <button
                type="button"
                className="fpr-btn fpr-btn-secondary"
                onClick={refreshCatalog}
              >
                <RefreshCw size={15} aria-hidden="true" /> Retry live sync
              </button>
            </div>

            {catalogNotice && (
              <div
                role={['server_error', 'network_error'].includes(catalogLoadState) ? 'alert' : 'status'}
                aria-live="polite"
                className={`fpr-banner ${
                  ['server_error', 'network_error'].includes(catalogLoadState)
                    ? 'fpr-banner-warning'
                    : 'fpr-banner-info'
                }`}
              >
                {catalogNotice}
              </div>
            )}

            <div className="fpr-filter-grid">
              <div>
                <label htmlFor="fpr-search-q">Search phrase, authority, location, or ID</label>
                <input
                  id="fpr-search-q"
                  type="search"
                  maxLength={100}
                  value={filters.query}
                  onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
                  placeholder="e.g. wheelchair, ramp, BMC, 1913, FPR-TN-GCC-010"
                />
              </div>
              <div>
                <label htmlFor="fpr-filter-state">State / UT</label>
                <select
                  id="fpr-filter-state"
                  value={filters.state}
                  onChange={(e) => setFilters((f) => ({ ...f, state: e.target.value }))}
                >
                  <option value="">All bundled States &amp; Central</option>
                  {FOOTPATH_SUPPORTED_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="fpr-filter-tier">Authority tier</label>
                <select
                  id="fpr-filter-tier"
                  value={filters.authorityLevel}
                  onChange={(e) => setFilters((f) => ({ ...f, authorityLevel: e.target.value }))}
                >
                  <option value="">All authority tiers</option>
                  {AUTHORITY_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {AUTHORITY_LEVEL_LABELS[lvl]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="fpr-filter-cat">Category</label>
                <select
                  id="fpr-filter-cat"
                  value={filters.category}
                  onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
                >
                  <option value="">All categories</option>
                  {RECORD_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {RECORD_CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="fpr-filter-status">Verification status</label>
                <select
                  id="fpr-filter-status"
                  value={filters.verificationStatus}
                  onChange={(e) => setFilters((f) => ({ ...f, verificationStatus: e.target.value }))}
                >
                  <option value="">All statuses</option>
                  {VERIFICATION_STATUSES.filter((s) => s !== 'retired').map((st) => (
                    <option key={st} value={st}>
                      {VERIFICATION_STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="fpr-filter-fresh">Freshness policy filter</label>
                <select
                  id="fpr-filter-fresh"
                  value={filters.freshnessState}
                  onChange={(e) => setFilters((f) => ({ ...f, freshnessState: e.target.value }))}
                >
                  <option value="">All records</option>
                  <option value="fresh_only">Fresh within review window</option>
                  <option value="stale_only">Stale / expired review window</option>
                  <option value="review_queue">Flagged / unverified</option>
                </select>
              </div>
              <div>
                <label htmlFor="fpr-filter-id">Record ID filter</label>
                <input
                  id="fpr-filter-id"
                  type="text"
                  maxLength={30}
                  value={filters.recordId}
                  onChange={(e) => setFilters((f) => ({ ...f, recordId: e.target.value }))}
                  placeholder="e.g. FPR-TN-GCC"
                />
              </div>
              <div>
                <label htmlFor="fpr-filter-sort">Result ordering</label>
                <select
                  id="fpr-filter-sort"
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

            <div className="fpr-row-between">
              <p role="status" aria-live="polite" className="fpr-muted">
                Showing {searchResult.totalCount} source record(s). {searchResult.rankingExplanation}
              </p>
              <button
                type="button"
                className="fpr-btn fpr-btn-ghost"
                onClick={() => {
                  setFilters(INITIAL_FILTERS);
                  setAnnouncement('Catalog filters reset; your route draft remains preserved.');
                }}
              >
                <RotateCcw size={14} aria-hidden="true" />{' '}
                {t('footpathResolution.resetFilters', 'Reset filters')}
              </button>
            </div>

            {searchResult.items.length === 0 ? (
              <div className="fpr-banner fpr-banner-warning" role="status">
                No official sources matched these combined filters. Click{' '}
                <strong>Reset filters</strong> above or broaden your search phrase without losing
                your route sketch.
              </div>
            ) : (
              <div className="fpr-source-list">
                {searchResult.items.map((rec) => {
                  const isStale = Boolean(rec.freshness?.isStale);
                  const canVerify = Boolean(rec.freshness?.canPresentAsCurrentVerified);
                  const safeUrl = safeHttpUrl(rec.source?.url);

                  return (
                    <article key={rec.id} className="fpr-source-card">
                      <div className="fpr-row-between">
                        <div className="fpr-badge-row">
                          <span className="fpr-badge-tier">{rec.authorityLevel.toUpperCase()}</span>
                          <span className="fpr-code-pill">{rec.id}</span>
                          <span
                            className={`fpr-badge-status ${
                              isStale
                                ? 'fpr-status-stale'
                                : `fpr-status-${rec.verificationStatus}`
                            }`}
                          >
                            {isStale
                              ? `STALE · ${rec.freshness.label}`
                              : VERIFICATION_STATUS_LABELS[rec.verificationStatus]}
                          </span>
                        </div>
                        <span className="fpr-muted">v{rec.recordVersion}</span>
                      </div>

                      <h3>{rec.title}</h3>
                      <p className="fpr-cite">
                        <strong>Issuing authority:</strong> {rec.source?.issuingAuthority} ·{' '}
                        <strong>Jurisdiction:</strong> {rec.source?.jurisdiction} ·{' '}
                        <strong>Published:</strong>{' '}
                        {rec.source?.publicationDate || 'Publication date unavailable'} ·{' '}
                        <strong>Last verified:</strong> {rec.source?.lastVerifiedDate}
                      </p>

                      {isStale && (
                        <div className="fpr-banner fpr-banner-danger" role="note">
                          <AlertTriangle size={15} aria-hidden="true" />{' '}
                          <strong>Stale record warning:</strong> This record has exceeded its
                          freshness window ({rec.freshness?.maxAgeDays} days) and is blocked from
                          being presented as a current verified fact. Confirm directly with the
                          issuing authority.
                        </div>
                      )}

                      <p>
                        <strong>Official requirement / scope:</strong> {rec.officialRequirement}
                      </p>
                      <p className="fpr-muted">
                        <strong>Explanatory planning tip (non-statutory):</strong>{' '}
                        {rec.explanatoryTip}
                      </p>
                      <p className="fpr-muted">
                        <strong>Maintainer note:</strong> {rec.maintainerNote}
                      </p>
                      <p className="fpr-muted">
                        <strong>Scope limitation:</strong> {rec.limitationNotice}
                      </p>

                      <div className="fpr-row-between">
                        {safeUrl && canVerify ? (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="fpr-ext-link"
                          >
                            Open {rec.source?.title} (leaves Civic Help Setu){' '}
                            <ExternalLink size={14} aria-hidden="true" />
                          </a>
                        ) : safeUrl ? (
                          <span className="fpr-muted">
                            Reference link (confirm current status on authority portal):{' '}
                            <a href={safeUrl} target="_blank" rel="noopener noreferrer">
                              {rec.source?.title} (leaves Civic Help Setu)
                            </a>
                          </span>
                        ) : (
                          <span className="fpr-muted">
                            Official URL unavailable locally — confirm on your State/ULB portal.
                          </span>
                        )}

                        <button
                          type="button"
                          className="fpr-btn fpr-btn-ghost"
                          onClick={() => {
                            setSubmissionKind('source_correction');
                            setAppealTarget('source_record');
                            setCorrectionRecordId(rec.id);
                            setAnnouncement(`Selected ${rec.id} for source correction feedback.`);
                          }}
                        >
                          <Flag size={14} aria-hidden="true" /> Flag issue
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className="fpr-card fpr-stack" aria-labelledby="fpr-appeal-heading">
            <h2 id="fpr-appeal-heading">
              <Flag size={18} aria-hidden="true" /> Request source correction or appeal classification
            </h2>
            <p className="fpr-muted">
              Report broken links, wrong jurisdiction mappings, stale entries, or appeal an
              automated authority/detour evaluation cue. Do not include personal details, Aadhaar, or
              phone numbers.
            </p>

            <form onSubmit={handleCorrectionSubmit} className="fpr-stack">
              <div className="fpr-grid-2">
                <div>
                  <label htmlFor="fpr-corr-kind">Request type</label>
                  <select
                    id="fpr-corr-kind"
                    value={submissionKind}
                    onChange={(e) => setSubmissionKind(e.target.value)}
                  >
                    {SUBMISSION_KINDS.map((kind) => (
                      <option key={kind} value={kind}>
                        {SUBMISSION_KIND_LABELS[kind]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="fpr-corr-target">Target scope</label>
                  <select
                    id="fpr-corr-target"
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
              </div>

              <div className="fpr-grid-2">
                {submissionKind === 'source_correction' && (
                  <div>
                    <label htmlFor="fpr-corr-rec">Catalog record ID</label>
                    <select
                      id="fpr-corr-rec"
                      value={correctionRecordId}
                      onChange={(e) => setCorrectionRecordId(e.target.value)}
                    >
                      {FOOTPATH_SOURCE_CATALOG.map((rec) => (
                        <option key={rec.id} value={rec.id}>
                          {rec.id} — {rec.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label htmlFor="fpr-corr-reason-select">Structured reason</label>
                  <select
                    id="fpr-corr-reason-select"
                    value={correctionReason}
                    onChange={(e) => setCorrectionReason(e.target.value)}
                  >
                    {CORRECTION_REASONS.map((rsn) => (
                      <option key={rsn} value={rsn}>
                        {CORRECTION_REASON_LABELS[rsn]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="fpr-corr-note">Non-personal explanation (required)</label>
                <textarea
                  id="fpr-corr-note"
                  rows={3}
                  required
                  minLength={8}
                  maxLength={500}
                  value={correctionNote}
                  onChange={(e) => setCorrectionNote(e.target.value)}
                  placeholder="Explain what source field, road custodian tier, or evaluation cue appears inaccurate."
                />
              </div>

              <div>
                <label htmlFor="fpr-corr-url">Suggested HTTPS official URL (optional)</label>
                <input
                  id="fpr-corr-url"
                  type="url"
                  value={correctionUrl}
                  onChange={(e) => setCorrectionUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>

              <button
                type="submit"
                className="fpr-btn fpr-btn-primary"
                disabled={correctionSubmitting}
              >
                {correctionSubmitting ? 'Sending request…' : 'Send to maintainer queue'}
              </button>
            </form>

            {correctionStatus && (
              <p
                role={correctionStatus.ok ? 'status' : 'alert'}
                aria-live="polite"
                className={`fpr-banner ${
                  correctionStatus.ok ? 'fpr-banner-success' : 'fpr-banner-danger'
                }`}
              >
                {correctionStatus.text}
              </p>
            )}
          </section>

          <FootpathSourceReviewQueue onCatalogUpdated={refreshCatalog} />
        </div>
      )}

      {/* TAB 3: Private Evidence & Checklist */}
      {activeTab === 'evidence' && (
        <div
          id="fpr-panel-evidence"
          role="tabpanel"
          aria-labelledby="fpr-tab-evidence"
          className="fpr-stack"
        >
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
            onDownloadJson={() => {
              const verifiedRefs = catalogRecords
                .filter((r) => r.freshness?.canPresentAsCurrentVerified)
                .map((r) => `${r.id}: ${r.source.title} (${r.source.url})`);
              const json = buildJsonChecklistExport({
                caseForm,
                checkedIds,
                evidenceItems,
                references: verifiedRefs,
              });
              triggerSafeDownload(
                json,
                'footpath-resolution-checklist.json',
                'application/json;charset=utf-8'
              );
              setAnnouncement('Downloaded private JSON checklist backup.');
            }}
            onImportJson={handleImportJson}
            onClearDraft={handleClearDraft}
            statusNotice={announcement}
            lowBandwidth={lowBandwidth}
          />
        </div>
      )}

      {/* TAB 4: Editable Summary & Export */}
      {activeTab === 'summary' && (
        <div
          id="fpr-panel-summary"
          role="tabpanel"
          aria-labelledby="fpr-tab-summary"
          className="fpr-stack"
        >
          <section className="fpr-card fpr-stack" aria-labelledby="fpr-summary-heading">
            <h2 id="fpr-summary-heading">Review &amp; edit summary before copying or exporting</h2>
            <p className="fpr-muted">
              Generated summaries include your issue category, schematic main/detour observations,
              dates, evidence metadata inventory, and current verified official sources. Edit freely
              and confirm review before copying, downloading, or printing.
            </p>

            {!evaluation.valid && (
              <div role="alert" className="fpr-banner fpr-banner-danger">
                Fix the validation issues in Tab 1 first: {evaluation.validationErrors.join(' ')}
              </div>
            )}
            {summaryPiiCheck.hasSensitive && (
              <div role="alert" className="fpr-banner fpr-banner-danger">
                Remove personal identifiers ({summaryPiiCheck.hits.map((h) => h.label).join(', ')})
                from your edited summary before copying or downloading.
              </div>
            )}

            <div className="fpr-stack">
              <label htmlFor="fpr-editable-summary">Editable observation summary</label>
              <textarea
                id="fpr-editable-summary"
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
                  className="fpr-btn fpr-btn-ghost"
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

            <div className="fpr-confirm-box">
              <label htmlFor="fpr-review-confirm" className="fpr-check-label">
                <input
                  id="fpr-review-confirm"
                  type="checkbox"
                  checked={reviewConfirmed}
                  disabled={!evaluation.valid || summaryPiiCheck.hasSensitive}
                  onChange={(e) => setReviewConfirmed(e.target.checked)}
                />
                <span>
                  <CheckCircle2 size={15} aria-hidden="true" /> I reviewed this summary, verified
                  the source citations, and removed any personal identifying information.
                </span>
              </label>
            </div>

            <div className="fpr-btn-row fpr-no-print">
              <button
                type="button"
                className="fpr-btn fpr-btn-primary"
                disabled={!summaryAllowed}
                onClick={handleCopySummary}
              >
                <Copy size={15} aria-hidden="true" /> Copy reviewed summary
              </button>
              <button
                type="button"
                className="fpr-btn fpr-btn-secondary"
                disabled={!summaryAllowed}
                onClick={() => {
                  triggerSafeDownload(
                    activeSummaryText,
                    'footpath-resolution-summary.txt',
                    'text/plain;charset=utf-8'
                  );
                  setAnnouncement('Downloaded reviewed footpath observation summary (.txt).');
                }}
              >
                <Download size={15} aria-hidden="true" /> Download summary (.txt)
              </button>
              <button
                type="button"
                className="fpr-btn fpr-btn-ghost"
                disabled={!summaryAllowed}
                onClick={() => window.print()}
              >
                <Printer size={15} aria-hidden="true" /> Print summary
              </button>
            </div>

            <div className="fpr-banner fpr-banner-caution" role="note">
              <ShieldAlert size={16} aria-hidden="true" />{' '}
              <strong>Official submission happens outside Civic Help Setu:</strong> Open the
              responsible municipal, PWD, or state portal in Tab 2 to submit your complaint directly
              and keep your acknowledgement number privately.
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
