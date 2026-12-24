import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileCheck2,
  Landmark,
  Printer,
  RefreshCw,
  RotateCcw,
  Scale,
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
  DEFAULT_REFERENCE_DATE,
  FEATURE_SPEC,
  GLOSSARY_TERMS,
  JOURNEY_STATES,
  NO_GUARANTEE_DISCLAIMER,
  OFFICIAL_HANDOFF_NOTICE,
  OFFICIAL_SOURCES,
  RESPONSIBLE_AUTHORITIES,
  SETTING_TYPES,
  SLIP_PRESERVATION_CHECKLIST,
  SOURCE_REVIEW_STATES,
  UPLOAD_PRIVACY_DISCLOSURE,
  VERIFICATION_MARK_STATUSES,
  analyzeWeighmentSlip,
  buildStructuredComplaintSummary,
  createDefaultFilters,
  createSourceGovernanceEngine,
  exportChecklistMarkdown,
  exportEvidenceIndexJson,
  prepareSummarySharePayload,
  projectPublicSources,
  searchAndFilterCalibrationGuide,
  validateAndPrepareEvidenceFile,
} from '../services/weighbridgeCalibrationService';
import {
  clearWeighbridgeState,
  loadWeighbridgeState,
  rollbackStoredWeighbridgeState,
  saveWeighbridgeState,
} from '../services/weighbridgeCalibrationStorage';
import './WeighbridgeCalibrationWorkspace.css';

const TABS = Object.freeze([
  { id: 'slip', key: 'weighbridgeCalibration.tabs.slip', fallback: '1. Slip, Marks & Checklist' },
  { id: 'evidence', key: 'weighbridgeCalibration.tabs.evidence', fallback: '2. Safe Photos & Metadata Strip' },
  { id: 'sources', key: 'weighbridgeCalibration.tabs.sources', fallback: '3. Authorities & Rules Search' },
  { id: 'summary', key: 'weighbridgeCalibration.tabs.summary', fallback: '4. Summary, Review & Glossary' },
  { id: 'moderation', key: 'weighbridgeCalibration.tabs.moderation', fallback: '5. Review Queue & Appeals' },
]);

const JURISDICTIONS = Object.freeze([
  'All India',
  'Maharashtra',
  'Delhi',
  'Karnataka',
  'Uttar Pradesh',
  'Tamil Nadu',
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
    return <span className="wbc-badge wbc-badge-binding">Binding Requirement</span>;
  }
  if (bindingNature === BINDING_NATURE.UNVERIFIED_SUBMISSION) {
    return <span className="wbc-badge wbc-badge-unverified">Unverified Submission</span>;
  }
  return <span className="wbc-badge wbc-badge-note">Explanatory Note</span>;
}

export default function WeighbridgeCalibrationWorkspace(props = {}) {
  const authCtx = useOptionalAuth();
  const currentUser = authCtx?.user || null;
  const actorId = currentUser?.id || null;

  return (
    <WeighbridgeCalibrationWorkspaceInner
      key={actorId || 'guest'}
      currentUser={currentUser}
      actorId={actorId}
      {...props}
    />
  );
}

