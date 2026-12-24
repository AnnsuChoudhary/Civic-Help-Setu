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
  DISPUTE_TYPES,
  EVENT_PURPOSES,
  FACILITY_CATEGORIES,
  FEATURE_SPEC,
  GLOSSARY_TERMS,
  HALL_AUTHORITY_PROFILES,
  JOURNEY_STATES,
  NO_GUARANTEE_DISCLAIMER,
  NON_LIVE_AVAILABILITY_NOTICE,
  OFFICIAL_HANDOFF_NOTICE,
  OFFICIAL_SOURCES,
  PREP_CHECKLIST_ITEMS,
  RESIDUAL_UPLOAD_RISKS,
  RESPONSIBLE_AUTHORITIES,
  SOURCE_REVIEW_STATES,
  UPLOAD_PRIVACY_DISCLOSURE,
  analyzeCommunityHallDispute,
  buildStructuredDisputeSummary,
  createDefaultFilters,
  createSourceGovernanceEngine,
  exportChecklistMarkdown,
  exportEvidenceIndexJson,
  prepareSummarySharePayload,
  projectPublicSources,
  searchAndFilterSources,
  validateAndPrepareEvidenceFile,
} from '../services/communityHallDisputeService';
import {
  clearCommunityHallDisputeState,
  loadCommunityHallDisputeState,
  rollbackStoredCommunityHallDisputeState,
  saveCommunityHallDisputeState,
} from '../services/communityHallDisputeStorage';
import './CommunityHallDisputeWorkspace.css';

const TABS = Object.freeze([
  { id: 'check', key: 'communityHallDispute.tabs.check', fallback: '1. Booking Rules, Fees & Disputes' },
  { id: 'evidence', key: 'communityHallDispute.tabs.evidence', fallback: '2. Private Receipts & Metadata Strip' },
  { id: 'sources', key: 'communityHallDispute.tabs.sources', fallback: '3. Authorities & Official Circulars' },
  { id: 'summary', key: 'communityHallDispute.tabs.summary', fallback: '4. Summary, Review & Export' },
  { id: 'moderation', key: 'communityHallDispute.tabs.moderation', fallback: '5. Review Queue & Appeals' },
]);

const JURISDICTIONS = Object.freeze([
  'All India',
  'Delhi',
  'Karnataka',
  'Maharashtra',
  'Tamil Nadu',
  'Uttar Pradesh',
  'Gujarat',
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
    return <span className="chd-badge chd-badge-binding">Binding Requirement</span>;
  }
  if (bindingNature === BINDING_NATURE.UNVERIFIED_SUBMISSION) {
    return <span className="chd-badge chd-badge-unverified">Unverified Submission</span>;
  }
  return <span className="chd-badge chd-badge-note">Explanatory Note</span>;
}

export default function CommunityHallDisputeWorkspace(props = {}) {
  const authCtx = useOptionalAuth();
  const currentUser = authCtx?.user || null;
  const actorId = currentUser?.id || null;

  return (
    <CommunityHallDisputeWorkspaceInner
      key={actorId || 'guest'}
      currentUser={currentUser}
      actorId={actorId}
      {...props}
    />
  );
}

