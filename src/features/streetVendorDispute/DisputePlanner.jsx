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
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Store,
} from 'lucide-react';
import { LanguageContext } from '../../context/LanguageContext';
import { useOptionalAuth } from '../../context/AuthContext';
import UntranslatedBadge from '../../components/common/UntranslatedBadge';
import {
  AUTHORITY_LEVELS,
  AUTHORITY_LEVEL_LABELS,
  CORRECTION_REASONS,
  CORRECTION_REASON_LABELS,
  DISPUTE_ISSUE_LABELS,
  DISPUTE_ISSUE_TYPES,
  DISPUTE_TARGETS,
  DISPUTE_TARGET_LABELS,
  EVIDENCE_CHECKLIST_TAGS,
  EVIDENCE_CHECKLIST_TAG_LABELS,
  JOURNEY_STATES,
  JOURNEY_STATE_LABELS,
  LOCAL_BODY_LABELS,
  LOCAL_BODY_OPTIONS,
  NOTICE_STATUS_LABELS,
  NOTICE_STATUS_OPTIONS,
  PRIVACY_AND_BOUNDARY_NOTICES,
  RECORD_CATEGORIES,
  RECORD_CATEGORY_LABELS,
  SORT_OPTIONS,
  SORT_OPTION_LABELS,
  SUBMISSION_KINDS,
  SUBMISSION_KIND_LABELS,
  SURVEY_RECORD_STATES,
  SURVEY_RECORD_STATE_LABELS,
  USER_PERSONAS_AND_BOUNDARIES,
  VENDOR_CATEGORIES,
  VENDOR_CATEGORY_LABELS,
  VENDOR_TERMINOLOGY_GLOSSARY,
  VENDING_ZONE_CLASSIFICATIONS,
  VENDING_ZONE_LABELS,
  VERIFICATION_STATUSES,
  VERIFICATION_STATUS_LABELS,
} from '../../constants/streetVendorDispute';
import {
  VENDOR_DISPUTE_SOURCE_CATALOG,
  VENDOR_DISPUTE_SUPPORTED_STATES,
} from '../../data/streetVendorDisputeCatalog';
import {
  evaluateVendorDisputePlan,
  generateVendorDisputeSummary,
  getVendorDisputeCatalog,
  scanForSensitiveInput,
  searchVendorRecords,
} from '../../services/streetVendorDisputeEngine';
import {
  buildJsonChecklistExport,
  clearPrivateDraft,
  getActorDraftScope,
  loadPrivateDraft,
  parseChecklistImport,
  revokeEvidencePreviewUrls,
  savePrivateDraft,
  triggerSafeDownload,
  validateAndPrepareEvidenceFile,
} from '../../services/streetVendorDisputeEvidenceService';
import {
  fetchVendorDisputeCatalog,
  submitVendorDisputeCorrection,
} from '../../services/streetVendorDisputeClient';
import { safeHttpUrl } from '../../utils/safeContent';
import DisputeChecklist from './DisputeChecklist';
import VendorSourceReviewQueue from './VendorSourceReviewQueue';
import './disputePlanner.css';

const TABS = [
  { id: 'builder', key: 'streetVendorDispute.tabs.builder', fallback: '1. Records & Authority Map' },
  { id: 'sources', key: 'streetVendorDispute.tabs.sources', fallback: '2. Official Sources & Disputes' },
  { id: 'evidence', key: 'streetVendorDispute.tabs.evidence', fallback: '3. Private Evidence & Checklist' },
  { id: 'summary', key: 'streetVendorDispute.tabs.summary', fallback: '4. Editable Summary & Export' },
];

const STATE_OPTIONS = [...VENDOR_DISPUTE_SUPPORTED_STATES, 'Other / Unlisted State or UT'];

const INITIAL_FORM = {
  state: 'Delhi',
  localBodyType: 'unknown',
  issueType: 'not_selected',
  vendorCategory: 'not_recorded',
  zoneClassification: 'unknown',
  surveyRecordState: 'unknown',
  noticeStatus: 'none_received',
  svanidhiLorUsedAsCov: false,
  journeyState: 'preparing_records',
  surveyDate: '',
  noticeDate: '',
  relocationDate: '',
  seizureDate: '',
  followupDate: '',
  wardOrMarketLabel: '',
  evidenceTags: [],
  userNotes: '',
};

const INITIAL_FILTERS = {
  query: '',
  state: '',
  authorityLevel: '',
  category: '',
  issueType: '',
  recordId: '',
  verificationStatus: '',
  freshnessState: '',
  sortBy: 'relevance',
};

function renderStatusBadge(record) {
  if (record.canPresentAsCurrentVerified) {
    return (
      <span className="svd-pill svd-badge-verified">
        <CheckCircle2 size={14} aria-hidden="true" /> Verified current
      </span>
    );
  }
  if (record.freshness?.isStale) {
    return (
      <span className="svd-pill svd-badge-danger">
        <AlertTriangle size={14} aria-hidden="true" /> Stale ({record.freshness.freshnessState}) — re-verify
      </span>
    );
  }
  if (['conflicting', 'missing', 'unsupported'].includes(record.verificationStatus)) {
    return (
      <span className="svd-pill svd-badge-danger">
        <ShieldAlert size={14} aria-hidden="true" />{' '}
        {VERIFICATION_STATUS_LABELS[record.verificationStatus]}
      </span>
    );
  }
  return (
    <span className="svd-pill svd-badge-warn">
      <AlertTriangle size={14} aria-hidden="true" />{' '}
      {VERIFICATION_STATUS_LABELS[record.verificationStatus] || record.verificationStatus}
    </span>
  );
}

