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
  Pill,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { LanguageContext } from '../../context/LanguageContext';
import { useOptionalAuth } from '../../context/AuthContext';
import { getServiceFallbackStatus } from '../../utils/translationCoverage';
import UntranslatedBadge from '../../components/common/UntranslatedBadge';
import {
  APPEAL_TARGETS,
  APPEAL_TARGET_LABELS,
  AUTHORITY_LEVELS,
  AUTHORITY_LEVEL_LABELS,
  CORRECTION_REASONS,
  CORRECTION_REASON_LABELS,
  EVIDENCE_CHECKLIST_TAGS,
  FACILITY_TIERS,
  FACILITY_TIER_LABELS,
  MEDICINE_TERMINOLOGY_GLOSSARY,
  NA_ENDORSEMENT_OPTIONS,
  PRIVACY_AND_BOUNDARY_NOTICES,
  PROGRAMME_SCOPES,
  PROGRESS_STAGES,
  RECORD_CATEGORIES,
  RECORD_CATEGORY_LABELS,
  SORT_OPTIONS,
  SORT_OPTION_LABELS,
  STOCKOUT_ISSUE_LABELS,
  STOCKOUT_ISSUE_TYPES,
  SUBMISSION_KINDS,
  SUBMISSION_KIND_LABELS,
  SUBSTITUTION_OBSERVATIONS,
  USER_JOURNEY_STEPS,
  VERIFICATION_STATUSES,
  VERIFICATION_STATUS_LABELS,
} from '../../constants/medicineStockoutDirectory';
import {
  MEDICINE_STOCKOUT_SOURCE_CATALOG,
  MEDICINE_SUPPORTED_STATES,
} from '../../data/medicineStockoutDirectoryCatalog';
import {
  evaluateStockoutPlan,
  generateStockoutSummary,
  getStockoutCatalog,
  mapStockoutToAuthorities,
  scanForSensitiveInput,
  searchMedicineRecords,
} from '../../services/medicineStockoutDirectoryEngine';
import {
  buildJsonChecklistExport,
  clearPrivateDraft,
  loadPrivateDraft,
  parseChecklistImport,
  revokeEvidencePreviewUrls,
  savePrivateDraft,
  triggerSafeDownload,
  validateAndPrepareEvidenceFile,
} from '../../services/medicineStockoutDirectoryEvidenceService';
import {
  fetchStockoutCatalog,
  submitStockoutCorrection,
} from '../../services/medicineStockoutDirectoryClient';
import { safeHttpUrl } from '../../utils/safeContent';
import Checklist from './Checklist';
import MedicineSourceReviewQueue from './MedicineSourceReviewQueue';
import './navigator.css';

const TABS = [
  { id: 'builder', key: 'medicineStockout.tabs.builder', fallback: '1. Stock-Out & Authority Map' },
  { id: 'sources', key: 'medicineStockout.tabs.sources', fallback: '2. Official Sources & Appeals' },
  { id: 'evidence', key: 'medicineStockout.tabs.evidence', fallback: '3. Private Evidence & Checklist' },
  { id: 'summary', key: 'medicineStockout.tabs.summary', fallback: '4. Editable Summary & Export' },
];

const STATE_OPTIONS = [...MEDICINE_SUPPORTED_STATES, 'Other / Unlisted State or UT'];

