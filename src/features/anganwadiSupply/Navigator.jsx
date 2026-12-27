import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  FileSearch,
  Flag,
  Landmark,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import StandardPageHeader from '../../components/common/StandardPageHeader';
import UntranslatedBadge from '../../components/common/UntranslatedBadge';
import { useLanguage } from '../../context/LanguageContext';
import { useOptionalAuth } from '../../context/AuthContext';
import { useNetwork } from '../../context/NetworkContext';
import {
  ANGANWADI_ISSUE_LABELS,
  ANGANWADI_ISSUE_TYPES,
  ANGANWADI_PROCESS_ACTORS,
  ANGANWADI_PROCESS_ACTOR_LABELS,
  ANGANWADI_PROCESS_EVENT_LIMITS,
  ANGANWADI_PROCESS_STAGES,
  ANGANWADI_PROCESS_STAGE_LABELS,
  APPEAL_TARGETS,
  APPEAL_TARGET_LABELS,
  AUTHORITY_LEVELS,
  AUTHORITY_LEVEL_LABELS,
  BENEFICIARY_GROUPS,
  BENEFICIARY_GROUP_LABELS,
  CENTRE_SERVICE_STATUS_LABELS,
  CENTRE_SERVICE_STATUS_OPTIONS,
  CORRECTION_REASONS,
  CORRECTION_REASON_LABELS,
  DEFAULT_CHECKLIST_TEMPLATE,
  EVIDENCE_POLICY,
  PRIVACY_AND_BOUNDARY_NOTICES,
  RECORD_CATEGORIES,
  RECORD_CATEGORY_LABELS,
  SCHEDULE_OBSERVATION_SOURCES,
  SCHEDULE_OBSERVATION_SOURCE_LABELS,
  SORT_OPTIONS,
  SORT_OPTION_LABELS,
  SUBMISSION_KINDS,
  SUBMISSION_KIND_LABELS,
  USER_JOURNEY_STEPS,
  VERIFICATION_STATUSES,
  VERIFICATION_STATUS_LABELS,
} from '../../constants/anganwadiSupply';
import {
  ANGANWADI_SOURCE_CATALOG,
  ANGANWADI_SUPPORTED_STATES,
} from '../../data/anganwadiSupplyCatalog';
import {
  addAnganwadiProcessEvent,
  evaluateAnganwadiObservation,
  generateAnganwadiSummary,
  getAnganwadiCatalog,
  mapAnganwadiToAuthorities,
  scanForSensitiveInput,
  searchAnganwadiRecords,
  sortAnganwadiProcessEvents,
} from '../../services/anganwadiSupplyEngine';
import {
  buildJsonChecklistExport,
  clearPrivateDraft,
  loadPrivateDraft,
  revokeEvidencePreviewUrls,
  savePrivateDraft,
  triggerSafeDownload,
  validateAndPrepareEvidenceFile,
} from '../../services/anganwadiEvidenceService';
import {
  fetchAnganwadiCatalog,
  submitAnganwadiCorrection,
} from '../../services/anganwadiSupplyClient';
import { safeHttpUrl } from '../../utils/safeContent';
import AnganwadiSourceReviewQueue from './AnganwadiSourceReviewQueue';
import './anganwadiSupply.css';

const TABS = [
  { id: 'builder', key: 'anganwadiSupplyNavigator.tabs.builder', fallback: '1. Navigator & Authority Map' },
  { id: 'sources', key: 'anganwadiSupplyNavigator.tabs.sources', fallback: '2. Official Sources & Appeals' },
  { id: 'evidence', key: 'anganwadiSupplyNavigator.tabs.evidence', fallback: '3. Private Evidence & Checklist' },
  { id: 'summary', key: 'anganwadiSupplyNavigator.tabs.summary', fallback: '4. Summary, Export & Review' },
];

const STATE_OPTIONS = [...ANGANWADI_SUPPORTED_STATES, 'Other / Unlisted State or UT'];

const INITIAL_FORM = {
  issueType: 'not_selected',
  state: 'Uttar Pradesh',
  blockOrWard: '',
  beneficiaryGroup: 'unsure',
  observationDate: '',
  scheduledDate: '',
  followUpDate: '',
  scheduleSource: 'not_checked',
  observedStatus: 'unknown',
  centreAccount: 'unknown',
  supplyNote: '',
  userNotes: '',
  processEvents: [],
};