export default function DisputePlanner({ initialLiveState = 'auto' }) {
  const auth = useOptionalAuth();
  const user = auth?.user || null;
  const actorScope = getActorDraftScope(user);

  return (
    <DisputePlannerInner
      key={actorScope}
      user={user}
      initialLiveState={initialLiveState}
    />
  );
}

function DisputePlannerInner({ user, initialLiveState = 'auto' }) {
  const langCtx = useContext(LanguageContext);
  const initialDraft = useMemo(() => loadPrivateDraft(user), [user]);

  const t = useCallback(
    (key, fallback) => {
      if (langCtx && typeof langCtx.t === 'function') {
        const res = langCtx.t(key, fallback);
        if (res && res !== key) return res;
      }
      return fallback;
    },
    [langCtx]
  );

  const [activeTab, setActiveTab] = useState('builder');
  const [plainLanguage, setPlainLanguage] = useState(false);
  const [lowBandwidth, setLowBandwidth] = useState(false);
  const [showBoundaries, setShowBoundaries] = useState(false);

  const [caseForm, setCaseForm] = useState(() => initialDraft?.form || INITIAL_FORM);
  const [checkedIds, setCheckedIds] = useState(() => initialDraft?.checkedIds || {});
  const [evidenceItems, setEvidenceItems] = useState([]);
  const [evidenceError, setEvidenceError] = useState('');
  const [draftNotice, setDraftNotice] = useState(() =>
    initialDraft
      ? `Restored saved local draft from ${initialDraft.savedAt.slice(0, 10)} (isolated to your browser profile/account).`
      : ''
  );

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [catalogItems, setCatalogItems] = useState(() =>
    getVendorDisputeCatalog({ catalog: VENDOR_DISPUTE_SOURCE_CATALOG })
  );
  const [liveStatus, setLiveStatus] = useState(() => {
    if (initialLiveState !== 'auto') return initialLiveState;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'partial_offline';
    return 'loading';
  });
  const [liveMessage, setLiveMessage] = useState(() =>
    initialLiveState === 'auto' && typeof navigator !== 'undefined' && navigator.onLine === false
      ? 'Offline mode detected: displaying verified bundled catalog locally.'
      : ''
  );

  // Public correction / dispute form state
  const [corrKind, setCorrKind] = useState('source_correction');
  const [corrTarget, setCorrTarget] = useState('authority_mapping');
  const [corrRecordId, setCorrRecordId] = useState('CASE-CLASSIFICATION');
  const [corrReason, setCorrReason] = useState('wrong_jurisdiction_mapping');
  const [corrUrl, setCorrUrl] = useState('');
  const [corrNote, setCorrNote] = useState('');
  const [corrSubmitting, setCorrSubmitting] = useState(false);
  const [corrResult, setCorrResult] = useState(null);
  const [corrError, setCorrError] = useState('');

  // Editable summary + mandatory review gate
  const [customSummary, setCustomSummary] = useState('');
  const [summaryCustomized, setSummaryCustomized] = useState(false);
  const [reviewConfirmed, setReviewConfirmed] = useState(false);
  const [exportStatus, setExportStatus] = useState('');

  const tabRefs = useRef([]);
  const evidenceItemsRef = useRef([]);

  useEffect(() => {
    evidenceItemsRef.current = evidenceItems;
  }, [evidenceItems]);

  useEffect(() => {
    return () => {
      revokeEvidencePreviewUrls(evidenceItemsRef.current);
    };
  }, []);

  const syncCatalogAsync = useCallback(async () => {
    const res = await fetchVendorDisputeCatalog();
    if (Array.isArray(res?.items) && res.items.length > 0) {
      setCatalogItems(res.items);
    }
    if (res?.liveReviewStatus === 'connected') {
      setLiveStatus('ready');
      setLiveMessage('Synced with live maintainer review status.');
    } else {
      setLiveStatus('partial_offline');
      setLiveMessage('Live review database unavailable; showing bundled multi-state catalog.');
    }
  }, []);

  const handleRetrySync = useCallback(async () => {
    if (initialLiveState !== 'auto') return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setLiveStatus('partial_offline');
      setLiveMessage('Offline mode detected: displaying verified bundled catalog locally.');
      return;
    }
    setLiveStatus('loading');
    setLiveMessage('');
    try {
      await syncCatalogAsync();
    } catch (err) {
      if (err?.status >= 500) {
        setLiveStatus('server_error');
        setLiveMessage(`Server review service returned HTTP ${err.status}; bundled catalog remains usable.`);
      } else {
        setLiveStatus('network_error');
        setLiveMessage('Unable to reach live review sync; bundled catalog remains usable offline.');
      }
    }
  }, [initialLiveState, syncCatalogAsync]);

  useEffect(() => {
    if (initialLiveState !== 'auto') return undefined;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return undefined;
    let active = true;
    (async () => {
      try {
        const res = await fetchVendorDisputeCatalog();
        if (!active) return;
        if (Array.isArray(res?.items) && res.items.length > 0) {
          setCatalogItems(res.items);
        }
        if (res?.liveReviewStatus === 'connected') {
          setLiveStatus('ready');
          setLiveMessage('Synced with live maintainer review status.');
        } else {
          setLiveStatus('partial_offline');
          setLiveMessage('Live review database unavailable; showing bundled multi-state catalog.');
        }
      } catch (err) {
        if (!active) return;
        if (err?.status >= 500) {
          setLiveStatus('server_error');
          setLiveMessage(`Server review service returned HTTP ${err.status}; bundled catalog remains usable.`);
        } else {
          setLiveStatus('network_error');
          setLiveMessage('Unable to reach live review sync; bundled catalog remains usable offline.');
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [initialLiveState]);

  const planEval = useMemo(
    () => evaluateVendorDisputePlan(caseForm, { catalog: catalogItems }),
    [caseForm, catalogItems]
  );

  const searchResult = useMemo(
    () => searchVendorRecords(catalogItems, filters),
    [catalogItems, filters]
  );

  const generatedSummary = useMemo(
    () =>
      generateVendorDisputeSummary(planEval, caseForm, {
        evidenceItems,
        checkedIds,
      }),
    [planEval, caseForm, evidenceItems, checkedIds]
  );

  const editableSummary = summaryCustomized ? customSummary : generatedSummary;

  const summaryPiiScan = useMemo(() => scanForSensitiveInput(editableSummary), [editableSummary]);

  const activeFilterChips = useMemo(() => {
    const chips = [];
    if (filters.query.trim()) chips.push({ key: 'query', label: `Query: "${filters.query.trim()}"` });
    if (filters.state) chips.push({ key: 'state', label: `State: ${filters.state}` });
    if (filters.authorityLevel) chips.push({ key: 'authorityLevel', label: `Tier: ${filters.authorityLevel}` });
    if (filters.category) chips.push({ key: 'category', label: `Category: ${filters.category}` });
    if (filters.issueType) chips.push({ key: 'issueType', label: `Issue: ${filters.issueType}` });
    if (filters.verificationStatus) chips.push({ key: 'verificationStatus', label: `Status: ${filters.verificationStatus}` });
    if (filters.freshnessState) chips.push({ key: 'freshnessState', label: `Freshness: ${filters.freshnessState}` });
    return chips;
  }, [filters]);

  const handleTabKeyDown = (e, index) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = (index + 1) % TABS.length;
      setActiveTab(TABS[next].id);
      tabRefs.current[next]?.focus();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = (index - 1 + TABS.length) % TABS.length;
      setActiveTab(TABS[prev].id);
      tabRefs.current[prev]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveTab(TABS[0].id);
      tabRefs.current[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveTab(TABS[TABS.length - 1].id);
      tabRefs.current[TABS.length - 1]?.focus();
    }
  };

  const updateFormField = (field, value) => {
    setCaseForm((prev) => ({ ...prev, [field]: value }));
    setReviewConfirmed(false);
  };

  const toggleEvidenceTag = (tag) => {
    setCaseForm((prev) => {
      const exists = prev.evidenceTags.includes(tag);
      return {
        ...prev,
        evidenceTags: exists
          ? prev.evidenceTags.filter((t) => t !== tag)
          : [...prev.evidenceTags, tag],
      };
    });
  };

  const handleToggleChecklist = (id) => {
    setCheckedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSelectEvidenceFile = async (file, tag) => {
    setEvidenceError('');
    const res = await validateAndPrepareEvidenceFile(file, { tag });
    if (!res.valid) {
      setEvidenceError(res.error);
      return;
    }
    setEvidenceItems((prev) => [...prev, res.item]);
    setReviewConfirmed(false);
  };

  const handleRemoveEvidenceItem = (id) => {
    setEvidenceItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) revokeEvidencePreviewUrls([target]);
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleSaveDraft = () => {
    const res = savePrivateDraft({ form: caseForm, checkedIds, evidenceItems }, user);
    setDraftNotice(
      res.ok
        ? `Saved sanitized local draft (${res.scope}) at ${res.savedAt.slice(0, 19).replace('T', ' ')}.`
        : res.error
    );
  };

  const handleLoadDraft = () => {
    const loaded = loadPrivateDraft(user);
    if (!loaded) {
      setDraftNotice('No saved draft found for this account/guest profile.');
      return;
    }
    setCaseForm(loaded.form);
    setCheckedIds(loaded.checkedIds || {});
    setDraftNotice(`Restored local draft saved at ${loaded.savedAt.slice(0, 10)}.`);
  };

  const handleClearDraft = () => {
    clearPrivateDraft(user);
    setCaseForm(INITIAL_FORM);
    setCheckedIds({});
    revokeEvidencePreviewUrls(evidenceItems);
    setEvidenceItems([]);
    setSummaryCustomized(false);
    setReviewConfirmed(false);
    setDraftNotice('Cleared saved local draft and reset planner fields.');
  };

  const handleDownloadJson = () => {
    const verified = catalogItems.filter((r) => r.canPresentAsCurrentVerified);
    const json = buildJsonChecklistExport({
      form: caseForm,
      checkedIds,
      evidenceItems,
      verifiedSources: verified,
    });
    triggerSafeDownload('street-vendor-dispute-checklist.json', json, 'application/json');
    setDraftNotice('Downloaded sanitized checklist JSON.');
  };

  const handleImportJson = async (file) => {
    const text = await file.text();
    const res = parseChecklistImport(text);
    if (!res.ok) {
      setEvidenceError(res.error);
      return;
    }
    setEvidenceError('');
    setCaseForm(res.form);
    setCheckedIds(res.checkedIds || {});
    setDraftNotice('Restored sanitized checklist fields from JSON (external links re-attached from verified catalog).');
  };

  const handleSubmitCorrection = async (e) => {
    e.preventDefault();
    setCorrSubmitting(true);
    setCorrError('');
    setCorrResult(null);
    try {
      const res = await submitVendorDisputeCorrection({
        submissionKind: corrKind,
        appealTarget: corrTarget,
        recordId: corrRecordId,
        reason: corrReason,
        suggestedUrl: corrUrl || undefined,
        note: corrNote,
      });
      setCorrResult(res);
      setCorrNote('');
      setCorrUrl('');
    } catch (err) {
      setCorrError(err?.message || 'Unable to submit correction or dispute.');
    } finally {
      setCorrSubmitting(false);
    }
  };

  const canExport = reviewConfirmed && !summaryPiiScan.hasSensitiveData;

  const handleCopySummary = async () => {
    if (!canExport) {
      setExportStatus('Confirm review and remove any PII before copying.');
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(editableSummary);
      setExportStatus('Copied reviewed summary to clipboard.');
    } else {
      setExportStatus('Clipboard unavailable; use Download .txt or Print.');
    }
  };

  const handleDownloadSummary = () => {
    if (!canExport) {
      setExportStatus('Confirm review and remove any PII before downloading.');
      return;
    }
    triggerSafeDownload(
      `street-vendor-dispute-summary-${new Date().toISOString().slice(0, 10)}.txt`,
      editableSummary,
      'text/plain;charset=utf-8'
    );
    setExportStatus('Downloaded reviewed summary (.txt).');
  };

  const handlePrintSummary = () => {
    if (!canExport) {
      setExportStatus('Confirm review and remove any PII before printing.');
      return;
    }
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  return (
    <div className="svd-shell">
      <header className="svd-header">
        <div className="svd-top-row">
          <div>
            <p className="svd-eyebrow">
              <Store size={14} aria-hidden="true" />{' '}
              {t('streetVendorDispute.eyebrow', 'Street Vendors Act, 2014 · TVC & Zone Governance')}
            </p>
            <h1 className="svd-h1">
              {t(
                'streetVendorDispute.title',
                'Street Vendor Certificate, Vending Zone and Survey Record Dispute Planner'
              )}
            </h1>
          </div>
          <span className="svd-pill svd-badge-neutral">
            {t('streetVendorDispute.badge', 'No account required · Local-only evidence')}
          </span>
        </div>

        <p className="svd-subtitle">
          {plainLanguage
            ? t(
                'streetVendorDispute.subtitlePlain',
                'Check why your name is missing from the survey list, see how Certificate of Vending differs from a PM SVANidhi loan, strip photo location tags on your phone, and find the right municipal or committee office without filing anything here.'
              )
            : t(
                'streetVendorDispute.subtitle',
                'Organise TVC survey records, Certificate of Vending (CoV) renewals, vending-zone demarcation notices, seizure memos, and 5-tier authority routes privately without inferring eligibility or submitting applications.'
              )}
        </p>

        {langCtx && <UntranslatedBadge />}

        <div className="svd-controls-bar svd-no-print">
          <button
            type="button"
            className={`svd-btn ${plainLanguage ? 'svd-btn-primary' : ''}`}
            aria-pressed={plainLanguage}
            onClick={() => setPlainLanguage((v) => !v)}
          >
            {plainLanguage ? 'Plain language: ON' : 'Plain language mode'}
          </button>
          <button
            type="button"
            className={`svd-btn ${lowBandwidth ? 'svd-btn-primary' : ''}`}
            aria-pressed={lowBandwidth}
            onClick={() => setLowBandwidth((v) => !v)}
          >
            {lowBandwidth ? 'Low-bandwidth: ON' : 'Low-bandwidth mode'}
          </button>
          <button
            type="button"
            className="svd-btn"
            aria-expanded={showBoundaries}
            onClick={() => setShowBoundaries((v) => !v)}
          >
            Roles, outputs &amp; exclusions
          </button>
          <Link to="/services" className="svd-link">
            {t('streetVendorDispute.backServices', 'All Services')}
          </Link>
          <Link to="/street-vendor-workspace" className="svd-link">
            Existing Sec 3(3) &amp; Seizure Tool
          </Link>
          <Link to="/street-vendor-hygiene-directory" className="svd-link">
            Street Food Hygiene Directory
          </Link>
        </div>

        <div className="svd-banner svd-banner-warn" role="note">
          <strong>Important boundary:</strong> {PRIVACY_AND_BOUNDARY_NOTICES.nonSubmission}{' '}
          {PRIVACY_AND_BOUNDARY_NOTICES.nonAdjudication}
        </div>

        {showBoundaries && (
          <section className="svd-card" aria-label="User personas, roles, and exclusions">
            <h3>Personas, Entry Points, Journey States &amp; Exclusions</h3>
            <ul className="svd-evidence-list">
              {USER_PERSONAS_AND_BOUNDARIES.personas.map((p) => (
                <li key={p.role} className="svd-evidence-item">
                  <strong>{p.title}</strong>
                  <p className="svd-muted">Entry: {p.entryPoints}</p>
                  <p className="svd-muted">{p.capabilities}</p>
                </li>
              ))}
            </ul>
            <h4>Explicit exclusions</h4>
            <ul>
              {USER_PERSONAS_AND_BOUNDARIES.exclusions.map((ex) => (
                <li key={ex}>{ex}</li>
              ))}
            </ul>
          </section>
        )}
      </header>

      <div className="svd-tablist svd-no-print" role="tablist" aria-label="Planner sections">
        {TABS.map((tab, idx) => (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[idx] = el;
            }}
            id={`svd-tab-${tab.id}`}
            role="tab"
            type="button"
            className="svd-tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`svd-panel-${tab.id}`}
            tabIndex={activeTab === tab.id ? 0 : -1}
            onClick={() => setActiveTab(tab.id)}
            onKeyDown={(e) => handleTabKeyDown(e, idx)}
          >
            {t(tab.key, tab.fallback)}
          </button>
        ))}
      </div>

      {activeTab === 'builder' && (
        <section
          id="svd-panel-builder"
          role="tabpanel"
          aria-labelledby="svd-tab-builder"
          className="svd-stack"
        >
          <div className="svd-card">
            <h2>Record context &amp; dispute check</h2>
            <p className="svd-muted">{PRIVACY_AND_BOUNDARY_NOTICES.piiWarning}</p>

            <div className="svd-grid-3">
              <div className="svd-field">
                <label htmlFor="svd-state">State / Union Territory</label>
                <select
                  id="svd-state"
                  className="svd-select"
                  value={caseForm.state}
                  onChange={(e) => updateFormField('state', e.target.value)}
                >
                  {STATE_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="svd-field">
                <label htmlFor="svd-local-body">Local body / land-owning authority</label>
                <select
                  id="svd-local-body"
                  className="svd-select"
                  value={caseForm.localBodyType}
                  onChange={(e) => updateFormField('localBodyType', e.target.value)}
                >
                  {LOCAL_BODY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {LOCAL_BODY_LABELS[opt]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="svd-field">
                <label htmlFor="svd-issue">Primary issue to plan</label>
                <select
                  id="svd-issue"
                  className="svd-select"
                  value={caseForm.issueType}
                  onChange={(e) => updateFormField('issueType', e.target.value)}
                >
                  {DISPUTE_ISSUE_TYPES.map((tOpt) => (
                    <option key={tOpt} value={tOpt}>
                      {DISPUTE_ISSUE_LABELS[tOpt]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="svd-field">
                <label htmlFor="svd-vendor-cat">Vendor / certificate category</label>
                <select
                  id="svd-vendor-cat"
                  className="svd-select"
                  value={caseForm.vendorCategory}
                  onChange={(e) => updateFormField('vendorCategory', e.target.value)}
                >
                  {VENDOR_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {VENDOR_CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="svd-field">
                <label htmlFor="svd-zone">Vending zone status</label>
                <select
                  id="svd-zone"
                  className="svd-select"
                  value={caseForm.zoneClassification}
                  onChange={(e) => updateFormField('zoneClassification', e.target.value)}
                >
                  {VENDING_ZONE_CLASSIFICATIONS.map((z) => (
                    <option key={z} value={z}>
                      {VENDING_ZONE_LABELS[z]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="svd-field">
                <label htmlFor="svd-survey-state">TVC survey roll entry</label>
                <select
                  id="svd-survey-state"
                  className="svd-select"
                  value={caseForm.surveyRecordState}
                  onChange={(e) => updateFormField('surveyRecordState', e.target.value)}
                >
                  {SURVEY_RECORD_STATES.map((sr) => (
                    <option key={sr} value={sr}>
                      {SURVEY_RECORD_STATE_LABELS[sr]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="svd-field">
                <label htmlFor="svd-notice-status">Notice or detention status</label>
                <select
                  id="svd-notice-status"
                  className="svd-select"
                  value={caseForm.noticeStatus}
                  onChange={(e) => updateFormField('noticeStatus', e.target.value)}
                >
                  {NOTICE_STATUS_OPTIONS.map((n) => (
                    <option key={n} value={n}>
                      {NOTICE_STATUS_LABELS[n]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="svd-field">
                <label htmlFor="svd-journey-state">Your current preparation stage</label>
                <select
                  id="svd-journey-state"
                  className="svd-select"
                  value={caseForm.journeyState}
                  onChange={(e) => updateFormField('journeyState', e.target.value)}
                >
                  {JOURNEY_STATES.map((js) => (
                    <option key={js} value={js}>
                      {JOURNEY_STATE_LABELS[js]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="svd-field">
                <label htmlFor="svd-market-label">Market / ward description (no house or phone numbers)</label>
                <input
                  id="svd-market-label"
                  className="svd-input"
                  maxLength={160}
                  value={caseForm.wardOrMarketLabel}
                  onChange={(e) => updateFormField('wardOrMarketLabel', e.target.value)}
                  placeholder="e.g., Ward 14 Weekly Bazaar (masked)"
                />
              </div>
            </div>

            <div className="svd-grid-3">
              <div className="svd-field">
                <label htmlFor="svd-survey-date">Survey / slip date</label>
                <input
                  id="svd-survey-date"
                  type="date"
                  className="svd-input"
                  value={caseForm.surveyDate}
                  onChange={(e) => updateFormField('surveyDate', e.target.value)}
                />
              </div>
              <div className="svd-field">
                <label htmlFor="svd-notice-date">Notice / order date</label>
                <input
                  id="svd-notice-date"
                  type="date"
                  className="svd-input"
                  value={caseForm.noticeDate}
                  onChange={(e) => updateFormField('noticeDate', e.target.value)}
                />
              </div>
              <div className="svd-field">
                <label htmlFor="svd-reloc-date">Stated relocation / compliance date</label>
                <input
                  id="svd-reloc-date"
                  type="date"
                  className="svd-input"
                  value={caseForm.relocationDate}
                  onChange={(e) => updateFormField('relocationDate', e.target.value)}
                />
              </div>
              <div className="svd-field">
                <label htmlFor="svd-seizure-date">Goods detention / seizure date</label>
                <input
                  id="svd-seizure-date"
                  type="date"
                  className="svd-input"
                  value={caseForm.seizureDate}
                  onChange={(e) => updateFormField('seizureDate', e.target.value)}
                />
              </div>
              <div className="svd-field">
                <label htmlFor="svd-followup-date">Follow-up reminder date</label>
                <input
                  id="svd-followup-date"
                  type="date"
                  className="svd-input"
                  value={caseForm.followupDate}
                  onChange={(e) => updateFormField('followupDate', e.target.value)}
                />
              </div>
            </div>

            <label htmlFor="svd-svanidhi-flag" className="svd-check-label">
              <input
                id="svd-svanidhi-flag"
                type="checkbox"
                checked={caseForm.svanidhiLorUsedAsCov}
                onChange={(e) => updateFormField('svanidhiLorUsedAsCov', e.target.checked)}
              />
              <span>I was told a PM SVANidhi Letter of Recommendation (LoR) or loan slip replaces a CoV</span>
            </label>

            <fieldset className="svd-fieldset">
              <legend>Records currently held privately (check categories only)</legend>
              <div className="svd-grid-2">
                {EVIDENCE_CHECKLIST_TAGS.map((tag) => {
                  const id = `svd-evtag-${tag}`;
                  return (
                    <label key={tag} htmlFor={id} className="svd-check-label">
                      <input
                        id={id}
                        type="checkbox"
                        checked={caseForm.evidenceTags.includes(tag)}
                        onChange={() => toggleEvidenceTag(tag)}
                      />
                      <span>{EVIDENCE_CHECKLIST_TAG_LABELS[tag]}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="svd-field">
              <label htmlFor="svd-user-notes">
                User-entered observation (marked unverified; keep Aadhaar/phone/bank details out)
              </label>
              <textarea
                id="svd-user-notes"
                className="svd-textarea"
                maxLength={1000}
                value={caseForm.userNotes}
                onChange={(e) => updateFormField('userNotes', e.target.value)}
                placeholder="Write neutral facts to raise with the TVC or GRC..."
              />
            </div>

            {planEval.piiScan.hasSensitiveData && (
              <p role="alert" className="svd-banner svd-banner-danger">
                Sensitive pattern detected in notes ({planEval.piiScan.findings.map((f) => f.label).join(', ')}). Remove personal numbers before saving or exporting.
              </p>
            )}
          </div>

          <div className="svd-card">
            <h3>Neutral preparation checks &amp; timeline conflicts</h3>
            {planEval.authorityMap.warnings.map((w) => (
              <p key={w} role="alert" className="svd-banner svd-banner-warn">
                {w}
              </p>
            ))}
            {planEval.conflicts.map((c) => (
              <p key={c} role="alert" className="svd-banner svd-banner-danger">
                {c}
              </p>
            ))}
            {planEval.observations.map((o) => (
              <p key={o} className="svd-banner svd-banner-info">
                {o}
              </p>
            ))}
            {planEval.missingInputs.length > 0 && (
              <ul>
                {planEval.missingInputs.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="svd-card">
            <h3>
              <Landmark size={18} aria-hidden="true" /> State / local rule variation &amp; step-by-step authority map
            </h3>
            <div className="svd-banner svd-banner-info">
              <strong>{planEval.authorityMap.stateVariation.governingFramework}</strong>
              <p className="svd-muted">
                Variation v{planEval.authorityMap.stateVariation.variationVersion} · Status:{' '}
                {planEval.authorityMap.stateVariation.verificationStatus}
              </p>
              <p className="svd-muted">
                Survey baseline: {planEval.authorityMap.stateVariation.surveyIntervalRule}
              </p>
              <p className="svd-muted">
                Uncertainty / local note: {planEval.authorityMap.stateVariation.uncertaintyNote}
              </p>
            </div>

            <div className="svd-grid-2">
              {planEval.authorityMap.stepAuthorityMap.map((step) => (
                <article key={step.step} className="svd-source-card">
                  <strong>{step.step}</strong>
                  <span className="svd-pill svd-badge-neutral">{step.competentAuthority}</span>
                  <p className="svd-muted">{step.note}</p>
                </article>
              ))}
            </div>

            {AUTHORITY_LEVELS.map((tier) => {
              const list = planEval.authorityMap.byLevel[tier] || [];
              return (
                <div key={tier} className="svd-tier-section">
                  <h4>{AUTHORITY_LEVEL_LABELS[tier]}</h4>
                  {list.length === 0 ? (
                    <p className="svd-muted">
                      No curated local records for this tier in the selected state. Confirm directly with your municipal ULB.
                    </p>
                  ) : (
                    list.map((rec) => (
                      <div key={rec.id} className="svd-source-card">
                        <div className="svd-row-between">
                          <strong>{rec.title}</strong>
                          {renderStatusBadge(rec)}
                        </div>
                        <p className="svd-muted">
                          Authority: {rec.source.issuingAuthority} · Verified:{' '}
                          {rec.source.lastVerifiedDate || 'Unverified'}
                        </p>
                        {rec.source.url && safeHttpUrl(rec.source.url) ? (
                          <a
                            href={safeHttpUrl(rec.source.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="svd-link"
                          >
                            {rec.source.title} (leaves Civic Help Setu){' '}
                            <ExternalLink size={13} aria-hidden="true" />
                          </a>
                        ) : (
                          <p className="svd-muted">
                            No verified external portal URL recorded — confirm at the municipal / GRC counter.
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {activeTab === 'sources' && (
        <section
          id="svd-panel-sources"
          role="tabpanel"
          aria-labelledby="svd-tab-sources"
          className="svd-stack"
        >
          {liveStatus === 'loading' && (
            <p role="status" aria-live="polite" className="svd-banner svd-banner-info">
              Checking live source moderation overlay...
            </p>
          )}
          {(liveStatus === 'partial_offline' ||
            liveStatus === 'network_error' ||
            liveStatus === 'server_error') && (
            <div role="alert" className="svd-banner svd-banner-warn svd-row-between">
              <span>{liveMessage}</span>
              <button type="button" className="svd-btn" onClick={handleRetrySync}>
                <RefreshCw size={15} aria-hidden="true" /> Retry live sync
              </button>
            </div>
          )}

          <div className="svd-card">
            <div className="svd-row-between">
              <h2>Search authoritative sources &amp; rules</h2>
              <button
                type="button"
                className="svd-btn"
                onClick={() => setFilters(INITIAL_FILTERS)}
              >
                <RotateCcw size={15} aria-hidden="true" /> Reset filters
              </button>
            </div>

            <div className="svd-grid-3">
              <div className="svd-field">
                <label htmlFor="svd-q">Search keywords or ID</label>
                <input
                  id="svd-q"
                  className="svd-input"
                  value={filters.query}
                  onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
                  placeholder="e.g., survey, MCD, SVANidhi, seizure"
                />
              </div>
              <div className="svd-field">
                <label htmlFor="svd-f-state">Filter by State / UT</label>
                <select
                  id="svd-f-state"
                  className="svd-select"
                  value={filters.state}
                  onChange={(e) => setFilters((f) => ({ ...f, state: e.target.value }))}
                >
                  <option value="">All states &amp; central</option>
                  {STATE_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div className="svd-field">
                <label htmlFor="svd-f-tier">Authority tier</label>
                <select
                  id="svd-f-tier"
                  className="svd-select"
                  value={filters.authorityLevel}
                  onChange={(e) => setFilters((f) => ({ ...f, authorityLevel: e.target.value }))}
                >
                  <option value="">All tiers</option>
                  {AUTHORITY_LEVELS.map((tier) => (
                    <option key={tier} value={tier}>
                      {AUTHORITY_LEVEL_LABELS[tier]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="svd-field">
                <label htmlFor="svd-f-cat">Category</label>
                <select
                  id="svd-f-cat"
                  className="svd-select"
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
              <div className="svd-field">
                <label htmlFor="svd-f-status">Verification status</label>
                <select
                  id="svd-f-status"
                  className="svd-select"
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
              <div className="svd-field">
                <label htmlFor="svd-f-sort">Sort order</label>
                <select
                  id="svd-f-sort"
                  className="svd-select"
                  value={filters.sortBy}
                  onChange={(e) => setFilters((f) => ({ ...f, sortBy: e.target.value }))}
                >
                  {SORT_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {SORT_OPTION_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {activeFilterChips.length > 0 && (
              <div className="svd-filter-chips" aria-label="Active search filters">
                {activeFilterChips.map((chip) => (
                  <span key={chip.key} className="svd-chip">
                    {chip.label}
                  </span>
                ))}
              </div>
            )}

            <p className="svd-muted" role="status" aria-live="polite">
              Showing {searchResult.totalCount} record(s). {searchResult.rankingExplanation}
            </p>

            {searchResult.items.length === 0 ? (
              <div className="svd-banner svd-banner-warn">
                <p>No matching source records for the combined filters.</p>
                <button
                  type="button"
                  className="svd-btn"
                  onClick={() => setFilters(INITIAL_FILTERS)}
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <div className="svd-stack">
                {searchResult.items.map((rec) => (
                  <article key={rec.id} className="svd-source-card">
                    <div className="svd-row-between">
                      <div>
                        <strong>
                          [{rec.id}] {rec.title}
                        </strong>
                        <p className="svd-muted">
                          {rec.source.issuingAuthority} · {rec.source.jurisdiction}
                        </p>
                      </div>
                      {renderStatusBadge(rec)}
                    </div>

                    {!rec.canPresentAsCurrentVerified && (
                      <p className="svd-banner svd-banner-warn">
                        Do not treat as confirmed current guidance:{' '}
                        {rec.freshness?.warning ||
                          VERIFICATION_STATUS_LABELS[rec.verificationStatus] ||
                          rec.limitationNotice}
                      </p>
                    )}

                    <div className="svd-separation-grid">
                      <div className="svd-box-official">
                        <strong>Official Statutory / Notice Requirement</strong>
                        <p className="svd-muted">{rec.officialRequirement}</p>
                      </div>
                      <div className="svd-box-guidance">
                        <strong>General Explanatory Guidance (Non-Statutory)</strong>
                        <p className="svd-muted">{rec.explanatoryGuidance}</p>
                      </div>
                    </div>

                    <p className="svd-muted">
                      <strong>Why this matched:</strong> {rec.matchReasons.join(' · ')}
                    </p>
                    <p className="svd-muted">
                      Published: {rec.source.publicationDate || 'Not printed'} · Verified:{' '}
                      {rec.source.lastVerifiedDate || 'Unverified'} · Scope limit:{' '}
                      {rec.limitationNotice}
                    </p>

                    {rec.source.url && safeHttpUrl(rec.source.url) && (
                      <a
                        href={safeHttpUrl(rec.source.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="svd-link"
                      >
                        Open {rec.source.title} (leaves Civic Help Setu){' '}
                        <ExternalLink size={13} aria-hidden="true" />
                      </a>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="svd-card">
            <h3>
              <Flag size={18} aria-hidden="true" /> Report a source correction or authority-mapping dispute
            </h3>
            <p className="svd-muted">
              Public submissions are queued for maintainer review without modifying verified records
              until checked. Zero personal identifiers allowed.
            </p>
            <form onSubmit={handleSubmitCorrection} className="svd-stack">
              <div className="svd-grid-2">
                <div className="svd-field">
                  <label htmlFor="svd-corr-kind">Submission type</label>
                  <select
                    id="svd-corr-kind"
                    className="svd-select"
                    value={corrKind}
                    onChange={(e) => setCorrKind(e.target.value)}
                  >
                    {SUBMISSION_KINDS.map((k) => (
                      <option key={k} value={k}>
                        {SUBMISSION_KIND_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="svd-field">
                  <label htmlFor="svd-corr-target">Dispute area</label>
                  <select
                    id="svd-corr-target"
                    className="svd-select"
                    value={corrTarget}
                    onChange={(e) => setCorrTarget(e.target.value)}
                  >
                    {DISPUTE_TARGETS.map((dt) => (
                      <option key={dt} value={dt}>
                        {DISPUTE_TARGET_LABELS[dt]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="svd-field">
                  <label htmlFor="svd-corr-record">Catalog record</label>
                  <select
                    id="svd-corr-record"
                    className="svd-select"
                    value={corrRecordId}
                    onChange={(e) => setCorrRecordId(e.target.value)}
                  >
                    <option value="CASE-CLASSIFICATION">General jurisdiction / mapping rule</option>
                    {VENDOR_DISPUTE_SOURCE_CATALOG.map((r) => (
                      <option key={r.id} value={r.id}>
                        [{r.id}] {r.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="svd-field">
                  <label htmlFor="svd-corr-reason">Reason</label>
                  <select
                    id="svd-corr-reason"
                    className="svd-select"
                    value={corrReason}
                    onChange={(e) => setCorrReason(e.target.value)}
                  >
                    {CORRECTION_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {CORRECTION_REASON_LABELS[r]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="svd-field">
                <label htmlFor="svd-corr-url">Official HTTPS URL (optional)</label>
                <input
                  id="svd-corr-url"
                  className="svd-input"
                  value={corrUrl}
                  onChange={(e) => setCorrUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>

              <div className="svd-field">
                <label htmlFor="svd-corr-note">Factual non-PII description (min 10 chars)</label>
                <textarea
                  id="svd-corr-note"
                  className="svd-textarea"
                  value={corrNote}
                  onChange={(e) => setCorrNote(e.target.value)}
                  required
                  minLength={10}
                  maxLength={800}
                  placeholder="Describe the circular date, municipal portal change, or boundary conflict without phone/Aadhaar/names..."
                />
              </div>

              {corrError && (
                <p role="alert" className="svd-banner svd-banner-danger">
                  {corrError}
                </p>
              )}
              {corrResult && (
                <p role="status" aria-live="polite" className="svd-banner svd-banner-success">
                  Receipt: <strong>{corrResult.receiptCode}</strong> · {corrResult.message}
                </p>
              )}

              <button type="submit" className="svd-btn svd-btn-primary" disabled={corrSubmitting}>
                {corrSubmitting ? 'Submitting...' : 'Submit correction / dispute for review'}
              </button>
            </form>
          </div>

          <VendorSourceReviewQueue onCatalogUpdated={handleRetrySync} />
        </section>
      )}

      {activeTab === 'evidence' && (
        <div id="svd-panel-evidence" role="tabpanel" aria-labelledby="svd-tab-evidence">
          <DisputeChecklist
            caseForm={caseForm}
            checkedIds={checkedIds}
            onToggleCheck={handleToggleChecklist}
            evidenceItems={evidenceItems}
            evidenceError={evidenceError}
            onSelectEvidenceFile={handleSelectEvidenceFile}
            onRemoveEvidenceItem={handleRemoveEvidenceItem}
            onSaveDraft={handleSaveDraft}
            onLoadDraft={handleLoadDraft}
            onDownloadJson={handleDownloadJson}
            onImportJson={handleImportJson}
            onClearDraft={handleClearDraft}
            statusNotice={draftNotice}
            lowBandwidth={lowBandwidth}
          />
        </div>
      )}

      {activeTab === 'summary' && (
        <section
          id="svd-panel-summary"
          role="tabpanel"
          aria-labelledby="svd-tab-summary"
          className="svd-stack"
        >
          <div className="svd-card">
            <div className="svd-row-between">
              <h2>
                <ClipboardCheck size={18} aria-hidden="true" /> Editable, dated evidence &amp; action summary
              </h2>
              <button
                type="button"
                className="svd-btn"
                onClick={() => {
                  setCustomSummary('');
                  setSummaryCustomized(false);
                  setReviewConfirmed(false);
                }}
              >
                Regenerate from current entries
              </button>
            </div>

            <div className="svd-field">
              <label htmlFor="svd-summary-text">
                Review and edit your preparation summary before exporting or printing
              </label>
              <textarea
                id="svd-summary-text"
                className="svd-textarea"
                style={{ minHeight: '280px', fontFamily: 'monospace' }}
                value={editableSummary}
                onChange={(e) => {
                  setCustomSummary(e.target.value);
                  setSummaryCustomized(true);
                }}
                onCopy={(e) => {
                  if (!canExport) {
                    e.preventDefault();
                    setExportStatus('Check the confirmation box and remove any PII before copying.');
                  }
                }}
              />
            </div>

            {summaryPiiScan.hasSensitiveData && (
              <p role="alert" className="svd-banner svd-banner-danger">
                Export blocked: sensitive identifiers detected ({summaryPiiScan.findings.map((f) => f.label).join(', ')}).
              </p>
            )}

            <label htmlFor="svd-review-confirm" className="svd-check-label svd-no-print">
              <input
                id="svd-review-confirm"
                type="checkbox"
                checked={reviewConfirmed}
                onChange={(e) => setReviewConfirmed(e.target.checked)}
              />
              <span>
                I have reviewed this generated summary, verified dates/facts against my official
                notices, and removed any private identifiers I do not wish to share.
              </span>
            </label>

            <div className="svd-btn-row svd-no-print">
              <button
                type="button"
                className="svd-btn svd-btn-primary"
                disabled={!canExport}
                onClick={handleCopySummary}
              >
                <Copy size={16} aria-hidden="true" /> Copy summary
              </button>
              <button
                type="button"
                className="svd-btn"
                disabled={!canExport}
                onClick={handleDownloadSummary}
              >
                <Download size={16} aria-hidden="true" /> Download .txt
              </button>
              <button
                type="button"
                className="svd-btn"
                disabled={!canExport}
                onClick={handlePrintSummary}
              >
                <Printer size={16} aria-hidden="true" /> Print view
              </button>
            </div>

            {exportStatus && (
              <p role="status" aria-live="polite" className="svd-banner svd-banner-info">
                {exportStatus}
              </p>
            )}
          </div>

          <div className="svd-card">
            <h3>Plain-language street vending glossary</h3>
            <p className="svd-muted">{PRIVACY_AND_BOUNDARY_NOTICES.translationNotice}</p>
            <div className="svd-grid-2">
              {VENDOR_TERMINOLOGY_GLOSSARY.map((item) => (
                <article key={item.term} className="svd-source-card">
                  <strong>{item.term}</strong>
                  <p className="svd-muted">{item.plain}</p>
                  <p className="svd-muted">Statutory basis: {item.statutoryBasis}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