function CommunityHallDisputeWorkspaceInner({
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
  const [activeTab, setActiveTab] = useState('check');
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
      setAuditSnapshot(governanceRef.current.getAuditLog());
    }
    if (result?.partial) {
      setPartialMessage(
        result.partialMessage ||
          'Some municipal circulars could not be synced; cached records and staleness flags remain visible.'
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
      setLoadError(
        err?.message || 'Unable to refresh municipal hall circulars. Bundled verified circulars remain usable.'
      );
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
        setLoadError(
          err?.message || 'Unable to refresh municipal hall circulars. Bundled verified circulars remain usable.'
        );
        setLoadState('error');
      });
    return () => {
      active = false;
    };
  }, [applyLoadedPayload, loadInitialData, lowBandwidth]);

  const [persistedState, setPersistedState] = useState(() =>
    loadCommunityHallDisputeState({ storage: customStorage, actorId })
  );
  const [storageStatus, setStorageStatus] = useState('');

  const persistIfConsented = useCallback(
    (nextState) => {
      setPersistedState(nextState);
      if (nextState.consentGranted) {
        const res = saveCommunityHallDisputeState(nextState, { storage: customStorage, actorId });
        if (!res.ok) {
          setStorageStatus(
            res.reason === 'forbidden_pii'
              ? 'Not saved: remove personal identifiers (Aadhaar, PAN, phone, email, bank/IFSC, UPI, OTP) first.'
              : 'Unable to save locally in this browser.'
          );
        } else {
          setStorageStatus('Saved privately for this account scope.');
        }
      }
    },
    [actorId, customStorage]
  );

  const updateIntakeField = useCallback(
    (field, value) => {
      const next = {
        ...persistedState,
        intake: {
          ...persistedState.intake,
          [field]: value,
        },
      };
      persistIfConsented(next);
    },
    [persistedState, persistIfConsented]
  );

  const handleConsentToggle = useCallback(
    (checked) => {
      if (checked) {
        const next = { ...persistedState, consentGranted: true };
        setPersistedState(next);
        const res = saveCommunityHallDisputeState(next, { storage: customStorage, actorId });
        setStorageStatus(
          res.ok
            ? 'Private local draft storage enabled for this device and account.'
            : 'Blocked: clear personal data before saving.'
        );
        setLiveMessage('Private local draft storage enabled.');
      } else {
        clearCommunityHallDisputeState({ storage: customStorage, actorId });
        setPersistedState((prev) => ({ ...prev, consentGranted: false }));
        setStorageStatus('Consent withdrawn and local draft storage cleared for this account.');
        setLiveMessage('Local drafts cleared on consent withdrawal.');
      }
    },
    [actorId, customStorage, persistedState]
  );

  const handlePurgeLocalData = useCallback(() => {
    clearCommunityHallDisputeState({ storage: customStorage, actorId });
    const reset = loadCommunityHallDisputeState({ storage: customStorage, actorId });
    setPersistedState(reset);
    setStorageStatus('All private drafts and attachment records purged for this account.');
    setLiveMessage('Local data purged.');
  }, [actorId, customStorage]);

  const handleRollbackSnapshot = useCallback(() => {
    const res = rollbackStoredCommunityHallDisputeState({ storage: customStorage, actorId });
    if (res.ok) {
      setStorageStatus(`Previous schema snapshot (${res.restoredSchemaVersion}) inspected safely.`);
      setLiveMessage('Schema rollback preview loaded.');
    } else {
      setStorageStatus('No legacy migration snapshot exists for this account.');
    }
  }, [actorId, customStorage]);

  // Tab 1: Analysis & Validation
  const errorSummaryRef = useRef(null);
  const [formErrors, setFormErrors] = useState({});
  const [formErrorList, setFormErrorList] = useState([]);
  const [analysisResult, setAnalysisResult] = useState(null);

  useEffect(() => {
    if (formErrorList.length > 0) {
      errorSummaryRef.current?.focus();
    }
  }, [formErrorList]);

  const handleAnalyzeSubmit = useCallback(
    (e) => {
      e.preventDefault();
      const result = analyzeCommunityHallDispute(
        persistedState.intake,
        referenceDate,
        sourcesSnapshot
      );
      if (!result.ok) {
        setFormErrors(result.validation.fieldErrors || {});
        setFormErrorList(result.validation.errors || []);
        setAnalysisResult(null);
        setLiveMessage(`Validation failed with ${result.validation.errors.length} issue(s).`);
        return;
      }
      setFormErrors({});
      setFormErrorList([]);
      setAnalysisResult(result);
      setLiveMessage('Booking rules, fee discrepancy, and escalation analysis ready.');
    },
    [persistedState.intake, referenceDate, sourcesSnapshot]
  );

  // Tab 2: Private Evidence Upload & Metadata Strip
  const [disclosureConfirmed, setDisclosureConfirmed] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadStatus, setUploadStatus] = useState('');
  const [isProcessingUpload, setIsProcessingUpload] = useState(false);

  const effectiveEncoder = useMemo(() => {
    if (encoder) return encoder;
    try {
      return createCanvasEncoder();
    } catch {
      return undefined;
    }
  }, [encoder]);

  const handleFileSelected = useCallback(
    async (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      setUploadError('');
      setUploadStatus('');
      setIsProcessingUpload(true);
      try {
        const bytes = await readFileBytes(file);
        const existingHashes = (persistedState.attachmentSummaries || []).map((a) => a.sha256);
        const prepared = await validateAndPrepareEvidenceFile({
          file: { name: file.name, type: file.type, bytes },
          disclosureConfirmed,
          existingHashes,
          policy: DEFAULT_POLICY,
          encoder: effectiveEncoder,
          lowBandwidth,
        });
        if (!prepared.ok) {
          setUploadError(`${prepared.error}${prepared.fix ? ` ${prepared.fix}` : ''}`);
          setLiveMessage(`Evidence file rejected: ${prepared.error}`);
        } else {
          const next = {
            ...persistedState,
            attachmentSummaries: [...(persistedState.attachmentSummaries || []), prepared.attachment],
          };
          persistIfConsented(next);
          setUploadStatus(
            `Prepared locally: ${prepared.attachment.displayName} (${formatBytes(prepared.attachment.finalBytes)}).`
          );
          setLiveMessage(`Sanitized and added ${prepared.attachment.displayName}.`);
        }
      } catch (err) {
        setUploadError(err?.message || 'Unable to inspect the selected file.');
      } finally {
        setIsProcessingUpload(false);
      }
    },
    [disclosureConfirmed, effectiveEncoder, lowBandwidth, persistIfConsented, persistedState]
  );

  const handleRemoveAttachment = useCallback(
    (attId) => {
      const next = {
        ...persistedState,
        attachmentSummaries: (persistedState.attachmentSummaries || []).filter((a) => a.id !== attId),
      };
      persistIfConsented(next);
      setLiveMessage('Attachment removed from local evidence list.');
    },
    [persistIfConsented, persistedState]
  );

  // Tab 3: Search, Multi-Filters, Public Flag Submission & Reset
  const [filters, setFilters] = useState(() => createDefaultFilters());
  const publicSources = useMemo(
    () => projectPublicSources(sourcesSnapshot, submissionsSnapshot, referenceDate),
    [referenceDate, sourcesSnapshot, submissionsSnapshot]
  );
  const searchOutcome = useMemo(
    () => searchAndFilterSources(publicSources, filters, referenceDate),
    [filters, publicSources, referenceDate]
  );

  const handleResetFilters = useCallback(() => {
    setFilters(createDefaultFilters());
    setLiveMessage('All source search filters reset.');
  }, []);

  const [flagSourceId, setFlagSourceId] = useState('src-maharashtra-pmc-stale');
  const [flagIssueText, setFlagIssueText] = useState('');
  const [flagReferenceUrl, setFlagReferenceUrl] = useState('');
  const [flagHoneypot, setFlagHoneypot] = useState('');
  const [flagFeedback, setFlagFeedback] = useState({ type: '', text: '' });

  const handlePublicFlagSubmit = useCallback(
    (e) => {
      e.preventDefault();
      const res = governanceRef.current.submitCorrectionFlag({
        sourceId: flagSourceId,
        jurisdiction: persistedState.intake.jurisdiction,
        localBody: persistedState.intake.localBodyOrHall || 'Municipal Hall Office',
        reportedIssue: flagIssueText,
        referenceUrl: flagReferenceUrl,
        honeypot: flagHoneypot,
      });
      if (!res.ok) {
        setFlagFeedback({ type: 'error', text: res.error });
        setLiveMessage(res.error);
        return;
      }
      setSubmissionsSnapshot(governanceRef.current.getSubmissions());
      setAuditSnapshot(governanceRef.current.getAuditLog());
      setFlagIssueText('');
      setFlagReferenceUrl('');
      setFlagFeedback({
        type: 'success',
        text: `Observation ${res.submission.id} queued as awaiting_verification. Public view hides raw claims until verified.`,
      });
      setLiveMessage('Public correction observation queued for moderator review.');
    },
    [
      flagHoneypot,
      flagIssueText,
      flagReferenceUrl,
      flagSourceId,
      persistedState.intake.jurisdiction,
      persistedState.intake.localBodyOrHall,
    ]
  );

  // Tab 4: Checklist, Editable Summary, Review Gate & Registration-Free Exports
  const [summaryError, setSummaryError] = useState('');
  const [summaryStatus, setSummaryStatus] = useState('');

  const checklistCompleted = useMemo(
    () => persistedState.checkedChecklistIds || [],
    [persistedState.checkedChecklistIds]
  );
  const checklistPercent = Math.round((checklistCompleted.length / PREP_CHECKLIST_ITEMS.length) * 100);

  const handleToggleChecklist = useCallback(
    (itemId) => {
      const exists = checklistCompleted.includes(itemId);
      const nextIds = exists
        ? checklistCompleted.filter((x) => x !== itemId)
        : [...checklistCompleted, itemId];
      persistIfConsented({ ...persistedState, checkedChecklistIds: nextIds });
    },
    [checklistCompleted, persistIfConsented, persistedState]
  );

  const handleGenerateSummary = useCallback(() => {
    const generated = buildStructuredDisputeSummary({
      intake: persistedState.intake,
      analysis: analysisResult,
      checkedIds: checklistCompleted,
      attachmentSummaries: persistedState.attachmentSummaries,
      sources: publicSources,
      referenceDate,
    });
    setSummaryError('');
    setSummaryStatus('Structured summary generated. Edit as needed and check review confirmation before copying.');
    persistIfConsented({
      ...persistedState,
      summaryDraftText: generated,
      userReviewedSummary: false,
    });
    setLiveMessage('Structured dispute summary generated.');
  }, [analysisResult, checklistCompleted, persistIfConsented, persistedState, publicSources, referenceDate]);

  const handleCopySummary = useCallback(async () => {
    const payload = prepareSummarySharePayload({
      summaryText: persistedState.summaryDraftText,
      userReviewed: persistedState.userReviewedSummary,
      referenceDate,
    });
    if (!payload.ok) {
      setSummaryError(payload.error);
      setSummaryStatus('');
      setLiveMessage(payload.error);
      return;
    }
    setSummaryError('');
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(payload.text);
      }
      setSummaryStatus(`Reviewed summary ready and copied (${payload.reviewedAt}).`);
      setLiveMessage('Reviewed summary copied.');
    } catch {
      setSummaryStatus('Summary verified! Copy from the editor box above if clipboard access is blocked.');
    }
  }, [persistedState.summaryDraftText, persistedState.userReviewedSummary, referenceDate]);

  const handleExportMarkdown = useCallback(() => {
    const md = exportChecklistMarkdown({
      intake: persistedState.intake,
      analysis: analysisResult,
      checkedIds: checklistCompleted,
      sources: publicSources,
      referenceDate,
    });
    triggerDownload('community-hall-dispute-checklist.md', md, 'text/markdown;charset=utf-8');
    setSummaryStatus('Checklist exported with source citations and verification dates (no login required).');
    setLiveMessage('Markdown checklist downloaded.');
  }, [analysisResult, checklistCompleted, persistedState.intake, publicSources, referenceDate]);

  const handleExportEvidenceJson = useCallback(() => {
    const json = exportEvidenceIndexJson({
      intake: persistedState.intake,
      analysis: analysisResult,
      checkedIds: checklistCompleted,
      attachmentSummaries: persistedState.attachmentSummaries,
      sources: publicSources,
      referenceDate,
    });
    triggerDownload('community-hall-evidence-index.json', json, 'application/json;charset=utf-8');
    setSummaryStatus('Evidence index JSON exported with source citations and verification dates.');
    setLiveMessage('JSON evidence index downloaded.');
  }, [
    analysisResult,
    checklistCompleted,
    persistedState.attachmentSummaries,
    persistedState.intake,
    publicSources,
    referenceDate,
  ]);

  // Tab 5: Moderation Queue, Appeals & Hash-Chained Audit Log
  const [modTargetId, setModTargetId] = useState('src-up-enagarsewa-unverified');
  const [modDecision, setModDecision] = useState(SOURCE_REVIEW_STATES.APPROVED);
  const [modReason, setModReason] = useState('');
  const [modFeedback, setModFeedback] = useState({ type: '', text: '' });

  const [appealTargetId, setAppealTargetId] = useState('');
  const [appealReason, setAppealReason] = useState('');
  const [appealUrl, setAppealUrl] = useState('');
  const [appealFeedback, setAppealFeedback] = useState({ type: '', text: '' });

  const handleModerateSubmit = useCallback(
    (e) => {
      e.preventDefault();
      if (!isReviewerOrAdmin) {
        setModFeedback({ type: 'error', text: 'Reviewer or administrator authorization required.' });
        return;
      }
      const res = governanceRef.current.reviewItem(modTargetId, {
        nextStatus: modDecision,
        reason: modReason,
        actorId: actorId || 'moderator',
        actorRole: currentUser?.role || 'admin',
      });
      if (!res.ok) {
        setModFeedback({ type: 'error', text: res.error });
        return;
      }
      setSourcesSnapshot(governanceRef.current.getSources());
      setSubmissionsSnapshot(governanceRef.current.getSubmissions());
      setAuditSnapshot(governanceRef.current.getAuditLog());
      setModReason('');
      setModFeedback({
        type: 'success',
        text: `Updated ${res.item.id} -> ${res.item.reviewStatus} and recorded audit entry ${res.auditEntry.id}.`,
      });
      setLiveMessage(`Moderation decision ${res.item.reviewStatus} recorded.`);
    },
    [actorId, currentUser?.role, isReviewerOrAdmin, modDecision, modReason, modTargetId]
  );

  const handleAppealSubmit = useCallback(
    (e) => {
      e.preventDefault();
      if (!currentUser) {
        setAppealFeedback({ type: 'error', text: 'Sign in to submit an appeal on rejected or flagged records.' });
        return;
      }
      const res = governanceRef.current.appealItem(appealTargetId, {
        reason: appealReason,
        evidenceUrl: appealUrl,
        actorId: actorId || 'citizen',
      });
      if (!res.ok) {
        setAppealFeedback({ type: 'error', text: res.error });
        return;
      }
      setSourcesSnapshot(governanceRef.current.getSources());
      setSubmissionsSnapshot(governanceRef.current.getSubmissions());
      setAuditSnapshot(governanceRef.current.getAuditLog());
      setAppealReason('');
      setAppealUrl('');
      setAppealFeedback({
        type: 'success',
        text: `Appeal submitted for ${res.item.id}; item returned to awaiting_verification queue.`,
      });
      setLiveMessage('Appeal submitted to moderation queue.');
    },
    [actorId, appealReason, appealTargetId, appealUrl, currentUser]
  );

  // Keyboard navigation across WAI-ARIA tabs
  const tabRefs = useRef({});
  const handleTabKeyDown = useCallback((e, idx) => {
    let nextIdx = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = TABS.length - 1;
    if (nextIdx !== null) {
      e.preventDefault();
      const targetTab = TABS[nextIdx];
      setActiveTab(targetTab.id);
      tabRefs.current[targetTab.id]?.focus();
    }
  }, []);

  const staleOrPendingCount = useMemo(
    () => publicSources.filter((s) => s.needsAttention).length,
    [publicSources]
  );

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
    <main className="chd-workspace" aria-labelledby="chd-page-title">
      <div className="chd-sr-only" aria-live="polite" role="status">
        {liveMessage}
      </div>

      <StandardPageHeader
        eyebrow={t('communityHallDispute.eyebrow', 'Municipal Community Hall Governance')}
        eyebrowIcon={<Landmark size={15} style={{ color: 'var(--accent-main)' }} />}
        title={t(
          'communityHallDispute.title',
          'Public Community Hall Booking, Fee & Cancellation Dispute Assistant'
        )}
        titleId="chd-page-title"
        subtitle={
          plainLanguage
            ? t(
                'communityHallDispute.subtitlePlain',
                'Check community hall booking fees, refundable deposit timelines, and cancellation rules, strip receipt photo metadata locally, and export a clear dispute packet without logging in.'
              )
            : t(
                'communityHallDispute.subtitle',
                'Verify municipal booking rules, availability disclosures, security deposits, cancellation refund slabs, official receipts, and 5-tier escalation channels across Central, State, District, Municipal, and Institutional bodies.'
              )
        }
        badgeText={t('communityHallDispute.badge', 'No-Login Export • Local Metadata Strip • 5-Tier Authorities')}
        badgeType="accent"
      />

      {language !== 'en' && (
        <div className="chd-banner chd-banner-info" role="note">
          <UntranslatedBadge />
          <span>
            {FALLBACK_NOTE} Official circular excerpts remain verbatim in English so binding statutory
            terms are never altered by informal translation.
          </span>
        </div>
      )}

      <div className="chd-toolbar">
        <div className="chd-toolbar-actions">
          <button
            type="button"
            className="chd-btn"
            aria-pressed={plainLanguage}
            onClick={() => setPlainLanguage((p) => !p)}
          >
            <BookOpen size={16} />
            {plainLanguage ? 'Plain Language: ON' : 'Plain Language: OFF'}
          </button>

          <button
            type="button"
            className="chd-btn"
            aria-pressed={lowBandwidth}
            onClick={() => setLowBandwidth((b) => !b)}
          >
            {lowBandwidth ? 'Low-Bandwidth Mode: ON' : 'Low-Bandwidth Mode: OFF'}
          </button>
        </div>

        <div className="chd-toolbar-actions">
          <span className="chd-badge chd-badge-note">
            Account Scope: {actorId ? 'Signed-in Private Scope' : 'Guest Session (No Login Needed to Export)'}
          </span>
          {staleOrPendingCount > 0 && (
            <span className="chd-badge chd-badge-unverified">
              <AlertTriangle size={13} />
              {staleOrPendingCount} circular(s) stale / flagged / awaiting verification
            </span>
          )}
        </div>
      </div>

      {isOffline && (
        <div className="chd-banner chd-banner-warn" role="status" data-testid="chd-offline-banner">
          <WifiOff size={18} />
          <div>
            <strong>Offline Mode Active:</strong> Bundled official municipal circulars, refund slab
            calculators, local metadata stripping, and Markdown/JSON exports continue working offline.
          </div>
        </div>
      )}

      {loadState === 'loading' && (
        <div className="chd-banner chd-banner-info" role="status" data-testid="chd-loading-banner">
          <RefreshCw size={18} />
          <div>Loading latest municipal community hall circulars and verification timestamps...</div>
        </div>
      )}

      {loadState === 'partial' && (
        <div className="chd-banner chd-banner-warn" role="status" data-testid="chd-partial-banner">
          <AlertTriangle size={18} />
          <div>
            <strong>Partial Sync Notice:</strong> {partialMessage}
          </div>
        </div>
      )}

      {loadState === 'error' && (
        <div className="chd-banner chd-banner-error" role="alert" data-testid="chd-error-banner">
          <ShieldAlert size={18} />
          <div style={{ flex: 1 }}>
            <strong>Circular Refresh Failed:</strong> {loadError}
          </div>
          <button type="button" className="chd-btn" onClick={handleRetryLoad}>
            <RefreshCw size={15} /> Retry
          </button>
        </div>
      )}

      <div className="chd-banner chd-banner-warn" role="note">
        <AlertTriangle size={18} />
        <div>
          <strong>Live Slot Boundary & Official Hand-off:</strong> {NON_LIVE_AVAILABILITY_NOTICE}{' '}
          {OFFICIAL_HANDOFF_NOTICE}
        </div>
      </div>

      {/* WAI-ARIA Tab Navigation */}
      <div className="chd-tablist" role="tablist" aria-label="Community hall dispute assistant sections">
        {TABS.map((tab, index) => (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[tab.id] = el;
            }}
            id={`chd-tab-${tab.id}`}
            role="tab"
            type="button"
            className="chd-tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`chd-panel-${tab.id}`}
            tabIndex={activeTab === tab.id ? 0 : -1}
            onClick={() => {
              setActiveTab(tab.id);
              setLiveMessage(`Switched to ${t(tab.key, tab.fallback)}`);
            }}
            onKeyDown={(e) => handleTabKeyDown(e, index)}
          >
            {t(tab.key, tab.fallback)}
          </button>
        ))}
      </div>

      {/* TAB 1: BOOKING RULES, FEE & CANCELLATION DISPUTE CHECK */}
      <section
        id="chd-panel-check"
        role="tabpanel"
        aria-labelledby="chd-tab-check"
        hidden={activeTab !== 'check'}
        className="chd-panel"
      >
        <div className="chd-card">
          <h2>1. Community Hall Booking, Fee & Cancellation Check</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: 0 }}>
            Do not enter Aadhaar, PAN, phone numbers, email addresses, bank account/IFSC, UPI IDs, or OTPs.
          </p>

          {formErrorList.length > 0 && (
            <div
              ref={errorSummaryRef}
              tabIndex={-1}
              role="alert"
              aria-label="Community hall dispute intake validation errors"
              className="chd-banner chd-banner-error"
              data-testid="chd-validation-errors"
            >
              <ShieldAlert size={18} />
              <div>
                <strong>Please fix the following inputs:</strong>
                <ul style={{ margin: '0.35rem 0 0 1.25rem', padding: 0 }}>
                  {formErrorList.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <form onSubmit={handleAnalyzeSubmit} noValidate>
            <div className="chd-grid-3">
              <div className="chd-field">
                <label htmlFor="chd-facility-cat">Facility Type</label>
                <select
                  id="chd-facility-cat"
                  className="chd-select"
                  value={persistedState.intake.facilityCategory}
                  onChange={(e) => updateIntakeField('facilityCategory', e.target.value)}
                >
                  {FACILITY_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {plainLanguage ? c.plainLabel : c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="chd-field">
                <label htmlFor="chd-event-purpose">Event Purpose</label>
                <select
                  id="chd-event-purpose"
                  className="chd-select"
                  value={persistedState.intake.eventPurpose}
                  onChange={(e) => updateIntakeField('eventPurpose', e.target.value)}
                >
                  {EVENT_PURPOSES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {plainLanguage ? p.plainLabel : p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="chd-field">
                <label htmlFor="chd-authority-profile">Managing Municipal Authority</label>
                <select
                  id="chd-authority-profile"
                  className="chd-select"
                  value={persistedState.intake.authorityProfileId}
                  onChange={(e) => updateIntakeField('authorityProfileId', e.target.value)}
                >
                  {HALL_AUTHORITY_PROFILES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.authorityName} ({p.jurisdiction})
                    </option>
                  ))}
                </select>
              </div>

              <div className="chd-field">
                <label htmlFor="chd-jurisdiction">State / Jurisdiction</label>
                <select
                  id="chd-jurisdiction"
                  className="chd-select"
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

              <div className="chd-field">
                <label htmlFor="chd-hall-name">Local Hall / Ward / Zone Name</label>
                <input
                  id="chd-hall-name"
                  className="chd-input"
                  value={persistedState.intake.localBodyOrHall}
                  onChange={(e) => updateIntakeField('localBodyOrHall', e.target.value)}
                  placeholder="e.g., Ward 14 Barat Ghar / Samudaya Bhavan"
                />
                {formErrors.localBodyOrHall && (
                  <span className="chd-field-error">{formErrors.localBodyOrHall}</span>
                )}
              </div>

              <div className="chd-field">
                <label htmlFor="chd-dispute-type">Issue / Inquiry Type</label>
                <select
                  id="chd-dispute-type"
                  className="chd-select"
                  value={persistedState.intake.disputeType}
                  onChange={(e) => updateIntakeField('disputeType', e.target.value)}
                >
                  {DISPUTE_TYPES.map((d) => (
                    <option key={d.id} value={d.id}>
                      {plainLanguage ? d.plainLabel : d.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="chd-field">
                <label htmlFor="chd-journey-state">Current Case Stage</label>
                <select
                  id="chd-journey-state"
                  className="chd-select"
                  value={persistedState.intake.journeyState}
                  onChange={(e) => updateIntakeField('journeyState', e.target.value)}
                >
                  {JOURNEY_STATES.map((j) => (
                    <option key={j.id} value={j.id}>
                      {plainLanguage ? j.plainLabel : j.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="chd-field">
                <label htmlFor="chd-receipt-ref">Masked Booking / Receipt Ref (Optional)</label>
                <input
                  id="chd-receipt-ref"
                  className="chd-input"
                  value={persistedState.intake.maskedReceiptRef}
                  onChange={(e) => updateIntakeField('maskedReceiptRef', e.target.value)}
                  placeholder="e.g., MCD-CH-XXXX-4821"
                />
                {formErrors.maskedReceiptRef && (
                  <span className="chd-field-error">{formErrors.maskedReceiptRef}</span>
                )}
              </div>

              <div className="chd-field">
                <label htmlFor="chd-booking-date">Booking / Payment Date (YYYY-MM-DD)</label>
                <input
                  id="chd-booking-date"
                  type="date"
                  className="chd-input"
                  value={persistedState.intake.bookingDate}
                  onChange={(e) => updateIntakeField('bookingDate', e.target.value)}
                />
                {formErrors.bookingDate && <span className="chd-field-error">{formErrors.bookingDate}</span>}
              </div>

              <div className="chd-field">
                <label htmlFor="chd-event-date">Booked Event Date (YYYY-MM-DD)</label>
                <input
                  id="chd-event-date"
                  type="date"
                  className="chd-input"
                  value={persistedState.intake.eventDate}
                  onChange={(e) => updateIntakeField('eventDate', e.target.value)}
                />
                {formErrors.eventDate && <span className="chd-field-error">{formErrors.eventDate}</span>}
              </div>

              <div className="chd-field">
                <label htmlFor="chd-cancellation-date">Cancellation Date (If Cancelled)</label>
                <input
                  id="chd-cancellation-date"
                  type="date"
                  className="chd-input"
                  value={persistedState.intake.cancellationDate}
                  onChange={(e) => updateIntakeField('cancellationDate', e.target.value)}
                />
                {formErrors.cancellationDate && (
                  <span className="chd-field-error">{formErrors.cancellationDate}</span>
                )}
              </div>

              <div className="chd-field">
                <label htmlFor="chd-inspection-date">Exit Inspection Date (If Event Held)</label>
                <input
                  id="chd-inspection-date"
                  type="date"
                  className="chd-input"
                  value={persistedState.intake.inspectionDate}
                  onChange={(e) => updateIntakeField('inspectionDate', e.target.value)}
                />
                {formErrors.inspectionDate && (
                  <span className="chd-field-error">{formErrors.inspectionDate}</span>
                )}
              </div>

              <div className="chd-field">
                <label htmlFor="chd-quoted-tariff">Published / Quoted Tariff (₹)</label>
                <input
                  id="chd-quoted-tariff"
                  type="number"
                  min="0"
                  className="chd-input"
                  value={persistedState.intake.quotedTariffInr}
                  onChange={(e) => updateIntakeField('quotedTariffInr', e.target.value)}
                />
                {formErrors.quotedTariffInr && (
                  <span className="chd-field-error">{formErrors.quotedTariffInr}</span>
                )}
              </div>

              <div className="chd-field">
                <label htmlFor="chd-paid-tariff">Actual Tariff Paid (₹)</label>
                <input
                  id="chd-paid-tariff"
                  type="number"
                  min="0"
                  className="chd-input"
                  value={persistedState.intake.paidAmountInr}
                  onChange={(e) => updateIntakeField('paidAmountInr', e.target.value)}
                />
                {formErrors.paidAmountInr && (
                  <span className="chd-field-error">{formErrors.paidAmountInr}</span>
                )}
              </div>

              <div className="chd-field">
                <label htmlFor="chd-deposit-paid">Security Deposit Paid (₹)</label>
                <input
                  id="chd-deposit-paid"
                  type="number"
                  min="0"
                  className="chd-input"
                  value={persistedState.intake.depositPaidInr}
                  onChange={(e) => updateIntakeField('depositPaidInr', e.target.value)}
                />
                {formErrors.depositPaidInr && (
                  <span className="chd-field-error">{formErrors.depositPaidInr}</span>
                )}
              </div>

              <div className="chd-field">
                <label htmlFor="chd-deposit-refunded">Security Deposit Refunded So Far (₹)</label>
                <input
                  id="chd-deposit-refunded"
                  type="number"
                  min="0"
                  className="chd-input"
                  value={persistedState.intake.depositRefundedInr}
                  onChange={(e) => updateIntakeField('depositRefundedInr', e.target.value)}
                />
                {formErrors.depositRefundedInr && (
                  <span className="chd-field-error">{formErrors.depositRefundedInr}</span>
                )}
              </div>

              <div className="chd-field">
                <label htmlFor="chd-refund-received">Cancellation Refund Received (₹)</label>
                <input
                  id="chd-refund-received"
                  type="number"
                  min="0"
                  className="chd-input"
                  value={persistedState.intake.refundReceivedInr}
                  onChange={(e) => updateIntakeField('refundReceivedInr', e.target.value)}
                />
                {formErrors.refundReceivedInr && (
                  <span className="chd-field-error">{formErrors.refundReceivedInr}</span>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', marginTop: '1rem' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                <input
                  id="chd-has-receipt"
                  type="checkbox"
                  checked={Boolean(persistedState.intake.hasOfficialReceipt)}
                  onChange={(e) => updateIntakeField('hasOfficialReceipt', e.target.checked)}
                />
                Official numbered receipt / e-challan issued
              </label>

              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                <input
                  id="chd-has-inspection-slip"
                  type="checkbox"
                  checked={Boolean(persistedState.intake.hasJointInspectionSlip)}
                  onChange={(e) => updateIntakeField('hasJointInspectionSlip', e.target.checked)}
                />
                Signed joint exit inspection slip available
              </label>
            </div>

            <div className="chd-field" style={{ marginTop: '1rem' }}>
              <label htmlFor="chd-notes">Neutral Observation Notes (No Personal Identifiers)</label>
              <textarea
                id="chd-notes"
                rows={3}
                className="chd-textarea"
                value={persistedState.intake.observationNotes}
                onChange={(e) => updateIntakeField('observationNotes', e.target.value)}
                placeholder="Describe dates, counter notices, receipt itemization, or inspection status without personal IDs or allegations."
              />
              {formErrors.observationNotes && (
                <span className="chd-field-error">{formErrors.observationNotes}</span>
              )}
            </div>

            <div style={{ marginTop: '1rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
              <button type="submit" className="chd-btn chd-btn-primary">
                <CheckCircle2 size={16} /> Analyze Rules, Fees & Escalation Channels
              </button>
            </div>
          </form>
        </div>

        {analysisResult?.ok && (
          <div className="chd-card" data-testid="chd-analysis-result">
            <h3>Dispute & Rule Evaluation Findings</h3>

            {analysisResult.sourceWarnings.length > 0 && (
              <div className="chd-banner chd-banner-warn" role="alert">
                <AlertTriangle size={18} />
                <div>
                  <strong>Source Warnings:</strong> {analysisResult.sourceWarnings.join(' ')}
                </div>
              </div>
            )}

            <div className="chd-metric-row" style={{ marginBottom: '1rem' }}>
              <div className="chd-metric-box">
                <div className="chd-metric-label">Tariff Overcharge Delta</div>
                <div className="chd-metric-val">
                  ₹{analysisResult.financialMetrics.tariffOverchargeInr.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="chd-metric-box">
                <div className="chd-metric-label">Cancellation Notice Window</div>
                <div className="chd-metric-val">
                  {analysisResult.daysBeforeEvent !== null
                    ? `${analysisResult.daysBeforeEvent} day(s) prior`
                    : 'Not applicable'}
                </div>
              </div>
              <div className="chd-metric-box">
                <div className="chd-metric-label">Expected Tariff Slab</div>
                <div className="chd-metric-val">
                  {analysisResult.financialMetrics.matchedCancellationRefundPercent !== null
                    ? `${analysisResult.financialMetrics.matchedCancellationRefundPercent}%`
                    : 'Unavailable in circular'}
                </div>
              </div>
              <div className="chd-metric-box">
                <div className="chd-metric-label">Deposit Withheld Balance</div>
                <div className="chd-metric-val">
                  ₹{analysisResult.financialMetrics.depositWithheldInr.toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gap: '0.75rem', marginBottom: '1rem' }}>
              {analysisResult.findings.map((finding) => (
                <div key={finding.id} className="chd-source-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <strong>{finding.title}</strong>
                    {renderBindingBadge(finding.bindingNature)}
                  </div>
                  <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{finding.detail}</p>
                </div>
              ))}
            </div>

            <h3>Recommended Escalation Authorities (5-Tier Governance)</h3>
            <div className="chd-grid-2">
              {analysisResult.matchedAuthorities.map((auth) => {
                const href = safeHttpUrl(auth.officialUrl);
                return (
                  <div key={auth.id} className="chd-source-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                      <strong>{auth.name}</strong>
                      <span className="chd-badge chd-badge-note">{auth.level.toUpperCase()}</span>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{auth.role}</p>
                    <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>{auth.escalationWindow}</p>
                    {href && (
                      <a href={href} target="_blank" rel="noopener noreferrer" className="chd-link">
                        Official Portal <ExternalLink size={13} style={{ verticalAlign: 'middle' }} />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* TAB 2: PRIVATE RECEIPTS & LOCAL METADATA STRIP */}
      <section
        id="chd-panel-evidence"
        role="tabpanel"
        aria-labelledby="chd-tab-evidence"
        hidden={activeTab !== 'evidence'}
        className="chd-panel"
      >
        <div className="chd-card">
          <h2>2. Private Receipt & Inspection Proof Sanitization</h2>
          <div className="chd-banner chd-banner-info" role="note">
            <ShieldCheck size={18} />
            <div>
              <strong>{UPLOAD_PRIVACY_DISCLOSURE.title}</strong>
              <p style={{ margin: '0.35rem 0' }}>{UPLOAD_PRIVACY_DISCLOSURE.storageExplanation}</p>
              <p style={{ margin: '0.35rem 0' }}>{UPLOAD_PRIVACY_DISCLOSURE.retentionExplanation}</p>
              <p style={{ margin: 0 }}>{UPLOAD_PRIVACY_DISCLOSURE.sharingExplanation}</p>
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.55rem', marginBottom: '1rem' }}>
            <input
              id="chd-disclosure-confirm"
              type="checkbox"
              checked={disclosureConfirmed}
              onChange={(e) => setDisclosureConfirmed(e.target.checked)}
            />
            <span>
              I understand that files stay private on my device, EXIF/GPS/PDF Info metadata are stripped locally,
              and I should mask visible personal IDs before sharing externally.
            </span>
          </label>

          <div className="chd-field">
            <label htmlFor="chd-evidence-file">
              <Upload size={15} style={{ verticalAlign: 'middle' }} /> Select Receipt / Inspection Photo or PDF (JPEG, PNG, WebP, PDF)
            </label>
            <input
              id="chd-evidence-file"
              type="file"
              className="chd-input"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              disabled={!disclosureConfirmed || isProcessingUpload}
              onChange={handleFileSelected}
            />
          </div>

          {uploadError && (
            <div className="chd-banner chd-banner-error" role="alert" data-testid="chd-upload-error" style={{ marginTop: '0.85rem' }}>
              <ShieldAlert size={18} />
              <span>{uploadError}</span>
            </div>
          )}

          {uploadStatus && (
            <div className="chd-banner chd-banner-success" role="status" style={{ marginTop: '0.85rem' }}>
              <FileCheck2 size={18} />
              <span>{uploadStatus}</span>
            </div>
          )}

          {(persistedState.attachmentSummaries || []).length > 0 && (
            <div style={{ marginTop: '1rem', display: 'grid', gap: '0.65rem' }}>
              <h3>Sanitized Local Attachments ({persistedState.attachmentSummaries.length})</h3>
              {persistedState.attachmentSummaries.map((att) => (
                <div key={att.id} className="chd-source-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <strong>{att.displayName}</strong>
                    <button type="button" className="chd-btn" onClick={() => handleRemoveAttachment(att.id)}>
                      <Trash2 size={15} /> Remove
                    </button>
                  </div>
                  <div className="chd-meta-line">
                    <span>Type: {att.mime}</span>
                    <span>Size: {formatBytes(att.finalBytes)}</span>
                    <span>SHA-256: {att.sha256.slice(0, 16)}...</span>
                    <span>
                      Metadata removed:{' '}
                      {(att.removed || []).map((k) => REMOVED_TEXT[k] || k).join(', ') || 'clean check passed'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="chd-banner chd-banner-warn" style={{ marginTop: '1rem' }} role="note">
            <AlertTriangle size={18} />
            <div>
              <strong>Residual Privacy Risks:</strong>
              <ul style={{ margin: '0.35rem 0 0 1.25rem', padding: 0 }}>
                {RESIDUAL_UPLOAD_RISKS.map((risk, idx) => (
                  <li key={idx}>{risk}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="chd-card">
          <h3>Consent-Gated Private Local Draft Storage</h3>
          <p style={{ color: 'var(--text-secondary)', marginTop: 0 }}>
            Local browser drafts are partitioned strictly by account scope and blocked if personal identifiers are entered.
          </p>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', marginBottom: '0.85rem' }}>
            <input
              id="chd-storage-consent"
              type="checkbox"
              checked={Boolean(persistedState.consentGranted)}
              onChange={(e) => handleConsentToggle(e.target.checked)}
            />
            <span>Save my private non-PII booking/dispute draft in local browser storage for this account</span>
          </label>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
            <button type="button" className="chd-btn" onClick={handlePurgeLocalData}>
              <Trash2 size={15} /> Purge Local Drafts
            </button>
            <button type="button" className="chd-btn" onClick={handleRollbackSnapshot}>
              <RotateCcw size={15} /> Inspect Migration Snapshot
            </button>
          </div>
          {storageStatus && (
            <p role="status" style={{ marginTop: '0.75rem', color: 'var(--text-secondary)' }}>
              {storageStatus}
            </p>
          )}
        </div>
      </section>

      {/* TAB 3: 5-TIER AUTHORITIES, SEARCH, FILTERS & CORRECTION FLAG */}
      <section
        id="chd-panel-sources"
        role="tabpanel"
        aria-labelledby="chd-tab-sources"
        hidden={activeTab !== 'sources'}
        className="chd-panel"
      >
        <div className="chd-card">
          <h2>3. Search Verified Municipal Circulars & Responsible Authorities</h2>
          <div className="chd-grid-3">
            <div className="chd-field">
              <label htmlFor="chd-filter-query">Search Terms</label>
              <input
                id="chd-filter-query"
                className="chd-input"
                value={filters.query}
                onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
                placeholder="e.g., deposit, cancellation, MCD, receipt"
              />
            </div>

            <div className="chd-field">
              <label htmlFor="chd-filter-jurisdiction">State / Jurisdiction</label>
              <select
                id="chd-filter-jurisdiction"
                className="chd-select"
                value={filters.jurisdiction}
                onChange={(e) => setFilters((f) => ({ ...f, jurisdiction: e.target.value }))}
              >
                <option value="All">All Jurisdictions</option>
                {JURISDICTIONS.map((j) => (
                  <option key={j} value={j}>
                    {j}
                  </option>
                ))}
              </select>
            </div>

            <div className="chd-field">
              <label htmlFor="chd-filter-place">Place / ULB / Hall Body</label>
              <input
                id="chd-filter-place"
                className="chd-input"
                value={filters.placeQuery}
                onChange={(e) => setFilters((f) => ({ ...f, placeQuery: e.target.value }))}
                placeholder="e.g., BBMP, Pune, Chennai"
              />
            </div>

            <div className="chd-field">
              <label htmlFor="chd-filter-level">Authority Level</label>
              <select
                id="chd-filter-level"
                className="chd-select"
                value={filters.authorityLevel}
                onChange={(e) => setFilters((f) => ({ ...f, authorityLevel: e.target.value }))}
              >
                <option value="all">All 5 Authority Tiers</option>
                {AUTHORITY_LEVELS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="chd-field">
              <label htmlFor="chd-filter-binding">Requirement Nature</label>
              <select
                id="chd-filter-binding"
                className="chd-select"
                value={filters.bindingNature}
                onChange={(e) => setFilters((f) => ({ ...f, bindingNature: e.target.value }))}
              >
                <option value="all">All Classifications</option>
                <option value={BINDING_NATURE.BINDING_REQUIREMENT}>Binding Requirement</option>
                <option value={BINDING_NATURE.EXPLANATORY_NOTE}>Explanatory Note</option>
                <option value={BINDING_NATURE.UNVERIFIED_SUBMISSION}>Unverified Submission</option>
              </select>
            </div>

            <div className="chd-field">
              <label htmlFor="chd-filter-attention">Freshness & Review Status</label>
              <select
                id="chd-filter-attention"
                className="chd-select"
                value={filters.attentionFilter}
                onChange={(e) => setFilters((f) => ({ ...f, attentionFilter: e.target.value }))}
              >
                <option value="all">All Records</option>
                <option value="fresh_approved">Approved & Fresh Only</option>
                <option value="needs_attention">Stale, Conflicting, Incomplete or Pending</option>
              </select>
            </div>

            <div className="chd-field">
              <label htmlFor="chd-filter-from">Issued From</label>
              <input
                id="chd-filter-from"
                type="date"
                className="chd-input"
                value={filters.issuedFrom}
                onChange={(e) => setFilters((f) => ({ ...f, issuedFrom: e.target.value }))}
              />
            </div>

            <div className="chd-field">
              <label htmlFor="chd-filter-to">Issued To</label>
              <input
                id="chd-filter-to"
                type="date"
                className="chd-input"
                value={filters.issuedTo}
                onChange={(e) => setFilters((f) => ({ ...f, issuedTo: e.target.value }))}
              />
            </div>

            <div className="chd-field">
              <label htmlFor="chd-filter-sort">Sort Order</label>
              <select
                id="chd-filter-sort"
                className="chd-select"
                value={filters.sortBy}
                onChange={(e) => setFilters((f) => ({ ...f, sortBy: e.target.value }))}
              >
                <option value="relevance">Transparent Relevance + Freshness</option>
                <option value="newest_checked">Newest Last-Checked First</option>
                <option value="oldest_checked">Oldest Last-Checked First</option>
                <option value="issue_date_desc">Circular Issue Date (Newest)</option>
                <option value="authority_tier">5-Tier Authority Hierarchy</option>
              </select>
            </div>
          </div>

          <div style={{ marginTop: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Showing <strong>{searchOutcome.filteredCount}</strong> of {searchOutcome.totalCount} records.{' '}
              {searchOutcome.orderingExplanation}
            </span>
            <button type="button" className="chd-btn" onClick={handleResetFilters}>
              <RotateCcw size={15} /> Reset All Filters
            </button>
          </div>

          {searchOutcome.items.length === 0 ? (
            <div className="chd-banner chd-banner-warn" style={{ marginTop: '1rem' }} data-testid="chd-empty-sources">
              <AlertTriangle size={18} />
              <div>
                <strong>No circulars match your current filter combination.</strong> Use Reset All Filters to view all verified municipal records.
              </div>
            </div>
          ) : (
            <div style={{ marginTop: '1rem', display: 'grid', gap: '0.85rem' }}>
              {searchOutcome.items.map((src) => {
                const href = safeHttpUrl(src.url);
                return (
                  <article key={src.id} className="chd-source-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <strong>{src.sourceName}</strong>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                        {renderBindingBadge(src.bindingNature)}
                        <span className="chd-badge chd-badge-note">{src.reviewStatus}</span>
                        {src.isStale && <span className="chd-badge chd-badge-stale">Stale (&gt;{src.reviewIntervalDays}d)</span>}
                        {src.hasConflict && <span className="chd-badge chd-badge-unverified">Source Conflict</span>}
                        {src.hasMissingFields && <span className="chd-badge chd-badge-unverified">Missing Fields</span>}
                      </div>
                    </div>

                    <div className="chd-meta-line">
                      <span>Authority: {src.authority} ({src.authorityLevel})</span>
                      <span>Jurisdiction: {src.jurisdiction}</span>
                      <span>Issue Date: {src.issueDate}</span>
                      <span>Last Checked: {src.lastCheckedAt}</span>
                      <span>Review Interval: {src.reviewIntervalDays}d ({src.volatilityTier} change risk)</span>
                    </div>

                    {src.uncertaintyNote && (
                      <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        <strong>Uncertainty / Verification Note:</strong> {src.uncertaintyNote}
                      </p>
                    )}

                    {src.hasConflict && (
                      <p style={{ margin: 0, fontSize: '0.85rem', color: '#b45309' }}>
                        <strong>Conflict Flag:</strong> {src.conflictNote}
                      </p>
                    )}

                    {src.hasMissingFields && (
                      <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        <strong>Missing Official Fields:</strong> {src.missingFields.join(', ')}
                      </p>
                    )}

                    <p style={{ margin: 0 }}>
                      <strong>Authoritative Excerpt (English):</strong> {src.authoritativeExcerpt}
                    </p>
                    {plainLanguage && src.plainExplanation && (
                      <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                        <strong>Plain-Language Aid (Unofficial):</strong> {src.plainExplanation}
                      </p>
                    )}

                    <div className="chd-meta-line">
                      <span>Match basis: {src.matchReasons.join('; ')}</span>
                      {href && (
                        <a href={href} target="_blank" rel="noopener noreferrer" className="chd-link">
                          Source URL <ExternalLink size={12} style={{ verticalAlign: 'middle' }} />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <div className="chd-card">
          <h3>5-Tier Authority Escalation Directory</h3>
          <div className="chd-grid-2">
            {RESPONSIBLE_AUTHORITIES.map((auth) => {
              const href = safeHttpUrl(auth.officialUrl);
              return (
                <div key={auth.id} className="chd-source-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <strong>{auth.name}</strong>
                    <span className="chd-badge chd-badge-note">{auth.level.toUpperCase()}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{auth.role}</p>
                  {href && (
                    <a href={href} target="_blank" rel="noopener noreferrer" className="chd-link">
                      {href}
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="chd-card">
          <h3>Report Stale Circular, Fee Discrepancy, or Missing Rule (Public Moderation Flag)</h3>
          <p style={{ color: 'var(--text-secondary)', marginTop: 0 }}>
            Submissions enter as <strong>awaiting_verification</strong> and never expose personal data or unverified accusations publicly.
          </p>
          <form onSubmit={handlePublicFlagSubmit}>
            <div className="chd-hp-field" aria-hidden="true">
              <label htmlFor="chd-flag-website">Leave empty</label>
              <input
                id="chd-flag-website"
                tabIndex={-1}
                value={flagHoneypot}
                onChange={(e) => setFlagHoneypot(e.target.value)}
              />
            </div>

            <div className="chd-grid-2">
              <div className="chd-field">
                <label htmlFor="chd-flag-source">Target Circular</label>
                <select
                  id="chd-flag-source"
                  className="chd-select"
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
              <div className="chd-field">
                <label htmlFor="chd-flag-url">Official Circular / Notice URL (Optional)</label>
                <input
                  id="chd-flag-url"
                  className="chd-input"
                  value={flagReferenceUrl}
                  onChange={(e) => setFlagReferenceUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>
            </div>

            <div className="chd-field" style={{ marginTop: '0.75rem' }}>
              <label htmlFor="chd-flag-issue">Observed Rule Difference or Stale Fee Detail</label>
              <textarea
                id="chd-flag-issue"
                rows={2}
                className="chd-textarea"
                value={flagIssueText}
                onChange={(e) => setFlagIssueText(e.target.value)}
                placeholder="Describe the updated tariff circular, deposit rule, or missing slab neutrally (no personal IDs)."
              />
            </div>

            <div style={{ marginTop: '0.85rem' }}>
              <button type="submit" className="chd-btn chd-btn-primary">
                Submit Source Flag for Verification
              </button>
            </div>
          </form>

          {flagFeedback.text && (
            <div
              className={`chd-banner ${flagFeedback.type === 'error' ? 'chd-banner-error' : 'chd-banner-success'}`}
              style={{ marginTop: '0.85rem' }}
              role={flagFeedback.type === 'error' ? 'alert' : 'status'}
            >
              <span>{flagFeedback.text}</span>
            </div>
          )}
        </div>
      </section>

      {/* TAB 4: EDITABLE SUMMARY, MANDATORY REVIEW GATE & NO-LOGIN EXPORTS */}
      <section
        id="chd-panel-summary"
        role="tabpanel"
        aria-labelledby="chd-tab-summary"
        hidden={activeTab !== 'summary'}
        className="chd-panel"
      >
        <div className="chd-card">
          <h2>4. Booking & Dispute Preparation Checklist ({checklistPercent}% complete)</h2>
          {PREP_CHECKLIST_ITEMS.map((item) => (
            <label key={item.id} className="chd-checklist-item">
              <input
                type="checkbox"
                checked={checklistCompleted.includes(item.id)}
                onChange={() => handleToggleChecklist(item.id)}
              />
              <span>
                {plainLanguage ? item.plainLabel : item.label}{' '}
                {item.mandatory && <span className="chd-badge chd-badge-binding">Recommended</span>}
              </span>
            </label>
          ))}
        </div>

        <div className="chd-card">
          <h3>Editable Dispute Summary, Mandatory Review & Exports (No Registration Needed)</h3>
          <div className="chd-banner chd-banner-info" role="note">
            <AlertTriangle size={18} />
            <div>
              <strong>External Hand-off Notice:</strong> {OFFICIAL_HANDOFF_NOTICE}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', marginBottom: '0.85rem' }} className="chd-no-print">
            <button type="button" className="chd-btn chd-btn-primary" onClick={handleGenerateSummary}>
              Generate Structured Summary
            </button>
            <button type="button" className="chd-btn" onClick={handleCopySummary}>
              <Copy size={15} /> Copy Reviewed Summary
            </button>
            <button type="button" className="chd-btn" onClick={handleExportMarkdown}>
              <Download size={15} /> Export Cited Checklist (.md)
            </button>
            <button type="button" className="chd-btn" onClick={handleExportEvidenceJson}>
              <Download size={15} /> Export Evidence Index (.json)
            </button>
            <button
              type="button"
              className="chd-btn"
              onClick={() => typeof window !== 'undefined' && window.print?.()}
            >
              <Printer size={15} /> Print With Citations
            </button>
          </div>

          <div className="chd-field">
            <label htmlFor="chd-summary-editor">Editable Dispute & Receipt Reference Summary</label>
            <textarea
              id="chd-summary-editor"
              rows={10}
              className="chd-textarea"
              value={persistedState.summaryDraftText}
              onChange={(e) =>
                persistIfConsented({
                  ...persistedState,
                  summaryDraftText: e.target.value,
                  userReviewedSummary: false,
                })
              }
              placeholder="Click Generate Structured Summary to populate dated booking, tariff, cancellation, deposit, and official citation details."
            />
          </div>

          <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.55rem', marginTop: '0.85rem' }}>
            <input
              id="chd-summary-review-confirm"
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
              I have reviewed and edited this generated summary, verified all dates and rupee amounts against my
              receipts, and confirmed no personal identifiers remain before copying or sharing.
            </span>
          </label>

          {summaryError && (
            <div className="chd-banner chd-banner-error" role="alert" data-testid="chd-summary-error" style={{ marginTop: '0.85rem' }}>
              <ShieldAlert size={18} />
              <span>{summaryError}</span>
            </div>
          )}

          {summaryStatus && (
            <div className="chd-banner chd-banner-success" role="status" style={{ marginTop: '0.85rem' }}>
              <CheckCircle2 size={18} />
              <span>{summaryStatus}</span>
            </div>
          )}
        </div>

        <div className="chd-card">
          <h3>Plain-Language Glossary of Municipal Hall & Deposit Terms</h3>
          <div className="chd-grid-2">
            {GLOSSARY_TERMS.map((g) => (
              <div key={g.term} className="chd-source-card">
                <strong>{plainLanguage ? g.plainTerm : g.term}</strong>
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{g.meaning}</p>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{g.bindingNote}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TAB 5: SOURCE REVIEW QUEUE, APPEALS & AUDIT LOG */}
      <section
        id="chd-panel-moderation"
        role="tabpanel"
        aria-labelledby="chd-tab-moderation"
        hidden={activeTab !== 'moderation'}
        className="chd-panel"
      >
        <div className="chd-card">
          <h2>5. Source Review Queue, Appeals & Hash-Chained Audit Log</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: 0 }}>
            Moderation states: <code>awaiting_verification</code>, <code>approved</code>,{' '}
            <code>needs_correction</code>, <code>rejected</code>, and <code>retired</code>.
          </p>

          {!isReviewerOrAdmin ? (
            <div className="chd-banner chd-banner-warn" role="note">
              <ShieldAlert size={18} />
              <div>
                <strong>Reviewer or Administrator sign-in is required</strong> to approve, reject, retire, or
                inspect audit logs. {currentUser ? 'Your current role is citizen.' : 'You are browsing as guest.'}
              </div>
            </div>
          ) : (
            <form onSubmit={handleModerateSubmit} style={{ marginBottom: '1.25rem' }}>
              <div className="chd-grid-3">
                <div className="chd-field">
                  <label htmlFor="chd-mod-target">Queue Item</label>
                  <select
                    id="chd-mod-target"
                    className="chd-select"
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

                <div className="chd-field">
                  <label htmlFor="chd-mod-decision">Moderation Decision</label>
                  <select
                    id="chd-mod-decision"
                    className="chd-select"
                    value={modDecision}
                    onChange={(e) => setModDecision(e.target.value)}
                  >
                    <option value={SOURCE_REVIEW_STATES.APPROVED}>approved</option>
                    <option value={SOURCE_REVIEW_STATES.NEEDS_CORRECTION}>needs_correction</option>
                    <option value={SOURCE_REVIEW_STATES.REJECTED}>rejected</option>
                    <option value={SOURCE_REVIEW_STATES.RETIRED}>retired</option>
                  </select>
                </div>

                <div className="chd-field">
                  <label htmlFor="chd-mod-reason">Moderation Rationale</label>
                  <input
                    id="chd-mod-reason"
                    className="chd-input"
                    value={modReason}
                    onChange={(e) => setModReason(e.target.value)}
                    placeholder="Checked against municipal gazette / portal notice"
                  />
                </div>
              </div>

              <div style={{ marginTop: '0.85rem' }}>
                <button type="submit" className="chd-btn chd-btn-primary">
                  Apply Moderation Decision
                </button>
              </div>
            </form>
          )}

          {modFeedback.text && (
            <div
              className={`chd-banner ${modFeedback.type === 'error' ? 'chd-banner-error' : 'chd-banner-success'}`}
              role={modFeedback.type === 'error' ? 'alert' : 'status'}
            >
              <span>{modFeedback.text}</span>
            </div>
          )}

          {isReviewerOrAdmin && (
            <div style={{ marginTop: '1rem' }}>
              <h3>Append-Only Moderation Audit Trail ({auditSnapshot.length})</h3>
              {auditSnapshot.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)' }}>No moderation actions recorded in this session yet.</p>
              ) : (
                <div style={{ display: 'grid', gap: '0.5rem' }}>
                  {auditSnapshot.map((entry) => (
                    <div key={entry.id} className="chd-source-card">
                      <strong>
                        {entry.action} — {entry.targetId}
                      </strong>
                      <div className="chd-meta-line">
                        <span>{entry.previousStatus} -&gt; {entry.nextStatus}</span>
                        <span>Reason: {entry.reason}</span>
                        <span>Hash: {entry.entryHash}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="chd-card">
          <h3>Appeal a Rejected or Needs-Correction Record</h3>
          <form onSubmit={handleAppealSubmit}>
            <div className="chd-grid-2">
              <div className="chd-field">
                <label htmlFor="chd-appeal-target">Eligible Record</label>
                <select
                  id="chd-appeal-target"
                  className="chd-select"
                  value={appealTargetId}
                  onChange={(e) => setAppealTargetId(e.target.value)}
                >
                  <option value="">Select rejected or needs_correction item</option>
                  {appealableItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.id} ({item.reviewStatus})
                    </option>
                  ))}
                </select>
              </div>
              <div className="chd-field">
                <label htmlFor="chd-appeal-url">Official Supporting URL (Optional)</label>
                <input
                  id="chd-appeal-url"
                  className="chd-input"
                  value={appealUrl}
                  onChange={(e) => setAppealUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>
            </div>
            <div className="chd-field" style={{ marginTop: '0.75rem' }}>
              <label htmlFor="chd-appeal-reason">Appeal Explanation</label>
              <textarea
                id="chd-appeal-reason"
                rows={2}
                className="chd-textarea"
                value={appealReason}
                onChange={(e) => setAppealReason(e.target.value)}
                placeholder="Explain why the official circular or correction should be re-evaluated."
              />
            </div>
            <div style={{ marginTop: '0.85rem' }}>
              <button type="submit" className="chd-btn">
                Submit Appeal for Re-Verification
              </button>
            </div>
          </form>

          {appealFeedback.text && (
            <div
              className={`chd-banner ${appealFeedback.type === 'error' ? 'chd-banner-error' : 'chd-banner-success'}`}
              style={{ marginTop: '0.85rem' }}
              role={appealFeedback.type === 'error' ? 'alert' : 'status'}
            >
              <span>{appealFeedback.text}</span>
            </div>
          )}
        </div>
      </section>

      {/* Non-Goals & Acceptance Spec Footer */}
      <section className="chd-card" style={{ marginTop: '1.25rem' }} aria-label="Scope boundaries and non-goals">
        <h3>Scope Boundaries, Ownership & Explicit Non-Goals</h3>
        <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          <strong>Maintainer:</strong> {FEATURE_SPEC.maintenanceOwner} | <strong>Schema:</strong>{' '}
          {FEATURE_SPEC.schemaVersion}
        </p>
        <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
          <strong>Disclaimer:</strong> {NO_GUARANTEE_DISCLAIMER}
        </p>
        <ul style={{ margin: 0, paddingLeft: '1.25rem', color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
          {FEATURE_SPEC.explicitNonGoals.map((ng, idx) => (
            <li key={idx}>{ng}</li>
          ))}
        </ul>
      </section>
    </main>
  );
}