const EMPTY_PROCESS_EVENT = {
  date: '',
  stage: 'centre_visit_noted',
  actor: 'community_member_note',
  note: '',
  relatedEventId: '',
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
} = {}) {
  const { t } = useLanguage();
  const network = useNetwork();
  const isOnline = network?.isOnline ?? true;

  const initialDraft = useMemo(() => loadPrivateDraft(userId), [userId]);

  const [activeTab, setActiveTab] = useState(initialTab);
  const [plainMode, setPlainMode] = useState(false);
  const tabRefs = useRef([]);
  const evidenceItemsRef = useRef([]);

  const [catalogRecords, setCatalogRecords] = useState(() =>
    getAnganwadiCatalog({ records: ANGANWADI_SOURCE_CATALOG })
  );
  const [catalogLoadState, setCatalogLoadState] = useState(
    skipLiveFetch ? 'partial_offline' : !isOnline ? 'partial_offline' : 'loading'
  ); // loading | live | partial_offline | network_error | server_error
  const [catalogNotice, setCatalogNotice] = useState(() =>
    !isOnline
      ? 'Offline mode: showing bundled authoritative Anganwadi source catalog; live review status is unavailable.'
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

  const [filters, setFilters] = useState({
    query: '',
    authorityLevel: '',
    state: '',
    category: '',
    recordId: '',
    verificationStatus: '',
    freshnessState: '',
    sortBy: 'relevance',
  });

  const [submissionKind, setSubmissionKind] = useState('source_correction');
  const [appealTarget, setAppealTarget] = useState('service_observation_summary');
  const [correctionRecordId, setCorrectionRecordId] = useState('AWC-IN-MWCD-001');
  const [correctionReason, setCorrectionReason] = useState('broken_official_link');
  const [correctionNote, setCorrectionNote] = useState('');
  const [correctionUrl, setCorrectionUrl] = useState('');
  const [correctionStatus, setCorrectionStatus] = useState(null);
  const [correctionSubmitting, setCorrectionSubmitting] = useState(false);

  const [processEventDraft, setProcessEventDraft] = useState(EMPTY_PROCESS_EVENT);
  const [processEventError, setProcessEventError] = useState('');

  const announce = useCallback((msg) => setAnnouncement(msg), []);

  const refreshCatalog = useCallback(async () => {
    if (!isOnline) {
      setCatalogRecords(getAnganwadiCatalog({ records: ANGANWADI_SOURCE_CATALOG }));
      setCatalogLoadState('partial_offline');
      setCatalogNotice(
        'Offline mode: showing bundled authoritative Anganwadi source catalog; live review status is unavailable.'
      );
      return;
    }
    setCatalogLoadState('loading');
    setCatalogNotice('');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const data = await fetchAnganwadiCatalog({ signal: controller.signal });
      if (Array.isArray(data?.items) && data.items.length > 0) {
        setCatalogRecords(data.items);
        setCatalogLoadState(data.liveReviewStatus === 'connected' ? 'live' : 'partial_offline');
        setCatalogNotice(
          data.liveReviewStatus === 'connected'
            ? `Loaded ${data.items.length} official source records with live review status.`
            : 'Partial data: catalog loaded, while live review overlay is currently unavailable. Confirm changes directly with the authority.'
        );
      } else {
        setCatalogRecords(getAnganwadiCatalog({ records: ANGANWADI_SOURCE_CATALOG }));
        setCatalogLoadState('partial_offline');
        setCatalogNotice(
          'Partial catalog data returned by server. Falling back to bundled authoritative baseline.'
        );
      }
    } catch (err) {
      setCatalogRecords(getAnganwadiCatalog({ records: ANGANWADI_SOURCE_CATALOG }));
      if (err?.status >= 500) {
        setCatalogLoadState('server_error');
        setCatalogNotice(
          `Server error (${err.status}) retrieving live review overlay. Retry shortly; bundled authoritative references remain available.`
        );
      } else {
        setCatalogLoadState('network_error');
        setCatalogNotice(
          'Network issue contacting live review service. Check your connection or continue using bundled local guidance.'
        );
      }
    } finally {
      clearTimeout(timer);
    }
  }, [isOnline]);

  useEffect(() => {
    if (skipLiveFetch) return undefined;
    let active = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    (async () => {
      if (!isOnline) {
        await Promise.resolve();
        if (!active) return;
        setCatalogRecords(getAnganwadiCatalog({ records: ANGANWADI_SOURCE_CATALOG }));
        setCatalogLoadState('partial_offline');
        setCatalogNotice(
          'Offline mode: showing bundled authoritative Anganwadi source catalog; live review status is unavailable.'
        );
        return;
      }
      try {
        const data = await fetchAnganwadiCatalog({ signal: controller.signal });
        if (!active) return;
        if (Array.isArray(data?.items) && data.items.length > 0) {
          setCatalogRecords(data.items);
          setCatalogLoadState(data.liveReviewStatus === 'connected' ? 'live' : 'partial_offline');
          setCatalogNotice(
            data.liveReviewStatus === 'connected'
              ? `Loaded ${data.items.length} official source records with live review status.`
              : 'Partial data: catalog loaded, while live review overlay is currently unavailable. Confirm changes directly with the authority.'
          );
        } else {
          setCatalogRecords(getAnganwadiCatalog({ records: ANGANWADI_SOURCE_CATALOG }));
          setCatalogLoadState('partial_offline');
          setCatalogNotice(
            'Partial catalog data returned by server. Falling back to bundled authoritative baseline.'
          );
        }
      } catch (err) {
        if (!active) return;
        setCatalogRecords(getAnganwadiCatalog({ records: ANGANWADI_SOURCE_CATALOG }));
        if (err?.status >= 500) {
          setCatalogLoadState('server_error');
          setCatalogNotice(
            `Server error (${err.status}) retrieving live review overlay. Retry shortly; bundled authoritative references remain available.`
          );
        } else {
          setCatalogLoadState('network_error');
          setCatalogNotice(
            'Network issue contacting live review service. Check your connection or continue using bundled local guidance.'
          );
        }
      } finally {
        clearTimeout(timer);
      }
    })();

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [isOnline, skipLiveFetch]);

  useEffect(() => {
    evidenceItemsRef.current = evidenceItems;
  }, [evidenceItems]);

  useEffect(() => () => revokeEvidencePreviewUrls(evidenceItemsRef.current), []);

  const observation = useMemo(() => evaluateAnganwadiObservation(caseForm), [caseForm]);

  const authorityMap = useMemo(
    () =>
      mapAnganwadiToAuthorities({
        issueType: caseForm.issueType,
        state: caseForm.state,
        records: catalogRecords,
      }),
    [caseForm.issueType, caseForm.state, catalogRecords]
  );

  const searchResult = useMemo(
    () => searchAnganwadiRecords(catalogRecords, filters),
    [catalogRecords, filters]
  );

  const sensitiveWarning = useMemo(() => {
    const timelineNotes = Array.isArray(caseForm.processEvents)
      ? caseForm.processEvents.map((e) => e?.note || '').join('\n')
      : '';
    const combined = `${caseForm.blockOrWard}\n${caseForm.supplyNote}\n${caseForm.userNotes}\n${timelineNotes}\n${summaryDraft}`;
    return scanForSensitiveInput(combined);
  }, [caseForm.blockOrWard, caseForm.supplyNote, caseForm.userNotes, caseForm.processEvents, summaryDraft]);

  const generatedSummary = useMemo(
    () =>
      generateAnganwadiSummary({
        caseForm,
        observation,
        authorityMap,
        checklistItems: DEFAULT_CHECKLIST_TEMPLATE,
        checkedIds,
        evidenceItems,
      }),
    [caseForm, observation, authorityMap, checkedIds, evidenceItems]
  );

  const effectiveSummary = summaryEdited ? summaryDraft : generatedSummary;
  const processEvents = sortAnganwadiProcessEvents(
    Array.isArray(caseForm.processEvents) ? caseForm.processEvents : []
  );

  const updateForm = (field, value) => {
    setCaseForm((prev) => ({ ...prev, [field]: value }));
    setReviewConfirmed(false);
  };

  const handleTabKeyDown = (event, idx) => {
    let nextIdx;
    if (event.key === 'ArrowRight') nextIdx = (idx + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') nextIdx = 0;
    else if (event.key === 'End') nextIdx = TABS.length - 1;
    else return;
    event.preventDefault();
    setActiveTab(TABS[nextIdx].id);
    tabRefs.current[nextIdx]?.focus();
  };

  const handleEvidenceUpload = async (event) => {
    setEvidenceError('');
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (files.length === 0) return;

    if (evidenceItems.length + files.length > EVIDENCE_POLICY.maxFilesPerDraft) {
      setEvidenceError(`Maximum ${EVIDENCE_POLICY.maxFilesPerDraft} files allowed per draft.`);
      return;
    }

    const errors = [];
    const added = [];
    for (const file of files) {
      const res = await validateAndPrepareEvidenceFile(file);
      if (res.ok) added.push(res.item);
      else errors.push(`${file.name}: ${res.errors.join(' ')}`);
    }

    if (added.length > 0) {
      setEvidenceItems((prev) => [...prev, ...added]);
      setReviewConfirmed(false);
      announce(`Validated ${added.length} local evidence file(s).`);
    }
    if (errors.length > 0) {
      setEvidenceError(errors.join(' | '));
    }
  };

  const removeEvidence = (id) => {
    setEvidenceItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) revokeEvidencePreviewUrls([target]);
      return prev.filter((item) => item.id !== id);
    });
    setReviewConfirmed(false);
  };

  const handleAddProcessEvent = () => {
    setProcessEventError('');
    const result = addAnganwadiProcessEvent(processEvents, processEventDraft);
    if (!result.valid) {
      setProcessEventError(result.errors.join(' '));
      return;
    }
    updateForm('processEvents', result.events);
    setProcessEventDraft(EMPTY_PROCESS_EVENT);
    announce('Process history entry added locally.');
  };

  const handleRemoveProcessEvent = (eventId) => {
    updateForm(
      'processEvents',
      processEvents.filter((item) => item.id !== eventId)
    );
    announce('Process history entry removed.');
  };

  const handleSaveDraft = () => {
    const res = savePrivateDraft(userId, {
      caseForm,
      checkedIds,
      evidenceItems,
      customSummary: summaryEdited ? summaryDraft : '',
    });
    announce(res.ok ? `Private draft saved locally (${userId ? 'account-scoped' : 'guest'}).` : res.error);
  };

  const handleClearDraft = () => {
    clearPrivateDraft(userId);
    revokeEvidencePreviewUrls(evidenceItems);
    setCaseForm(INITIAL_FORM);
    setCheckedIds({});
    setEvidenceItems([]);
    setSummaryDraft('');
    setSummaryEdited(false);
    setReviewConfirmed(false);
    announce('Private browser draft cleared.');
  };

  const handleCopySummary = async () => {
    if (!reviewConfirmed) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(effectiveSummary);
        announce('Reviewed summary copied to clipboard.');
        return;
      } catch {
        // Fallback notice below
      }
    }
    announce('Clipboard unavailable; please use Download TXT or select text manually.');
  };

  const handleDownloadTxt = () => {
    if (!reviewConfirmed) return;
    triggerSafeDownload(effectiveSummary, 'anganwadi-supply-summary.txt', 'text/plain;charset=utf-8');
    announce('Downloaded reviewed TXT summary with source provenance.');
  };

  const handleDownloadJson = () => {
    if (!reviewConfirmed) return;
    const json = buildJsonChecklistExport({
      caseForm,
      observation,
      authorityMap,
      checklistItems: DEFAULT_CHECKLIST_TEMPLATE,
      checkedIds,
      evidenceItems,
      editedSummary: effectiveSummary,
    });
    triggerSafeDownload(json, 'anganwadi-supply-checklist.json', 'application/json');
    announce('Downloaded reviewed JSON checklist with source context.');
  };

  const handlePrint = () => {
    if (!reviewConfirmed || typeof window === 'undefined' || typeof window.print !== 'function') return;
    window.print();
  };

  const handleCorrectionSubmit = async (e) => {
    e.preventDefault();
    setCorrectionSubmitting(true);
    setCorrectionStatus(null);
    try {
      const payload = {
        submissionKind,
        appealTarget: submissionKind === 'classification_appeal' ? appealTarget : undefined,
        recordId:
          submissionKind === 'classification_appeal' ? 'CASE-CLASSIFICATION' : correctionRecordId,
        reason: correctionReason,
        note: correctionNote,
        suggestedUrl: correctionUrl || undefined,
      };
      const res = await submitAnganwadiCorrection(payload);
      setCorrectionNote('');
      setCorrectionUrl('');
      setCorrectionStatus({
        ok: true,
        message: `${res.message} Reference receipt: ${res.receiptCode}`,
      });
    } catch (err) {
      setCorrectionStatus({
        ok: false,
        message: err?.message || 'Could not queue request right now.',
      });
    } finally {
      setCorrectionSubmitting(false);
    }
  };

  const completedChecklistCount = DEFAULT_CHECKLIST_TEMPLATE.filter((c) => checkedIds[c.id]).length;

  return (
    <main className="awc-root" aria-labelledby="awc-nav-title">
      <StandardPageHeader
        eyebrow={t('anganwadiSupplyNavigator.eyebrow', 'ICDS / Saksham Anganwadi Documentation Workspace')}
        badgeText={t('anganwadiSupplyNavigator.badge', 'No account required · Local-only evidence')}
        badgeType="accent"
        align="left"
        title={
          <span id="awc-nav-title">
            {t(
              'anganwadiSupplyNavigator.title',
              'Anganwadi Service Delivery & Nutrition Supply Monitoring Navigator'
            )}
          </span>
        }
        subtitle={
          plainMode
            ? t(
                'anganwadiSupplyNavigator.subtitlePlain',
                'Check which Anganwadi service or meal was disrupted, keep child details and Aadhaar out of this page, strip photo metadata on your device, and locate the right block, district, or state office.'
              )
            : t(
                'anganwadiSupplyNavigator.subtitle',
                'Compare scheduled Anganwadi services and nutrition supplies, keep private local evidence, map Central/State/District/Municipal/Institutional responsibilities, and prepare reviewed follow-up summaries.'
              )
        }
      >
        <div className="awc-actions awc-no-print" style={{ marginTop: '0.85rem' }}>
          <button
            type="button"
            className="awc-btn"
            aria-pressed={plainMode}
            onClick={() => setPlainMode((v) => !v)}
          >
            {plainMode ? 'Switch to standard terminology' : 'Plain-language mode'}
          </button>
          <Link className="awc-link" to="/anganwadi-calendar">
            Open Anganwadi Service &amp; VHSND Calendar
          </Link>
          <Link className="awc-link" to="/anganwadi-coverage-worker-contact-verification">
            Verify Centre Coverage &amp; Worker Role
          </Link>
        </div>
      </StandardPageHeader>

      <UntranslatedBadge />

      {/* Explicit Boundary & Zero-Child-Health-Data Banners */}
      <div className="awc-banner awc-banner--warn" role="note">
        <ShieldAlert size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
        <div>
          <strong>Important Boundaries:</strong> {PRIVACY_AND_BOUNDARY_NOTICES.nonSubmission}{' '}
          {PRIVACY_AND_BOUNDARY_NOTICES.noSensitiveData}
        </div>
      </div>

      {/* Live Status / Async Recovery Guidance */}
      <div className="awc-banner" role="status" aria-live="polite" aria-atomic="true">
        <div style={{ flex: 1 }}>
          <strong>Live Catalog Status ({catalogLoadState}):</strong>{' '}
          {catalogLoadState === 'loading'
            ? 'Loading latest review status overlay (bundled authoritative catalog remains available below)...'
            : catalogNotice || `${catalogRecords.length} catalog records ready.`}{' '}
          {announcement && <span>· {announcement}</span>}
        </div>
        {!skipLiveFetch && (
          <button type="button" className="awc-btn awc-no-print" onClick={refreshCatalog}>
            <RefreshCw size={14} aria-hidden="true" />
            Refresh status
          </button>
        )}
      </div>

      {sensitiveWarning.hasSensitiveData && (
        <div className="awc-banner awc-banner--error" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <strong>Privacy Warning:</strong> Possible sensitive personal or child-health data detected (
            {sensitiveWarning.findings.map((f) => f.label).join('; ')}). Remove names, Aadhaar digits,
            phone numbers, OTPs, and clinical metrics before saving or exporting.
          </div>
        </div>
      )}

      {/* User Journey Overview */}
      <section className="awc-card awc-no-print" aria-labelledby="awc-journey-heading">
        <h2 id="awc-journey-heading">4-Step User Journey</h2>
        <div className="awc-grid awc-grid--4">
          {USER_JOURNEY_STEPS.map((item) => (
            <div key={item.step} className="awc-journey-step">
              <div className="awc-badges">
                <span className="awc-badge">Step {item.step}</span>
              </div>
              <h3 style={{ margin: '0.4rem 0 0.25rem', fontSize: '0.98rem' }}>{item.title}</h3>
              <p className="awc-muted">{item.summary}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Accessible Keyboard Tablist */}
      <div className="awc-tablist awc-no-print" role="tablist" aria-label="Navigator sections">
        {TABS.map((tab, idx) => (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[idx] = el;
            }}
            id={`awc-tab-${tab.id}`}
            role="tab"
            type="button"
            className="awc-tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`awc-panel-${tab.id}`}
            tabIndex={activeTab === tab.id ? 0 : -1}
            onClick={() => setActiveTab(tab.id)}
            onKeyDown={(e) => handleTabKeyDown(e, idx)}
          >
            {t(tab.key, tab.fallback)}
          </button>
        ))}
      </div>

      {/* TAB 1: NAVIGATOR & MULTI-TIER AUTHORITY MAPPING */}
      {activeTab === 'builder' && (
        <div id="awc-panel-builder" role="tabpanel" aria-labelledby="awc-tab-builder" className="awc-root">
          <section className="awc-card" aria-labelledby="awc-intake-heading">
            <h2 id="awc-intake-heading">Record Service or Supply Gap (Private &amp; Non-Identifying)</h2>
            <div className="awc-grid awc-grid--2">
              <div className="awc-field">
                <label htmlFor="awc-issue-type">Concern category</label>
                <select
                  id="awc-issue-type"
                  className="awc-select"
                  value={caseForm.issueType}
                  onChange={(e) => updateForm('issueType', e.target.value)}
                >
                  {ANGANWADI_ISSUE_TYPES.map((item) => (
                    <option key={item} value={item}>
                      {ANGANWADI_ISSUE_LABELS[item]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="awc-field">
                <label htmlFor="awc-state">State / Union Territory</label>
                <select
                  id="awc-state"
                  className="awc-select"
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

              <div className="awc-field">
                <label htmlFor="awc-beneficiary-group">Beneficiary / facility scope</label>
                <select
                  id="awc-beneficiary-group"
                  className="awc-select"
                  value={caseForm.beneficiaryGroup}
                  onChange={(e) => updateForm('beneficiaryGroup', e.target.value)}
                >
                  {BENEFICIARY_GROUPS.map((grp) => (
                    <option key={grp} value={grp}>
                      {BENEFICIARY_GROUP_LABELS[grp]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="awc-field">
                <label htmlFor="awc-schedule-source">Schedule verification source</label>
                <select
                  id="awc-schedule-source"
                  className="awc-select"
                  value={caseForm.scheduleSource}
                  onChange={(e) => updateForm('scheduleSource', e.target.value)}
                >
                  {SCHEDULE_OBSERVATION_SOURCES.map((src) => (
                    <option key={src} value={src}>
                      {SCHEDULE_OBSERVATION_SOURCE_LABELS[src]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="awc-field">
                <label htmlFor="awc-observed-status">What you observed at the centre</label>
                <select
                  id="awc-observed-status"
                  className="awc-select"
                  value={caseForm.observedStatus}
                  onChange={(e) => updateForm('observedStatus', e.target.value)}
                >
                  {CENTRE_SERVICE_STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {CENTRE_SERVICE_STATUS_LABELS[opt]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="awc-field">
                <label htmlFor="awc-centre-account">Centre’s stated account (if shared)</label>
                <select
                  id="awc-centre-account"
                  className="awc-select"
                  value={caseForm.centreAccount}
                  onChange={(e) => updateForm('centreAccount', e.target.value)}
                >
                  {CENTRE_SERVICE_STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {CENTRE_SERVICE_STATUS_LABELS[opt]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="awc-field">
                <label htmlFor="awc-observation-date">Observation date</label>
                <input
                  id="awc-observation-date"
                  type="date"
                  className="awc-input"
                  value={caseForm.observationDate}
                  onChange={(e) => updateForm('observationDate', e.target.value)}
                />
              </div>

              <div className="awc-field">
                <label htmlFor="awc-scheduled-date">Expected / scheduled date</label>
                <input
                  id="awc-scheduled-date"
                  type="date"
                  className="awc-input"
                  value={caseForm.scheduledDate}
                  onChange={(e) => updateForm('scheduledDate', e.target.value)}
                />
              </div>

              <div className="awc-field">
                <label htmlFor="awc-followup-date">Follow-up target date</label>
                <input
                  id="awc-followup-date"
                  type="date"
                  className="awc-input"
                  value={caseForm.followUpDate}
                  onChange={(e) => updateForm('followUpDate', e.target.value)}
                />
              </div>

              <div className="awc-field">
                <label htmlFor="awc-block-ward">ICDS Project / Block / Ward (non-identifying)</label>
                <input
                  id="awc-block-ward"
                  type="text"
                  className="awc-input"
                  value={caseForm.blockOrWard}
                  onChange={(e) => updateForm('blockOrWard', e.target.value)}
                  placeholder="Omit worker names, child names, and home address"
                />
              </div>
            </div>

            <div className="awc-field">
              <label htmlFor="awc-supply-note">Observed supply or facility detail (optional, neutral)</label>
              <input
                id="awc-supply-note"
                type="text"
                className="awc-input"
                value={caseForm.supplyNote}
                onChange={(e) => updateForm('supplyNote', e.target.value)}
                placeholder="e.g., Drinking water tap dry on observation date; THR date unposted"
              />
            </div>
          </section>

          {/* Neutral Observation & Appeal Shortcut */}
          <section className="awc-card" aria-labelledby="awc-observation-heading">
            <div className="awc-actions" style={{ justifyContent: 'space-between' }}>
              <h2 id="awc-observation-heading">{observation.classificationLabel}</h2>
              <button
                type="button"
                className="awc-btn awc-no-print"
                onClick={() => {
                  setSubmissionKind('classification_appeal');
                  setCorrectionReason('automated_classification_appeal');
                  setActiveTab('sources');
                  announce('Opened classification & routing appeal form.');
                }}
              >
                <Flag size={14} aria-hidden="true" />
                Appeal automated observation or routing
              </button>
            </div>
            <ul>
              {observation.observations.map((obs) => (
                <li key={obs}>{obs}</li>
              ))}
            </ul>
            {observation.caveats.map((cav) => (
              <p key={cav} className="awc-muted">
                Note: {cav}
              </p>
            ))}
          </section>

          {/* Multi-Tier Jurisdiction Mapping */}
          <section className="awc-card" aria-labelledby="awc-authority-map-heading">
            <h2 id="awc-authority-map-heading" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <Landmark size={18} aria-hidden="true" />
              Responsible Jurisdiction &amp; Authority Mapping
            </h2>
            {authorityMap.unavailableNotice && (
              <div className="awc-banner awc-banner--warn" role="status">
                <span>{authorityMap.unavailableNotice}</span>
              </div>
            )}
            <p className="awc-muted">{PRIVACY_AND_BOUNDARY_NOTICES.externalLinks}</p>
            <div className="awc-grid">
              {authorityMap.steps.map((step) => {
                const href = safeHttpUrl(step.record?.source?.url || '');
                return (
                  <article key={`${step.step}-${step.stage}`} className="awc-card">
                    <div className="awc-badges">
                      <span className="awc-badge">Step {step.step}</span>
                      <span className="awc-badge">
                        {AUTHORITY_LEVEL_LABELS[step.authorityLevel] || step.authorityLevel}
                      </span>
                      {step.record && (
                        <span className={`awc-badge awc-badge--${step.record.verificationStatus}`}>
                          {VERIFICATION_STATUS_LABELS[step.record.verificationStatus] ||
                            step.record.verificationStatus}
                        </span>
                      )}
                      {step.record?.freshness?.isStale && (
                        <span className="awc-badge awc-badge--stale">
                          Stale — verify before relying
                        </span>
                      )}
                    </div>
                    <h3 style={{ margin: 0 }}>{step.stage}</h3>
                    <p className="awc-muted">{step.note}</p>
                    {step.record && (
                      <div className="awc-muted">
                        <strong>{step.record.source.title}</strong> · {step.record.source.issuingAuthority} ·{' '}
                        {step.record.source.jurisdiction} · Published:{' '}
                        {step.record.source.publicationDate || 'Not stated'} · Last verified:{' '}
                        {step.record.source.lastVerifiedDate || 'Unknown'}
                      </div>
                    )}
                    {href && (
                      <a
                        className="awc-link"
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Visit official destination (leaves Civic Help Setu)
                        <ExternalLink size={14} aria-hidden="true" />
                      </a>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: OFFICIAL SOURCES, SEARCH & CORRECTION / APPEAL */}
      {activeTab === 'sources' && (
        <div id="awc-panel-sources" role="tabpanel" aria-labelledby="awc-tab-sources" className="awc-root">
          <section className="awc-card" aria-labelledby="awc-search-heading">
            <h2 id="awc-search-heading" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <FileSearch size={18} aria-hidden="true" />
              Search Official Sources &amp; Grievance Channels
            </h2>
            <p className="awc-muted">{PRIVACY_AND_BOUNDARY_NOTICES.eligibilityBoundary}</p>

            <div className="awc-grid awc-grid--3">
              <div className="awc-field">
                <label htmlFor="awc-filter-query">Plain-language phrase or authority</label>
                <input
                  id="awc-filter-query"
                  type="search"
                  className="awc-input"
                  value={filters.query}
                  onChange={(e) => setFilters((p) => ({ ...p, query: e.target.value }))}
                  placeholder="e.g., THR, VHSND, CDPO, Jansunwai, 1100"
                />
              </div>
              <div className="awc-field">
                <label htmlFor="awc-filter-id">Record identifier</label>
                <input
                  id="awc-filter-id"
                  type="text"
                  className="awc-input"
                  value={filters.recordId}
                  onChange={(e) => setFilters((p) => ({ ...p, recordId: e.target.value }))}
                  placeholder="e.g., AWC-IN-MWCD-001"
                />
              </div>
              <div className="awc-field">
                <label htmlFor="awc-filter-state">Location / State</label>
                <select
                  id="awc-filter-state"
                  className="awc-select"
                  value={filters.state}
                  onChange={(e) => setFilters((p) => ({ ...p, state: e.target.value }))}
                >
                  <option value="">All locations</option>
                  {ANGANWADI_SUPPORTED_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div className="awc-field">
                <label htmlFor="awc-filter-authority">Authority tier</label>
                <select
                  id="awc-filter-authority"
                  className="awc-select"
                  value={filters.authorityLevel}
                  onChange={(e) => setFilters((p) => ({ ...p, authorityLevel: e.target.value }))}
                >
                  <option value="">All authority tiers</option>
                  {AUTHORITY_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {AUTHORITY_LEVEL_LABELS[lvl]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="awc-field">
                <label htmlFor="awc-filter-category">Category</label>
                <select
                  id="awc-filter-category"
                  className="awc-select"
                  value={filters.category}
                  onChange={(e) => setFilters((p) => ({ ...p, category: e.target.value }))}
                >
                  <option value="">All categories</option>
                  {RECORD_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {RECORD_CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="awc-field">
                <label htmlFor="awc-filter-status">Verification status</label>
                <select
                  id="awc-filter-status"
                  className="awc-select"
                  value={filters.verificationStatus}
                  onChange={(e) => setFilters((p) => ({ ...p, verificationStatus: e.target.value }))}
                >
                  <option value="">All statuses</option>
                  {VERIFICATION_STATUSES.filter((s) => s !== 'retired').map((st) => (
                    <option key={st} value={st}>
                      {VERIFICATION_STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="awc-field">
                <label htmlFor="awc-filter-sort">Deterministic sort order</label>
                <select
                  id="awc-filter-sort"
                  className="awc-select"
                  value={filters.sortBy}
                  onChange={(e) => setFilters((p) => ({ ...p, sortBy: e.target.value }))}
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {SORT_OPTION_LABELS[opt]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="awc-actions">
              <button
                type="button"
                className="awc-btn"
                onClick={() => {
                  setFilters({
                    query: '',
                    authorityLevel: '',
                    state: '',
                    category: '',
                    recordId: '',
                    verificationStatus: '',
                    freshnessState: '',
                    sortBy: 'relevance',
                  });
                  announce('Search filters reset while preserving your navigator draft.');
                }}
              >
                <RotateCcw size={14} aria-hidden="true" />
                {t('anganwadiSupplyNavigator.resetFilters', 'Reset filters')}
              </button>
              <span className="awc-muted" role="status" aria-live="polite">
                {searchResult.totalCount} matching record(s) · {searchResult.rankingDescription}
              </span>
            </div>
          </section>

          {searchResult.items.length === 0 ? (
            <section className="awc-card" role="status">
              <h3>No matching official records found</h3>
              <p className="awc-muted">
                No records matched your combined filters. Reset filters or broaden your search phrase;
                your case preparation draft and uploaded evidence remain intact.
              </p>
            </section>
          ) : (
            <div className="awc-grid">
              {searchResult.items.map((rec) => {
                const href = safeHttpUrl(rec.source?.url || '');
                return (
                  <article key={rec.id} className="awc-card">
                    <div className="awc-badges">
                      <span className="awc-badge">{rec.id}</span>
                      <span className="awc-badge">
                        {AUTHORITY_LEVEL_LABELS[rec.authorityLevel] || rec.authorityLevel}
                      </span>
                      <span className={`awc-badge awc-badge--${rec.verificationStatus}`}>
                        {VERIFICATION_STATUS_LABELS[rec.verificationStatus] || rec.verificationStatus}
                      </span>
                      {rec.freshness?.isStale ? (
                        <span className="awc-badge awc-badge--stale">
                          Stale ({rec.freshness.freshnessState}) — not verified current fact
                        </span>
                      ) : (
                        <span className="awc-badge">
                          Freshness: {rec.freshness?.freshnessState} (max {rec.freshness?.maxAgeDays}d)
                        </span>
                      )}
                    </div>

                    <h3 style={{ margin: 0 }}>{rec.title}</h3>
                    <p className="awc-muted">
                      <strong>Issuing authority:</strong> {rec.source.issuingAuthority} ·{' '}
                      <strong>Jurisdiction:</strong> {rec.source.jurisdiction} ·{' '}
                      <strong>Published:</strong> {rec.source.publicationDate || 'Not stated'} ·{' '}
                      <strong>Last verified:</strong> {rec.source.lastVerifiedDate || 'Unknown'}
                    </p>

                    <div className="awc-split-block awc-split-block--official">
                      <strong>Official requirement:</strong> {rec.officialRequirement}
                    </div>
                    <div className="awc-split-block awc-split-block--tip">
                      <strong>Explanatory tip:</strong> {rec.explanatoryTip}
                    </div>
                    <div className="awc-split-block awc-split-block--maintainer">
                      <strong>Maintainer note:</strong> {rec.maintainerNote}
                    </div>
                    <p className="awc-muted">
                      <strong>Scope limitation:</strong> {rec.limitationNotice}
                    </p>
                    <p className="awc-muted">
                      <strong>Match explanation:</strong> {rec.matchExplanation}
                    </p>

                    <div className="awc-actions">
                      {href && (
                        <a className="awc-link" href={href} target="_blank" rel="noopener noreferrer">
                          Official portal (leaves Civic Help Setu)
                          <ExternalLink size={14} aria-hidden="true" />
                        </a>
                      )}
                      <button
                        type="button"
                        className="awc-btn awc-no-print"
                        onClick={() => {
                          setSubmissionKind('source_correction');
                          setCorrectionRecordId(rec.id);
                          document.getElementById('awc-correction-form')?.scrollIntoView({ behavior: 'smooth' });
                        }}
                      >
                        <Flag size={14} aria-hidden="true" />
                        Report correction
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Public Zero-PII Correction & Classification Appeal Form */}
          <section id="awc-correction-form" className="awc-card" aria-labelledby="awc-cor-heading">
            <h2 id="awc-cor-heading">Report a Source Error or Appeal Automated Routing (Zero PII)</h2>
            <p className="awc-muted">
              Corrections and classification appeals enter a maintainer review queue and never alter live
              source records automatically. Never include child details, names, or Aadhaar numbers.
            </p>
            <form onSubmit={handleCorrectionSubmit} className="awc-grid awc-grid--2">
              <div className="awc-field">
                <label htmlFor="awc-cor-kind">Submission type</label>
                <select
                  id="awc-cor-kind"
                  className="awc-select"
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

              {submissionKind === 'classification_appeal' ? (
                <div className="awc-field">
                  <label htmlFor="awc-cor-appeal-target">What is being appealed?</label>
                  <select
                    id="awc-cor-appeal-target"
                    className="awc-select"
                    value={appealTarget}
                    onChange={(e) => setAppealTarget(e.target.value)}
                  >
                    {APPEAL_TARGETS.map((target) => (
                      <option key={target} value={target}>
                        {APPEAL_TARGET_LABELS[target]}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="awc-field">
                  <label htmlFor="awc-cor-record">Catalog record ID</label>
                  <select
                    id="awc-cor-record"
                    className="awc-select"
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
              )}

              <div className="awc-field">
                <label htmlFor="awc-cor-reason">Issue / appeal reason</label>
                <select
                  id="awc-cor-reason"
                  className="awc-select"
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

              <div className="awc-field">
                <label htmlFor="awc-cor-url">Suggested HTTPS official URL (optional)</label>
                <input
                  id="awc-cor-url"
                  type="url"
                  className="awc-input"
                  value={correctionUrl}
                  onChange={(e) => setCorrectionUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>

              <div className="awc-field" style={{ gridColumn: '1 / -1' }}>
                <label htmlFor="awc-cor-note">Factual correction or appeal note (min 10 chars, zero PII)</label>
                <input
                  id="awc-cor-note"
                  type="text"
                  required
                  minLength={10}
                  maxLength={400}
                  className="awc-input"
                  value={correctionNote}
                  onChange={(e) => setCorrectionNote(e.target.value)}
                  placeholder="Explain the outdated link, missing state portal, or why the routing/observation seems wrong..."
                />
              </div>

              <div className="awc-actions">
                <button
                  type="submit"
                  className="awc-btn awc-btn--primary"
                  disabled={correctionSubmitting || correctionNote.trim().length < 10}
                >
                  {correctionSubmitting ? 'Submitting...' : 'Queue for maintainer review'}
                </button>
              </div>
            </form>

            {correctionStatus && (
              <div
                className={`awc-banner ${
                  correctionStatus.ok ? 'awc-banner--ok' : 'awc-banner--error'
                }`}
                role={correctionStatus.ok ? 'status' : 'alert'}
              >
                <span>{correctionStatus.message}</span>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: PRIVATE EVIDENCE, PROCESS CHRONOLOGY & CHECKLIST */}
      {activeTab === 'evidence' && (
        <div id="awc-panel-evidence" role="tabpanel" aria-labelledby="awc-tab-evidence" className="awc-root">
          <section className="awc-card" aria-labelledby="awc-ev-heading">
            <h2 id="awc-ev-heading" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <Upload size={18} aria-hidden="true" />
              Private Local Evidence Inventory
            </h2>
            <div className="awc-banner" role="note">
              <div>
                <strong>Retention &amp; Sharing Policy:</strong> {PRIVACY_AND_BOUNDARY_NOTICES.evidenceRetention}{' '}
                {PRIVACY_AND_BOUNDARY_NOTICES.evidenceExposure}
              </div>
            </div>

            <div className="awc-field">
              <label htmlFor="awc-evidence-input">
                Add dated notice, redacted package photo, or acknowledgement (JPEG, PNG, WebP, or PDF · max 5 MB each · up to {EVIDENCE_POLICY.maxFilesPerDraft} files)
              </label>
              <input
                id="awc-evidence-input"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                multiple
                className="awc-input"
                onChange={handleEvidenceUpload}
              />
            </div>

            {evidenceError && (
              <div className="awc-banner awc-banner--error" role="alert">
                <span>{evidenceError}</span>
              </div>
            )}

            {evidenceItems.length === 0 ? (
              <p className="awc-muted">No local evidence files added yet.</p>
            ) : (
              <div className="awc-grid">
                {evidenceItems.map((item) => (
                  <div key={item.id} className="awc-evidence-item">
                    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', minWidth: 0 }}>
                      {item.previewUrl && (
                        <img
                          src={item.previewUrl}
                          alt={`Local preview of ${item.name}`}
                          className="awc-evidence-thumb"
                        />
                      )}
                      <div>
                        <strong>{item.name}</strong>
                        <p className="awc-muted">
                          {item.mimeType} · {item.sizeLabel} ·{' '}
                          {item.metadataStripped ? 'EXIF stripped locally' : 'Metadata check required'}
                        </p>
                        <p className="awc-muted">{item.exposureWarning}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="awc-btn awc-btn--danger"
                      onClick={() => removeEvidence(item.id)}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="awc-card" aria-labelledby="awc-history-heading">
            <h2 id="awc-history-heading">User-Entered Process &amp; Follow-up History</h2>
            <p className="awc-muted">
              Record dates of centre visits, Supervisor/CDPO enquiries, external portal tickets, and
              responses privately. Entries here are user-reported and not independently verified actions.
            </p>
            <div className="awc-grid awc-grid--2">
              <div className="awc-field">
                <label htmlFor="awc-history-date">Event date</label>
                <input
                  id="awc-history-date"
                  type="date"
                  className="awc-input"
                  value={processEventDraft.date}
                  onChange={(e) => {
                    setProcessEventDraft((p) => ({ ...p, date: e.target.value }));
                    setProcessEventError('');
                  }}
                />
              </div>
              <div className="awc-field">
                <label htmlFor="awc-history-stage">Process stage</label>
                <select
                  id="awc-history-stage"
                  className="awc-select"
                  value={processEventDraft.stage}
                  onChange={(e) => setProcessEventDraft((p) => ({ ...p, stage: e.target.value }))}
                >
                  {ANGANWADI_PROCESS_STAGES.map((stage) => (
                    <option key={stage} value={stage}>
                      {ANGANWADI_PROCESS_STAGE_LABELS[stage]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="awc-field">
                <label htmlFor="awc-history-actor">Authority / actor category</label>
                <select
                  id="awc-history-actor"
                  className="awc-select"
                  value={processEventDraft.actor}
                  onChange={(e) => setProcessEventDraft((p) => ({ ...p, actor: e.target.value }))}
                >
                  {ANGANWADI_PROCESS_ACTORS.map((actor) => (
                    <option key={actor} value={actor}>
                      {ANGANWADI_PROCESS_ACTOR_LABELS[actor]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="awc-field">
                <label htmlFor="awc-history-parent">Related earlier event (optional)</label>
                <select
                  id="awc-history-parent"
                  className="awc-select"
                  value={processEventDraft.relatedEventId}
                  onChange={(e) =>
                    setProcessEventDraft((p) => ({ ...p, relatedEventId: e.target.value }))
                  }
                >
                  <option value="">No linked event</option>
                  {processEvents.map((ev, idx) => (
                    <option key={ev.id || idx} value={ev.id}>
                      {ev.date} · {ANGANWADI_PROCESS_STAGE_LABELS[ev.stage] || 'Earlier event'}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="awc-field">
              <label htmlFor="awc-history-note">
                Short factual note (optional, max {ANGANWADI_PROCESS_EVENT_LIMITS.maxNoteCharacters} chars)
              </label>
              <textarea
                id="awc-history-note"
                className="awc-textarea"
                maxLength={ANGANWADI_PROCESS_EVENT_LIMITS.maxNoteCharacters}
                value={processEventDraft.note}
                onChange={(e) => setProcessEventDraft((p) => ({ ...p, note: e.target.value }))}
                placeholder="Factual note without names, phone numbers, Aadhaar, or child metrics..."
              />
            </div>
            {processEventError && (
              <div className="awc-banner awc-banner--error" role="alert">
                {processEventError}
              </div>
            )}
            <div className="awc-actions">
              <button
                type="button"
                className="awc-btn awc-btn--primary"
                onClick={handleAddProcessEvent}
              >
                Add timeline entry
              </button>
            </div>
            {processEvents.length === 0 ? (
              <p className="awc-muted">No process events recorded yet.</p>
            ) : (
              <ol aria-label="User-entered process history">
                {processEvents.map((ev, idx) => (
                  <li key={ev.id || `${ev.date}-${idx}`}>
                    <strong>
                      {ev.date} · {ANGANWADI_PROCESS_STAGE_LABELS[ev.stage] || 'Event'}
                    </strong>
                    <div>{ANGANWADI_PROCESS_ACTOR_LABELS[ev.actor] || 'Authority'}</div>
                    <div className="awc-muted">User-entered · not independently verified</div>
                    {ev.note && <p>{ev.note}</p>}
                    <button
                      type="button"
                      className="awc-btn awc-btn--danger"
                      onClick={() => handleRemoveProcessEvent(ev.id)}
                    >
                      Remove entry
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="awc-card" aria-labelledby="awc-chk-heading">
            <h2 id="awc-chk-heading" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <ClipboardCheck size={18} aria-hidden="true" />
              Preparation Checklist ({completedChecklistCount}/{DEFAULT_CHECKLIST_TEMPLATE.length})
            </h2>
            <progress
              value={completedChecklistCount}
              max={DEFAULT_CHECKLIST_TEMPLATE.length}
              aria-label="Checklist completion progress"
            />
            <div className="awc-grid">
              {DEFAULT_CHECKLIST_TEMPLATE.map((item) => (
                <label key={item.id} className="awc-checklist-item">
                  <input
                    type="checkbox"
                    checked={Boolean(checkedIds[item.id])}
                    onChange={(e) => {
                      setCheckedIds((prev) => ({ ...prev, [item.id]: e.target.checked }));
                      setReviewConfirmed(false);
                    }}
                  />
                  <span>
                    <strong>[{item.group}]</strong> {item.label}
                  </span>
                </label>
              ))}
            </div>

            <div className="awc-field">
              <label htmlFor="awc-user-notes">Private reported notes (redact personal &amp; child details)</label>
              <textarea
                id="awc-user-notes"
                className="awc-textarea"
                value={caseForm.userNotes}
                onChange={(e) => updateForm('userNotes', e.target.value)}
                placeholder="Keep factual sequence without child names, mother names, Aadhaar, phone numbers, or clinical metrics..."
              />
            </div>

            <div className="awc-actions">
              <button type="button" className="awc-btn awc-btn--primary" onClick={handleSaveDraft}>
                <Save size={14} aria-hidden="true" />
                Save draft locally ({userId ? 'account-scoped' : 'guest'})
              </button>
              <button type="button" className="awc-btn awc-btn--danger" onClick={handleClearDraft}>
                <Trash2 size={14} aria-hidden="true" />
                Clear saved draft
              </button>
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: EDITABLE SUMMARY, EXPORTS & MAINTAINER REVIEW */}
      {activeTab === 'summary' && (
        <div id="awc-panel-summary" role="tabpanel" aria-labelledby="awc-tab-summary" className="awc-root">
          <section className="awc-card" aria-labelledby="awc-sum-heading">
            <h2 id="awc-sum-heading">Editable Preparation Summary (Preserves Source Context)</h2>
            <p className="awc-muted">
              Review and edit your structured summary below before copying, downloading, printing, or
              sharing. Source citations and official destinations remain attached.
            </p>

            <div className="awc-field">
              <label htmlFor="awc-summary-textarea">Editable summary text</label>
              <textarea
                id="awc-summary-textarea"
                className="awc-textarea"
                style={{ minHeight: '260px', fontFamily: 'monospace', fontSize: '0.84rem' }}
                value={effectiveSummary}
                onChange={(e) => {
                  setSummaryDraft(e.target.value);
                  setSummaryEdited(true);
                  setReviewConfirmed(false);
                }}
              />
            </div>

            <div className="awc-actions awc-no-print">
              <button
                type="button"
                className="awc-btn"
                onClick={() => {
                  setSummaryEdited(false);
                  setSummaryDraft('');
                  setReviewConfirmed(false);
                  announce('Summary regenerated from current inputs and source provenance.');
                }}
              >
                <RotateCcw size={14} aria-hidden="true" />
                Regenerate from current inputs
              </button>
            </div>

            <label className="awc-checklist-item awc-no-print">
              <input
                type="checkbox"
                checked={reviewConfirmed}
                onChange={(e) => setReviewConfirmed(e.target.checked)}
              />
              <span>
                <CheckCircle2
                  size={14}
                  aria-hidden="true"
                  style={{ verticalAlign: 'middle', marginRight: '0.35rem' }}
                />
                I have reviewed this summary, removed personal and child-identifying information
                (names, phone numbers, Aadhaar, faces, addresses, health metrics), and understand Civic
                Help Setu does NOT submit complaints to any authority.
              </span>
            </label>

            <div className="awc-actions awc-no-print">
              <button
                type="button"
                className="awc-btn awc-btn--primary"
                disabled={!reviewConfirmed}
                onClick={handleCopySummary}
              >
                <Copy size={14} aria-hidden="true" />
                Copy summary
              </button>
              <button
                type="button"
                className="awc-btn"
                disabled={!reviewConfirmed}
                onClick={handleDownloadTxt}
              >
                <Download size={14} aria-hidden="true" />
                Download TXT
              </button>
              <button
                type="button"
                className="awc-btn"
                disabled={!reviewConfirmed}
                onClick={handleDownloadJson}
              >
                <Download size={14} aria-hidden="true" />
                Download JSON
              </button>
              <button
                type="button"
                className="awc-btn"
                disabled={!reviewConfirmed}
                onClick={handlePrint}
              >
                <Printer size={14} aria-hidden="true" />
                Print checklist
              </button>
            </div>
          </section>

          <AnganwadiSourceReviewQueue onCatalogUpdated={refreshCatalog} />
        </div>
      )}
    </main>
  );
}