const INITIAL_FORM = {
  state: 'Delhi',
  facilityTier: 'district_hospital',
  issueType: 'not_selected',
  programmeScope: 'General OPD / IPD (NHM FDSI)',
  substitutionObserved: 'Not applicable / not offered',
  naEndorsement: 'Not requested yet',
  progress: 'Documenting counter gap',
  prescriptionDate: '',
  visitDate: '',
  naStampDate: '',
  followupDate: '',
  facilityAlias: '',
  medicineGenericNote: '',
  evidenceTags: [],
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

  const [caseForm, setCaseForm] = useState(() => initialDraft?.caseForm || INITIAL_FORM);
  const [checkedIds, setCheckedIds] = useState(() => initialDraft?.checkedIds || {});
  const [evidenceItems, setEvidenceItems] = useState(() => initialDraft?.evidenceItems || []);
  const [evidenceError, setEvidenceError] = useState('');

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [catalogRecords, setCatalogRecords] = useState(() =>
    Array.isArray(initialRecords)
      ? initialRecords
      : getStockoutCatalog()
  );
  const [loadState, setLoadState] = useState(skipLiveFetch ? 'bundled_only' : 'loading');
  const [loadErrorMsg, setLoadErrorMsg] = useState('');
  const [announcement, setAnnouncement] = useState('');

  const [summaryDraft, setSummaryDraft] = useState('');
  const [summaryEdited, setSummaryEdited] = useState(false);
  const [reviewConfirmed, setReviewConfirmed] = useState(false);

  const [submissionKind, setSubmissionKind] = useState('source_correction');
  const [appealTarget, setAppealTarget] = useState('authority_mapping');
  const [correctionRecordId, setCorrectionRecordId] = useState(
    MEDICINE_STOCKOUT_SOURCE_CATALOG[0]?.id || 'HMS-IN-NLEM-001'
  );
  const [correctionReason, setCorrectionReason] = useState('broken_official_link');
  const [correctionNote, setCorrectionNote] = useState('');
  const [correctionUrl, setCorrectionUrl] = useState('');
  const [correctionSubmitting, setCorrectionSubmitting] = useState(false);
  const [correctionStatus, setCorrectionStatus] = useState(null);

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
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const refreshCatalog = useCallback(async () => {
    if (skipLiveFetch) {
      setLoadState('bundled_only');
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setLoadState('partial_offline');
      setLoadErrorMsg(
        'Offline: showing bundled authoritative hospital medicine sources only. Live review updates will sync when reconnected.'
      );
      return;
    }
    setLoadState('loading');
    setLoadErrorMsg('');
    try {
      const data = await fetchStockoutCatalog();
      if (Array.isArray(data?.items) && data.items.length > 0) {
        setCatalogRecords(data.items);
        setLoadState(
          data.liveReviewStatus === 'live' ? 'ready' : 'partial_offline'
        );
        if (data.liveReviewStatus && data.liveReviewStatus !== 'live') {
          setLoadErrorMsg(
            'Live maintainer review overlay is currently unavailable; showing verified bundled catalog.'
          );
        }
      } else {
        setLoadState('partial_offline');
        setLoadErrorMsg('Live catalog returned empty data; keeping bundled verified records.');
      }
    } catch (err) {
      if (err?.status >= 500) {
        setLoadState('server_error');
        setLoadErrorMsg(
          `Server error (${err.status}): live review queue could not be reached. Bundled authoritative sources remain usable offline.`
        );
      } else {
        setLoadState('network_error');
        setLoadErrorMsg(
          'Network error reaching live catalog overlay. Bundled authoritative sources remain usable below.'
        );
      }
    }
  }, [skipLiveFetch]);

  useEffect(() => {
    let active = true;
    const syncInitial = async () => {
      if (skipLiveFetch) {
        if (active) setLoadState('bundled_only');
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        if (active) {
          setLoadState('partial_offline');
          setLoadErrorMsg(
            'Offline: showing bundled authoritative hospital medicine sources only. Live review updates will sync when reconnected.'
          );
        }
        return;
      }
      try {
        const data = await fetchStockoutCatalog();
        if (!active) return;
        if (Array.isArray(data?.items) && data.items.length > 0) {
          setCatalogRecords(data.items);
          setLoadState(data.liveReviewStatus === 'live' ? 'ready' : 'partial_offline');
          if (data.liveReviewStatus && data.liveReviewStatus !== 'live') {
            setLoadErrorMsg(
              'Live maintainer review overlay is currently unavailable; showing verified bundled catalog.'
            );
          }
        } else {
          setLoadState('partial_offline');
          setLoadErrorMsg('Live catalog returned empty data; keeping bundled verified records.');
        }
      } catch (err) {
        if (!active) return;
        if (err?.status >= 500) {
          setLoadState('server_error');
          setLoadErrorMsg(
            `Server error (${err.status}): live review queue could not be reached. Bundled authoritative sources remain usable offline.`
          );
        } else {
          setLoadState('network_error');
          setLoadErrorMsg(
            'Network error reaching live catalog overlay. Bundled authoritative sources remain usable below.'
          );
        }
      }
    };
    void syncInitial();
    return () => {
      active = false;
    };
  }, [skipLiveFetch]);

  const evaluation = useMemo(() => evaluateStockoutPlan(caseForm), [caseForm]);
  const authorityMap = useMemo(
    () => mapStockoutToAuthorities(caseForm, catalogRecords),
    [caseForm, catalogRecords]
  );
  const searchResult = useMemo(
    () => searchMedicineRecords(catalogRecords, filters),
    [catalogRecords, filters]
  );

  const generatedSummary = useMemo(
    () =>
      generateStockoutSummary(
        caseForm,
        evaluation,
        evidenceItems,
        searchResult.items.length > 0 ? searchResult.items : catalogRecords
      ),
    [caseForm, evaluation, evidenceItems, searchResult.items, catalogRecords]
  );

  const activeSummaryText = summaryEdited ? summaryDraft : generatedSummary;
  const summaryPiiCheck = useMemo(
    () => scanForSensitiveInput(activeSummaryText),
    [activeSummaryText]
  );
  const summaryAllowed =
    reviewConfirmed && !evaluation.clinicalBlocked && !summaryPiiCheck.hasSensitive;

  const updateForm = (key, value) => {
    setCaseForm((prev) => ({ ...prev, [key]: value }));
    setReviewConfirmed(false);
  };

  const toggleEvidenceTag = (tag) => {
    setCaseForm((prev) => {
      const next = prev.evidenceTags.includes(tag)
        ? prev.evidenceTags.filter((item) => item !== tag)
        : [...prev.evidenceTags, tag];
      return { ...prev, evidenceTags: next };
    });
    setReviewConfirmed(false);
  };

  const handleTabKeyDown = (index, e) => {
    let nextIdx = null;
    if (e.key === 'ArrowRight') nextIdx = (index + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') nextIdx = (index - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = TABS.length - 1;
    if (nextIdx !== null) {
      e.preventDefault();
      setActiveTab(TABS[nextIdx].id);
      tabRefs.current[nextIdx]?.focus();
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
    setAnnouncement(`Added local evidence metadata for ${result.item.fileName}.`);
  };

  const handleRemoveEvidenceItem = (id) => {
    setEvidenceItems((prev) => {
      const removed = prev.filter((item) => item.id === id);
      revokeEvidencePreviewUrls(removed);
      return prev.filter((item) => item.id !== id);
    });
    setReviewConfirmed(false);
    setAnnouncement('Removed local evidence metadata item.');
  };

  const handleSaveDraft = () => {
    const res = savePrivateDraft(userId, { caseForm, checkedIds, evidenceItems });
    if (!res.ok) {
      setEvidenceError(res.error);
      setAnnouncement(res.error);
      return;
    }
    setEvidenceError('');
    setAnnouncement('Private draft saved locally in this browser (isolated per user).');
  };

  const handleClearDraft = () => {
    clearPrivateDraft(userId);
    revokeEvidencePreviewUrls(evidenceItems);
    setCaseForm(INITIAL_FORM);
    setCheckedIds({});
    setEvidenceItems([]);
    setSummaryEdited(false);
    setSummaryDraft('');
    setReviewConfirmed(false);
    setEvidenceError('');
    setAnnouncement('Cleared private local draft.');
  };

  const handleImportJson = async (file) => {
    setEvidenceError('');
    try {
      const text = await file.text();
      const parsed = parseChecklistImport(text);
      if (!parsed.ok) {
        setEvidenceError(parsed.error);
        setAnnouncement(parsed.error);
        return;
      }
      setCaseForm(parsed.payload.caseForm);
      setCheckedIds(parsed.payload.checkedIds);
      setEvidenceItems(parsed.payload.evidenceItems);
      setReviewConfirmed(false);
      setAnnouncement('Restored sanitized checklist JSON draft locally.');
    } catch {
      setEvidenceError('Unable to read checklist JSON file.');
    }
  };

  const handleCopySummary = async () => {
    if (!summaryAllowed) return;
    try {
      await navigator.clipboard.writeText(activeSummaryText);
      setAnnouncement('Copied reviewed stock-out summary to clipboard.');
    } catch {
      setAnnouncement('Clipboard copy failed; download the .txt summary instead.');
    }
  };

  const handleCorrectionSubmit = async (e) => {
    e.preventDefault();
    setCorrectionSubmitting(true);
    setCorrectionStatus(null);
    try {
      const res = await submitStockoutCorrection({
        submissionKind,
        appealTarget: submissionKind === 'classification_appeal' ? appealTarget : undefined,
        recordId: submissionKind === 'source_correction' ? correctionRecordId : undefined,
        reason: correctionReason,
        state: caseForm.state,
        proposedUrl: correctionUrl || undefined,
        note: correctionNote,
      });
      setCorrectionStatus({
        ok: true,
        text: `Submitted for maintainer review. Receipt: ${res.receiptCode}. ${res.message || ''}`,
      });
      setCorrectionNote('');
      setCorrectionUrl('');
      setAnnouncement(`Submitted correction/appeal receipt ${res.receiptCode}.`);
    } catch (err) {
      setCorrectionStatus({
        ok: false,
        text: err?.message || 'Could not submit correction or appeal right now.',
      });
    } finally {
      setCorrectionSubmitting(false);
    }
  };

  return (
    <main className="hms-root" aria-labelledby="hms-page-title">
      <div className="hms-top-nav hms-no-print">
        <div className="hms-nav-links">
          <Link to="/services" className="hms-back-link">
            ← {t('medicineStockout.backServices', 'All Services')}
          </Link>
          <Link to="/medicine-price-control" className="hms-back-link">
            {t('medicineStockout.priceControlLink', 'Medicine Price-Control Comparison')}
          </Link>
          <Link to="/hospital-grievance-escalation" className="hms-back-link">
            {t('medicineStockout.grievanceGuideLink', 'Hospital Grievance Guide')}
          </Link>
          <Link to="/patient-rights-workflow" className="hms-back-link">
            {t('medicineStockout.patientRightsLink', 'Patient Rights & Records')}
          </Link>
        </div>

        <div className="hms-mode-controls">
          <button
            type="button"
            className="hms-toggle-pill"
            aria-pressed={plainMode}
            onClick={() => {
              setPlainMode((prev) => !prev);
              setAnnouncement(`Switched to ${!plainMode ? 'plain-language' : 'detailed'} mode.`);
            }}
          >
            {plainMode ? 'Plain language: On' : 'Plain language: Off'}
          </button>
          <button
            type="button"
            className="hms-toggle-pill"
            aria-pressed={lowBandwidth}
            onClick={() => {
              setLowBandwidth((prev) => !prev);
              setAnnouncement(`Low-bandwidth text mode ${!lowBandwidth ? 'enabled' : 'disabled'}.`);
            }}
          >
            {lowBandwidth ? 'Low-bandwidth mode: On' : 'Low-bandwidth mode: Off'}
          </button>
        </div>
      </div>

      <header className="hms-hero">
        <p className="hms-eyebrow">
          <Pill size={15} aria-hidden="true" />{' '}
          {t('medicineStockout.eyebrow', 'Public Hospital Pharmacy & Essential Medicine Access')}
          <span className="hms-badge">
            {t('medicineStockout.badge', 'No account required · Non-clinical boundary')}
          </span>
        </p>
        <h1 id="hms-page-title">
          {t(
            'medicineStockout.title',
            'Public Hospital Essential Medicine Stock-Out Reporting & Substitution Guidance Directory'
          )}
        </h1>
        <p className="hms-subtitle">
          {plainMode
            ? t(
                'medicineStockout.subtitlePlain',
                'Document missing hospital medicines safely on your device, keep clinical drug-substitution choices strictly with your prescribing doctor, verify Central, State, District, Municipal, and Hospital grievance routes, and prepare a redacted summary without storing patient data.'
              )
            : t(
                'medicineStockout.subtitle',
                'Document public hospital medicine unavailability, separate hospital pharmacy stock status from prescriber-only clinical substitution decisions, verify multi-state procurement and grievance channels across 5 authority tiers, and prepare privacy-preserving evidence summaries.'
              )}
        </p>
        {langCtx && <UntranslatedBadge />}
        {fallbackStatus && fallbackStatus.isFallback && (
          <p className="hms-muted">
            UI labels adapt to your selected language; authoritative statutory rules and portal
            citations remain in English so legal and procurement details are never machine-altered.
          </p>
        )}
      </header>

      <div className="hms-banner hms-banner-danger" role="note">
        <ShieldAlert size={18} aria-hidden="true" />
        <div>
          <strong>Clinical substitution &amp; submission boundary:</strong>{' '}
          {PRIVACY_AND_BOUNDARY_NOTICES.nonClinicalBoundary}{' '}
          {PRIVACY_AND_BOUNDARY_NOTICES.noSubmissionGuarantee}
        </div>
      </div>

      <ol className="hms-journey-strip" aria-label="User journey stages">
        {USER_JOURNEY_STEPS.map((item) => (
          <li key={item.step} className="hms-journey-step">
            <span className="hms-step-num">Step {item.step}</span>
            <strong>{item.title}</strong>
            <span className="hms-muted">{item.detail}</span>
          </li>
        ))}
      </ol>

      <div className="hms-sr-live" role="status" aria-live="polite">
        {announcement}
      </div>

      <div className="hms-tablist" role="tablist" aria-label="Medicine stock-out directory workspace sections">
        {TABS.map((tab, idx) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              id={`hms-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`hms-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              className={`hms-tab-btn ${selected ? 'is-active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(idx, e)}
            >
              {t(tab.key, tab.fallback)}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Stock-Out Intake & 5-Tier Authority Map */}
      {activeTab === 'builder' && (
        <div
          id="hms-panel-builder"
          role="tabpanel"
          aria-labelledby="hms-tab-builder"
          className="hms-stack"
        >
          <section className="hms-card hms-stack" aria-labelledby="hms-intake-heading">
            <h2 id="hms-intake-heading">
              <ClipboardCheck size={18} aria-hidden="true" /> Document medicine unavailability &amp;
              substitution context (private &amp; local)
            </h2>
            <p className="hms-muted">{PRIVACY_AND_BOUNDARY_NOTICES.piiMinimization}</p>

            <div className="hms-grid-3">
              <div>
                <label htmlFor="hms-state">State / Union Territory</label>
                <select
                  id="hms-state"
                  value={caseForm.state}
                  onChange={(e) => updateForm('state', e.target.value)}
                >
                  {STATE_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="hms-facility-tier">Hospital tier / governing authority</label>
                <select
                  id="hms-facility-tier"
                  value={caseForm.facilityTier}
                  onChange={(e) => updateForm('facilityTier', e.target.value)}
                >
                  {FACILITY_TIERS.map((tier) => (
                    <option key={tier} value={tier}>
                      {FACILITY_TIER_LABELS[tier]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="hms-programme-scope">Health programme counter</label>
                <select
                  id="hms-programme-scope"
                  value={caseForm.programmeScope}
                  onChange={(e) => updateForm('programmeScope', e.target.value)}
                >
                  {PROGRAMME_SCOPES.map((scope) => (
                    <option key={scope} value={scope}>
                      {scope}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="hms-grid-2">
              <div>
                <label htmlFor="hms-issue-type">Primary stock-out / counter category</label>
                <select
                  id="hms-issue-type"
                  value={caseForm.issueType}
                  onChange={(e) => updateForm('issueType', e.target.value)}
                >
                  {STOCKOUT_ISSUE_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {STOCKOUT_ISSUE_LABELS[type]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="hms-substitution-obs">Substitution / brand variance observed</label>
                <select
                  id="hms-substitution-obs"
                  value={caseForm.substitutionObserved}
                  onChange={(e) => updateForm('substitutionObserved', e.target.value)}
                >
                  {SUBSTITUTION_OBSERVATIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="hms-grid-2">
              <div>
                <label htmlFor="hms-na-status">NA (Not Available) endorsement status</label>
                <select
                  id="hms-na-status"
                  value={caseForm.naEndorsement}
                  onChange={(e) => updateForm('naEndorsement', e.target.value)}
                >
                  {NA_ENDORSEMENT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="hms-progress">Current preparation stage</label>
                <select
                  id="hms-progress"
                  value={caseForm.progress}
                  onChange={(e) => updateForm('progress', e.target.value)}
                >
                  {PROGRESS_STAGES.map((stage) => (
                    <option key={stage} value={stage}>
                      {stage}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="hms-grid-2">
              <div>
                <label htmlFor="hms-rx-date">Prescription date (optional)</label>
                <input
                  id="hms-rx-date"
                  type="date"
                  value={caseForm.prescriptionDate}
                  onChange={(e) => updateForm('prescriptionDate', e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="hms-visit-date">Pharmacy counter visit date (optional)</label>
                <input
                  id="hms-visit-date"
                  type="date"
                  value={caseForm.visitDate}
                  onChange={(e) => updateForm('visitDate', e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="hms-na-date">NA endorsement date (optional)</label>
                <input
                  id="hms-na-date"
                  type="date"
                  value={caseForm.naStampDate}
                  onChange={(e) => updateForm('naStampDate', e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="hms-followup-date">Follow-up / escalation date (optional)</label>
                <input
                  id="hms-followup-date"
                  type="date"
                  value={caseForm.followupDate}
                  onChange={(e) => updateForm('followupDate', e.target.value)}
                />
              </div>
            </div>

            <div className="hms-grid-2">
              <div>
                <label htmlFor="hms-facility-alias">Hospital / counter alias (no patient UHID)</label>
                <input
                  id="hms-facility-alias"
                  type="text"
                  maxLength={100}
                  value={caseForm.facilityAlias}
                  onChange={(e) => updateForm('facilityAlias', e.target.value)}
                  placeholder="e.g., District Hospital OPD Counter 2"
                />
              </div>
              <div>
                <label htmlFor="hms-med-spec">Generic salt, strength &amp; dosage form (optional)</label>
                <input
                  id="hms-med-spec"
                  type="text"
                  maxLength={140}
                  value={caseForm.medicineGenericNote}
                  onChange={(e) => updateForm('medicineGenericNote', e.target.value)}
                  placeholder="e.g., Generic Metformin 500 mg plain tablet"
                />
              </div>
            </div>

            <fieldset className="hms-fieldset">
              <legend>Administrative evidence notes verified locally</legend>
              <div className="hms-grid-2">
                {EVIDENCE_CHECKLIST_TAGS.map((tag) => {
                  const id = `hms-tag-${tag.slice(0, 18).replace(/[^a-z0-9]/gi, '-')}`;
                  return (
                    <label key={tag} htmlFor={id} className="hms-check-label">
                      <input
                        id={id}
                        type="checkbox"
                        checked={caseForm.evidenceTags.includes(tag)}
                        onChange={() => toggleEvidenceTag(tag)}
                      />
                      <span>{tag}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div>
              <label htmlFor="hms-user-notes">
                Non-personal counter observation notes (never ask for drug substitutions or enter
                Aadhaar/ABHA/phone)
              </label>
              <textarea
                id="hms-user-notes"
                rows={3}
                maxLength={800}
                value={caseForm.userNotes}
                onChange={(e) => updateForm('userNotes', e.target.value)}
                placeholder="Describe counter window observations neutrally without patient names, UHID, diagnoses, or phone numbers."
              />
            </div>

            {(evaluation.clinicalBlocked || evaluation.hasPiiWarning) && (
              <div role="alert" className="hms-banner hms-banner-danger">
                <ShieldAlert size={18} aria-hidden="true" />
                <div>
                  <strong>Blocked or flagged input:</strong>
                  <ul className="hms-bullet-list">
                    {evaluation.warnings.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {!evaluation.clinicalBlocked &&
              !evaluation.hasPiiWarning &&
              (evaluation.warnings.length > 0 || evaluation.timelineConflicts.length > 0) && (
                <div role="note" className="hms-banner hms-banner-caution">
                  <AlertTriangle size={18} aria-hidden="true" />
                  <div>
                    <strong>Checks &amp; caveats:</strong>
                    <ul className="hms-bullet-list">
                      {[...evaluation.warnings, ...evaluation.timelineConflicts].map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

            <div className="hms-subcard hms-stack">
              <h3>Administrative next steps &amp; stock-vs-clinical distinction</h3>
              <p className="hms-muted">
                <strong>Classification note:</strong> {evaluation.neutralObservationLabel}
              </p>
              <ul className="hms-bullet-list">
                {evaluation.nextSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ul>
              <div className="hms-grid-3">
                {evaluation.boundaryDistinctions.map((item) => (
                  <div key={item.title} className="hms-mini-card">
                    <strong>{item.title}</strong>
                    <span className="hms-muted">{item.detail}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="hms-card hms-stack" aria-labelledby="hms-authority-map-heading">
            <h2 id="hms-authority-map-heading">
              <Landmark size={18} aria-hidden="true" /> Separated 5-tier authority responsibility map
            </h2>
            <p className="hms-muted">
              <strong>Primary routing cue:</strong> {authorityMap.primaryReason}
            </p>

            <div className="hms-tier-grid">
              {authorityMap.tiers.map((tier) => {
                const isPrimary = authorityMap.primaryTier === tier.level;
                return (
                  <article
                    key={tier.level}
                    className={`hms-mini-card ${isPrimary ? 'hms-tier-active' : ''}`}
                  >
                    <div className="hms-row-between">
                      <span className="hms-badge-tier">{tier.level.toUpperCase()}</span>
                      {isPrimary && (
                        <span className="hms-badge-status hms-status-verified">
                          Recommended starting tier
                        </span>
                      )}
                    </div>
                    <h3>{tier.label}</h3>
                    <p className="hms-muted">{tier.roleSummary}</p>
                    {tier.unavailableStateWarning && (
                      <p role="note" className="hms-banner hms-banner-caution">
                        {tier.unavailableStateWarning}
                      </p>
                    )}
                    {tier.records.length === 0 ? (
                      <p className="hms-muted">
                        No verified portal link bundled for this filter. Use the Official Sources tab
                        or hospital notice board.
                      </p>
                    ) : (
                      <ul className="hms-bullet-list">
                        {tier.records.slice(0, 3).map((rec) => (
                          <li key={rec.id}>
                            <code>{rec.id}</code> — {rec.title} (
                            {VERIFICATION_STATUS_LABELS[rec.verificationStatus] || rec.verificationStatus}
                            )
                          </li>
                        ))}
                      </ul>
                    )}
                  </article>
                );
              })}
            </div>
          </section>

          <details className="hms-card">
            <summary className="hms-summary-toggle">
              Plain-language glossary: EDL, formulary, NA endorsement, DVDMS &amp; substitution limits
            </summary>
            <dl className="hms-glossary">
              {MEDICINE_TERMINOLOGY_GLOSSARY.map((entry) => (
                <div key={entry.term}>
                  <dt>{entry.term}</dt>
                  <dd>{entry.plainMeaning}</dd>
                </div>
              ))}
            </dl>
          </details>
        </div>
      )}

      {/* TAB 2: Authoritative Sources, Freshness Policy & Appeals */}
      {activeTab === 'sources' && (
        <div
          id="hms-panel-sources"
          role="tabpanel"
          aria-labelledby="hms-tab-sources"
          className="hms-stack"
        >
          {loadState === 'loading' && (
            <div role="status" className="hms-banner hms-banner-info">
              <RefreshCw size={16} aria-hidden="true" /> Loading live maintainer review overlay…
            </div>
          )}

          {(!isOnline ||
            loadState === 'partial_offline' ||
            loadState === 'network_error' ||
            loadState === 'server_error') && (
            <div
              role={loadState === 'server_error' ? 'alert' : 'status'}
              className={`hms-banner ${
                loadState === 'server_error' || loadState === 'network_error'
                  ? 'hms-banner-danger'
                  : 'hms-banner-caution'
              }`}
            >
              <AlertTriangle size={18} aria-hidden="true" />
              <div className="hms-stack">
                <div>
                  {loadErrorMsg ||
                    'Offline mode active: displaying bundled authoritative sources only.'}
                </div>
                <div>
                  <button
                    type="button"
                    className="hms-btn hms-btn-secondary"
                    onClick={refreshCatalog}
                  >
                    <RefreshCw size={14} aria-hidden="true" /> Retry live sync
                  </button>
                </div>
              </div>
            </div>
          )}

          <section className="hms-card hms-stack" aria-labelledby="hms-search-heading">
            <div className="hms-row-between">
              <h2 id="hms-search-heading">
                Search official hospital medicine stock-out &amp; procurement sources
              </h2>
              <button
                type="button"
                className="hms-btn hms-btn-ghost"
                onClick={() => {
                  setFilters(INITIAL_FILTERS);
                  setAnnouncement(
                    'Reset source filters while preserving your private case draft.'
                  );
                }}
              >
                <RotateCcw size={14} aria-hidden="true" />{' '}
                {t('medicineStockout.reset', 'Reset filters')}
              </button>
            </div>

            <div className="hms-filter-grid">
              <div>
                <label htmlFor="hms-q">
                  Plain-language phrase, authority, or location
                </label>
                <input
                  id="hms-q"
                  type="search"
                  value={filters.query}
                  onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
                  placeholder="e.g., stockout, NA stamp, Jan Aushadhi, RMSCL, TNMSC, TB"
                />
              </div>
              <div>
                <label htmlFor="hms-filter-state">State / location</label>
                <select
                  id="hms-filter-state"
                  value={filters.state}
                  onChange={(e) => setFilters((f) => ({ ...f, state: e.target.value }))}
                >
                  <option value="">All states &amp; central</option>
                  {MEDICINE_SUPPORTED_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="hms-filter-tier">Authority tier</label>
                <select
                  id="hms-filter-tier"
                  value={filters.authorityLevel}
                  onChange={(e) => setFilters((f) => ({ ...f, authorityLevel: e.target.value }))}
                >
                  <option value="">All 5 tiers</option>
                  {AUTHORITY_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl.toUpperCase()} — {AUTHORITY_LEVEL_LABELS[lvl]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="hms-filter-cat">Category</label>
                <select
                  id="hms-filter-cat"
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
                <label htmlFor="hms-filter-id">Record ID</label>
                <input
                  id="hms-filter-id"
                  type="text"
                  value={filters.recordId}
                  onChange={(e) => setFilters((f) => ({ ...f, recordId: e.target.value }))}
                  placeholder="e.g., HMS-IN-NLEM-001"
                />
              </div>
              <div>
                <label htmlFor="hms-filter-status">Verification status</label>
                <select
                  id="hms-filter-status"
                  value={filters.verificationStatus}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, verificationStatus: e.target.value }))
                  }
                >
                  <option value="">All statuses</option>
                  {VERIFICATION_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {VERIFICATION_STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="hms-filter-fresh">Freshness state</label>
                <select
                  id="hms-filter-fresh"
                  value={filters.freshnessState}
                  onChange={(e) => setFilters((f) => ({ ...f, freshnessState: e.target.value }))}
                >
                  <option value="">All freshness states</option>
                  <option value="current">Current &amp; verified only</option>
                  <option value="stale">Stale (needs re-verification)</option>
                  <option value="unverified">Partial / conflicting / missing / unverified</option>
                </select>
              </div>
              <div>
                <label htmlFor="hms-sort">Deterministic ordering</label>
                <select
                  id="hms-sort"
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

            <p className="hms-muted" role="status" aria-live="polite">
              Showing {searchResult.total} of {catalogRecords.length} authoritative record(s).{' '}
              {searchResult.rankingExplanation}
            </p>

            {searchResult.items.length === 0 ? (
              <div className="hms-banner hms-banner-caution" role="status">
                <AlertTriangle size={18} aria-hidden="true" />
                <div>
                  <strong>No matching source records found.</strong> Clear or broaden one of the
                  active filters, or click Reset filters to inspect all verified Central, State,
                  District, Municipal, and Institutional entries.
                </div>
              </div>
            ) : (
              <div className="hms-source-list">
                {searchResult.items.map((rec) => {
                  const safeUrl = rec.source?.url ? safeHttpUrl(rec.source.url) : '';
                  const isStale = Boolean(rec.freshness?.isStale);
                  const canVerify = Boolean(rec.freshness?.canPresentAsCurrentVerified);
                  return (
                    <article key={rec.id} className="hms-source-card">
                      <div className="hms-row-between">
                        <div className="hms-badge-row">
                          <span className="hms-badge-tier">{rec.authorityLevel.toUpperCase()}</span>
                          <code className="hms-code-pill">{rec.id}</code>
                          <span
                            className={`hms-badge-status hms-status-${
                              isStale ? 'stale' : rec.verificationStatus
                            }`}
                          >
                            {isStale
                              ? `Stale (${rec.freshness?.ageDays ?? '?'}d > ${rec.freshness?.maxAgeDays}d)`
                              : VERIFICATION_STATUS_LABELS[rec.verificationStatus] ||
                                rec.verificationStatus}
                          </span>
                        </div>
                        <span className="hms-muted">
                          Verified: {rec.source?.lastVerifiedDate || 'Unavailable'} · Published:{' '}
                          {rec.source?.publicationDate || 'Not listed'}
                        </span>
                      </div>

                      <h3>{rec.title}</h3>
                      <p className="hms-cite">
                        <strong>Source:</strong> {rec.source?.title} ·{' '}
                        <strong>Issuing authority:</strong> {rec.source?.issuingAuthority} ·{' '}
                        <strong>Jurisdiction:</strong> {rec.source?.jurisdiction}
                      </p>

                      {isStale && (
                        <div className="hms-banner hms-banner-danger" role="note">
                          <AlertTriangle size={15} aria-hidden="true" />{' '}
                          <strong>Stale record warning:</strong> This record exceeded its{' '}
                          {rec.freshness?.maxAgeDays}-day review window and cannot be presented as
                          current verified fact. Confirm directly with the issuing authority.
                        </div>
                      )}

                      <p>
                        <strong>Official requirement / scope:</strong> {rec.officialRequirement}
                      </p>
                      <p className="hms-muted">
                        <strong>Explanatory tip (non-statutory):</strong> {rec.explanatoryTip}
                      </p>
                      {rec.communityObservation && (
                        <p className="hms-muted">
                          <strong>Community observation (unverified):</strong>{' '}
                          {rec.communityObservation}
                        </p>
                      )}
                      <p className="hms-muted">
                        <strong>Maintainer note:</strong> {rec.maintainerNote}
                      </p>
                      <p className="hms-muted">
                        <strong>Scope limitation:</strong> {rec.limitationNotice}
                      </p>

                      <div className="hms-row-between">
                        {safeUrl && canVerify ? (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hms-ext-link"
                          >
                            Open {rec.source?.title} (leaves Civic Help Setu){' '}
                            <ExternalLink size={14} aria-hidden="true" />
                          </a>
                        ) : safeUrl ? (
                          <span className="hms-muted">
                            Reference link (confirm current scope on official portal):{' '}
                            <a href={safeUrl} target="_blank" rel="noopener noreferrer">
                              {rec.source?.title} (leaves Civic Help Setu)
                            </a>
                          </span>
                        ) : (
                          <span className="hms-muted">
                            Official URL unavailable locally — verify at the treating hospital desk
                            or district notice board.
                          </span>
                        )}

                        <button
                          type="button"
                          className="hms-btn hms-btn-ghost"
                          onClick={() => {
                            setSubmissionKind('source_correction');
                            setAppealTarget('authority_mapping');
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

          <section className="hms-card hms-stack" aria-labelledby="hms-appeal-heading">
            <h2 id="hms-appeal-heading">
              <Flag size={18} aria-hidden="true" /> Request source correction or appeal classification
            </h2>
            <p className="hms-muted">
              Report broken links, wrong jurisdiction mappings, stale sources, or appeal an
              automated stock-out or substitution-boundary classification. Never include patient
              names, Aadhaar, ABHA, UHID, or phone numbers.
            </p>

            <form onSubmit={handleCorrectionSubmit} className="hms-stack">
              <div className="hms-grid-2">
                <div>
                  <label htmlFor="hms-corr-kind">Request type</label>
                  <select
                    id="hms-corr-kind"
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
                  <label htmlFor="hms-corr-target">Appeal / review target</label>
                  <select
                    id="hms-corr-target"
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

              <div className="hms-grid-2">
                {submissionKind === 'source_correction' && (
                  <div>
                    <label htmlFor="hms-corr-rec">Catalog record ID</label>
                    <select
                      id="hms-corr-rec"
                      value={correctionRecordId}
                      onChange={(e) => setCorrectionRecordId(e.target.value)}
                    >
                      {MEDICINE_STOCKOUT_SOURCE_CATALOG.map((rec) => (
                        <option key={rec.id} value={rec.id}>
                          {rec.id} — {rec.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label htmlFor="hms-corr-reason">Structured reason</label>
                  <select
                    id="hms-corr-reason"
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
                <label htmlFor="hms-corr-note">Non-personal factual explanation (required)</label>
                <textarea
                  id="hms-corr-note"
                  rows={3}
                  required
                  minLength={10}
                  maxLength={800}
                  value={correctionNote}
                  onChange={(e) => setCorrectionNote(e.target.value)}
                  placeholder="Describe which source link, state portal, or classification appears inaccurate."
                />
              </div>

              <div>
                <label htmlFor="hms-corr-url">Suggested HTTPS official URL (optional)</label>
                <input
                  id="hms-corr-url"
                  type="url"
                  value={correctionUrl}
                  onChange={(e) => setCorrectionUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>

              <button
                type="submit"
                className="hms-btn hms-btn-primary"
                disabled={correctionSubmitting}
              >
                {correctionSubmitting ? 'Sending request…' : 'Send to maintainer queue'}
              </button>
            </form>

            {correctionStatus && (
              <p
                role={correctionStatus.ok ? 'status' : 'alert'}
                aria-live="polite"
                className={`hms-banner ${
                  correctionStatus.ok ? 'hms-banner-success' : 'hms-banner-danger'
                }`}
              >
                {correctionStatus.text}
              </p>
            )}
          </section>

          <MedicineSourceReviewQueue onCatalogUpdated={refreshCatalog} />
        </div>
      )}

      {/* TAB 3: Private Evidence & Checklist */}
      {activeTab === 'evidence' && (
        <div
          id="hms-panel-evidence"
          role="tabpanel"
          aria-labelledby="hms-tab-evidence"
          className="hms-stack"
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
              const exported = buildJsonChecklistExport({
                caseForm,
                checkedIds,
                evidenceItems,
              });
              if (!exported.ok) {
                setEvidenceError(exported.error);
                setAnnouncement(exported.error);
                return;
              }
              triggerSafeDownload(
                'medicine-stockout-checklist.json',
                exported.json,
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
          id="hms-panel-summary"
          role="tabpanel"
          aria-labelledby="hms-tab-summary"
          className="hms-stack"
        >
          <section className="hms-card hms-stack" aria-labelledby="hms-summary-heading">
            <h2 id="hms-summary-heading">Review &amp; edit summary before copying or exporting</h2>
            <p className="hms-muted">
              Generated summaries include your issue category, dates, substitution-boundary
              reminders, evidence metadata inventory, and current verified official sources. Edit
              freely and confirm review before copying, downloading, or printing.
            </p>

            {evaluation.clinicalBlocked && (
              <div role="alert" className="hms-banner hms-banner-danger">
                Remove clinical substitution or dosage prompts in Tab 1 before exporting.
              </div>
            )}
            {summaryPiiCheck.hasSensitive && (
              <div role="alert" className="hms-banner hms-banner-danger">
                Remove sensitive identifiers ({summaryPiiCheck.hits.map((h) => h.label).join(', ')})
                from your edited summary before copying or downloading.
              </div>
            )}

            <div className="hms-stack">
              <label htmlFor="hms-editable-summary">
                Editable stock-out &amp; accountability summary
              </label>
              <textarea
                id="hms-editable-summary"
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
                  className="hms-btn hms-btn-ghost"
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

            <div className="hms-confirm-box">
              <label htmlFor="hms-review-confirm" className="hms-check-label">
                <input
                  id="hms-review-confirm"
                  type="checkbox"
                  checked={reviewConfirmed}
                  disabled={evaluation.clinicalBlocked || summaryPiiCheck.hasSensitive}
                  onChange={(e) => setReviewConfirmed(e.target.checked)}
                />
                <span>
                  <CheckCircle2 size={15} aria-hidden="true" /> I reviewed this summary, verified
                  the official source citations, and removed any patient identifiers or credentials.
                </span>
              </label>
            </div>

            <div className="hms-btn-row hms-no-print">
              <button
                type="button"
                className="hms-btn hms-btn-primary"
                disabled={!summaryAllowed}
                onClick={handleCopySummary}
              >
                <Copy size={15} aria-hidden="true" /> Copy reviewed summary
              </button>
              <button
                type="button"
                className="hms-btn hms-btn-secondary"
                disabled={!summaryAllowed}
                onClick={() => {
                  triggerSafeDownload(
                    'medicine-stockout-summary.txt',
                    activeSummaryText,
                    'text/plain;charset=utf-8'
                  );
                  setAnnouncement('Downloaded reviewed stock-out evidence summary (.txt).');
                }}
              >
                <Download size={15} aria-hidden="true" /> Download summary (.txt)
              </button>
              <button
                type="button"
                className="hms-btn hms-btn-ghost"
                disabled={!summaryAllowed}
                onClick={() => window.print()}
              >
                <Printer size={15} aria-hidden="true" /> Print summary
              </button>
            </div>

            <div className="hms-banner hms-banner-caution" role="note">
              <ShieldAlert size={16} aria-hidden="true" />{' '}
              <strong>Official submission happens outside Civic Help Setu:</strong> Open the
              Hospital GRO desk or verified State MSC / Health Portal / CPGRAMS link in Tab 2 to
              submit directly and save your acknowledgement number privately.
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
