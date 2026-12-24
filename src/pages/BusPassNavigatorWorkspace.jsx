import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  BusFront,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileCheck2,
  Landmark,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  WifiOff,
} from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import UntranslatedBadge from '../components/common/UntranslatedBadge';
import { LanguageContext } from '../context/LanguageContext';
import { useOptionalAuth } from '../context/AuthContext';
import { createCanvasEncoder } from '../services/attachmentCanvasEncoder';
import { DEFAULT_POLICY, REMOVED_TEXT, formatBytes } from '../services/attachmentSafeUploadService';
import { FALLBACK_NOTE } from '../utils/translationCoverage';
import { safeHttpUrl } from '../utils/safeContent';
import {
  AUTHORITY_LEVELS,
  BINDING_NATURE,
  BUS_OPERATORS,
  DEFAULT_REFERENCE_DATE,
  FEATURE_SPEC,
  GLOSSARY_TERMS,
  JOURNEY_STAGES,
  NO_GUARANTEE_DISCLAIMER,
  OFFICIAL_HANDOFF_NOTICE,
  OFFICIAL_SOURCES,
  PASS_CATEGORIES,
  PREP_CHECKLIST_ITEMS,
  RAILWAY_SEPARATION_NOTICE,
  REJECTION_OR_DISPUTE_REASONS,
  RENEWAL_STATUSES,
  RESPONSIBLE_AUTHORITIES,
  SOURCE_REVIEW_STATES,
  UPLOAD_PRIVACY_DISCLOSURE,
  analyzeBusPassCase,
  buildStructuredDisputeSummary,
  createDefaultFilters,
  createSourceGovernanceEngine,
  exportChecklistMarkdown,
  exportEvidenceIndexJson,
  prepareSummarySharePayload,
  projectPublicSources,
  searchAndFilterNavigatorSources,
  validateAndPrepareEvidenceFile,
} from '../services/busPassNavigatorService';
import {
  clearBusPassNavigatorState,
  loadBusPassNavigatorState,
  rollbackStoredBusPassNavigatorState,
  saveBusPassNavigatorState,
} from '../services/busPassNavigatorStorage';
import './BusPassNavigatorWorkspace.css';

const TABS = Object.freeze([
  { id: 'eligibility', key: 'busPassNavigator.tabs.eligibility', fallback: '1. Eligibility, Renewal & Disputes' },
  { id: 'evidence', key: 'busPassNavigator.tabs.evidence', fallback: '2. Private Evidence & Metadata Strip' },
  { id: 'sources', key: 'busPassNavigator.tabs.sources', fallback: '3. Authorities & Rules Search' },
  { id: 'summary', key: 'busPassNavigator.tabs.summary', fallback: '4. Summary, Review & Glossary' },
  { id: 'moderation', key: 'busPassNavigator.tabs.moderation', fallback: '5. Review Queue & Appeals' },
]);

const JURISDICTIONS = Object.freeze([
  'All India',
  'Delhi',
  'Karnataka',
  'Maharashtra',
  'Tamil Nadu',
  'Uttar Pradesh',
  'Gujarat',
  'Telangana',
]);

function readFileBytes(file) {
  if (typeof file?.arrayBuffer === 'function') {
    return file.arrayBuffer().then((buf) => new Uint8Array(buf));
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result));
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsArrayBuffer(file);
  });
}

function triggerDownload(filename, content, mimeType) {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return;
  }
  const blob = new Blob([content], { type: mimeType });
  const href = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(href);
}

function renderBindingBadge(bindingNature) {
  if (bindingNature === BINDING_NATURE.BINDING_REQUIREMENT) {
    return <span className="bpn-badge bpn-badge-binding">Binding Requirement</span>;
  }
  if (bindingNature === BINDING_NATURE.UNVERIFIED_SUBMISSION) {
    return <span className="bpn-badge bpn-badge-unverified">Unverified Submission</span>;
  }
  return <span className="bpn-badge bpn-badge-note">Explanatory Note</span>;
}

export default function BusPassNavigatorWorkspace(props = {}) {
  const authCtx = useOptionalAuth();
  const currentUser = authCtx?.user || null;
  const actorId = currentUser?.id || null;

  return (
    <BusPassNavigatorWorkspaceInner
      key={actorId || 'guest'}
      currentUser={currentUser}
      actorId={actorId}
      {...props}
    />
  );
}