function WeighbridgeCalibrationWorkspaceInner({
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
  const [activeTab, setActiveTab] = useState('slip');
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

  // Governance engine & remote/offline load state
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
          'Some regional Legal Metrology records are awaiting verification or could not be refreshed.'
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
      setLoadError(err?.message || 'Unable to refresh official source registry. Cached guidance remains usable.');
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
        setLoadError(err?.message || 'Unable to refresh official source registry. Cached guidance remains usable.');
        setLoadState('error');
      });
    return () => {
      active = false;
    };
  }, [applyLoadedPayload, loadInitialData, lowBandwidth]);

  // Persistent consent-gated & account-isolated state
  const [persistedState, setPersistedState] = useState(() =>
    loadWeighbridgeState({ storage: customStorage, actorId })
  );
  const [storageStatus, setStorageStatus] = useState('');

  const persistIfConsented = useCallback(
    (nextState) => {
      setPersistedState(nextState);
      if (nextState.consentGranted) {
        const res = saveWeighbridgeState(nextState, { storage: customStorage, actorId });
        if (!res.ok) {
          setStorageStatus(
            res.reason === 'forbidden_pii'
              ? 'Save blocked: remove personal identifiers (phone, email, Aadhaar, PAN, IFSC, or passwords).'
              : 'Unable to persist locally.'
          );
        } else {
          setStorageStatus('Saved privately for your active profile on this device.');
        }
      }
    },
    [customStorage, actorId]
  );

  // Slip intake & analysis state
  const [analysisResult, setAnalysisResult] = useState(null);
  const [slipFieldErrors, setSlipFieldErrors] = useState({});
  const [slipErrors, setSlipErrors] = useState([]);
  const slipErrorRef = useRef(null);

  // Evidence attachment state (Tab 2)
  const [disclosureConfirmed, setDisclosureConfirmed] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadFixHint, setUploadFixHint] = useState('');

  // Search & multi-filter state (Tab 3)
  const [filters, setFilters] = useState(createDefaultFilters);

  // Summary & review gate state (Tab 4)
  const [summaryError, setSummaryError] = useState('');
  const [exportNotice, setExportNotice] = useState('');

  // Moderation, flags, appeals (Tab 5)
  const [flagSourceId, setFlagSourceId] = useState(OFFICIAL_SOURCES[0].id);
  const [flagIssueType, setFlagIssueType] = useState('stale_or_broken_link');
  const [flagText, setFlagText] = useState('');
  const [flagUrl, setFlagUrl] = useState('');
  const [flagFeedback, setFlagFeedback] = useState('');

  const [appealTargetId, setAppealTargetId] = useState('');
  const [appealRationale, setAppealRationale] = useState('');
  const [appealFeedback, setAppealFeedback] = useState('');

  const [modTargetId, setModTargetId] = useState('src-up-mandi-electronic-weighment-pending');
  const [modDecision, setModDecision] = useState(SOURCE_REVIEW_STATES.APPROVED);
  const [modReason, setModReason] = useState('');
  const [modFeedback, setModFeedback] = useState('');

  const tabButtonRefs = useRef([]);

  const publicProjection = useMemo(
    () => projectPublicSources(sourcesSnapshot, submissionsSnapshot, referenceDate),
    [sourcesSnapshot, submissionsSnapshot, referenceDate]
  );

  const searchResult = useMemo(
    () => searchAndFilterCalibrationGuide(publicProjection.sources, filters, referenceDate),
    [publicProjection.sources, filters, referenceDate]
  );

  const updateIntakeField = (field, value) => {
    const next = {
      ...persistedState,
      intake: {
        ...persistedState.intake,
        [field]: value,
      },
    };
    persistIfConsented(next);
  };

  const handleToggleChecklist = (id) => {
    const current = persistedState.checkedChecklistIds || [];
    const nextIds = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    persistIfConsented({ ...persistedState, checkedChecklistIds: nextIds });
    setLiveMessage(`Checklist updated (${nextIds.length} of ${SLIP_PRESERVATION_CHECKLIST.length} checked).`);
  };

  const handleToggleConsent = (checked) => {
    if (!checked) {
      clearWeighbridgeState({ storage: customStorage, actorId });
      setPersistedState((prev) => ({ ...prev, consentGranted: false }));
      setStorageStatus('Storage consent withdrawn and local data cleared for this account scope.');
      setLiveMessage('Local storage cleared.');
      return;
    }
    const next = { ...persistedState, consentGranted: true };
    const res = saveWeighbridgeState(next, { storage: customStorage, actorId });
    setPersistedState(next);
    setStorageStatus(res.ok ? 'Consent granted. Private non-PII drafts saved locally.' : 'Could not save locally.');
    setLiveMessage('Local storage consent enabled.');
  };

  const handleAnalyzeSlip = (event) => {
    event.preventDefault();
    const res = analyzeWeighmentSlip(persistedState.intake, referenceDate);
    if (!res.ok) {
      setSlipFieldErrors(res.fieldErrors || {});
      setSlipErrors(res.errors || ['Please check the highlighted slip fields.']);
      setAnalysisResult(null);
      setLiveMessage('Validation errors found in weighment slip form.');
      slipErrorRef.current?.focus();
      return;
    }
    setSlipFieldErrors({});
    setSlipErrors([]);
    setAnalysisResult(res);
    setLiveMessage(`Weighment slip checked. Matched ${res.matchedAuthorities.length} responsible authority records.`);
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
    setLiveMessage('Attachment summary removed from evidence index.');
  };

  const handleGenerateSummary = () => {
    setSummaryError('');
    const built = buildStructuredComplaintSummary({
      intake: persistedState.intake,
      analysis: analysisResult,
      checkedIds: persistedState.checkedChecklistIds,
      attachmentSummaries: persistedState.attachmentSummaries,
      sources: publicProjection.sources,
      referenceDate,
    });
    if (!built.ok) {
      setSummaryError(built.errors.join(' '));
      setLiveMessage('Summary generation failed validation. Check Tab 1 fields.');
      return;
    }
    persistIfConsented({
      ...persistedState,
      summaryDraftText: built.summaryText,
      userReviewedSummary: false,
    });
    setLiveMessage('Structured summary generated. Review and tick confirmation before copying or printing.');
  };

  const handleCopyReviewedSummary = async () => {
    setSummaryError('');
    const payload = prepareSummarySharePayload({
      summaryText: persistedState.summaryDraftText,
      userReviewed: persistedState.userReviewedSummary,
      referenceDate,
    });
    if (!payload.ok) {
      setSummaryError(payload.error);
      setLiveMessage(payload.error);
      return;
    }
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(payload.text);
        setLiveMessage('Reviewed summary copied to clipboard.');
        setExportNotice('Reviewed summary copied to clipboard.');
      } else {
        setExportNotice('Reviewed summary validated. Select and copy the text box manually.');
        setLiveMessage('Reviewed summary validated.');
      }
    } catch {
      setExportNotice('Reviewed summary validated. Clipboard blocked; copy manually from the editor.');
    }
  };

  const handlePrintReviewedPacket = () => {
    setSummaryError('');
    const payload = prepareSummarySharePayload({
      summaryText: persistedState.summaryDraftText,
      userReviewed: persistedState.userReviewedSummary,
      referenceDate,
    });
    if (!payload.ok) {
      setSummaryError(payload.error);
      setLiveMessage(payload.error);
      return;
    }
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
    setLiveMessage('Print view prepared with official citations and verification dates.');
  };

  const handleExportChecklistMd = () => {
    const md = exportChecklistMarkdown({
      intake: persistedState.intake,
      checkedIds: persistedState.checkedChecklistIds,
      sources: publicProjection.sources,
      referenceDate,
    });
    triggerDownload('weighbridge-calibration-checklist.md', md, 'text/markdown;charset=utf-8');
    setExportNotice('Checklist Markdown (.md) exported without registration, including source citations and dates.');
    setLiveMessage('Checklist exported.');
  };

  const handleExportEvidenceIndexJson = () => {
    const json = exportEvidenceIndexJson({
      intake: persistedState.intake,
      analysis: analysisResult,
      checkedIds: persistedState.checkedChecklistIds,
      attachmentSummaries: persistedState.attachmentSummaries,
      sources: publicProjection.sources,
      referenceDate,
    });
    triggerDownload('weighbridge-evidence-index.json', json, 'application/json;charset=utf-8');
    setExportNotice('Evidence Index JSON (.json) exported without registration (zero raw binary files or PII).');
    setLiveMessage('Evidence index exported.');
  };

  const handleResetFilters = () => {
    setFilters(createDefaultFilters());
    setLiveMessage('All source search filters reset.');
  };

  const handleFlagSubmit = (event) => {
    event.preventDefault();
    setFlagFeedback('');
    const res = governanceRef.current.submitFlag({
      sourceId: flagSourceId,
      jurisdiction: persistedState.intake.jurisdiction,
      issueType: flagIssueType,
      reportedIssue: flagText,
      suggestedUrl: flagUrl,
    });
    if (!res.ok) {
      setFlagFeedback(res.error);
      setLiveMessage(res.error);
      return;
    }
    setSubmissionsSnapshot(governanceRef.current.getSubmissions());
    setFlagText('');
    setFlagUrl('');
    setFlagFeedback(
      `Flag ${res.submission.id} recorded as unverified submission (${res.submission.reviewStatus}) awaiting reviewer moderation.`
    );
    setLiveMessage('Source correction flag submitted as awaiting verification.');
  };

  const handleAppealSubmit = (event) => {
    event.preventDefault();
    setAppealFeedback('');
    const res = governanceRef.current.appealItem({
      id: appealTargetId,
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
    setModFeedback(`Updated ${res.item.id} to ${res.item.reviewStatus}. Audit entry ${res.auditEntry.id} appended.`);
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
    const rb = rollbackStoredWeighbridgeState({ storage: customStorage, actorId });
    setStorageStatus(
      rb.ok
        ? `Rolled back snapshot from ${rb.restoredSchemaVersion}.`
        : 'No pre-migration snapshot available on this device.'
    );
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

  return (
    <div className="wbc-shell">
      <a href="#wbc-main-content" className="wbc-skip-link">
        Skip to weighbridge calibration and measurement workspace
      </a>

      <StandardPageHeader
        eyebrow={t('weighbridgeCalibration.eyebrow', 'Legal Metrology & Market Measurement')}
        eyebrowIcon={<Scale size={16} />}
        badgeText={t('weighbridgeCalibration.badge', 'No-Login Export • Local Privacy Check • 5-Tier Routing')}
        badgeType="accent"
        title={t(
          'weighbridgeCalibration.title',
          'Public Weighbridge Calibration & Market Measurement Complaint Guide'
        )}
        subtitle={
          plainLanguage
            ? t(
                'weighbridgeCalibration.subtitlePlain',
                'Keep weighment slip details safe, inspect verification stamps from outside, strip hidden photo data on your device, and export a clear complaint packet.'
              )
            : t(
                'weighbridgeCalibration.subtitle',
                'Preserve weighment slips and facility landmarks, inspect Legal Metrology verification marks safely, strip file metadata locally, and route neutral complaints across Central, State, District, Municipal, and Institutional authorities.'
              )
        }
        align="left"
      />

      {langCtx && language !== 'en' && (
        <div data-testid="wbc-untranslated-notice">
          <UntranslatedBadge />
          <p className="wbc-hint">{FALLBACK_NOTE}</p>
        </div>
      )}

      {/* Top Controls & Registration-Free Exports */}
      <div className="wbc-toolbar-row wbc-no-print">
        <div className="wbc-toolbar-group">
          <button
            type="button"
            className="wbc-btn"
            aria-pressed={plainLanguage}
            onClick={() => setPlainLanguage((p) => !p)}
          >
            <BookOpen size={15} />
            <span>{plainLanguage ? 'Plain Language: On' : 'Plain Language Mode'}</span>
          </button>
          <button
            type="button"
            className="wbc-btn"
            aria-pressed={lowBandwidth}
            onClick={() => setLowBandwidth((b) => !b)}
          >
            <span>{lowBandwidth ? 'Low-Bandwidth: On' : 'Low-Bandwidth Mode'}</span>
          </button>
          <span className="wbc-hint">
            Scope: <strong>{actorId ? `Account (${actorId})` : 'Guest (Device Local)'}</strong> · Schema{' '}
            <code>{FEATURE_SPEC.schemaVersion}</code>
          </span>
        </div>

        <div className="wbc-toolbar-group">
          <button type="button" className="wbc-btn" onClick={handleExportChecklistMd}>
            <Download size={15} />
            <span>Export Checklist (.md)</span>
          </button>
          <button type="button" className="wbc-btn" onClick={handleExportEvidenceIndexJson}>
            <Download size={15} />
            <span>Export Evidence Index (.json)</span>
          </button>
        </div>
      </div>

      {/* Explicit Handoff & Non-Filing Guarantee */}
      <div role="note" className="wbc-banner wbc-banner-info">
        <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: '0.15rem' }} />
        <div>
          <strong>No Official Submission Inside This App:</strong> {OFFICIAL_HANDOFF_NOTICE}
        </div>
      </div>

      {/* Network, Loading, Partial, Failure States */}
      {isOffline && (
        <div data-testid="wbc-offline-banner" role="status" className="wbc-banner wbc-banner-warning">
          <WifiOff size={18} style={{ flexShrink: 0 }} />
          <div>
            <strong>Offline Mode Active:</strong> Bundled Legal Metrology rules, slip checks, file metadata stripping,
            and checklist/evidence-index exports continue working without internet access.
          </div>
        </div>
      )}

      {loadState === 'loading' && (
        <div data-testid="wbc-loading-state" role="status" className="wbc-banner wbc-banner-info">
          <RefreshCw size={18} style={{ flexShrink: 0 }} />
          <div>Loading verified Legal Metrology sources and governance status…</div>
        </div>
      )}

      {loadState === 'partial' && (
        <div data-testid="wbc-partial-state" role="status" className="wbc-banner wbc-banner-warning">
          <AlertTriangle size={18} style={{ flexShrink: 0 }} />
          <div>
            <strong>Partial Verification Data:</strong> {partialMessage}
          </div>
        </div>
      )}

      {loadState === 'error' && (
        <div data-testid="wbc-error-state" role="alert" className="wbc-banner wbc-banner-error">
          <ShieldAlert size={18} style={{ flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <strong>Source Refresh Error:</strong> {loadError}
          </div>
          <button type="button" className="wbc-btn" onClick={handleRetryLoad}>
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      )}

      {/* Stale / Conflict / Awaiting-Verification Global Caution Banner */}
      {(searchResult.summary.staleCount > 0 ||
        searchResult.summary.awaitingVerificationCount > 0 ||
        searchResult.summary.conflictCount > 0) && (
        <div data-testid="wbc-governance-caution" role="note" className="wbc-banner wbc-banner-warning">
          <AlertTriangle size={18} style={{ flexShrink: 0 }} />
          <div>
            <strong>Freshness &amp; Verification Alerts:</strong>{' '}
            {searchResult.summary.staleCount} stale source(s),{' '}
            {searchResult.summary.awaitingVerificationCount} awaiting verification, and{' '}
            {searchResult.summary.conflictCount} conflict notice(s). Verify state fees and local inspector contacts on
            official government portals before filing.
          </div>
        </div>
      )}

      {!lowBandwidth && (
        <section aria-label="Journey stages" className="wbc-card wbc-no-print">
          <h2 style={{ fontSize: '0.95rem' }}>5-Step Evidence &amp; Escalation Journey</h2>
          <ol style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.84rem' }}>
            {JOURNEY_STATES.map((st) => (
              <li key={st.id} style={{ marginBottom: '0.25rem' }}>
                <strong>{plainLanguage ? st.plainLabel : st.label}:</strong> {st.description}
              </li>
            ))}
          </ol>
        </section>
      )}

      {exportNotice && (
        <div role="status" className="wbc-banner wbc-banner-success">
          <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
          <div>{exportNotice}</div>
        </div>
      )}

      <div aria-live="polite" role="status" className="wbc-sr-only">
        {liveMessage}
      </div>

      {/* Main Content */}
      <main id="wbc-main-content" tabIndex={-1}>
        {/* Accessible Tablist */}
        <div role="tablist" aria-label="Weighbridge calibration workflow tabs" className="wbc-tablist wbc-no-print">
          {TABS.map((tab, idx) => (
            <button
              key={tab.id}
              ref={(el) => {
                tabButtonRefs.current[idx] = el;
              }}
              id={`wbc-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls={`wbc-panel-${tab.id}`}
              tabIndex={activeTab === tab.id ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className="wbc-tab"
            >
              {t(tab.key, tab.fallback)}
            </button>
          ))}
        </div>

        {/* TAB 1: SLIP, VERIFICATION MARKS & CHECKLIST */}
        <section
          id="wbc-panel-slip"
          role="tabpanel"
          aria-labelledby="wbc-tab-slip"
          hidden={activeTab !== 'slip'}
        >
          {/* Consent-Gated Account-Isolated Storage Control */}
          <div className="wbc-card wbc-no-print">
            <h2>Device Storage Consent &amp; Account Isolation</h2>
            <p className="wbc-hint">
              Your private weighment slip notes and evidence index are isolated by account scope on this browser and
              saved only if you opt in. Never enter Aadhaar, PAN, full phone numbers, emails, IFSC, or passwords.
            </p>
            <div style={{ marginTop: '0.75rem' }}>
              <label className="wbc-checkbox-row" htmlFor="wbc-consent-toggle">
                <input
                  id="wbc-consent-toggle"
                  type="checkbox"
                  checked={Boolean(persistedState.consentGranted)}
                  onChange={(e) => handleToggleConsent(e.target.checked)}
                />
                <span>
                  Allow private consent-gated local saving on this browser (can be cleared or withdrawn anytime).
                </span>
              </label>
            </div>
            <div className="wbc-toolbar-group">
              <button
                type="button"
                className="wbc-btn wbc-btn-danger"
                onClick={() => handleToggleConsent(false)}
              >
                <Trash2 size={14} /> Clear My Saved Data
              </button>
              {persistedState.previousVersionSnapshot && (
                <button type="button" className="wbc-btn" onClick={handleRollback}>
                  <RotateCcw size={14} /> Check Migration Rollback Snapshot
                </button>
              )}
              {storageStatus && <span className="wbc-hint">{storageStatus}</span>}
            </div>
          </div>

          {/* Slip Preservation & Verification Marks Form */}
          <div className="wbc-card">
            <h2>Preserve Weighment Slip &amp; Verification Mark Details</h2>
            {slipErrors.length > 0 && (
              <div
                ref={slipErrorRef}
                tabIndex={-1}
                role="alert"
                className="wbc-banner wbc-banner-error"
              >
                <ShieldAlert size={18} style={{ flexShrink: 0 }} />
                <div>
                  <strong>Check slip fields before analyzing:</strong>
                  <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.2rem' }}>
                    {slipErrors.map((err, i) => (
                      <li key={`${err}-${i}`}>{err}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            <form onSubmit={handleAnalyzeSlip} noValidate>
              <div className="wbc-grid-2">
                <div className="wbc-field">
                  <label htmlFor="wbc-setting-type">Weighing Instrument Setting</label>
                  <select
                    id="wbc-setting-type"
                    className="wbc-select"
                    value={persistedState.intake.settingType}
                    onChange={(e) => updateIntakeField('settingType', e.target.value)}
                  >
                    {SETTING_TYPES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {plainLanguage ? s.plainLabel : s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="wbc-field">
                  <label htmlFor="wbc-jurisdiction">State / UT Jurisdiction</label>
                  <select
                    id="wbc-jurisdiction"
                    className="wbc-select"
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

              <div className="wbc-grid-2">
                <div className="wbc-field">
                  <label htmlFor="wbc-location">Facility / Market Area (General Landmark Only)</label>
                  <input
                    id="wbc-location"
                    type="text"
                    className="wbc-input"
                    maxLength={140}
                    value={persistedState.intake.districtOrMarket}
                    onChange={(e) => updateIntakeField('districtOrMarket', e.target.value)}
                    aria-invalid={Boolean(slipFieldErrors.districtOrMarket)}
                    aria-describedby={
                      slipFieldErrors.districtOrMarket ? 'wbc-location-hint wbc-location-err' : 'wbc-location-hint'
                    }
                    placeholder="e.g. Pune Market Yard Gate 2 Weighbridge"
                  />
                  <p id="wbc-location-hint" className="wbc-hint">
                    Exclude personal names, mobile numbers, and personal IDs.
                  </p>
                  {slipFieldErrors.districtOrMarket && (
                    <p id="wbc-location-err" className="wbc-field-error">
                      {slipFieldErrors.districtOrMarket}
                    </p>
                  )}
                </div>

                <div className="wbc-field">
                  <label htmlFor="wbc-slip-ref">Masked Slip Reference (Optional)</label>
                  <input
                    id="wbc-slip-ref"
                    type="text"
                    className="wbc-input"
                    maxLength={40}
                    value={persistedState.intake.maskedSlipRef}
                    onChange={(e) => updateIntakeField('maskedSlipRef', e.target.value)}
                    aria-invalid={Boolean(slipFieldErrors.maskedSlipRef)}
                    placeholder="e.g. WB-XXXX-4092"
                  />
                </div>
              </div>

              <div className="wbc-grid-3">
                <div className="wbc-field">
                  <label htmlFor="wbc-date">Weighment / Observation Date</label>
                  <input
                    id="wbc-date"
                    type="date"
                    className="wbc-input"
                    value={persistedState.intake.weighmentDate}
                    onChange={(e) => updateIntakeField('weighmentDate', e.target.value)}
                    aria-invalid={Boolean(slipFieldErrors.weighmentDate)}
                    aria-describedby={slipFieldErrors.weighmentDate ? 'wbc-date-err' : undefined}
                  />
                  {slipFieldErrors.weighmentDate && (
                    <p id="wbc-date-err" className="wbc-field-error">
                      {slipFieldErrors.weighmentDate}
                    </p>
                  )}
                </div>

                <div className="wbc-field">
                  <label htmlFor="wbc-mark-status">Verification Certificate / Seal Observed</label>
                  <select
                    id="wbc-mark-status"
                    className="wbc-select"
                    value={persistedState.intake.verificationMarkStatus}
                    onChange={(e) => updateIntakeField('verificationMarkStatus', e.target.value)}
                  >
                    {VERIFICATION_MARK_STATUSES.map((m) => (
                      <option key={m.id} value={m.id}>
                        {plainLanguage ? m.plainLabel : m.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="wbc-field">
                  <label htmlFor="wbc-cert-due">Cert Next Due Date (If Visible)</label>
                  <input
                    id="wbc-cert-due"
                    type="date"
                    className="wbc-input"
                    value={persistedState.intake.certificateNextDueDate}
                    onChange={(e) => updateIntakeField('certificateNextDueDate', e.target.value)}
                  />
                </div>
              </div>

              <div className="wbc-grid-3">
                <div className="wbc-field">
                  <label htmlFor="wbc-gross">Gross Weight (kg, optional)</label>
                  <input
                    id="wbc-gross"
                    type="number"
                    step="any"
                    className="wbc-input"
                    value={persistedState.intake.grossWeightKg}
                    onChange={(e) => updateIntakeField('grossWeightKg', e.target.value)}
                    placeholder="e.g. 14820"
                  />
                </div>

                <div className="wbc-field">
                  <label htmlFor="wbc-tare">Tare Weight (kg, optional)</label>
                  <input
                    id="wbc-tare"
                    type="number"
                    step="any"
                    className="wbc-input"
                    value={persistedState.intake.tareWeightKg}
                    onChange={(e) => updateIntakeField('tareWeightKg', e.target.value)}
                    aria-invalid={Boolean(slipFieldErrors.tareWeightKg)}
                    placeholder="e.g. 5200"
                  />
                  {slipFieldErrors.tareWeightKg && (
                    <p className="wbc-field-error">{slipFieldErrors.tareWeightKg}</p>
                  )}
                </div>

                <div className="wbc-field">
                  <label htmlFor="wbc-net">Printed Net Weight (kg, optional)</label>
                  <input
                    id="wbc-net"
                    type="number"
                    step="any"
                    className="wbc-input"
                    value={persistedState.intake.netWeightKg}
                    onChange={(e) => updateIntakeField('netWeightKg', e.target.value)}
                    placeholder="e.g. 9620"
                  />
                </div>
              </div>

              <div className="wbc-grid-2">
                <div className="wbc-field">
                  <label htmlFor="wbc-secondary">Secondary Re-Weighment Reference (kg, Unverified)</label>
                  <input
                    id="wbc-secondary"
                    type="number"
                    step="any"
                    className="wbc-input"
                    value={persistedState.intake.secondaryComparisonNetKg}
                    onChange={(e) => updateIntakeField('secondaryComparisonNetKg', e.target.value)}
                    placeholder="Optional secondary net reading"
                  />
                </div>

                <div className="wbc-field">
                  <label htmlFor="wbc-cert-ref">Masked Certificate Number (Optional)</label>
                  <input
                    id="wbc-cert-ref"
                    type="text"
                    maxLength={40}
                    className="wbc-input"
                    value={persistedState.intake.certificateNumberMasked}
                    onChange={(e) => updateIntakeField('certificateNumberMasked', e.target.value)}
                    placeholder="e.g. CERT-MH-2025-XXXX"
                  />
                </div>
              </div>

              <div className="wbc-field">
                <label htmlFor="wbc-notes">Objective Observations (Factual &amp; Neutral Only)</label>
                <textarea
                  id="wbc-notes"
                  rows={3}
                  maxLength={800}
                  className="wbc-textarea"
                  value={persistedState.intake.observationNotes}
                  onChange={(e) => updateIntakeField('observationNotes', e.target.value)}
                  aria-invalid={Boolean(slipFieldErrors.observationNotes)}
                  aria-describedby={
                    slipFieldErrors.observationNotes ? 'wbc-notes-hint wbc-notes-err' : 'wbc-notes-hint'
                  }
                  placeholder="Describe what was visible (display orientation, zero reading before load, certificate visibility, slip fields) without accusing fraud."
                />
                <p id="wbc-notes-hint" className="wbc-hint">
                  Accusatory terms (fraud, cheat, scam, rigged, tampered) and personal data are blocked.
                </p>
                {slipFieldErrors.observationNotes && (
                  <p id="wbc-notes-err" className="wbc-field-error">
                    {slipFieldErrors.observationNotes}
                  </p>
                )}
              </div>

              <button type="submit" className="wbc-btn wbc-btn-primary">
                <Scale size={15} /> Check Slip Math &amp; Match Authorities
              </button>
            </form>

            {analysisResult && analysisResult.ok && (
              <div data-testid="wbc-analysis-result" style={{ marginTop: '1.1rem' }}>
                <h3>Transparent Slip Checks &amp; Matched Authorities</h3>
                <ul>
                  {analysisResult.findings.map((f) => (
                    <li key={f.id} style={{ marginBottom: '0.45rem' }}>
                      <strong>{f.label}:</strong> {f.detail} <code>[{f.formula}]</code>
                    </li>
                  ))}
                </ul>
                <p className="wbc-hint">{analysisResult.disclaimer}</p>
                <h4>Responsible Authorities Matched ({analysisResult.matchedAuthorities.length})</h4>
                <ul>
                  {analysisResult.matchedAuthorities.map((a) => (
                    <li key={a.id}>
                      <strong>[{a.level.toUpperCase()}] {a.name}</strong> — {a.role}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Checklist */}
          <div className="wbc-card">
            <h2>Safe Observation &amp; Slip Preservation Checklist</h2>
            <p className="wbc-hint">
              {(persistedState.checkedChecklistIds || []).length} of {SLIP_PRESERVATION_CHECKLIST.length} steps confirmed
            </p>
            {SLIP_PRESERVATION_CHECKLIST.map((item) => {
              const checked = (persistedState.checkedChecklistIds || []).includes(item.id);
              return (
                <label key={item.id} className="wbc-checkbox-row" htmlFor={`wbc-chk-${item.id}`}>
                  <input
                    id={`wbc-chk-${item.id}`}
                    type="checkbox"
                    checked={checked}
                    onChange={() => handleToggleChecklist(item.id)}
                  />
                  <span>{plainLanguage ? item.plainLabel : item.label}</span>
                </label>
              );
            })}
          </div>
        </section>

        {/* TAB 2: SAFE EVIDENCE FILES & METADATA STRIP */}
        <section
          id="wbc-panel-evidence"
          role="tabpanel"
          aria-labelledby="wbc-tab-evidence"
          hidden={activeTab !== 'evidence'}
        >
          <div className="wbc-card">
            <h2>{UPLOAD_PRIVACY_DISCLOSURE.title}</h2>
            <ul style={{ paddingLeft: '1.2rem', lineHeight: 1.55 }}>
              <li>
                <strong>Storage Scope:</strong> {UPLOAD_PRIVACY_DISCLOSURE.storageScope}
              </li>
              <li>
                <strong>Retention:</strong> {UPLOAD_PRIVACY_DISCLOSURE.retentionPolicy}
              </li>
              <li>
                <strong>Sharing:</strong> {UPLOAD_PRIVACY_DISCLOSURE.sharingPolicy}
              </li>
              <li>
                <strong>Residual Risk:</strong> {UPLOAD_PRIVACY_DISCLOSURE.residualRisk}
              </li>
            </ul>

            <label className="wbc-checkbox-row" htmlFor="wbc-upload-disclosure">
              <input
                id="wbc-upload-disclosure"
                type="checkbox"
                checked={disclosureConfirmed}
                onChange={(e) => {
                  setDisclosureConfirmed(e.target.checked);
                  if (e.target.checked) setUploadError('');
                }}
              />
              <span>
                I read the storage, retention, and residual pixel risk notice and masked sensitive details before
                checking files.
              </span>
            </label>

            <div className="wbc-field">
              <label htmlFor="wbc-file-input">
                <Upload size={14} style={{ verticalAlign: 'middle', marginRight: '0.35rem' }} />
                Inspect &amp; Strip Metadata From Weighment Slip / Certificate File (JPEG, PNG, WebP, PDF)
              </label>
              <input
                id="wbc-file-input"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                onChange={handleAttachmentChange}
                className="wbc-input"
              />
            </div>

            {uploadError && (
              <div data-testid="wbc-upload-error" role="alert" className="wbc-banner wbc-banner-error">
                <ShieldAlert size={18} style={{ flexShrink: 0 }} />
                <div>
                  <strong>File Rejected:</strong> {uploadError}
                  {uploadFixHint && <div className="wbc-hint">Next step: {uploadFixHint}</div>}
                </div>
              </div>
            )}

            <h3>Sanitized Local Evidence Index ({(persistedState.attachmentSummaries || []).length})</h3>
            {(persistedState.attachmentSummaries || []).length === 0 ? (
              <p className="wbc-hint">
                No files indexed yet. Only sanitized file summaries (SHA-256 hash &amp; stripped metadata tags) are kept.
              </p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {(persistedState.attachmentSummaries || []).map((att) => (
                  <li key={att.id} className="wbc-card" style={{ marginBottom: '0.75rem' }}>
                    <div className="wbc-toolbar-group" style={{ justifyContent: 'space-between' }}>
                      <div>
                        <strong>
                          <FileCheck2 size={15} style={{ verticalAlign: 'middle', marginRight: '0.3rem' }} />
                          {att.displayName}
                        </strong>{' '}
                        <span className="wbc-hint">
                          ({att.mime} · {formatBytes(att.finalBytes)} · SHA-256: <code>{att.sha256.slice(0, 14)}…</code>)
                        </span>
                      </div>
                      <button
                        type="button"
                        className="wbc-btn wbc-btn-danger"
                        onClick={() => handleRemoveAttachment(att.id)}
                      >
                        <Trash2 size={14} /> Remove
                      </button>
                    </div>
                    <p className="wbc-hint" style={{ marginTop: '0.4rem' }}>
                      Metadata stripped:{' '}
                      {(att.removed || []).length > 0
                        ? att.removed.map((tag) => REMOVED_TEXT[tag] || tag).join(', ')
                        : 'None detected'}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* TAB 3: AUTHORITIES, RULES SEARCH & FRESHNESS */}
        <section
          id="wbc-panel-sources"
          role="tabpanel"
          aria-labelledby="wbc-tab-sources"
          hidden={activeTab !== 'sources'}
        >
          <div className="wbc-card">
            <h2>Search Official Rules, Jurisdictions &amp; Governance Status</h2>
            <div className="wbc-grid-3">
              <div className="wbc-field">
                <label htmlFor="wbc-filter-q">Search Terms</label>
                <input
                  id="wbc-filter-q"
                  type="search"
                  className="wbc-input"
                  value={filters.query}
                  onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
                  placeholder="e.g. GATC, verification, weighbridge, 1915"
                />
              </div>

              <div className="wbc-field">
                <label htmlFor="wbc-filter-jurisdiction">Jurisdiction / Place</label>
                <select
                  id="wbc-filter-jurisdiction"
                  className="wbc-select"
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

              <div className="wbc-field">
                <label htmlFor="wbc-filter-authority">Authority Level</label>
                <select
                  id="wbc-filter-authority"
                  className="wbc-select"
                  value={filters.authorityLevel}
                  onChange={(e) => setFilters((f) => ({ ...f, authorityLevel: e.target.value }))}
                >
                  <option value="all">All 5 Authority Levels</option>
                  {AUTHORITY_LEVELS.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="wbc-field">
                <label htmlFor="wbc-filter-binding">Requirement Classification</label>
                <select
                  id="wbc-filter-binding"
                  className="wbc-select"
                  value={filters.bindingNature}
                  onChange={(e) => setFilters((f) => ({ ...f, bindingNature: e.target.value }))}
                >
                  <option value="all">All Classifications</option>
                  <option value={BINDING_NATURE.BINDING_REQUIREMENT}>Binding Legal Requirement</option>
                  <option value={BINDING_NATURE.EXPLANATORY_NOTE}>Explanatory Note</option>
                  <option value={BINDING_NATURE.UNVERIFIED_SUBMISSION}>Unverified Submission</option>
                </select>
              </div>

              <div className="wbc-field">
                <label htmlFor="wbc-filter-status">Freshness &amp; Review Filter</label>
                <select
                  id="wbc-filter-status"
                  className="wbc-select"
                  value={filters.reviewStatus}
                  onChange={(e) => setFilters((f) => ({ ...f, reviewStatus: e.target.value }))}
                >
                  <option value="all">All Active Records</option>
                  <option value="approved">Approved Only</option>
                  <option value="awaiting_verification">Awaiting Verification</option>
                  <option value="stale_only">Stale Sources Only</option>
                  <option value="conflicts_only">Conflicts Reported</option>
                </select>
              </div>

              <div className="wbc-field">
                <label htmlFor="wbc-filter-sort">Sort Order (Transparent)</label>
                <select
                  id="wbc-filter-sort"
                  className="wbc-select"
                  value={filters.sortBy}
                  onChange={(e) => setFilters((f) => ({ ...f, sortBy: e.target.value }))}
                >
                  <option value="relevance">Relevance (Keyword + Binding Priority)</option>
                  <option value="newest_checked">Newest Last-Checked First</option>
                  <option value="oldest_checked">Oldest Last-Checked First</option>
                  <option value="authority_level">Authority Tier (Central → Institutional)</option>
                  <option value="staleness_risk">Governance Caution Priority</option>
                </select>
              </div>

              <div className="wbc-field">
                <label htmlFor="wbc-filter-date-from">Checked From Date</label>
                <input
                  id="wbc-filter-date-from"
                  type="date"
                  className="wbc-input"
                  value={filters.dateFrom}
                  onChange={(e) => setFilters((f) => ({ ...f, dateFrom: e.target.value }))}
                />
              </div>

              <div className="wbc-field">
                <label htmlFor="wbc-filter-date-to">Checked To Date</label>
                <input
                  id="wbc-filter-date-to"
                  type="date"
                  className="wbc-input"
                  value={filters.dateTo}
                  onChange={(e) => setFilters((f) => ({ ...f, dateTo: e.target.value }))}
                />
              </div>

              <div className="wbc-field" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="wbc-btn" onClick={handleResetFilters}>
                  <RotateCcw size={14} /> Reset All Filters ({searchResult.activeFilterCount})
                </button>
              </div>
            </div>

            <p className="wbc-hint" data-testid="wbc-ordering-explanation">
              <strong>Matching &amp; Ordering Logic:</strong> {searchResult.orderingExplanation} Showing{' '}
              {searchResult.summary.filteredCount} of {searchResult.summary.totalCount} records.
            </p>

            {searchResult.results.length === 0 ? (
              <div data-testid="wbc-empty-state" role="status" className="wbc-banner wbc-banner-info">
                <div>
                  <strong>No source records matched your active filters.</strong>
                  <div style={{ marginTop: '0.5rem' }}>
                    <button type="button" className="wbc-btn" onClick={handleResetFilters}>
                      Reset Filters
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div>
                {searchResult.results.map((src) => {
                  const safeLink = safeHttpUrl(src.url);
                  return (
                    <article key={src.id} className="wbc-card">
                      <div className="wbc-badge-row">
                        {renderBindingBadge(src.bindingNature)}
                        <span className="wbc-badge wbc-badge-note">{src.authorityLevel}</span>
                        <span className="wbc-badge wbc-badge-note">{src.jurisdiction}</span>
                        {src.isStale && <span className="wbc-badge wbc-badge-stale">Stale Source</span>}
                        {src.isAwaitingVerification && (
                          <span className="wbc-badge wbc-badge-unverified">Awaiting Verification</span>
                        )}
                      </div>
                      <h3>{src.sourceName}</h3>
                      <p className="wbc-hint">
                        Authority: <strong>{src.authority}</strong> · Issue Date: {src.issueDate} · Last Checked:{' '}
                        {String(src.lastCheckedAt).slice(0, 10)} · Review Cycle: every {src.reviewIntervalDays} days
                      </p>
                      <p style={{ margin: '0.45rem 0' }}>
                        {plainLanguage ? src.plainLanguageSummary : src.authoritativeExcerpt}
                      </p>
                      {!lowBandwidth && !plainLanguage && (
                        <p className="wbc-hint">Plain summary: {src.plainLanguageSummary}</p>
                      )}
                      {src.needsCautionWarning && (
                        <div className="wbc-banner wbc-banner-warning" style={{ marginTop: '0.5rem' }}>
                          <AlertTriangle size={15} style={{ flexShrink: 0 }} />
                          <div>{src.cautionReasons.join(' | ')}</div>
                        </div>
                      )}
                      <p className="wbc-hint">
                        <strong>Match explanation:</strong> {(src.matchReasons || []).join(' • ')}
                      </p>
                      {safeLink && (
                        <a
                          href={safeLink}
                          target="_blank"
                          rel="noreferrer"
                          className="wbc-btn"
                          style={{ textDecoration: 'none', marginTop: '0.35rem' }}
                        >
                          <ExternalLink size={14} /> Open Official Source (External)
                        </a>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* 5-Tier Authority Directory */}
          <div className="wbc-card">
            <h2>
              <Landmark size={18} style={{ verticalAlign: 'middle', marginRight: '0.4rem' }} />
              Responsible Authorities Across All 5 Levels
            </h2>
            <p className="wbc-hint">{OFFICIAL_HANDOFF_NOTICE}</p>
            <div className="wbc-grid-2">
              {RESPONSIBLE_AUTHORITIES.map((auth) => {
                const href = safeHttpUrl(auth.handoffUrl);
                return (
                  <div key={auth.id} className="wbc-card" style={{ marginBottom: 0 }}>
                    <span className="wbc-badge wbc-badge-note">{auth.level.toUpperCase()}</span>
                    <h3 style={{ marginTop: '0.4rem', fontSize: '1rem' }}>{auth.name}</h3>
                    <p className="wbc-hint">Jurisdiction: {auth.jurisdiction}</p>
                    <p style={{ fontSize: '0.88rem' }}>{auth.role}</p>
                    {href && (
                      <a href={href} target="_blank" rel="noreferrer" className="wbc-btn" style={{ textDecoration: 'none' }}>
                        <ExternalLink size={14} /> {auth.handoffLabel}
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* TAB 4: EDITABLE STRUCTURED SUMMARY, MANDATORY REVIEW GATE & GLOSSARY */}
        <section
          id="wbc-panel-summary"
          role="tabpanel"
          aria-labelledby="wbc-tab-summary"
          hidden={activeTab !== 'summary'}
        >
          <div className="wbc-card">
            <h2>Editable Complaint Summary &amp; Mandatory User Review</h2>
            <p className="wbc-hint">
              Generate a neutral structured summary from your weighment slip and evidence index, edit if needed, and
              review all dates and unverified labels before copying or printing.
            </p>

            <div className="wbc-toolbar-group" style={{ marginBottom: '0.9rem' }}>
              <button type="button" className="wbc-btn wbc-btn-primary" onClick={handleGenerateSummary}>
                Generate Structured Summary
              </button>
              <button type="button" className="wbc-btn" onClick={handleCopyReviewedSummary}>
                <Copy size={14} /> Copy Reviewed Summary
              </button>
              <button type="button" className="wbc-btn" onClick={handlePrintReviewedPacket}>
                <Printer size={14} /> Print Official Packet
              </button>
            </div>

            {summaryError && (
              <div data-testid="wbc-summary-error" role="alert" className="wbc-banner wbc-banner-error">
                <ShieldAlert size={18} style={{ flexShrink: 0 }} />
                <div>{summaryError}</div>
              </div>
            )}

            <div className="wbc-field">
              <label htmlFor="wbc-summary-textarea">Editable Summary Text (Neutral Observations &amp; Citations)</label>
              <textarea
                id="wbc-summary-textarea"
                rows={12}
                className="wbc-textarea"
                value={persistedState.summaryDraftText}
                onChange={(e) =>
                  persistIfConsented({
                    ...persistedState,
                    summaryDraftText: e.target.value,
                    userReviewedSummary: false,
                  })
                }
                placeholder="Click 'Generate Structured Summary' above or write a neutral factual summary with dates and slip references."
              />
            </div>

            <label className="wbc-checkbox-row" htmlFor="wbc-summary-reviewed">
              <input
                id="wbc-summary-reviewed"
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
                I reviewed the generated text, dates, evidence references, neutral wording, and unverified labels before
                copying, printing, or sharing externally.
              </span>
            </label>
          </div>

          {/* Plain-Language Glossary */}
          <div className="wbc-card">
            <h2>Plain-Language Legal Metrology &amp; Weighment Glossary</h2>
            <div className="wbc-grid-2">
              {GLOSSARY_TERMS.map((g) => (
                <div key={g.id} className="wbc-card" style={{ marginBottom: 0 }}>
                  <h3 style={{ fontSize: '0.98rem' }}>{g.term}</h3>
                  <p style={{ fontSize: '0.88rem', margin: '0.35rem 0' }}>{g.plainDefinition}</p>
                  <p className="wbc-hint">Reference: {g.officialTerm}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* TAB 5: SOURCE REVIEW QUEUE, APPEALS & AUDIT LOG */}
        <section
          id="wbc-panel-moderation"
          role="tabpanel"
          aria-labelledby="wbc-tab-moderation"
          hidden={activeTab !== 'moderation'}
        >
          {/* Public Flag Form */}
          <div className="wbc-card">
            <h2>Flag Stale, Conflicting, or Incomplete Source</h2>
            <p className="wbc-hint">
              Submitted flags remain clearly tagged as <strong>Unverified Submission</strong> and{' '}
              <strong>Awaiting Verification</strong> until reviewed by an authorized Legal Metrology maintainer.
            </p>
            <form onSubmit={handleFlagSubmit} noValidate>
              <div className="wbc-grid-2">
                <div className="wbc-field">
                  <label htmlFor="wbc-flag-source">Target Source Record</label>
                  <select
                    id="wbc-flag-source"
                    className="wbc-select"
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

                <div className="wbc-field">
                  <label htmlFor="wbc-flag-type">Issue Type</label>
                  <select
                    id="wbc-flag-type"
                    className="wbc-select"
                    value={flagIssueType}
                    onChange={(e) => setFlagIssueType(e.target.value)}
                  >
                    <option value="stale_or_broken_link">Stale Date or Broken Official Link</option>
                    <option value="conflicting_rule">Conflicting State / Central Rule</option>
                    <option value="missing_local_authority">Missing District / Municipal Contact</option>
                  </select>
                </div>
              </div>

              <div className="wbc-field">
                <label htmlFor="wbc-flag-text">Neutral Description of Issue</label>
                <textarea
                  id="wbc-flag-text"
                  rows={2}
                  className="wbc-textarea"
                  value={flagText}
                  onChange={(e) => setFlagText(e.target.value)}
                  placeholder="Describe what link, rule date, or district office detail needs updating (no personal data)."
                />
              </div>

              <div className="wbc-field">
                <label htmlFor="wbc-flag-url">Suggested Official https:// URL (Optional)</label>
                <input
                  id="wbc-flag-url"
                  type="url"
                  className="wbc-input"
                  value={flagUrl}
                  onChange={(e) => setFlagUrl(e.target.value)}
                  placeholder="https://consumeraffairs.gov.in"
                />
              </div>

              <button type="submit" className="wbc-btn wbc-btn-primary">
                Submit Unverified Flag
              </button>
              {flagFeedback && (
                <p role="status" className="wbc-hint" style={{ marginTop: '0.5rem' }}>
                  {flagFeedback}
                </p>
              )}
            </form>

            {publicProjection.unverifiedSubmissions.length > 0 && (
              <div style={{ marginTop: '1rem' }}>
                <h3>Recent Unverified Community Flags</h3>
                <ul>
                  {publicProjection.unverifiedSubmissions.map((sub) => (
                    <li key={sub.id}>
                      <strong>[{sub.reviewStatus}]</strong> {sub.reportedIssue} ({sub.jurisdiction})
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Appeals */}
          <div className="wbc-card">
            <h2>Correction &amp; Rejection Appeals</h2>
            {appealableItems.length === 0 ? (
              <p className="wbc-hint">No rejected or needs_correction records currently awaiting appeal.</p>
            ) : (
              <form onSubmit={handleAppealSubmit} noValidate>
                <div className="wbc-field">
                  <label htmlFor="wbc-appeal-target">Select Rejected / Needs-Correction Item</label>
                  <select
                    id="wbc-appeal-target"
                    className="wbc-select"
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
                <div className="wbc-field">
                  <label htmlFor="wbc-appeal-rationale">Appeal Rationale (With Official Citation)</label>
                  <input
                    id="wbc-appeal-rationale"
                    type="text"
                    className="wbc-input"
                    value={appealRationale}
                    onChange={(e) => setAppealRationale(e.target.value)}
                    placeholder="Provide updated gazette or portal reference"
                  />
                </div>
                <button type="submit" className="wbc-btn">
                  Submit Appeal to Re-Open Verification
                </button>
                {appealFeedback && <p className="wbc-hint">{appealFeedback}</p>}
              </form>
            )}
          </div>

          {/* Reviewer / Admin Moderation & Audit Panel */}
          <div className="wbc-card">
            <h2>Source-Review Queue &amp; Moderation Audit Log</h2>
            {!isReviewerOrAdmin ? (
              <p role="note" className="wbc-hint">
                Reviewer or Administrator sign-in is required to approve, request correction, reject, or retire sources
                and inspect moderation audit records.
              </p>
            ) : (
              <div>
                <form onSubmit={handleModerationDecide} noValidate>
                  <div className="wbc-grid-2">
                    <div className="wbc-field">
                      <label htmlFor="wbc-mod-target">Source / Submission ID</label>
                      <select
                        id="wbc-mod-target"
                        className="wbc-select"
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
                    <div className="wbc-field">
                      <label htmlFor="wbc-mod-decision">Moderation Decision</label>
                      <select
                        id="wbc-mod-decision"
                        className="wbc-select"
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
                  <div className="wbc-field">
                    <label htmlFor="wbc-mod-reason">Neutral Moderation Reason (Required)</label>
                    <input
                      id="wbc-mod-reason"
                      type="text"
                      className="wbc-input"
                      value={modReason}
                      onChange={(e) => setModReason(e.target.value)}
                      placeholder="e.g. Verified against official DoCA notification"
                    />
                  </div>
                  <button type="submit" className="wbc-btn wbc-btn-primary">
                    Record Moderation Decision
                  </button>
                  {modFeedback && (
                    <p role="status" className="wbc-hint" style={{ marginTop: '0.5rem' }}>
                      {modFeedback}
                    </p>
                  )}
                </form>

                <h3 style={{ marginTop: '1rem' }}>Append-Only Moderation Audit Trail ({auditSnapshot.length})</h3>
                {auditSnapshot.length === 0 ? (
                  <p className="wbc-hint">No moderation actions recorded in this session yet.</p>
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
      </main>
      <footer className="wbc-hint" style={{ marginTop: '1rem' }}>
        {NO_GUARANTEE_DISCLAIMER}
      </footer>
    </div>
  );
}