function BusPassNavigatorWorkspaceInner({
  currentUser,
  actorId,
  loadInitialData,
  storage: customStorage,
  encoder,
  referenceDate = DEFAULT_REFERENCE_DATE,
  initialOffline,
} = {}) {
  const langCtx = useContext(LanguageContext);
  const language = langCtx?.language || 'en';
  const t = useCallback(
    (path, fallback) => (langCtx?.t ? langCtx.t(path, fallback) : fallback || path),
    [langCtx]
  );

  const isReviewerOrAdmin = currentUser?.role === 'admin' || currentUser?.role === 'reviewer';

  const [plainLanguage, setPlainLanguage] = useState(Boolean(langCtx?.isPlainLanguage));
  const [lowBandwidth, setLowBandwidth] = useState(false);
  const [activeTab, setActiveTab] = useState('eligibility');
  const [liveMessage, setLiveMessage] = useState('');

  const [isOffline, setIsOffline] = useState(
    initialOffline !== undefined
      ? Boolean(initialOffline)
      : typeof navigator !== 'undefined' && navigator.onLine === false
  );

  useEffect(() => {
    if (initialOffline !== undefined || typeof window === 'undefined') return undefined;
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [initialOffline]);

  const governanceRef = useRef(
    createSourceGovernanceEngine({
      initialSources: OFFICIAL_SOURCES,
      initialSubmissions: [],
      initialAuditLog: [],
    })
  );
  const [sourcesSnapshot, setSourcesSnapshot] = useState(() => OFFICIAL_SOURCES.map((s) => ({ ...s })));
  const [submissionsSnapshot, setSubmissionsSnapshot] = useState([]);
  const [auditSnapshot, setAuditSnapshot] = useState([]);

  const [loadState, setLoadState] = useState(() =>
    typeof loadInitialData === 'function' ? 'loading' : 'ready'
  );
  const [loadError, setLoadError] = useState('');
  const [partialMessage, setPartialMessage] = useState('');

  const applyLoadedPayload = useCallback((result) => {
    if (result?.sources && Array.isArray(result.sources)) {
      governanceRef.current = createSourceGovernanceEngine({
        initialSources: result.sources,
        initialSubmissions: Array.isArray(result.submissions) ? result.submissions : [],
        initialAuditLog: Array.isArray(result.auditLog) ? result.auditLog : [],
      });
      setSourcesSnapshot(governanceRef.current.getSources());
      setSubmissionsSnapshot(governanceRef.current.getSubmissions());
    }
    if (result?.partial) {
      setPartialMessage(
        result.partialMessage ||
          'Some regional SRTC circulars are awaiting verification or could not be refreshed.'
      );
      setLoadState('partial');
    } else {
      setLoadState('ready');
    }
  }, []);

  const handleRetryLoad = useCallback(async () => {
    if (typeof loadInitialData !== 'function') {
      setLoadState('ready');
      return;
    }
    setLoadState('loading');
    setLoadError('');
    setPartialMessage('');
    try {
      const result = await loadInitialData({ lowBandwidth });
      applyLoadedPayload(result);
    } catch (err) {
      setLoadError(err?.message || 'Unable to refresh official bus pass rules. Cached rules remain usable.');
      setLoadState('error');
    }
  }, [applyLoadedPayload, loadInitialData, lowBandwidth]);

  useEffect(() => {
    if (typeof loadInitialData !== 'function') return undefined;
    let active = true;
    loadInitialData({ lowBandwidth })
      .then((result) => {
        if (!active) return;
        applyLoadedPayload(result);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err?.message || 'Unable to refresh official bus pass rules. Cached rules remain usable.');
        setLoadState('error');
      });
    return () => {
      active = false;
    };
  }, [applyLoadedPayload, loadInitialData, lowBandwidth]);

  const [persistedState, setPersistedState] = useState(() =>
    loadBusPassNavigatorState({ storage: customStorage, actorId })
  );
  const [storageStatus, setStorageStatus] = useState('');

  const persistIfConsented = useCallback(
    (nextState) => {
      setPersistedState(nextState);
      if (nextState.consentGranted) {
        const res = saveBusPassNavigatorState(nextState, { storage: customStorage, actorId });
        if (!res.ok) {
          setStorageStatus(
            res.reason === 'forbidden_pii'
              ? 'Not saved: remove personal identifiers (Aadhaar, PAN, phone, email, OTP) first.'
              : 'Unable to save locally in this browser.'
          );
        } else {
          setStorageStatus('Saved privately for this account scope.');
        }
      }
    },
    [actorId, customStorage]
  );

  // Tab 1: Case validation & analysis
  const [intakeFieldErrors, setIntakeFieldErrors] = useState({});
  const [intakeErrors, setIntakeErrors] = useState([]);
  const [analysisResult, setAnalysisResult] = useState(null);
  const caseErrorRef = useRef(null);

  useEffect(() => {
    if (intakeErrors.length > 0) {
      caseErrorRef.current?.focus();
    }
  }, [intakeErrors]);

  // Tab 2: Evidence files & disclosure
  const [disclosureConfirmed, setDisclosureConfirmed] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadFixHint, setUploadFixHint] = useState('');

  // Tab 3: Search & filters
  const [filters, setFilters] = useState(() => createDefaultFilters());

  // Tab 4: Summary, mandatory review gate & glossary
  const [summaryError, setSummaryError] = useState('');
  const [copyFeedback, setCopyFeedback] = useState('');
  const [glossaryQuery, setGlossaryQuery] = useState('');

  // Tab 5: Community flags, appeals & moderation
  const [flagSourceId, setFlagSourceId] = useState('src-up-upsrtc-udid-etim-stale');
  const [flagJurisdiction, setFlagJurisdiction] = useState('Uttar Pradesh');
  const [flagIssueType, setFlagIssueType] = useState('stale_circular');
  const [flagText, setFlagText] = useState('');
  const [flagUrl, setFlagUrl] = useState('');
  const [flagFeedback, setFlagFeedback] = useState('');

  const [appealTargetId, setAppealTargetId] = useState('');
  const [appealRationale, setAppealRationale] = useState('');
  const [appealFeedback, setAppealFeedback] = useState('');

  const [modTargetId, setModTargetId] = useState('src-institutional-depot-pending');
  const [modDecision, setModDecision] = useState(SOURCE_REVIEW_STATES.APPROVED);
  const [modReason, setModReason] = useState('');
  const [modFeedback, setModFeedback] = useState('');

  const tabButtonRefs = useRef([]);

  const publicProjection = useMemo(
    () => projectPublicSources(sourcesSnapshot, submissionsSnapshot, referenceDate),
    [sourcesSnapshot, submissionsSnapshot, referenceDate]
  );

  const searchResult = useMemo(
    () => searchAndFilterNavigatorSources(publicProjection.sources, filters, referenceDate),
    [publicProjection.sources, filters, referenceDate]
  );

  const filteredGlossary = useMemo(() => {
    const q = glossaryQuery.trim().toLowerCase();
    if (!q) return GLOSSARY_TERMS;
    return GLOSSARY_TERMS.filter(
      (g) =>
        g.term.toLowerCase().includes(q) ||
        g.plainMeaning.toLowerCase().includes(q) ||
        g.authoritativeRef.toLowerCase().includes(q)
    );
  }, [glossaryQuery]);

  const updateIntakeField = (field, value) => {
    const patch = { [field]: value };
    if (field === 'operatorId') {
      const op = BUS_OPERATORS.find((o) => o.id === value);
      if (op && op.jurisdiction !== 'All India') {
        patch.jurisdiction = op.jurisdiction;
      }
    }
    persistIfConsented({
      ...persistedState,
      intake: { ...persistedState.intake, ...patch },
    });
  };

  const handleToggleChecklist = (id) => {
    const current = persistedState.checkedChecklistIds || [];
    const nextIds = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    persistIfConsented({ ...persistedState, checkedChecklistIds: nextIds });
    setLiveMessage(`Checklist updated (${nextIds.length} of ${PREP_CHECKLIST_ITEMS.length} checked).`);
  };

  const handleToggleConsent = (checked) => {
    if (!checked) {
      clearBusPassNavigatorState({ storage: customStorage, actorId });
      setPersistedState((prev) => ({ ...prev, consentGranted: false }));
      setStorageStatus('Storage consent withdrawn and local data cleared for this account scope.');
      setLiveMessage('Local storage cleared.');
      return;
    }
    const next = { ...persistedState, consentGranted: true };
    const res = saveBusPassNavigatorState(next, { storage: customStorage, actorId });
    setPersistedState(next);
    setStorageStatus(res.ok ? 'Consent granted. Private non-PII drafts saved locally.' : 'Could not save locally.');
    setLiveMessage('Local storage consent enabled.');
  };

  const handleAnalyzeCase = (event) => {
    event.preventDefault();
    const res = analyzeBusPassCase(persistedState.intake, referenceDate);
    if (!res.ok) {
      setIntakeFieldErrors(res.fieldErrors || {});
      setIntakeErrors(res.errors || ['Please check the highlighted form fields.']);
      setAnalysisResult(null);
      setLiveMessage('Validation errors found in bus pass details.');
      return;
    }
    setIntakeFieldErrors({});
    setIntakeErrors([]);
    setAnalysisResult(res);
    setLiveMessage(
      `Pass check complete. Matched ${res.matchedAuthorities.length} authority channels across Central, State, District, Municipal, and Institutional levels.`
    );
  };

  const handleAttachmentChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadError('');
    setUploadFixHint('');

    try {
      const bytes = await readFileBytes(file);
      const resolvedEncoder =
        encoder || (typeof createImageBitmap === 'function' ? createCanvasEncoder() : undefined);
      const existingHashes = (persistedState.attachmentSummaries || []).map((a) => a.sha256);

      const res = await validateAndPrepareEvidenceFile({
        file: { name: file.name, type: file.type, bytes },
        disclosureConfirmed,
        existingHashes,
        policy: DEFAULT_POLICY,
        encoder: resolvedEncoder,
      });

      if (!res.ok) {
        setUploadError(res.error?.message || 'File validation failed.');
        setUploadFixHint(res.error?.fix || '');
        setLiveMessage(res.error?.message || 'File rejected.');
        return;
      }

      const nextSummaries = [...(persistedState.attachmentSummaries || []), res.summary];
      persistIfConsented({ ...persistedState, attachmentSummaries: nextSummaries });
      setLiveMessage(
        `Prepared ${res.summary.displayName} locally. Stripped: ${(res.summary.removed || []).join(', ') || 'none needed'}.`
      );
    } catch {
      setUploadError('Unable to read the selected file in this browser.');
      setUploadFixHint('Choose a JPEG, PNG, WebP image, or PDF file and try again.');
    } finally {
      event.target.value = '';
    }
  };

  const handleRemoveAttachment = (id) => {
    const nextSummaries = (persistedState.attachmentSummaries || []).filter((a) => a.id !== id);
    persistIfConsented({ ...persistedState, attachmentSummaries: nextSummaries });
    setLiveMessage('Attachment summary removed from local evidence index.');
  };

  const handleGenerateSummary = () => {
    setSummaryError('');
    const built = buildStructuredDisputeSummary({
      intake: persistedState.intake,
      analysis: analysisResult,
      checkedIds: persistedState.checkedChecklistIds,
      attachmentSummaries: persistedState.attachmentSummaries,
      sources: searchResult.results,
      referenceDate,
    });
    persistIfConsented({
      ...persistedState,
      summaryDraftText: built,
      userReviewedSummary: false,
    });
    setCopyFeedback('');
    setLiveMessage('Structured dispute summary generated. Review and confirm before copying.');
  };

  const handleCopySummary = async () => {
    setSummaryError('');
    setCopyFeedback('');
    const prepared = prepareSummarySharePayload({
      summaryText: persistedState.summaryDraftText,
      userReviewed: persistedState.userReviewedSummary,
      referenceDate,
    });
    if (!prepared.ok) {
      setSummaryError(prepared.error);
      setLiveMessage(prepared.error);
      return;
    }
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(prepared.text);
      }
      setCopyFeedback('Reviewed summary copied cleanly. Always keep your official portal docket number.');
      setLiveMessage('Reviewed summary ready and copied.');
    } catch {
      setCopyFeedback('Summary verified for sharing. Copy directly from the text box above.');
    }
  };

  const handleExportMarkdown = () => {
    const md = exportChecklistMarkdown({
      intake: persistedState.intake,
      analysis: analysisResult,
      checkedIds: persistedState.checkedChecklistIds,
      sources: searchResult.results,
      referenceDate,
    });
    triggerDownload('bus-pass-concession-checklist.md', md, 'text/markdown;charset=utf-8');
    setLiveMessage('Exported cited bus pass checklist (.md) without registration.');
  };

  const handleExportJson = () => {
    const json = exportEvidenceIndexJson({
      intake: persistedState.intake,
      analysis: analysisResult,
      checkedIds: persistedState.checkedChecklistIds,
      attachmentSummaries: persistedState.attachmentSummaries,
      sources: searchResult.results,
      referenceDate,
    });
    triggerDownload('bus-pass-evidence-index.json', json, 'application/json;charset=utf-8');
    setLiveMessage('Exported cited evidence index (.json) without registration.');
  };

  const handleFlagSubmit = (event) => {
    event.preventDefault();
    setFlagFeedback('');
    const res = governanceRef.current.submitFlag({
      sourceId: flagSourceId,
      jurisdiction: flagJurisdiction,
      issueType: flagIssueType,
      reportedIssue: flagText,
      suggestedUrl: flagUrl,
    });
    if (!res.ok) {
      setFlagFeedback(res.error);
      return;
    }
    setSubmissionsSnapshot(governanceRef.current.getSubmissions());
    setFlagText('');
    setFlagUrl('');
    setFlagFeedback(
      `Submitted unverified source flag (${res.submission.id}). Status: awaiting_verification.`
    );
    setLiveMessage('Source correction flag submitted as awaiting verification.');
  };

  const appealableItems = useMemo(
    () =>
      [...sourcesSnapshot, ...submissionsSnapshot].filter(
        (item) =>
          item.reviewStatus === SOURCE_REVIEW_STATES.REJECTED ||
          item.reviewStatus === SOURCE_REVIEW_STATES.NEEDS_CORRECTION
      ),
    [sourcesSnapshot, submissionsSnapshot]
  );

  const selectedOperator = useMemo(
    () => BUS_OPERATORS.find((o) => o.id === persistedState.intake.operatorId) || BUS_OPERATORS[0],
    [persistedState.intake.operatorId]
  );

  const handleAppealSubmit = (event) => {
    event.preventDefault();
    setAppealFeedback('');
    const res = governanceRef.current.appealItem({
      id: appealTargetId || appealableItems[0]?.id,
      rationale: appealRationale,
      actorId: actorId || 'guest_citizen',
    });
    if (!res.ok) {
      setAppealFeedback(res.error);
      return;
    }
    setSourcesSnapshot(governanceRef.current.getSources());
    setSubmissionsSnapshot(governanceRef.current.getSubmissions());
    setAppealRationale('');
    setAppealFeedback(`Appeal recorded: ${res.item.id} returned to awaiting_verification.`);
    setLiveMessage('Appeal submitted.');
  };

  const handleModerationDecide = (event) => {
    event.preventDefault();
    setModFeedback('');
    if (!isReviewerOrAdmin) {
      setModFeedback('Forbidden: Reviewer or Administrator role is required.');
      return;
    }
    const res = governanceRef.current.reviewItem({
      id: modTargetId,
      decision: modDecision,
      reason: modReason,
      actor: { id: actorId || 'admin', role: 'admin' },
    });
    if (!res.ok) {
      setModFeedback(res.error);
      return;
    }
    setSourcesSnapshot(governanceRef.current.getSources());
    setSubmissionsSnapshot(governanceRef.current.getSubmissions());
    setAuditSnapshot(governanceRef.current.getAuditLog({ id: actorId || 'admin', role: 'admin' }));
    setModReason('');
    setModFeedback(
      `Updated ${res.item.id} to ${res.item.reviewStatus}. Audit entry ${res.auditEntry.id} appended.`
    );
    setLiveMessage(`Moderation decision ${res.item.reviewStatus} recorded.`);
  };

  const handleTabKeyDown = (event, idx) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    let nextIdx = idx;
    if (event.key === 'ArrowRight') nextIdx = (idx + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') nextIdx = 0;
    else if (event.key === 'End') nextIdx = TABS.length - 1;
    setActiveTab(TABS[nextIdx].id);
    tabButtonRefs.current[nextIdx]?.focus();
  };

  const handleRollback = () => {
    const rb = rollbackStoredBusPassNavigatorState({ storage: customStorage, actorId });
    setStorageStatus(
      rb.ok
        ? `Rolled back snapshot from ${rb.restoredSchemaVersion}.`
        : 'No pre-migration snapshot available on this device.'
    );
  };

  return (
    <div className="bpn-shell">
      <a href="#bpn-main-content" className="bpn-skip-link">
        Skip to bus pass eligibility and concession navigator workspace
      </a>

      <StandardPageHeader
        eyebrow={t('busPassNavigator.eyebrow', 'Public Bus Pass & Concession Governance')}
        eyebrowIcon={<BusFront size={16} />}
        badgeText={t(
          'busPassNavigator.badge',
          'No-Login Export • Local Metadata Strip • 5-Tier Authorities'
        )}
        badgeType="accent"
        title={t(
          'busPassNavigator.title',
          'Government Bus Pass Eligibility, Renewal & Concession Dispute Navigator'
        )}
        subtitle={
          plainLanguage
            ? t(
                'busPassNavigator.subtitlePlain',
                'Check bus pass rules by state operator, understand why a pass was rejected or blocked, strip photo metadata locally, and export a clear grievance packet.'
              )
            : t(
                'busPassNavigator.subtitle',
                'Compare verified operator-specific concession rules, track pass renewal status, diagnose rejection reasons, sanitize local evidence files, and prepare neutral grievance packets across Central, State, District, Municipal, and Institutional channels.'
              )
        }
        align="left"
      />

      {langCtx && language !== 'en' && (
        <div data-testid="bpn-untranslated-notice">
          <UntranslatedBadge />
          <p className="bpn-hint">{FALLBACK_NOTE}</p>
        </div>
      )}

      <div className="bpn-toolbar-row bpn-no-print">
        <div className="bpn-toolbar-group">
          <button
            type="button"
            className="bpn-btn"
            aria-pressed={plainLanguage}
            onClick={() => setPlainLanguage((p) => !p)}
          >
            <BookOpen size={15} />
            <span>{plainLanguage ? 'Plain Language: On' : 'Plain Language Mode'}</span>
          </button>
          <button
            type="button"
            className="bpn-btn"
            aria-pressed={lowBandwidth}
            onClick={() => setLowBandwidth((b) => !b)}
          >
            <span>{lowBandwidth ? 'Low-Bandwidth Mode: On' : 'Low-Bandwidth Mode'}</span>
          </button>
        </div>
        <div className="bpn-toolbar-group">
          <button type="button" className="bpn-btn" onClick={handleExportMarkdown}>
            <Download size={15} />
            <span>Export Checklist (.md)</span>
          </button>
          <button type="button" className="bpn-btn" onClick={handleExportJson}>
            <Download size={15} />
            <span>Export Evidence Index (.json)</span>
          </button>
          <button
            type="button"
            className="bpn-btn"
            onClick={() => typeof window !== 'undefined' && window.print?.()}
          >
            <Printer size={15} />
            <span>Print View</span>
          </button>
        </div>
      </div>

      {/* Live network, loading, partial, error & governance alerts */}
      {isOffline && (
        <div className="bpn-banner bpn-banner-warning" role="status" data-testid="bpn-offline-banner">
          <WifiOff size={18} aria-hidden="true" />
          <div>
            <strong>Offline / Intermittent Mode:</strong> Cached operator rules, renewal checklists, local file
            metadata stripping, and Markdown/JSON exports remain usable without connectivity.
          </div>
        </div>
      )}

      {loadState === 'loading' && (
        <div className="bpn-banner bpn-banner-info" role="status" data-testid="bpn-loading-state">
          <RefreshCw size={18} aria-hidden="true" />
          <div>Loading latest SRTC &amp; transport authority governance registry...</div>
        </div>
      )}

      {loadState === 'partial' && (
        <div className="bpn-banner bpn-banner-warning" role="status" data-testid="bpn-partial-state">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <strong>Partial Registry Loaded:</strong> {partialMessage}
          </div>
        </div>
      )}

      {loadState === 'error' && (
        <div className="bpn-banner bpn-banner-error" role="alert" data-testid="bpn-error-state">
          <ShieldAlert size={18} aria-hidden="true" />
          <div style={{ flex: 1 }}>
            <strong>Registry Refresh Failed:</strong> {loadError}
          </div>
          <button type="button" className="bpn-btn" onClick={handleRetryLoad}>
            Retry
          </button>
        </div>
      )}

      <div className="bpn-banner bpn-banner-info" role="note">
        <ShieldCheck size={18} aria-hidden="true" />
        <div>
          <div>{OFFICIAL_HANDOFF_NOTICE}</div>
          <div style={{ marginTop: '0.35rem' }}>{RAILWAY_SEPARATION_NOTICE}</div>
        </div>
      </div>

      {(searchResult.summary.staleCount > 0 ||
        searchResult.summary.conflictCount > 0 ||
        searchResult.summary.awaitingVerificationCount > 0 ||
        searchResult.summary.missingFieldsCount > 0) && (
        <div className="bpn-banner bpn-banner-warning" role="status" data-testid="bpn-governance-alerts">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <strong>Source Governance Alerts:</strong> {searchResult.summary.staleCount} stale record(s),{' '}
            {searchResult.summary.conflictCount} conflicting rule(s),{' '}
            {searchResult.summary.missingFieldsCount} incomplete record(s), and{' '}
            {searchResult.summary.awaitingVerificationCount} awaiting-verification item(s). Check the Sources tab
            or verify directly on the SRTC portal before acting.
          </div>
        </div>
      )}

      <div aria-live="polite" className="bpn-sr-only">
        {liveMessage}
      </div>

      <main id="bpn-main-content">
        <div className="bpn-tablist bpn-no-print" role="tablist" aria-label="Bus pass navigator workflow steps">
          {TABS.map((tab, idx) => (
            <button
              key={tab.id}
              ref={(el) => {
                tabButtonRefs.current[idx] = el;
              }}
              id={`bpn-tab-${tab.id}`}
              role="tab"
              type="button"
              className="bpn-tab"
              aria-selected={activeTab === tab.id}
              aria-controls={`bpn-panel-${tab.id}`}
              tabIndex={activeTab === tab.id ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
            >
              {t(tab.key, tab.fallback)}
            </button>
          ))}
        </div>

        {/* TAB 1: Eligibility, Renewal Status & Rejection/Dispute Intake */}
        <section
          id="bpn-panel-eligibility"
          role="tabpanel"
          aria-labelledby="bpn-tab-eligibility"
          hidden={activeTab !== 'eligibility'}
        >
          <div className="bpn-card">
            <h2>{JOURNEY_STAGES[0].label} — Case &amp; Renewal Intake (Privacy-Minimized)</h2>
            <p className="bpn-hint">
              Enter only non-identifying case details (operator, category, renewal status, and masked references like{' '}
              <code>PASS-XXXX-4821</code>). Personal identifiers (Aadhaar, PAN, full phone numbers, emails, bank
              accounts, OTPs) are blocked automatically.
            </p>

            <div className="bpn-checkbox-row" style={{ marginTop: '0.75rem' }}>
              <input
                id="bpn-storage-consent"
                type="checkbox"
                checked={Boolean(persistedState.consentGranted)}
                onChange={(e) => handleToggleConsent(e.target.checked)}
              />
              <label htmlFor="bpn-storage-consent">
                <strong>Consent to private local draft storage:</strong> Store non-PII pass notes and checklist state
                in this browser isolated to account scope <code>{actorId ? 'signed-in' : 'guest'}</code>. Unchecking
                clears saved data for this scope.
              </label>
            </div>
            <div className="bpn-toolbar-group bpn-no-print" style={{ marginBottom: '0.85rem' }}>
              <button type="button" className="bpn-btn" onClick={handleRollback}>
                <RotateCcw size={14} />
                <span>Restore Pre-Migration Snapshot</span>
              </button>
              {storageStatus && (
                <span className="bpn-hint" role="status">
                  {storageStatus}
                </span>
              )}
            </div>

            {intakeErrors.length > 0 && (
              <div
                ref={caseErrorRef}
                tabIndex={-1}
                className="bpn-banner bpn-banner-error"
                role="alert"
                aria-label="Bus pass intake validation errors"
              >
                <ShieldAlert size={18} aria-hidden="true" />
                <div>
                  <strong>Fix the highlighted items before evaluating:</strong>
                  <ul>
                    {intakeErrors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            <form onSubmit={handleAnalyzeCase} noValidate>
              <div className="bpn-grid-3">
                <div className="bpn-field">
                  <label htmlFor="bpn-category">Pass Category</label>
                  <select
                    id="bpn-category"
                    className="bpn-select"
                    value={persistedState.intake.passCategory}
                    onChange={(e) => updateIntakeField('passCategory', e.target.value)}
                    aria-invalid={Boolean(intakeFieldErrors.passCategory)}
                  >
                    {PASS_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {plainLanguage ? c.plainLabel : c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="bpn-field">
                  <label htmlFor="bpn-operator">Bus Operator / SRTC</label>
                  <select
                    id="bpn-operator"
                    className="bpn-select"
                    value={persistedState.intake.operatorId}
                    onChange={(e) => updateIntakeField('operatorId', e.target.value)}
                    aria-invalid={Boolean(intakeFieldErrors.operatorId)}
                  >
                    {BUS_OPERATORS.map((op) => (
                      <option key={op.id} value={op.id}>
                        {op.code} — {op.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="bpn-field">
                  <label htmlFor="bpn-jurisdiction">State / Union Territory</label>
                  <select
                    id="bpn-jurisdiction"
                    className="bpn-select"
                    value={persistedState.intake.jurisdiction}
                    onChange={(e) => updateIntakeField('jurisdiction', e.target.value)}
                  >
                    {JURISDICTIONS.map((j) => (
                      <option key={j} value={j}>
                        {j}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="bpn-grid-3">
                <div className="bpn-field">
                  <label htmlFor="bpn-stage">Journey Stage</label>
                  <select
                    id="bpn-stage"
                    className="bpn-select"
                    value={persistedState.intake.journeyStage}
                    onChange={(e) => updateIntakeField('journeyStage', e.target.value)}
                  >
                    {JOURNEY_STAGES.map((st) => (
                      <option key={st.id} value={st.id}>
                        {plainLanguage ? st.plainLabel : st.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="bpn-field">
                  <label htmlFor="bpn-renewal">Current Pass / Renewal Status</label>
                  <select
                    id="bpn-renewal"
                    className="bpn-select"
                    value={persistedState.intake.renewalStatus}
                    onChange={(e) => updateIntakeField('renewalStatus', e.target.value)}
                  >
                    {RENEWAL_STATUSES.map((rs) => (
                      <option key={rs.id} value={rs.id}>
                        {plainLanguage ? rs.plainLabel : rs.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="bpn-field">
                  <label htmlFor="bpn-reason">Rejection or Dispute Reason</label>
                  <select
                    id="bpn-reason"
                    className="bpn-select"
                    value={persistedState.intake.rejectionReasonCode}
                    onChange={(e) => updateIntakeField('rejectionReasonCode', e.target.value)}
                  >
                    {REJECTION_OR_DISPUTE_REASONS.map((rr) => (
                      <option key={rr.id} value={rr.id}>
                        {plainLanguage ? rr.plainLabel : rr.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="bpn-grid-3">
                <div className="bpn-field">
                  <label htmlFor="bpn-city-depot">City / District / Depot Name</label>
                  <input
                    id="bpn-city-depot"
                    type="text"
                    className="bpn-input"
                    value={persistedState.intake.cityOrDepot}
                    onChange={(e) => updateIntakeField('cityOrDepot', e.target.value)}
                    placeholder="e.g. Bengaluru — Shantinagar TTMC"
                  />
                </div>

                <div className="bpn-field">
                  <label htmlFor="bpn-masked-ref">Masked Pass / Receipt Ref (Optional)</label>
                  <input
                    id="bpn-masked-ref"
                    type="text"
                    className="bpn-input"
                    value={persistedState.intake.maskedPassRef}
                    onChange={(e) => updateIntakeField('maskedPassRef', e.target.value)}
                    placeholder="e.g. PASS-XXXX-4821"
                    aria-invalid={Boolean(intakeFieldErrors.maskedPassRef)}
                  />
                  {intakeFieldErrors.maskedPassRef && (
                    <p className="bpn-field-error">{intakeFieldErrors.maskedPassRef}</p>
                  )}
                </div>

                <div className="bpn-field">
                  <label htmlFor="bpn-age">Passenger Age (Optional, Senior Check)</label>
                  <input
                    id="bpn-age"
                    type="number"
                    min="1"
                    max="120"
                    className="bpn-input"
                    value={persistedState.intake.ageYears}
                    onChange={(e) => updateIntakeField('ageYears', e.target.value)}
                    aria-invalid={Boolean(intakeFieldErrors.ageYears)}
                  />
                  {intakeFieldErrors.ageYears && (
                    <p className="bpn-field-error">{intakeFieldErrors.ageYears}</p>
                  )}
                </div>
              </div>

              <div className="bpn-grid-3">
                <div className="bpn-field">
                  <label htmlFor="bpn-app-date">Application Date (YYYY-MM-DD)</label>
                  <input
                    id="bpn-app-date"
                    type="date"
                    className="bpn-input"
                    value={persistedState.intake.applicationDate}
                    onChange={(e) => updateIntakeField('applicationDate', e.target.value)}
                    aria-invalid={Boolean(intakeFieldErrors.applicationDate)}
                  />
                  {intakeFieldErrors.applicationDate && (
                    <p className="bpn-field-error">{intakeFieldErrors.applicationDate}</p>
                  )}
                </div>

                <div className="bpn-field">
                  <label htmlFor="bpn-expiry-date">Pass Validity / Expiry Date</label>
                  <input
                    id="bpn-expiry-date"
                    type="date"
                    className="bpn-input"
                    value={persistedState.intake.passExpiryDate}
                    onChange={(e) => updateIntakeField('passExpiryDate', e.target.value)}
                    aria-invalid={Boolean(intakeFieldErrors.passExpiryDate)}
                  />
                  {intakeFieldErrors.passExpiryDate && (
                    <p className="bpn-field-error">{intakeFieldErrors.passExpiryDate}</p>
                  )}
                </div>

                <div className="bpn-field">
                  <label htmlFor="bpn-dispute-date">Incident / Rejection Date (If Applicable)</label>
                  <input
                    id="bpn-dispute-date"
                    type="date"
                    className="bpn-input"
                    value={persistedState.intake.disputeDate}
                    onChange={(e) => updateIntakeField('disputeDate', e.target.value)}
                    aria-invalid={Boolean(intakeFieldErrors.disputeDate)}
                  />
                  {intakeFieldErrors.disputeDate && (
                    <p className="bpn-field-error">{intakeFieldErrors.disputeDate}</p>
                  )}
                </div>
              </div>

              <div className="bpn-grid-2">
                <div className="bpn-field">
                  <label htmlFor="bpn-disability-pct">Disability % (Only for Divyangjan Check)</label>
                  <input
                    id="bpn-disability-pct"
                    type="number"
                    min="0"
                    max="100"
                    className="bpn-input"
                    value={persistedState.intake.disabilityPercent}
                    onChange={(e) => updateIntakeField('disabilityPercent', e.target.value)}
                    placeholder="e.g. 40"
                    aria-invalid={Boolean(intakeFieldErrors.disabilityPercent)}
                  />
                  {intakeFieldErrors.disabilityPercent && (
                    <p className="bpn-field-error">{intakeFieldErrors.disabilityPercent}</p>
                  )}
                </div>

                <div className="bpn-field">
                  <label htmlFor="bpn-notes">Factual Observations (Neutral, Zero PII)</label>
                  <textarea
                    id="bpn-notes"
                    className="bpn-textarea"
                    value={persistedState.intake.observationNotes}
                    onChange={(e) => updateIntakeField('observationNotes', e.target.value)}
                    placeholder="Describe route, service class, rejection message, or ticket issue without personal IDs"
                    aria-invalid={Boolean(intakeFieldErrors.observationNotes)}
                  />
                  {intakeFieldErrors.observationNotes && (
                    <p className="bpn-field-error">{intakeFieldErrors.observationNotes}</p>
                  )}
                </div>
              </div>

              <button type="submit" className="bpn-btn bpn-btn-primary">
                <CheckCircle2 size={16} />
                <span>Evaluate Eligibility, Renewal &amp; Grievance Route</span>
              </button>
            </form>

            {selectedOperator && (
              <div className="bpn-banner bpn-banner-info" style={{ marginTop: '1rem' }}>
                <Landmark size={18} aria-hidden="true" />
                <div>
                  <strong>Selected Operator Reference ({selectedOperator.code}):</strong>{' '}
                  {selectedOperator.renewalCycleNote} Exclusions: {selectedOperator.routeClassExclusions}{' '}
                  <a href={safeHttpUrl(selectedOperator.passPortalUrl)} target="_blank" rel="noopener noreferrer">
                    Official Pass Portal <ExternalLink size={12} aria-hidden="true" />
                  </a>
                </div>
              </div>
            )}

            {analysisResult && (
              <div className="bpn-card" style={{ marginTop: '1rem' }} data-testid="bpn-analysis-result">
                <h3>Indicative Eligibility, Renewal &amp; Grievance Guidance</h3>
                <p className="bpn-hint">{analysisResult.disclaimer}</p>
                <ul>
                  {analysisResult.findings.map((f, idx) => (
                    <li key={idx}>{f}</li>
                  ))}
                </ul>
                {analysisResult.cautions.length > 0 && (
                  <div className="bpn-banner bpn-banner-warning">
                    <AlertTriangle size={18} aria-hidden="true" />
                    <ul>
                      {analysisResult.cautions.map((c, idx) => (
                        <li key={idx}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {analysisResult.governanceAlerts.length > 0 && (
                  <div className="bpn-banner bpn-banner-warning">
                    <AlertTriangle size={18} aria-hidden="true" />
                    <div>
                      <strong>Rule Freshness / Conflict Alerts for Matched Sources:</strong>
                      <ul>
                        {analysisResult.governanceAlerts.map((g, idx) => (
                          <li key={idx}>{g}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
                <h4>Official Next Steps &amp; 5-Tier Escalation Path</h4>
                <ol>
                  {analysisResult.nextSteps.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ol>
                <ul>
                  {analysisResult.matchedAuthorities.map((auth) => (
                    <li key={auth.id}>
                      <strong>[{auth.authorityLevel.toUpperCase()}]</strong> {auth.authorityName} — {auth.roleSummary}{' '}
                      <a href={safeHttpUrl(auth.portalUrl)} target="_blank" rel="noopener noreferrer">
                        Portal <ExternalLink size={12} aria-hidden="true" />
                      </a>{' '}
                      |{' '}
                      <a href={safeHttpUrl(auth.grievanceChannel)} target="_blank" rel="noopener noreferrer">
                        Grievance Route <ExternalLink size={12} aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="bpn-card">
            <h3>6-Step Bus Pass Readiness &amp; Dispute Checklist</h3>
            {PREP_CHECKLIST_ITEMS.map((item) => (
              <label key={item.id} className="bpn-checkbox-row">
                <input
                  type="checkbox"
                  checked={(persistedState.checkedChecklistIds || []).includes(item.id)}
                  onChange={() => handleToggleChecklist(item.id)}
                />
                <span>
                  <strong>
                    Step {item.step}: {plainLanguage ? item.plainTitle : item.title}
                  </strong>
                  <br />
                  <span className="bpn-hint">{item.detail}</span>
                </span>
              </label>
            ))}
          </div>
        </section>

        {/* TAB 2: Private Evidence Validation & Metadata Strip */}
        <section
          id="bpn-panel-evidence"
          role="tabpanel"
          aria-labelledby="bpn-tab-evidence"
          hidden={activeTab !== 'evidence'}
        >
          <div className="bpn-card">
            <h2>{UPLOAD_PRIVACY_DISCLOSURE.title}</h2>
            <p>{UPLOAD_PRIVACY_DISCLOSURE.storageScope}</p>
            <ul>
              <li>
                <strong>Retention:</strong> {UPLOAD_PRIVACY_DISCLOSURE.retentionPolicy}
              </li>
              <li>
                <strong>Sharing:</strong> {UPLOAD_PRIVACY_DISCLOSURE.sharingNotice}
              </li>
              <li>
                <strong>Residual Risks:</strong> {UPLOAD_PRIVACY_DISCLOSURE.residualRisks}
              </li>
            </ul>

            <label className="bpn-checkbox-row">
              <input
                id="bpn-disclosure-confirm"
                type="checkbox"
                checked={disclosureConfirmed}
                onChange={(e) => setDisclosureConfirmed(e.target.checked)}
              />
              <span>
                I read the storage, retention, and residual-risk notice and masked Aadhaar, phone numbers, and full card
                digits before choosing a file.
              </span>
            </label>

            <div className="bpn-field" style={{ marginTop: '0.85rem' }}>
              <label htmlFor="bpn-evidence-file">
                Select Rejection Screenshot, Ticket, Receipt, or Notice (JPEG / PNG / WebP / PDF)
              </label>
              <input
                id="bpn-evidence-file"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf"
                disabled={!disclosureConfirmed}
                onChange={handleAttachmentChange}
              />
              <p className="bpn-hint">
                <Upload size={13} aria-hidden="true" /> Validated by magic bytes on-device; EXIF/GPS/text chunks and
                PDF /Info fields are stripped before indexing.
              </p>
            </div>

            {uploadError && (
              <div className="bpn-banner bpn-banner-error" role="alert" data-testid="bpn-upload-error">
                <ShieldAlert size={18} aria-hidden="true" />
                <div>
                  <strong>{uploadError}</strong>
                  {uploadFixHint && <div className="bpn-hint">{uploadFixHint}</div>}
                </div>
              </div>
            )}

            <h3>Sanitized Local Evidence Index ({(persistedState.attachmentSummaries || []).length})</h3>
            {(persistedState.attachmentSummaries || []).length === 0 ? (
              <p className="bpn-hint">No sanitized evidence files indexed yet.</p>
            ) : (
              <ul>
                {(persistedState.attachmentSummaries || []).map((att) => (
                  <li key={att.id} style={{ marginBottom: '0.6rem' }}>
                    <strong>{att.displayName}</strong> ({att.mime}, {formatBytes(att.finalBytes)}) · SHA-256:{' '}
                    <code>{att.sha256.slice(0, 16)}…</code> · Stripped:{' '}
                    {(att.removed || []).map((tag) => REMOVED_TEXT[tag] || tag).join(', ') || 'none'}
                    <button
                      type="button"
                      className="bpn-btn bpn-btn-danger"
                      style={{ marginLeft: '0.75rem' }}
                      onClick={() => handleRemoveAttachment(att.id)}
                    >
                      <Trash2 size={14} /> Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* TAB 3: Authorities, Rules Search & Multi-Filter Governance */}
        <section
          id="bpn-panel-sources"
          role="tabpanel"
          aria-labelledby="bpn-tab-sources"
          hidden={activeTab !== 'sources'}
        >
          <div className="bpn-card">
            <h2>Search Authorities, Operator Rules &amp; Governance Status</h2>
            <div className="bpn-grid-3">
              <div className="bpn-field">
                <label htmlFor="bpn-search-query">Keyword Search</label>
                <input
                  id="bpn-search-query"
                  type="text"
                  className="bpn-input"
                  value={filters.query}
                  onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
                  placeholder="e.g. BMTC, UDID, Vidiyal, renewal, stale"
                />
              </div>

              <div className="bpn-field">
                <label htmlFor="bpn-filter-jurisdiction">Jurisdiction</label>
                <select
                  id="bpn-filter-jurisdiction"
                  className="bpn-select"
                  value={filters.jurisdiction}
                  onChange={(e) => setFilters((f) => ({ ...f, jurisdiction: e.target.value }))}
                >
                  <option value="all">All Jurisdictions</option>
                  {JURISDICTIONS.map((j) => (
                    <option key={j} value={j}>
                      {j}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bpn-field">
                <label htmlFor="bpn-filter-level">Authority Tier</label>
                <select
                  id="bpn-filter-level"
                  className="bpn-select"
                  value={filters.authorityLevel}
                  onChange={(e) => setFilters((f) => ({ ...f, authorityLevel: e.target.value }))}
                >
                  <option value="all">All 5 Tiers</option>
                  {AUTHORITY_LEVELS.map((lvl) => (
                    <option key={lvl.id} value={lvl.id}>
                      {lvl.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="bpn-grid-3">
              <div className="bpn-field">
                <label htmlFor="bpn-filter-category">Pass Category</label>
                <select
                  id="bpn-filter-category"
                  className="bpn-select"
                  value={filters.passCategory}
                  onChange={(e) => setFilters((f) => ({ ...f, passCategory: e.target.value }))}
                >
                  <option value="all">All Categories</option>
                  {PASS_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.id}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bpn-field">
                <label htmlFor="bpn-filter-binding">Rule Nature</label>
                <select
                  id="bpn-filter-binding"
                  className="bpn-select"
                  value={filters.bindingNature}
                  onChange={(e) => setFilters((f) => ({ ...f, bindingNature: e.target.value }))}
                >
                  <option value="all">All (Binding + Notes)</option>
                  <option value={BINDING_NATURE.BINDING_REQUIREMENT}>Binding Requirements Only</option>
                  <option value={BINDING_NATURE.EXPLANATORY_NOTE}>Explanatory Notes Only</option>
                </select>
              </div>

              <div className="bpn-field">
                <label htmlFor="bpn-filter-sort">Sort Order</label>
                <select
                  id="bpn-filter-sort"
                  className="bpn-select"
                  value={filters.sortBy}
                  onChange={(e) => setFilters((f) => ({ ...f, sortBy: e.target.value }))}
                >
                  <option value="relevance">Transparent Match Score</option>
                  <option value="newest_checked">Newest Last-Checked</option>
                  <option value="newest_issued">Newest Issue Date</option>
                  <option value="authority_tier">Authority Tier (Central → Institutional)</option>
                  <option value="stale_first">Stale Priority First</option>
                </select>
              </div>
            </div>

            <div className="bpn-grid-3">
              <div className="bpn-field">
                <label htmlFor="bpn-filter-from">Issued From</label>
                <input
                  id="bpn-filter-from"
                  type="date"
                  className="bpn-input"
                  value={filters.dateFrom}
                  onChange={(e) => setFilters((f) => ({ ...f, dateFrom: e.target.value }))}
                />
              </div>
              <div className="bpn-field">
                <label htmlFor="bpn-filter-to">Issued To</label>
                <input
                  id="bpn-filter-to"
                  type="date"
                  className="bpn-input"
                  value={filters.dateTo}
                  onChange={(e) => setFilters((f) => ({ ...f, dateTo: e.target.value }))}
                />
              </div>
              <div className="bpn-field" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="bpn-btn"
                  onClick={() => setFilters(createDefaultFilters())}
                >
                  Reset All Filters
                </button>
              </div>
            </div>

            <p className="bpn-hint" role="status">
              <strong>Ordering Logic:</strong> {searchResult.orderingExplanation} ({searchResult.results.length}{' '}
              source(s) shown)
            </p>

            {searchResult.results.length === 0 ? (
              <div className="bpn-banner bpn-banner-info" data-testid="bpn-empty-sources">
                <div>
                  No official sources matched all active filters.{' '}
                  <button
                    type="button"
                    className="bpn-btn"
                    onClick={() => setFilters(createDefaultFilters())}
                  >
                    Reset Filters
                  </button>
                </div>
              </div>
            ) : (
              searchResult.results.map((src) => (
                <article key={src.id} className="bpn-card" style={{ marginTop: '0.85rem' }}>
                  <div className="bpn-badge-row">
                    {renderBindingBadge(src.bindingNature)}
                    <span className="bpn-badge bpn-badge-note">
                      {src.authorityLevel} · {src.jurisdiction}
                    </span>
                    <span className="bpn-badge bpn-badge-note">Status: {src.reviewStatus}</span>
                    {src.isStale && <span className="bpn-badge bpn-badge-stale">STALE ({src.ageDays}d)</span>}
                    {src.hasConflict && <span className="bpn-badge bpn-badge-unverified">CONFLICT</span>}
                    {src.hasMissingFields && <span className="bpn-badge bpn-badge-unverified">MISSING FIELDS</span>}
                  </div>
                  <h3>{src.sourceName}</h3>
                  <p className="bpn-hint">
                    Authority: {src.authority} | Issue Date: {src.issueDate} | Last Checked:{' '}
                    {String(src.lastCheckedAt).slice(0, 10)} | Interval: {src.reviewIntervalDays}d
                  </p>
                  <p>
                    <strong>Authoritative Wording:</strong> {src.authoritativeExcerpt}
                  </p>
                  {plainLanguage && (
                    <p className="bpn-hint">
                      <strong>Plain Note:</strong> {src.plainExplanation}
                    </p>
                  )}
                  {src.uncertaintyWarnings.length > 0 && (
                    <p className="bpn-field-error">Warnings: {src.uncertaintyWarnings.join(' | ')}</p>
                  )}
                  <p className="bpn-hint">
                    Match basis: {src.matchReasons.join(', ')} ·{' '}
                    <a href={safeHttpUrl(src.url)} target="_blank" rel="noopener noreferrer">
                      Open Official Source <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  </p>
                </article>
              ))
            )}
          </div>

          <div className="bpn-card">
            <h3>5-Tier Responsible Authorities Directory</h3>
            <ul>
              {RESPONSIBLE_AUTHORITIES.map((auth) => (
                <li key={auth.id} style={{ marginBottom: '0.45rem' }}>
                  <strong>[{auth.authorityLevel.toUpperCase()}]</strong> {auth.authorityName} ({auth.jurisdiction}) —{' '}
                  {auth.roleSummary}{' '}
                  <a href={safeHttpUrl(auth.portalUrl)} target="_blank" rel="noopener noreferrer">
                    Official Portal <ExternalLink size={12} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* TAB 4: Editable Structured Summary, Mandatory Review Gate & Glossary */}
        <section
          id="bpn-panel-summary"
          role="tabpanel"
          aria-labelledby="bpn-tab-summary"
          hidden={activeTab !== 'summary'}
        >
          <div className="bpn-card">
            <h2>Editable Grievance / Renewal Summary &amp; Mandatory Review Gate</h2>
            <p className="bpn-hint">
              Generate a structured summary containing your non-PII facts, checklist progress, evidence SHA-256 index,
              and source citations. You MUST review and confirm before copying or sharing.
            </p>
            <div className="bpn-toolbar-group bpn-no-print" style={{ margin: '0.75rem 0' }}>
              <button type="button" className="bpn-btn bpn-btn-primary" onClick={handleGenerateSummary}>
                <FileCheck2 size={15} />
                <span>Generate Structured Summary</span>
              </button>
              <button type="button" className="bpn-btn" onClick={handleCopySummary}>
                <Copy size={15} />
                <span>Copy Reviewed Summary</span>
              </button>
            </div>

            <div className="bpn-field">
              <label htmlFor="bpn-summary-editor">Editable Summary Text</label>
              <textarea
                id="bpn-summary-editor"
                className="bpn-textarea"
                rows={12}
                value={persistedState.summaryDraftText}
                onChange={(e) =>
                  persistIfConsented({
                    ...persistedState,
                    summaryDraftText: e.target.value,
                    userReviewedSummary: false,
                  })
                }
                placeholder="Click 'Generate Structured Summary' or write your neutral summary here..."
              />
            </div>

            <label className="bpn-checkbox-row">
              <input
                id="bpn-summary-review-confirm"
                type="checkbox"
                checked={Boolean(persistedState.userReviewedSummary)}
                onChange={(e) =>
                  persistIfConsented({
                    ...persistedState,
                    userReviewedSummary: e.target.checked,
                  })
                }
              />
              <span>
                I have personally reviewed and edited this text, verified zero personal IDs remain, and understand no
                official SRTC or government filing occurs inside Civic Help Setu.
              </span>
            </label>

            {summaryError && (
              <div className="bpn-banner bpn-banner-error" role="alert" data-testid="bpn-summary-error">
                <ShieldAlert size={18} aria-hidden="true" />
                <span>{summaryError}</span>
              </div>
            )}
            {copyFeedback && (
              <div className="bpn-banner bpn-banner-success" role="status">
                <CheckCircle2 size={18} aria-hidden="true" />
                <span>{copyFeedback}</span>
              </div>
            )}
          </div>

          <div className="bpn-card">
            <h3>Plain-Language Bus Pass &amp; Concession Glossary</h3>
            <div className="bpn-field">
              <label htmlFor="bpn-glossary-search">Filter Terms</label>
              <input
                id="bpn-glossary-search"
                type="text"
                className="bpn-input"
                value={glossaryQuery}
                onChange={(e) => setGlossaryQuery(e.target.value)}
                placeholder="Search UDID, ETIM, NCMC, CPGRAMS..."
              />
            </div>
            <ul>
              {filteredGlossary.map((g) => (
                <li key={g.id} style={{ marginBottom: '0.5rem' }}>
                  <strong>{g.term}:</strong> {g.plainMeaning} <em>(Ref: {g.authoritativeRef})</em>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* TAB 5: Source-Review Queue, Community Flags, Appeals & Audit Log */}
        <section
          id="bpn-panel-moderation"
          role="tabpanel"
          aria-labelledby="bpn-tab-moderation"
          hidden={activeTab !== 'moderation'}
        >
          <div className="bpn-card">
            <h2>Flag Stale, Conflicting, or Incomplete Bus Pass Rules</h2>
            <p className="bpn-hint">
              Submitted reports are stored separately as <strong>Unverified Submissions</strong> and never become
              binding policy without reviewer moderation.
            </p>
            <form onSubmit={handleFlagSubmit} noValidate>
              <div className="bpn-grid-3">
                <div className="bpn-field">
                  <label htmlFor="bpn-flag-source">Target Source</label>
                  <select
                    id="bpn-flag-source"
                    className="bpn-select"
                    value={flagSourceId}
                    onChange={(e) => setFlagSourceId(e.target.value)}
                  >
                    {sourcesSnapshot.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.sourceName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="bpn-field">
                  <label htmlFor="bpn-flag-jurisdiction">Jurisdiction</label>
                  <select
                    id="bpn-flag-jurisdiction"
                    className="bpn-select"
                    value={flagJurisdiction}
                    onChange={(e) => setFlagJurisdiction(e.target.value)}
                  >
                    {JURISDICTIONS.map((j) => (
                      <option key={j} value={j}>
                        {j}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="bpn-field">
                  <label htmlFor="bpn-flag-type">Issue Type</label>
                  <select
                    id="bpn-flag-type"
                    className="bpn-select"
                    value={flagIssueType}
                    onChange={(e) => setFlagIssueType(e.target.value)}
                  >
                    <option value="stale_circular">Stale / Outdated Circular</option>
                    <option value="conflicting_rule">Conflicting Portal vs Depot Rule</option>
                    <option value="missing_fee_or_route">Missing Fee / Route Exclusion</option>
                    <option value="broken_official_url">Broken Official URL</option>
                  </select>
                </div>
              </div>
              <div className="bpn-grid-2">
                <div className="bpn-field">
                  <label htmlFor="bpn-flag-text">Neutral Description (No Personal IDs)</label>
                  <textarea
                    id="bpn-flag-text"
                    className="bpn-textarea"
                    value={flagText}
                    onChange={(e) => setFlagText(e.target.value)}
                    placeholder="Describe what changed in the official SRTC circular"
                  />
                </div>
                <div className="bpn-field">
                  <label htmlFor="bpn-flag-url">Official HTTPS Source URL (Optional)</label>
                  <input
                    id="bpn-flag-url"
                    type="url"
                    className="bpn-input"
                    value={flagUrl}
                    onChange={(e) => setFlagUrl(e.target.value)}
                    placeholder="https://..."
                  />
                </div>
              </div>
              <button type="submit" className="bpn-btn bpn-btn-primary">
                Submit Unverified Source Flag
              </button>
              {flagFeedback && (
                <p role="status" className="bpn-hint" style={{ marginTop: '0.5rem' }}>
                  {flagFeedback}
                </p>
              )}
            </form>

            {publicProjection.unverifiedSubmissions.length > 0 && (
              <div style={{ marginTop: '1rem' }}>
                <h3>Recent Unverified Community Flags ({publicProjection.unverifiedSubmissions.length})</h3>
                <ul>
                  {publicProjection.unverifiedSubmissions.map((sub) => (
                    <li key={sub.id}>
                      <span className="bpn-badge bpn-badge-unverified">Unverified Submission</span>{' '}
                      <strong>{sub.jurisdiction}</strong> ({sub.issueType}) — {sub.reportedIssue} [{sub.reviewStatus}]
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="bpn-card">
            <h2>Appeal Rejected or Correction-Flagged Records</h2>
            {appealableItems.length === 0 ? (
              <p className="bpn-hint">No rejected or needs_correction items currently open for appeal.</p>
            ) : (
              <form onSubmit={handleAppealSubmit} noValidate>
                <div className="bpn-field">
                  <label htmlFor="bpn-appeal-target">Record to Appeal</label>
                  <select
                    id="bpn-appeal-target"
                    className="bpn-select"
                    value={appealTargetId || appealableItems[0]?.id || ''}
                    onChange={(e) => setAppealTargetId(e.target.value)}
                  >
                    {appealableItems.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.id} ({item.reviewStatus})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="bpn-field">
                  <label htmlFor="bpn-appeal-rationale">Appeal Rationale (With Official Citation)</label>
                  <input
                    id="bpn-appeal-rationale"
                    type="text"
                    className="bpn-input"
                    value={appealRationale}
                    onChange={(e) => setAppealRationale(e.target.value)}
                    placeholder="Provide updated SRTC notification date or URL"
                  />
                </div>
                <button type="submit" className="bpn-btn">
                  Submit Appeal to Re-Open Verification
                </button>
                {appealFeedback && <p className="bpn-hint">{appealFeedback}</p>}
              </form>
            )}
          </div>

          <div className="bpn-card">
            <h2>Source-Review Queue &amp; Moderation Audit Log</h2>
            {!isReviewerOrAdmin ? (
              <p role="note" className="bpn-hint">
                Reviewer or Administrator sign-in is required to approve, request correction, reject, or retire
                sources and inspect moderation audit records.
              </p>
            ) : (
              <div>
                <form onSubmit={handleModerationDecide} noValidate>
                  <div className="bpn-grid-2">
                    <div className="bpn-field">
                      <label htmlFor="bpn-mod-target">Source / Submission ID</label>
                      <select
                        id="bpn-mod-target"
                        className="bpn-select"
                        value={modTargetId}
                        onChange={(e) => setModTargetId(e.target.value)}
                      >
                        {[...sourcesSnapshot, ...submissionsSnapshot].map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.id} ({item.reviewStatus})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="bpn-field">
                      <label htmlFor="bpn-mod-decision">Moderation Decision</label>
                      <select
                        id="bpn-mod-decision"
                        className="bpn-select"
                        value={modDecision}
                        onChange={(e) => setModDecision(e.target.value)}
                      >
                        <option value={SOURCE_REVIEW_STATES.APPROVED}>approved</option>
                        <option value={SOURCE_REVIEW_STATES.NEEDS_CORRECTION}>needs_correction</option>
                        <option value={SOURCE_REVIEW_STATES.REJECTED}>rejected</option>
                        <option value={SOURCE_REVIEW_STATES.RETIRED}>retired</option>
                      </select>
                    </div>
                  </div>
                  <div className="bpn-field">
                    <label htmlFor="bpn-mod-reason">Neutral Moderation Reason (Required)</label>
                    <input
                      id="bpn-mod-reason"
                      type="text"
                      className="bpn-input"
                      value={modReason}
                      onChange={(e) => setModReason(e.target.value)}
                      placeholder="e.g. Verified against official SRTC circular"
                    />
                  </div>
                  <button type="submit" className="bpn-btn bpn-btn-primary">
                    Record Moderation Decision
                  </button>
                  {modFeedback && (
                    <p role="status" className="bpn-hint" style={{ marginTop: '0.5rem' }}>
                      {modFeedback}
                    </p>
                  )}
                </form>

                <h3 style={{ marginTop: '1rem' }}>Append-Only Moderation Audit Trail ({auditSnapshot.length})</h3>
                {auditSnapshot.length === 0 ? (
                  <p className="bpn-hint">No moderation actions recorded in this session yet.</p>
                ) : (
                  <ul>
                    {auditSnapshot.map((entry) => (
                      <li key={entry.id}>
                        <code>{entry.timestamp}</code> · <strong>{entry.action}</strong> on{' '}
                        <code>{entry.targetId}</code> ({entry.previousStatus} → {entry.nextStatus}) — {entry.reason}{' '}
                        <code>[{entry.entryHash}]</code>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Always-present print/reference citations block */}
        <section className="bpn-card" aria-labelledby="bpn-print-citations-heading">
          <h2 id="bpn-print-citations-heading">Verified Source Citations &amp; Verification Dates</h2>
          <p className="bpn-hint">
            Schema: <code>{FEATURE_SPEC.schemaVersion}</code> · Reference Date: <code>{referenceDate}</code>
          </p>
          <ul>
            {searchResult.results.slice(0, 6).map((src) => (
              <li key={`cite-${src.id}`}>
                {src.sourceName} — {src.authority} ({src.jurisdiction}) · Issue: {src.issueDate} · Last Checked:{' '}
                {String(src.lastCheckedAt).slice(0, 10)} · Status: {src.reviewStatus}
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="bpn-hint" style={{ marginTop: '1rem' }}>
        {NO_GUARANTEE_DISCLAIMER}
      </footer>
    </div>
  );
}
