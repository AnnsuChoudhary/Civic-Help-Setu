import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Building2,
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
import { useAuth } from '../context/AuthContext';
import { createCanvasEncoder } from '../services/attachmentCanvasEncoder';
import { DEFAULT_POLICY, formatBytes } from '../services/attachmentSafeUploadService';
import {
  AUTHORITY_LEVELS,
  BINDING_NATURE,
  COMPLAINT_CATEGORIES,
  DEFAULT_REFERENCE_DATE,
  EVIDENCE_CHECKLIST_ITEMS,
  FEATURE_SPEC,
  GLOSSARY_TERMS,
  NO_GUARANTEE_DISCLAIMER,
  OFFICIAL_HANDOFF_NOTICE,
  OFFICIAL_SOURCES,
  PUBLIC_SOCIETY_RECORDS,
  RECORD_TYPES,
  REGISTRAR_PROCEDURE_STAGES,
  RESPONSIBLE_AUTHORITIES,
  SOURCE_REVIEW_STATES,
  UPLOAD_PRIVACY_DISCLOSURE,
  buildStructuredComplaintSummary,
  createDefaultFilters,
  createSourceGovernanceEngine,
  evaluateComplaintPreparation,
  exportComplaintChecklistBundle,
  hasForbiddenCooperativePII,
  prepareSummarySharePayload,
  searchAndFilterCooperativeWorkspace,
  validateAndPrepareEvidenceFile,
  validateComplaintPreparationIntake,
} from '../services/cooperativeHousingService';
import {
  clearCooperativeHousingState,
  loadCooperativeHousingState,
  saveCooperativeHousingState,
} from '../services/cooperativeHousingStorage';
import './CooperativeHousingWorkspace.css';

const TABS = Object.freeze([
  { id: 'records', key: 'cooperativeHousing.tabs.records', fallback: '1. Public Records & Search' },
  { id: 'complaint', key: 'cooperativeHousing.tabs.complaint', fallback: '2. Registrar Complaint Prep' },
  { id: 'authorities', key: 'cooperativeHousing.tabs.authorities', fallback: '3. Authorities & Governance' },
  { id: 'summary', key: 'cooperativeHousing.tabs.summary', fallback: '4. Summary, Review & Glossary' },
]);

const JURISDICTIONS = Object.freeze([
  'All India (Multi-State)',
  'Maharashtra',
  'Delhi',
  'Karnataka',
  'Uttar Pradesh',
]);

function readFileBytes(file) {
  if (typeof file?.arrayBuffer === 'function') {
    return file.arrayBuffer().then((buf) => new Uint8Array(buf));
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result));
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.readAsArrayBuffer(file);
  });
}

function triggerDownload(filename, content, mimeType) {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(href);
}

function renderBindingBadge(bindingNature) {
  if (bindingNature === BINDING_NATURE.BINDING_REQUIREMENT) {
    return <span className="chs-coop-badge chs-coop-badge-binding">Binding Requirement</span>;
  }
  if (bindingNature === BINDING_NATURE.UNVERIFIED_SUBMISSION) {
    return <span className="chs-coop-badge chs-coop-badge-unverified">Unverified Submission</span>;
  }
  return <span className="chs-coop-badge chs-coop-badge-note">Explanatory Note</span>;
}

export default function CooperativeHousingWorkspace(props = {}) {
  const authCtx = useAuth();
  const currentUser = authCtx?.user || null;
  const actorId = currentUser?.id || null;
  return (
    <CooperativeHousingWorkspaceInner
      key={actorId || 'guest'}
      currentUser={currentUser}
      actorId={actorId}
      {...props}
    />
  );
}

function CooperativeHousingWorkspaceInner({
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
  const [activeTab, setActiveTab] = useState('records');
  const [liveMessage, setLiveMessage] = useState('');

  // Async lifecycle states: loading | ready | partial | failure
  const [loadStatus, setLoadStatus] = useState(loadInitialData ? 'loading' : 'ready');
  const [loadError, setLoadError] = useState('');
  const [partialNotice, setPartialNotice] = useState('');
  const [isOffline, setIsOffline] = useState(() => {
    if (typeof initialOffline === 'boolean') return initialOffline;
    if (typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean') {
      return !navigator.onLine;
    }
    return false;
  });

  // Governance engine & mutable registries
  const [governanceEngine, setGovernanceEngine] = useState(() =>
    createSourceGovernanceEngine({
      initialSources: OFFICIAL_SOURCES,
      initialRecords: PUBLIC_SOCIETY_RECORDS,
      enforceClientPermission: true,
    })
  );
  const [records, setRecords] = useState(() => governanceEngine.listRecords());
  const [sources, setSources] = useState(() => governanceEngine.listSources());
  const [submissions, setSubmissions] = useState(() => governanceEngine.listSubmissions());
  const [auditEntries, setAuditEntries] = useState([]);

  // Account-isolated consent-gated persisted draft state
  const initialStored = useMemo(
    () => loadCooperativeHousingState({ storage: customStorage, actorId }),
    [customStorage, actorId]
  );

  const [consentGranted, setConsentGranted] = useState(Boolean(initialStored.consentGranted));
  const [intake, setIntake] = useState(() => ({
    jurisdiction: initialStored.intake?.jurisdiction || 'Maharashtra',
    district: initialStored.intake?.district || 'Mumbai Suburban',
    societyRegNo: initialStored.intake?.societyRegNo || 'MUM/WP/HSG/(TC)/14820/2021-22',
    maskedMemberFolio: initialStored.intake?.maskedMemberFolio || 'MEM-XXXX-042',
    complaintCategory: initialStored.intake?.complaintCategory || 'records_inspection_denied',
    targetAuthorityLevel: initialStored.intake?.targetAuthorityLevel || 'district',
    authorityId: initialStored.intake?.authorityId || 'auth-district-ddr-mumbai-pune',
    currentStageId: initialStored.intake?.currentStageId || 'stage_2_evidence_index',
    writtenNoticeDate: initialStored.intake?.writtenNoticeDate || '2026-11-25',
    incidentDate: initialStored.intake?.incidentDate || '2026-12-12',
    issueSummary: initialStored.intake?.issueSummary || '',
  }));
  const [checkedItemIds, setCheckedItemIds] = useState(
    () => initialStored.checkedItemIds || ['chk_reg_cert', 'chk_member_share_folio']
  );
  const [attachments, setAttachments] = useState(() => initialStored.attachments || []);
  const [uploadConsent, setUploadConsent] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadFeedback, setUploadFeedback] = useState('');

  // Editable complaint summary & mandatory review confirmation
  const [summaryDraft, setSummaryDraft] = useState(() => initialStored.summaryDraft || '');
  const [reviewedByUser, setReviewedByUser] = useState(Boolean(initialStored.reviewedByUser));
  const [summaryNotice, setSummaryNotice] = useState('');

  // Filters for search tab
  const [filters, setFilters] = useState(() => createDefaultFilters());

  // Public society record contribution form
  const [recordForm, setRecordForm] = useState({
    regNo: '',
    societyName: '',
    recordType: 'member_notice',
    title: '',
    jurisdiction: 'Maharashtra',
    district: '',
    authorityId: 'auth-institutional-auditor-gb',
    authorityLevel: 'institutional',
    recordDate: referenceDate,
    summary: '',
  });
  const [recordFormFeedback, setRecordFormFeedback] = useState('');

  // Source flag & moderation forms
  const [flagForm, setFlagForm] = useState({
    sourceId: 'src-mh-model-byelaws-conflict',
    submissionType: 'stale_or_conflict',
    jurisdiction: 'Maharashtra',
    reportedIssue: '',
    proposedUrl: '',
  });
  const [flagFeedback, setFlagFeedback] = useState('');
  const [appealTargetId, setAppealTargetId] = useState('');
  const [appealReason, setAppealReason] = useState('');
  const [appealFeedback, setAppealFeedback] = useState('');
  const [moderationNotes, setModerationNotes] = useState({});
  const [moderationFeedback, setModerationFeedback] = useState('');
  const [draftSaveFeedback, setDraftSaveFeedback] = useState('');

  const tabRefs = useRef({});

  const announce = useCallback((msg) => {
    setLiveMessage(msg);
  }, []);

  // Online / Offline listeners
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onOnline = () => {
      setIsOffline(false);
      announce('Connection restored. Public workspace data is online.');
    };
    const onOffline = () => {
      setIsOffline(true);
      announce('Offline mode active. Using cached Cooperative Housing rules and local workspace.');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [announce]);

  const applyLoadedPayload = useCallback((payload) => {
    if (payload?.sources) {
      const nextEngine = createSourceGovernanceEngine({
        initialSources: payload.sources,
        initialRecords: payload.records || PUBLIC_SOCIETY_RECORDS,
        initialSubmissions: payload.submissions || [],
        enforceClientPermission: true,
      });
      setGovernanceEngine(nextEngine);
      setSources(nextEngine.listSources());
      setRecords(nextEngine.listRecords());
      setSubmissions(nextEngine.listSubmissions());
    }
    if (payload?.partial) {
      setLoadStatus('partial');
      setPartialNotice(
        payload.partialMessage ||
          'Some regional Registrar circulars could not be refreshed and remain marked awaiting verification.'
      );
    } else {
      setLoadStatus('ready');
      setPartialNotice('');
    }
  }, []);

  const executeInitialLoad = useCallback(async () => {
    if (!loadInitialData) {
      setLoadStatus('ready');
      return;
    }
    setLoadStatus('loading');
    setLoadError('');
    try {
      const payload = await loadInitialData();
      applyLoadedPayload(payload);
    } catch (err) {
      setLoadStatus('failure');
      setLoadError(err?.message || 'Unable to load Cooperative Housing public registry.');
    }
  }, [loadInitialData, applyLoadedPayload]);

  useEffect(() => {
    if (!loadInitialData) return undefined;
    let cancelled = false;
    Promise.resolve(loadInitialData())
      .then((payload) => {
        if (!cancelled) applyLoadedPayload(payload);
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadStatus('failure');
          setLoadError(err?.message || 'Unable to load Cooperative Housing public registry.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [loadInitialData, applyLoadedPayload]);

  // Derived search & filter view
  const searchResult = useMemo(
    () =>
      searchAndFilterCooperativeWorkspace(filters, {
        records,
        sources,
        asOfDate: referenceDate,
      }),
    [filters, records, sources, referenceDate]
  );

  // Derived complaint readiness evaluation
  const intakeValidation = useMemo(
    () => validateComplaintPreparationIntake(intake, referenceDate),
    [intake, referenceDate]
  );

  const complaintEvaluation = useMemo(
    () => evaluateComplaintPreparation(intake, sources, referenceDate),
    [intake, sources, referenceDate]
  );

  const piiInIntake = useMemo(() => hasForbiddenCooperativePII(intake), [intake]);

  const generatedSummaryDefault = useMemo(
    () =>
      buildStructuredComplaintSummary({
        intake,
        evaluation: complaintEvaluation,
        checkedItemIds,
        attachments,
        citedSources: complaintEvaluation.matchingSources,
        asOfDate: referenceDate,
      }),
    [intake, complaintEvaluation, checkedItemIds, attachments, referenceDate]
  );

  const activeSummaryText = summaryDraft || generatedSummaryDefault;

  // Persist account-isolated draft when consent is granted
  const persistWorkspace = useCallback(
    (nextConsent = consentGranted) => {
      if (!nextConsent) return;
      const res = saveCooperativeHousingState(
        {
          consentGranted: nextConsent,
          intake,
          checkedItemIds,
          attachments,
          summaryDraft: activeSummaryText,
          reviewedByUser,
        },
        { storage: customStorage, actorId }
      );
      if (!res.ok) {
        setDraftSaveFeedback(`Save skipped (${res.reason}). Remove any personal identifiers before saving locally.`);
      } else {
        setDraftSaveFeedback('Saved locally for your current account only.');
      }
    },
    [consentGranted, intake, checkedItemIds, attachments, activeSummaryText, reviewedByUser, customStorage, actorId]
  );

  const handleTabKeyDown = (e, currentIndex) => {
    let nextIndex;
    if (e.key === 'ArrowRight') nextIndex = (currentIndex + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') nextIndex = 0;
    else if (e.key === 'End') nextIndex = TABS.length - 1;
    else return;
    e.preventDefault();
    const target = TABS[nextIndex];
    setActiveTab(target.id);
    tabRefs.current[target.id]?.focus();
    announce(`Switched to ${t(target.key, target.fallback)}`);
  };

  const handleResetFilters = () => {
    setFilters(createDefaultFilters());
    announce('All search and filter selections reset.');
  };

  const handleToggleChecklist = (id) => {
    setCheckedItemIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    setUploadError('');
    setUploadFeedback('');
    if (!file) return;

    try {
      const bytes = await readFileBytes(file);
      const effectiveEncoder = encoder || (typeof document !== 'undefined' ? createCanvasEncoder() : undefined);
      const result = await validateAndPrepareEvidenceFile({
        file: {
          name: file.name,
          type: file.type,
          bytes,
        },
        existingAttachments: attachments,
        consentConfirmed: uploadConsent,
        policy: DEFAULT_POLICY,
        encoder: effectiveEncoder,
      });

      if (!result.ok) {
        const errMsg = `${result.error.message} ${result.error.fix || ''}`.trim();
        setUploadError(errMsg);
        announce(`Upload rejected: ${result.error.message}`);
        return;
      }

      setAttachments((prev) => [...prev, result.attachment]);
      setUploadFeedback(
        `Prepared "${result.attachment.displayName}" (${formatBytes(result.attachment.finalBytes)}). Metadata stripped: ${result.attachment.metadataRemoved.join(', ') || 'validated clean'}.`
      );
      announce(`File ${result.attachment.displayName} validated and stripped locally.`);
    } catch (err) {
      setUploadError(err?.message || 'Unable to process selected file.');
    }
  };

  const handleRemoveAttachment = (id) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
    announce('Removed local evidence item.');
  };

  const handleClearLocalWorkspace = () => {
    clearCooperativeHousingState({ storage: customStorage, actorId });
    setConsentGranted(false);
    setAttachments([]);
    setSummaryDraft('');
    setReviewedByUser(false);
    setDraftSaveFeedback('Cleared all locally stored drafts and evidence metadata for this account.');
    announce('Local workspace cleared.');
  };

  const handleExport = (format) => {
    const bundle = exportComplaintChecklistBundle({
      format,
      intake,
      evaluation: complaintEvaluation,
      checkedItemIds,
      attachments,
      records: searchResult.records,
      citedSources: complaintEvaluation.matchingSources,
      asOfDate: referenceDate,
    });
    triggerDownload(bundle.filename, bundle.content, bundle.mimeType);
    setSummaryNotice(`Exported ${bundle.filename} with cited sources and verification timestamps (no registration required).`);
    announce(`Exported ${bundle.filename}`);
  };

  const handleCopySummary = async () => {
    const shareCheck = prepareSummarySharePayload({
      summaryText: activeSummaryText,
      reviewedByUser,
      citedSources: complaintEvaluation.matchingSources,
      asOfDate: referenceDate,
    });
    if (!shareCheck.ok) {
      setSummaryNotice(shareCheck.error);
      return;
    }
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareCheck.payload.text);
      }
      setSummaryNotice('Reviewed summary copied with source citations and non-submission notice.');
      announce('Reviewed summary copied to clipboard.');
    } catch {
      setSummaryNotice('Copy failed in this browser; use Export Summary instead.');
    }
  };

  const handlePrintSummary = () => {
    const shareCheck = prepareSummarySharePayload({
      summaryText: activeSummaryText,
      reviewedByUser,
      citedSources: complaintEvaluation.matchingSources,
      asOfDate: referenceDate,
    });
    if (!shareCheck.ok) {
      setSummaryNotice(shareCheck.error);
      return;
    }
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
    setSummaryNotice('Print dialog prepared for reviewed complaint summary.');
  };

  const handleSubmitPublicRecord = (e) => {
    e.preventDefault();
    setRecordFormFeedback('');
    try {
      const res = governanceEngine.submitPublicSocietyRecord(
        recordForm,
        currentUser || { id: 'public_visitor', role: 'citizen' },
        referenceDate
      );
      setRecords(governanceEngine.listRecords());
      if (isReviewerOrAdmin) {
        setAuditEntries(governanceEngine.getAuditLog(currentUser));
      }
      setRecordFormFeedback(
        `Submitted "${res.record.title}" as Unverified Submission (Awaiting Verification). It will not be treated as verified until moderated.`
      );
      announce('Society record queued for moderation review.');
    } catch (err) {
      setRecordFormFeedback(`Submission rejected: ${err.message}`);
    }
  };

  const handleSubmitFlag = (e) => {
    e.preventDefault();
    setFlagFeedback('');
    try {
      const res = governanceEngine.submitFlagOrCorrection(
        flagForm,
        currentUser || { id: 'public_visitor', role: 'citizen' }
      );
      setSubmissions(governanceEngine.listSubmissions());
      if (isReviewerOrAdmin) {
        setAuditEntries(governanceEngine.getAuditLog(currentUser));
      }
      setFlagFeedback(`Logged flag ${res.submission.id} as Awaiting Verification.`);
      setFlagForm((prev) => ({ ...prev, reportedIssue: '', proposedUrl: '' }));
      announce('Source flag submitted for moderation.');
    } catch (err) {
      setFlagFeedback(`Flag rejected: ${err.message}`);
    }
  };

  const handleModerate = (targetKind, targetId, decision) => {
    setModerationFeedback('');
    const reason = moderationNotes[targetId] || '';
    try {
      const correctedFields =
        decision === SOURCE_REVIEW_STATES.APPROVED
          ? { hasConflict: false, conflictNote: '', lastCheckedAt: referenceDate }
          : {};
      const res = governanceEngine.moderateItem(currentUser, {
        targetKind,
        targetId,
        decision,
        reason,
        correctedFields,
      });
      setSources(governanceEngine.listSources());
      setRecords(governanceEngine.listRecords());
      setSubmissions(governanceEngine.listSubmissions());
      setAuditEntries(governanceEngine.getAuditLog(currentUser));
      setModerationFeedback(`Transitioned ${targetId} to "${res.item.reviewStatus}".`);
      announce(`Updated ${targetId} status to ${res.item.reviewStatus}.`);
    } catch (err) {
      setModerationFeedback(`Moderation blocked: ${err.message}`);
    }
  };

  const handleAppeal = (e) => {
    e.preventDefault();
    setAppealFeedback('');
    try {
      const res = governanceEngine.appealModeration(
        currentUser || { id: 'public_visitor', role: 'citizen' },
        {
          targetKind: 'submission',
          targetId: appealTargetId.trim(),
          reason: appealReason,
        }
      );
      setSubmissions(governanceEngine.listSubmissions());
      setAppealFeedback(`Appeal accepted: ${res.item.id} returned to awaiting_verification.`);
      setAppealReason('');
    } catch (err) {
      setAppealFeedback(`Appeal failed: ${err.message}`);
    }
  };

  const reviewableQueueItems = useMemo(() => {
    const srcItems = sources.map((s) => ({ kind: 'source', id: s.id, title: s.sourceName, status: s.reviewStatus, hasConflict: s.hasConflict }));
    const recItems = records.map((r) => ({ kind: 'record', id: r.id, title: r.title, status: r.reviewStatus, hasConflict: r.hasConflict }));
    const subItems = submissions.map((s) => ({ kind: 'submission', id: s.id, title: `${s.sourceId}: ${s.reportedIssue}`, status: s.reviewStatus, hasConflict: false }));
    return [...subItems, ...recItems.filter((r) => r.status !== SOURCE_REVIEW_STATES.APPROVED), ...srcItems.filter((s) => s.status !== SOURCE_REVIEW_STATES.APPROVED || s.hasConflict)];
  }, [sources, records, submissions]);

  const appealableItems = useMemo(
    () =>
      submissions.filter(
        (s) =>
          s.reviewStatus === SOURCE_REVIEW_STATES.REJECTED ||
          s.reviewStatus === SOURCE_REVIEW_STATES.NEEDS_CORRECTION
      ),
    [submissions]
  );

  return (
    <div className="chs-coop-workspace">
      <a href="#chs-coop-main" className="chs-coop-skip-link">
        Skip to cooperative housing workspace
      </a>

      <div className="chs-coop-sr-only" role="status" aria-live="polite" data-testid="chs-coop-live-region">
        {liveMessage}
      </div>

      <StandardPageHeader
        eyebrow={t('cooperativeHousing.eyebrow', 'Cooperative Housing & Registrar Workspace')}
        eyebrowIcon={<Building2 size={16} />}
        badgeText={t('cooperativeHousing.badge', 'Public Records • Privacy-First • Registration-Free Export')}
        badgeType="accent"
        title={t('cooperativeHousing.title', 'Cooperative Housing Society Public Records & Registrar Complaint Preparation')}
        subtitle={
          plainLanguage
            ? t(
                'cooperativeHousing.subtitlePlain',
                'Check your housing society registration, meeting and audit records, strip private metadata from evidence photos, and prepare a complaint checklist for the Cooperative Registrar.'
              )
            : t(
                'cooperativeHousing.subtitle',
                'Organise society registration details, publicly shareable AGM/audit records, member notices, verified authority rules, and jurisdiction-specific Registrar complaint packets.'
              )
        }
      />

      {language !== 'en' && (
        <div data-testid="chs-coop-translation-notice">
          <UntranslatedBadge />
          <p className="chs-coop-hint" style={{ marginBottom: '0.75rem' }}>
            Unofficial UI translation active ({language}). Authoritative statutory clauses, official citations, and Registrar terms are preserved in English.
          </p>
        </div>
      )}

      {/* Top controls & registration-free export bar */}
      <div className="chs-coop-toolbar" role="region" aria-label="Workspace controls and quick exports">
        <div className="chs-coop-toolbar-group">
          <button
            type="button"
            className="chs-coop-btn"
            aria-pressed={plainLanguage}
            onClick={() => {
              setPlainLanguage((v) => !v);
              announce(!plainLanguage ? 'Plain language mode enabled.' : 'Standard legal wording enabled.');
            }}
          >
            <BookOpen size={16} aria-hidden="true" />
            {plainLanguage ? 'Plain Language: ON' : 'Plain Language: OFF'}
          </button>

          <button
            type="button"
            className="chs-coop-btn"
            aria-pressed={lowBandwidth}
            onClick={() => {
              setLowBandwidth((v) => !v);
              announce(!lowBandwidth ? 'Low-bandwidth compact mode enabled.' : 'Full view enabled.');
            }}
          >
            {lowBandwidth ? 'Low-Bandwidth Mode: ON' : 'Low-Bandwidth Mode: OFF'}
          </button>
        </div>

        <div className="chs-coop-toolbar-group">
          <button
            type="button"
            className="chs-coop-btn"
            onClick={() => handleExport('markdown')}
            data-testid="chs-coop-export-md"
          >
            <Download size={16} aria-hidden="true" />
            Export Checklist (.md)
          </button>
          <button
            type="button"
            className="chs-coop-btn"
            onClick={() => handleExport('json')}
            data-testid="chs-coop-export-json"
          >
            <Download size={16} aria-hidden="true" />
            Export Evidence Index (.json)
          </button>
        </div>
      </div>

      {/* Explicit non-submission banner */}
      <div className="chs-coop-banner chs-coop-banner-info" role="note" data-testid="chs-coop-non-submission">
        <div>
          <strong>No Official Submission Inside This App:</strong>{' '}
          {OFFICIAL_HANDOFF_NOTICE.body}
        </div>
      </div>

      {/* Offline, Partial, Loading, Failure states */}
      {isOffline && (
        <div className="chs-coop-banner chs-coop-banner-offline" role="status" data-testid="chs-coop-offline-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <WifiOff size={18} aria-hidden="true" />
            <span>
              <strong>Offline Mode:</strong> Using verified bundled Cooperative Act &amp; Bye-law snapshot. Local drafts, evidence sanitization, and registration-free exports remain functional.
            </span>
          </div>
        </div>
      )}

      {loadStatus === 'partial' && (
        <div className="chs-coop-banner chs-coop-banner-warning" role="status" data-testid="chs-coop-partial-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertTriangle size={18} aria-hidden="true" />
            <span>
              <strong>Partial Registry Data:</strong> {partialNotice}
            </span>
          </div>
        </div>
      )}

      {loadStatus === 'loading' && (
        <div className="chs-coop-card" role="status" aria-busy="true" data-testid="chs-coop-loading">
          <p>Loading Cooperative Housing Society public records and Registrar authority rules...</p>
        </div>
      )}

      {loadStatus === 'failure' && (
        <div className="chs-coop-banner chs-coop-banner-danger" role="alert" data-testid="chs-coop-failure-banner">
          <div>
            <strong>Unable to Refresh Registry:</strong> {loadError}
          </div>
          <button type="button" className="chs-coop-btn" onClick={executeInitialLoad}>
            <RefreshCw size={16} aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      <main id="chs-coop-main" tabIndex={-1}>
        <nav className="chs-coop-tablist" role="tablist" aria-label="Cooperative housing workspace sections">
          {TABS.map((tab, idx) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                type="button"
                role="tab"
                id={`chs-coop-tab-${tab.id}`}
                aria-selected={selected}
                aria-controls={`chs-coop-panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                className="chs-coop-tab"
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
              >
                {t(tab.key, tab.fallback)}
              </button>
            );
          })}
        </nav>

        {/* TAB 1: PUBLIC RECORDS & ACCESSIBLE SEARCH */}
        {activeTab === 'records' && (
          <section
            id="chs-coop-panel-records"
            role="tabpanel"
            aria-labelledby="chs-coop-tab-records"
          >
            {(searchResult.staleCount > 0 || searchResult.conflictCount > 0 || searchResult.unverifiedCount > 0) && (
              <div className="chs-coop-banner chs-coop-banner-warning" role="status" data-testid="chs-coop-stale-warning">
                <div>
                  <strong>Verification Caution:</strong>{' '}
                  {searchResult.staleCount} stale item(s), {searchResult.conflictCount} flagged conflict(s), and{' '}
                  {searchResult.unverifiedCount} item(s) awaiting verification appear in the current selection. Check verification dates and official portals before relying on them.
                </div>
              </div>
            )}

            <div className="chs-coop-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Search &amp; Filter Society Records &amp; Rules</h2>
                <button
                  type="button"
                  className="chs-coop-btn"
                  onClick={handleResetFilters}
                  data-testid="chs-coop-reset-filters"
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  Reset all filters
                </button>
              </div>

              <div className="chs-coop-grid-3">
                <div className="chs-coop-field">
                  <label htmlFor="chs-coop-search-q">Keyword or Registration Ref</label>
                  <input
                    id="chs-coop-search-q"
                    type="search"
                    className="chs-coop-input"
                    value={filters.query}
                    placeholder="e.g., AGM, Form O, MUM/WP, Dwarka..."
                    onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
                  />
                </div>

                <div className="chs-coop-field">
                  <label htmlFor="chs-coop-filter-jurisdiction">State / Central Jurisdiction</label>
                  <select
                    id="chs-coop-filter-jurisdiction"
                    className="chs-coop-select"
                    value={filters.jurisdiction}
                    onChange={(e) => setFilters((f) => ({ ...f, jurisdiction: e.target.value }))}
                  >
                    <option value="all">All Jurisdictions</option>
                    {JURISDICTIONS.map((j) => (
                      <option key={j} value={j}>{j}</option>
                    ))}
                  </select>
                </div>

                <div className="chs-coop-field">
                  <label htmlFor="chs-coop-filter-district">District / Place</label>
                  <input
                    id="chs-coop-filter-district"
                    type="text"
                    className="chs-coop-input"
                    value={filters.district}
                    placeholder="e.g., Mumbai, Pune, Dwarka, Bengaluru"
                    onChange={(e) => setFilters((f) => ({ ...f, district: e.target.value }))}
                  />
                </div>

                <div className="chs-coop-field">
                  <label htmlFor="chs-coop-filter-authority">Authority Level</label>
                  <select
                    id="chs-coop-filter-authority"
                    className="chs-coop-select"
                    value={filters.authorityLevel}
                    onChange={(e) => setFilters((f) => ({ ...f, authorityLevel: e.target.value }))}
                  >
                    <option value="all">All 5 Levels</option>
                    {AUTHORITY_LEVELS.map((lvl) => (
                      <option key={lvl.id} value={lvl.id}>{lvl.label}</option>
                    ))}
                  </select>
                </div>

                <div className="chs-coop-field">
                  <label htmlFor="chs-coop-filter-type">Record Type</label>
                  <select
                    id="chs-coop-filter-type"
                    className="chs-coop-select"
                    value={filters.recordType}
                    onChange={(e) => setFilters((f) => ({ ...f, recordType: e.target.value }))}
                  >
                    <option value="all">All Record Types</option>
                    {RECORD_TYPES.map((rt) => (
                      <option key={rt.id} value={rt.id}>{rt.label}</option>
                    ))}
                  </select>
                </div>

                <div className="chs-coop-field">
                  <label htmlFor="chs-coop-filter-status">Verification Status</label>
                  <select
                    id="chs-coop-filter-status"
                    className="chs-coop-select"
                    value={filters.reviewStatus}
                    onChange={(e) => setFilters((f) => ({ ...f, reviewStatus: e.target.value }))}
                  >
                    <option value="all">All Statuses</option>
                    {Object.values(SOURCE_REVIEW_STATES).map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>

                <div className="chs-coop-field">
                  <label htmlFor="chs-coop-filter-from">Record Date From</label>
                  <input
                    id="chs-coop-filter-from"
                    type="date"
                    className="chs-coop-input"
                    value={filters.dateFrom}
                    onChange={(e) => setFilters((f) => ({ ...f, dateFrom: e.target.value }))}
                  />
                </div>

                <div className="chs-coop-field">
                  <label htmlFor="chs-coop-filter-to">Record Date To</label>
                  <input
                    id="chs-coop-filter-to"
                    type="date"
                    className="chs-coop-input"
                    value={filters.dateTo}
                    onChange={(e) => setFilters((f) => ({ ...f, dateTo: e.target.value }))}
                  />
                </div>

                <div className="chs-coop-field">
                  <label htmlFor="chs-coop-filter-sort">Sort Order</label>
                  <select
                    id="chs-coop-filter-sort"
                    className="chs-coop-select"
                    value={filters.sortBy}
                    onChange={(e) => setFilters((f) => ({ ...f, sortBy: e.target.value }))}
                  >
                    <option value="relevance">Transparent Relevance</option>
                    <option value="newest">Newest Record First</option>
                    <option value="staleness">Stale / Overdue First</option>
                    <option value="authority_tier">Statutory Hierarchy (Central to Institutional)</option>
                  </select>
                </div>
              </div>

              <label className="chs-coop-checkbox-row">
                <input
                  type="checkbox"
                  checked={filters.onlyVerified}
                  onChange={(e) => setFilters((f) => ({ ...f, onlyVerified: e.target.checked }))}
                />
                <span>Show only approved / verified records &amp; sources</span>
              </label>

              <p className="chs-coop-hint" data-testid="chs-coop-ordering-explanation">
                <strong>Ordering Logic:</strong> {searchResult.orderingExplanation}
              </p>
            </div>

            {searchResult.records.length === 0 ? (
              <div className="chs-coop-card" role="status" data-testid="chs-coop-empty-state">
                <h3>No matching cooperative society records found</h3>
                <p>No public records matched your active filters. Reset filters or broaden your search terms.</p>
                <button type="button" className="chs-coop-btn chs-coop-btn-primary" onClick={handleResetFilters}>
                  Reset all filters
                </button>
              </div>
            ) : (
              <ul className="chs-coop-list" aria-label="Public cooperative housing society records">
                {searchResult.records.map((rec) => (
                  <li key={rec.id} className="chs-coop-record-card">
                    <div className="chs-coop-badges">
                      {renderBindingBadge(rec.bindingNature)}
                      <span className="chs-coop-badge">{rec.reviewStatus}</span>
                      {rec.freshness.isStale && (
                        <span className="chs-coop-badge chs-coop-badge-unverified">Stale Verification</span>
                      )}
                      {rec.hasConflict && (
                        <span className="chs-coop-badge chs-coop-badge-danger">Conflict Flagged</span>
                      )}
                      {rec.freshness.missingFields.length > 0 && (
                        <span className="chs-coop-badge chs-coop-badge-unverified">
                          Missing: {rec.freshness.missingFields.join(', ')}
                        </span>
                      )}
                    </div>
                    <h3 style={{ margin: '0 0 0.25rem', fontSize: '1.05rem' }}>{rec.title}</h3>
                    <div className="chs-coop-meta-row">
                      <span><strong>Society:</strong> {rec.societyName}</span>
                      <span><strong>Reg Ref:</strong> {rec.regNo}</span>
                      <span><strong>Place:</strong> {rec.jurisdiction} ({rec.district})</span>
                      <span><strong>Date:</strong> {rec.recordDate}</span>
                      <span><strong>Last Checked:</strong> {rec.lastCheckedAt || 'Missing'}</span>
                    </div>
                    <p style={{ margin: '0.45rem 0' }}>{rec.summary}</p>
                    {rec.hasConflict && rec.conflictNote && (
                      <p className="chs-coop-hint" style={{ color: '#fbbf24' }}>
                        <strong>Conflict Detail:</strong> {rec.conflictNote}
                      </p>
                    )}
                    {!lowBandwidth && (
                      <p className="chs-coop-hint">
                        <strong>Why shown:</strong> {rec.matchReasons.join(' • ')}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {!lowBandwidth && (
              <div className="chs-coop-card" style={{ marginTop: '1.25rem' }}>
                <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>Submit a Public Society Notice or Record Summary (Queued for Verification)</h2>
                <p className="chs-coop-hint" style={{ marginBottom: '0.85rem' }}>
                  Do NOT include names of individuals, flat numbers, phone numbers, email addresses, Aadhaar, PAN, or unverified accusations. Submissions enter as <strong>Unverified Submission</strong> until reviewed.
                </p>
                <form onSubmit={handleSubmitPublicRecord}>
                  <div className="chs-coop-grid-2">
                    <div className="chs-coop-field">
                      <label htmlFor="chs-coop-rec-reg">Society Registration Number</label>
                      <input
                        id="chs-coop-rec-reg"
                        className="chs-coop-input"
                        value={recordForm.regNo}
                        placeholder="e.g., MH/PUN/HSG/4412/2020"
                        onChange={(e) => setRecordForm((r) => ({ ...r, regNo: e.target.value }))}
                      />
                    </div>
                    <div className="chs-coop-field">
                      <label htmlFor="chs-coop-rec-society">Society Name (Public Registered Name Only)</label>
                      <input
                        id="chs-coop-rec-society"
                        className="chs-coop-input"
                        value={recordForm.societyName}
                        placeholder="e.g., Sahyadri Co-op Housing Society"
                        onChange={(e) => setRecordForm((r) => ({ ...r, societyName: e.target.value }))}
                      />
                    </div>
                    <div className="chs-coop-field">
                      <label htmlFor="chs-coop-rec-title">Record Title</label>
                      <input
                        id="chs-coop-rec-title"
                        className="chs-coop-input"
                        value={recordForm.title}
                        placeholder="e.g., AGM 2026 Statutory Notice Summary"
                        onChange={(e) => setRecordForm((r) => ({ ...r, title: e.target.value }))}
                      />
                    </div>
                    <div className="chs-coop-field">
                      <label htmlFor="chs-coop-rec-type">Record Category</label>
                      <select
                        id="chs-coop-rec-type"
                        className="chs-coop-select"
                        value={recordForm.recordType}
                        onChange={(e) => setRecordForm((r) => ({ ...r, recordType: e.target.value }))}
                      >
                        {RECORD_TYPES.map((rt) => (
                          <option key={rt.id} value={rt.id}>{rt.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="chs-coop-field">
                    <label htmlFor="chs-coop-rec-summary">Neutral Factual Summary (No PII or Accusations)</label>
                    <textarea
                      id="chs-coop-rec-summary"
                      className="chs-coop-textarea"
                      style={{ minHeight: '90px' }}
                      value={recordForm.summary}
                      placeholder="Describe only publicly shareable dates, resolution heads, or audit class."
                      onChange={(e) => setRecordForm((r) => ({ ...r, summary: e.target.value }))}
                    />
                  </div>
                  <button type="submit" className="chs-coop-btn chs-coop-btn-primary">
                    Submit Public Record for Review
                  </button>
                  {recordFormFeedback && (
                    <p role="status" style={{ marginTop: '0.65rem', fontWeight: 600 }}>{recordFormFeedback}</p>
                  )}
                </form>
              </div>
            )}
          </section>
        )}

        {/* TAB 2: REGISTRAR COMPLAINT PREPARATION & SAFE EVIDENCE */}
        {activeTab === 'complaint' && (
          <section
            id="chs-coop-panel-complaint"
            role="tabpanel"
            aria-labelledby="chs-coop-tab-complaint"
          >
            <div className="chs-coop-grid-2">
              <div className="chs-coop-card">
                <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>Jurisdiction &amp; Complaint Readiness</h2>
                <p className="chs-coop-hint" style={{ marginBottom: '0.75rem' }}>
                  Keep personal details out of intake fields. Use masked society/member references only.
                </p>

                {piiInIntake && (
                  <div className="chs-coop-banner chs-coop-banner-danger" role="alert" data-testid="chs-coop-pii-warning">
                    <span>
                      <strong>Personal Data Detected:</strong> Remove Aadhaar, PAN, phone numbers, email addresses, IFSC, or long bank digits.
                    </span>
                  </div>
                )}

                <div className="chs-coop-field">
                  <label htmlFor="chs-coop-intake-jurisdiction">State / Central Jurisdiction</label>
                  <select
                    id="chs-coop-intake-jurisdiction"
                    className="chs-coop-select"
                    value={intake.jurisdiction}
                    onChange={(e) => {
                      const nextJur = e.target.value;
                      setIntake((prev) => ({
                        ...prev,
                        jurisdiction: nextJur,
                        authorityId:
                          RESPONSIBLE_AUTHORITIES.find((a) => a.jurisdiction === nextJur)?.id || prev.authorityId,
                      }));
                    }}
                  >
                    {JURISDICTIONS.map((j) => (
                      <option key={j} value={j}>{j}</option>
                    ))}
                  </select>
                </div>

                <div className="chs-coop-field">
                  <label htmlFor="chs-coop-intake-district">District / Zone / Municipal Ward</label>
                  <input
                    id="chs-coop-intake-district"
                    className="chs-coop-input"
                    value={intake.district}
                    onChange={(e) => setIntake((prev) => ({ ...prev, district: e.target.value }))}
                  />
                </div>

                <div className="chs-coop-field">
                  <label htmlFor="chs-coop-intake-regno">Society Registration Number</label>
                  <input
                    id="chs-coop-intake-regno"
                    className="chs-coop-input"
                    value={intake.societyRegNo}
                    onChange={(e) => setIntake((prev) => ({ ...prev, societyRegNo: e.target.value }))}
                  />
                </div>

                <div className="chs-coop-field">
                  <label htmlFor="chs-coop-intake-folio">Masked Member Folio / Share Ref</label>
                  <input
                    id="chs-coop-intake-folio"
                    className="chs-coop-input"
                    value={intake.maskedMemberFolio}
                    onChange={(e) => setIntake((prev) => ({ ...prev, maskedMemberFolio: e.target.value }))}
                  />
                </div>

                <div className="chs-coop-field">
                  <label htmlFor="chs-coop-intake-cat">Complaint Category</label>
                  <select
                    id="chs-coop-intake-cat"
                    className="chs-coop-select"
                    value={intake.complaintCategory}
                    onChange={(e) => setIntake((prev) => ({ ...prev, complaintCategory: e.target.value }))}
                  >
                    {COMPLAINT_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>{c.label}</option>
                    ))}
                  </select>
                </div>

                <div className="chs-coop-field">
                  <label htmlFor="chs-coop-intake-stage">Current Registrar Procedure Stage</label>
                  <select
                    id="chs-coop-intake-stage"
                    className="chs-coop-select"
                    value={intake.currentStageId}
                    onChange={(e) => setIntake((prev) => ({ ...prev, currentStageId: e.target.value }))}
                  >
                    {REGISTRAR_PROCEDURE_STAGES.map((st) => (
                      <option key={st.id} value={st.id}>{st.label}</option>
                    ))}
                  </select>
                </div>

                <div className="chs-coop-grid-2">
                  <div className="chs-coop-field">
                    <label htmlFor="chs-coop-intake-notice-date">Written Request Date</label>
                    <input
                      id="chs-coop-intake-notice-date"
                      type="date"
                      className="chs-coop-input"
                      value={intake.writtenNoticeDate}
                      onChange={(e) => setIntake((prev) => ({ ...prev, writtenNoticeDate: e.target.value }))}
                    />
                  </div>
                  <div className="chs-coop-field">
                    <label htmlFor="chs-coop-intake-incident-date">Incident / Follow-up Date</label>
                    <input
                      id="chs-coop-intake-incident-date"
                      type="date"
                      className="chs-coop-input"
                      value={intake.incidentDate}
                      onChange={(e) => setIntake((prev) => ({ ...prev, incidentDate: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="chs-coop-field">
                  <label htmlFor="chs-coop-intake-summary">Neutral Factual Chronology</label>
                  <textarea
                    id="chs-coop-intake-summary"
                    className="chs-coop-textarea"
                    style={{ minHeight: '95px' }}
                    value={intake.issueSummary}
                    placeholder="State dated notices, AGM/audit requests, and factual sequence without personal IDs."
                    onChange={(e) => setIntake((prev) => ({ ...prev, issueSummary: e.target.value }))}
                  />
                </div>

                {!intakeValidation.ok && (
                  <div className="chs-coop-banner chs-coop-banner-danger" role="alert">
                    <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
                      {intakeValidation.errors.map((err) => (
                        <li key={err}>{err}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div>
                <div className="chs-coop-card">
                  <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>Statutory Readiness Assessment</h2>
                  <p className="chs-coop-hint" style={{ marginBottom: '0.6rem' }}>
                    <strong>Basis:</strong> {complaintEvaluation.category.statutoryBasis}
                  </p>
                  <ul className="chs-coop-list">
                    {complaintEvaluation.readinessNotes.map((note) => (
                      <li key={note} className="chs-coop-record-card" style={{ padding: '0.65rem 0.85rem' }}>
                        {note}
                      </li>
                    ))}
                  </ul>
                  <p className="chs-coop-hint" style={{ marginTop: '0.75rem' }}>
                    {NO_GUARANTEE_DISCLAIMER}
                  </p>
                </div>

                <div className="chs-coop-card">
                  <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>Evidence Checklist ({checkedItemIds.length}/{EVIDENCE_CHECKLIST_ITEMS.length})</h2>
                  {EVIDENCE_CHECKLIST_ITEMS.map((item) => (
                    <label key={item.id} className="chs-coop-checkbox-row">
                      <input
                        type="checkbox"
                        checked={checkedItemIds.includes(item.id)}
                        onChange={() => handleToggleChecklist(item.id)}
                      />
                      <span>
                        <strong>{item.label}</strong>
                        <br />
                        <small className="chs-coop-hint">{item.plainHint}</small>
                      </span>
                    </label>
                  ))}
                </div>

                <div className="chs-coop-card">
                  <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>Private Local Evidence Upload &amp; Metadata Stripping</h2>
                  <div className="chs-coop-banner chs-coop-banner-info" style={{ fontSize: '0.84rem' }}>
                    <div>
                      <strong>{UPLOAD_PRIVACY_DISCLOSURE.title}</strong>
                      <p style={{ margin: '0.35rem 0' }}>{UPLOAD_PRIVACY_DISCLOSURE.storageSummary}</p>
                      <p style={{ margin: '0.35rem 0' }}>{UPLOAD_PRIVACY_DISCLOSURE.retentionSummary}</p>
                      <p style={{ margin: '0.35rem 0' }}>{UPLOAD_PRIVACY_DISCLOSURE.sharingSummary}</p>
                      <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.15rem' }}>
                        {UPLOAD_PRIVACY_DISCLOSURE.residualRisks.map((r) => (
                          <li key={r}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <label className="chs-coop-checkbox-row">
                    <input
                      type="checkbox"
                      checked={uploadConsent}
                      data-testid="chs-coop-upload-consent"
                      onChange={(e) => setUploadConsent(e.target.checked)}
                    />
                    <span>I understand local storage, metadata stripping, and residual visual risks before selecting a file.</span>
                  </label>

                  <div className="chs-coop-field" style={{ marginTop: '0.5rem' }}>
                    <label htmlFor="chs-coop-file-input">
                      <Upload size={15} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: '0.35rem' }} />
                      Select JPEG, PNG, WebP, or PDF Evidence File
                    </label>
                    <input
                      id="chs-coop-file-input"
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                      disabled={!uploadConsent}
                      className="chs-coop-input"
                      data-testid="chs-coop-file-input"
                      onChange={handleFileUpload}
                    />
                  </div>

                  {uploadError && (
                    <div className="chs-coop-banner chs-coop-banner-danger" role="alert" data-testid="chs-coop-upload-error">
                      <span>{uploadError}</span>
                    </div>
                  )}
                  {uploadFeedback && (
                    <div className="chs-coop-banner chs-coop-banner-info" role="status" data-testid="chs-coop-upload-success">
                      <span>{uploadFeedback}</span>
                    </div>
                  )}

                  {attachments.length > 0 && (
                    <ul className="chs-coop-list">
                      {attachments.map((att) => (
                        <li key={att.id} className="chs-coop-record-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                          <div>
                            <strong>{att.displayName}</strong> ({att.mime}, {formatBytes(att.finalBytes)})
                            <div className="chs-coop-hint">
                              SHA-256: {String(att.sha256).slice(0, 16)}… | Stripped: {(att.metadataRemoved || []).join(', ') || 'clean'}
                            </div>
                            <div className="chs-coop-hint">{att.residualRiskNotice}</div>
                          </div>
                          <button
                            type="button"
                            className="chs-coop-btn chs-coop-btn-danger"
                            onClick={() => handleRemoveAttachment(att.id)}
                          >
                            <Trash2 size={15} aria-hidden="true" />
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Account-isolated local draft storage */}
                <div className="chs-coop-card">
                  <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>Private Account-Isolated Draft Storage</h2>
                  <p className="chs-coop-hint">
                    Active scope: <strong>{actorId ? `Signed-in account (${actorId.slice(0, 12)}…)` : 'Guest browser session'}</strong>. Drafts never cross accounts and never store raw file bytes.
                  </p>
                  <label className="chs-coop-checkbox-row">
                    <input
                      type="checkbox"
                      checked={consentGranted}
                      onChange={(e) => setConsentGranted(e.target.checked)}
                    />
                    <span>Grant consent to keep sanitized draft metadata in browser localStorage</span>
                  </label>
                  <div className="chs-coop-toolbar-group" style={{ marginTop: '0.5rem' }}>
                    <button
                      type="button"
                      className="chs-coop-btn chs-coop-btn-primary"
                      disabled={!consentGranted}
                      onClick={() => persistWorkspace(consentGranted)}
                    >
                      Save Private Draft Locally
                    </button>
                    <button
                      type="button"
                      className="chs-coop-btn chs-coop-btn-danger"
                      onClick={handleClearLocalWorkspace}
                    >
                      Clear Local Workspace
                    </button>
                  </div>
                  {draftSaveFeedback && (
                    <p role="status" className="chs-coop-hint" style={{ marginTop: '0.5rem', fontWeight: 600 }}>
                      {draftSaveFeedback}
                    </p>
                  )}
                </div>

                {/* Official External Hand-off */}
                <div className="chs-coop-card">
                  <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>{OFFICIAL_HANDOFF_NOTICE.title}</h2>
                  <p className="chs-coop-hint">{OFFICIAL_HANDOFF_NOTICE.body}</p>
                  <ul className="chs-coop-list" style={{ marginTop: '0.65rem' }}>
                    {OFFICIAL_HANDOFF_NOTICE.officialPortals.map((portal) => (
                      <li key={portal.url}>
                        <a
                          href={portal.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="chs-coop-btn"
                        >
                          <ExternalLink size={15} aria-hidden="true" />
                          {portal.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* TAB 3: AUTHORITIES, SOURCE GOVERNANCE, APPEALS & MODERATION */}
        {activeTab === 'authorities' && (
          <section
            id="chs-coop-panel-authorities"
            role="tabpanel"
            aria-labelledby="chs-coop-tab-authorities"
          >
            <div className="chs-coop-card">
              <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>Responsible Authorities Across 5 Governance Tiers</h2>
              <div className="chs-coop-grid-2">
                {RESPONSIBLE_AUTHORITIES.map((auth) => (
                  <div key={auth.id} className="chs-coop-record-card">
                    <div className="chs-coop-badges">
                      <span className="chs-coop-badge chs-coop-badge-note">
                        <Landmark size={13} aria-hidden="true" />
                        {auth.level}
                      </span>
                      <span className="chs-coop-badge">{auth.jurisdiction}</span>
                      <span className="chs-coop-badge">Review cadence: {auth.reviewIntervalDays}d</span>
                    </div>
                    <h3 style={{ margin: '0.2rem 0', fontSize: '1rem' }}>{auth.name}</h3>
                    <p className="chs-coop-hint">{auth.mandate}</p>
                    <a
                      href={auth.portalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="chs-coop-btn"
                      style={{ marginTop: '0.65rem' }}
                    >
                      <ExternalLink size={14} aria-hidden="true" />
                      Official Portal
                    </a>
                  </div>
                ))}
              </div>
            </div>

            <div className="chs-coop-card">
              <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>Primary Official Sources &amp; Freshness Registry</h2>
              <ul className="chs-coop-list">
                {searchResult.sources.map((src) => (
                  <li key={src.id} className="chs-coop-record-card">
                    <div className="chs-coop-badges">
                      {renderBindingBadge(src.bindingNature)}
                      <span className="chs-coop-badge">{src.reviewStatus}</span>
                      <span className="chs-coop-badge">{src.authorityLevel}</span>
                      {src.freshness.isStale && (
                        <span className="chs-coop-badge chs-coop-badge-unverified">Stale ({src.freshness.daysSinceChecked ?? 'missing'}d)</span>
                      )}
                      {src.hasConflict && (
                        <span className="chs-coop-badge chs-coop-badge-danger">Conflict</span>
                      )}
                    </div>
                    <h3 style={{ margin: '0.2rem 0', fontSize: '1rem' }}>{src.sourceName}</h3>
                    <div className="chs-coop-meta-row">
                      <span><strong>Authority:</strong> {src.authority || 'Missing'}</span>
                      <span><strong>Jurisdiction:</strong> {src.jurisdiction}</span>
                      <span><strong>Issued:</strong> {src.issueDate || 'Missing'}</span>
                      <span><strong>Last Checked:</strong> {src.lastCheckedAt || 'Missing'}</span>
                      <span><strong>Review Interval:</strong> {src.reviewIntervalDays} days</span>
                    </div>
                    <p style={{ margin: '0.35rem 0' }}>{src.summary}</p>
                    {src.freshness.warnings.length > 0 && (
                      <p className="chs-coop-hint" style={{ color: '#fbbf24' }}>
                        {src.freshness.warnings.join(' | ')}
                      </p>
                    )}
                    {src.url && (
                      <a href={src.url} target="_blank" rel="noopener noreferrer" className="chs-coop-btn" style={{ marginTop: '0.5rem' }}>
                        <ExternalLink size={14} aria-hidden="true" />
                        Verify Official Source
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div className="chs-coop-grid-2">
              <div className="chs-coop-card">
                <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>Flag Stale Source, Conflict, or Missing Field</h2>
                <form onSubmit={handleSubmitFlag}>
                  <div className="chs-coop-field">
                    <label htmlFor="chs-coop-flag-source">Source Entry</label>
                    <select
                      id="chs-coop-flag-source"
                      className="chs-coop-select"
                      value={flagForm.sourceId}
                      onChange={(e) => setFlagForm((f) => ({ ...f, sourceId: e.target.value }))}
                    >
                      {sources.map((s) => (
                        <option key={s.id} value={s.id}>{s.sourceName}</option>
                      ))}
                    </select>
                  </div>
                  <div className="chs-coop-field">
                    <label htmlFor="chs-coop-flag-issue">Neutral Issue Description (No Personal Info)</label>
                    <textarea
                      id="chs-coop-flag-issue"
                      className="chs-coop-textarea"
                      style={{ minHeight: '85px' }}
                      value={flagForm.reportedIssue}
                      placeholder="Describe outdated circular date, conflicting rule text, or broken link..."
                      onChange={(e) => setFlagForm((f) => ({ ...f, reportedIssue: e.target.value }))}
                    />
                  </div>
                  <div className="chs-coop-field">
                    <label htmlFor="chs-coop-flag-url">Proposed Official HTTPS URL (Optional)</label>
                    <input
                      id="chs-coop-flag-url"
                      type="url"
                      className="chs-coop-input"
                      value={flagForm.proposedUrl}
                      placeholder="https://mahasahakar.maharashtra.gov.in/"
                      onChange={(e) => setFlagForm((f) => ({ ...f, proposedUrl: e.target.value }))}
                    />
                  </div>
                  <button type="submit" className="chs-coop-btn chs-coop-btn-primary">
                    Submit Source Flag
                  </button>
                  {flagFeedback && <p role="status" style={{ marginTop: '0.6rem', fontWeight: 600 }}>{flagFeedback}</p>}
                </form>
              </div>

              <div className="chs-coop-card">
                <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>Correction &amp; Appeal Pathway</h2>
                <p className="chs-coop-hint">
                  Items marked <code>needs_correction</code> or <code>rejected</code> can be appealed back into <code>awaiting_verification</code> with updated official reasoning.
                </p>
                {appealableItems.length > 0 && (
                  <p className="chs-coop-hint">
                    Appealable IDs: {appealableItems.map((i) => i.id).join(', ')}
                  </p>
                )}
                <form onSubmit={handleAppeal}>
                  <div className="chs-coop-field">
                    <label htmlFor="chs-coop-appeal-id">Submission ID to Appeal</label>
                    <input
                      id="chs-coop-appeal-id"
                      className="chs-coop-input"
                      value={appealTargetId}
                      placeholder="e.g., sub-..."
                      onChange={(e) => setAppealTargetId(e.target.value)}
                    />
                  </div>
                  <div className="chs-coop-field">
                    <label htmlFor="chs-coop-appeal-reason">Appeal Explanation (Min 8 chars, No PII)</label>
                    <input
                      id="chs-coop-appeal-reason"
                      className="chs-coop-input"
                      value={appealReason}
                      placeholder="Updated official gazette date and verified portal link attached"
                      onChange={(e) => setAppealReason(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="chs-coop-btn">
                    Submit Appeal
                  </button>
                  {appealFeedback && <p role="status" style={{ marginTop: '0.6rem', fontWeight: 600 }}>{appealFeedback}</p>}
                </form>
              </div>
            </div>

            {isReviewerOrAdmin ? (
              <div className="chs-coop-card" data-testid="chs-coop-moderation-panel">
                <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>
                  <ShieldCheck size={18} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: '0.4rem' }} />
                  Reviewer &amp; Admin Moderation Queue
                </h2>
                {moderationFeedback && (
                  <div className="chs-coop-banner chs-coop-banner-info" role="status">
                    {moderationFeedback}
                  </div>
                )}
                <ul className="chs-coop-list">
                  {reviewableQueueItems.map((item) => (
                    <li key={`${item.kind}:${item.id}`} className="chs-coop-record-card">
                      <div className="chs-coop-badges">
                        <span className="chs-coop-badge">{item.kind}</span>
                        <span className="chs-coop-badge">{item.status}</span>
                        {item.hasConflict && <span className="chs-coop-badge chs-coop-badge-danger">Conflict</span>}
                      </div>
                      <p style={{ margin: '0.25rem 0', fontWeight: 600 }}>{item.title}</p>
                      <div className="chs-coop-field">
                        <label htmlFor={`mod-reason-${item.id}`}>Neutral Moderation Reason</label>
                        <input
                          id={`mod-reason-${item.id}`}
                          className="chs-coop-input"
                          value={moderationNotes[item.id] || ''}
                          placeholder="Verified against state Registrar notification..."
                          onChange={(e) => setModerationNotes((prev) => ({ ...prev, [item.id]: e.target.value }))}
                        />
                      </div>
                      <div className="chs-coop-toolbar-group">
                        <button type="button" className="chs-coop-btn chs-coop-btn-primary" onClick={() => handleModerate(item.kind, item.id, SOURCE_REVIEW_STATES.APPROVED)}>
                          Approve
                        </button>
                        <button type="button" className="chs-coop-btn" onClick={() => handleModerate(item.kind, item.id, SOURCE_REVIEW_STATES.NEEDS_CORRECTION)}>
                          Needs Correction
                        </button>
                        <button type="button" className="chs-coop-btn" onClick={() => handleModerate(item.kind, item.id, SOURCE_REVIEW_STATES.REJECTED)}>
                          Reject
                        </button>
                        <button type="button" className="chs-coop-btn chs-coop-btn-danger" onClick={() => handleModerate(item.kind, item.id, SOURCE_REVIEW_STATES.RETIRED)}>
                          Retire
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>

                <h3 style={{ marginTop: '1.25rem' }}>Hash-Chained Moderation Audit Log ({auditEntries.length})</h3>
                <ul className="chs-coop-list">
                  {auditEntries.map((entry) => (
                    <li key={entry.id} className="chs-coop-record-card">
                      <strong>{entry.action}</strong> ({entry.targetKind}:{entry.targetId}) — {entry.fromStatus || 'none'} &rarr; {entry.toStatus}
                      <div className="chs-coop-hint">
                        Reason: {entry.reason} | Hash: {entry.entryHash.slice(0, 14)}…
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="chs-coop-banner chs-coop-banner-info" role="note">
                <span>
                  <ShieldAlert size={16} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: '0.35rem' }} />
                  Moderation approvals, source retirement, and audit logs require a verified reviewer or administrator role.
                </span>
              </div>
            )}
          </section>
        )}

        {/* TAB 4: EDITABLE SUMMARY, MANDATORY REVIEW GATE & GLOSSARY */}
        {activeTab === 'summary' && (
          <section
            id="chs-coop-panel-summary"
            role="tabpanel"
            aria-labelledby="chs-coop-tab-summary"
          >
            <div className="chs-coop-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Editable Structured Registrar Complaint Summary</h2>
                <button
                  type="button"
                  className="chs-coop-btn"
                  onClick={() => {
                    setSummaryDraft(generatedSummaryDefault);
                    setReviewedByUser(false);
                    setSummaryNotice('Summary regenerated from your current intake and citations. Review and confirm again before sharing.');
                  }}
                >
                  <RefreshCw size={15} aria-hidden="true" />
                  Regenerate Summary Draft
                </button>
              </div>

              <div className="chs-coop-field">
                <label htmlFor="chs-coop-summary-editor">
                  Review and Edit Summary Text (Includes Dates, Evidence Index &amp; Cited Official Sources)
                </label>
                <textarea
                  id="chs-coop-summary-editor"
                  className="chs-coop-textarea"
                  style={{ minHeight: '260px', fontFamily: 'monospace' }}
                  value={activeSummaryText}
                  onChange={(e) => {
                    setSummaryDraft(e.target.value);
                    setReviewedByUser(false);
                  }}
                />
              </div>

              <label className="chs-coop-checkbox-row">
                <input
                  type="checkbox"
                  checked={reviewedByUser}
                  data-testid="chs-coop-review-confirm"
                  onChange={(e) => setReviewedByUser(e.target.checked)}
                />
                <span>
                  I have reviewed all dates, citations, and redacted details in this generated text and confirm that no personal IDs remain before copying or printing.
                </span>
              </label>

              <div className="chs-coop-toolbar-group" style={{ marginTop: '0.65rem' }}>
                <button
                  type="button"
                  className="chs-coop-btn chs-coop-btn-primary"
                  disabled={!reviewedByUser}
                  data-testid="chs-coop-copy-summary"
                  onClick={handleCopySummary}
                >
                  <Copy size={16} aria-hidden="true" />
                  Copy Reviewed Summary
                </button>
                <button
                  type="button"
                  className="chs-coop-btn"
                  disabled={!reviewedByUser}
                  data-testid="chs-coop-print-summary"
                  onClick={handlePrintSummary}
                >
                  <Printer size={16} aria-hidden="true" />
                  Print Summary
                </button>
                <button
                  type="button"
                  className="chs-coop-btn"
                  onClick={() => handleExport('markdown')}
                >
                  <FileCheck2 size={16} aria-hidden="true" />
                  Export Cited Checklist (.md)
                </button>
              </div>

              {summaryNotice && (
                <p role="status" className="chs-coop-hint" style={{ marginTop: '0.65rem', fontWeight: 600 }}>
                  <CheckCircle2 size={15} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: '0.35rem' }} />
                  {summaryNotice}
                </p>
              )}
            </div>

            <div className="chs-coop-card">
              <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>Plain-Language Cooperative Housing Glossary</h2>
              <div className="chs-coop-grid-2">
                {GLOSSARY_TERMS.map((item) => (
                  <article key={item.term} className="chs-coop-record-card">
                    <h3 style={{ margin: '0 0 0.35rem', fontSize: '1rem' }}>{item.term}</h3>
                    <p style={{ margin: '0 0 0.35rem' }}>{item.plainMeaning}</p>
                    {!plainLanguage && (
                      <p className="chs-coop-hint">
                        <strong>Statutory Context:</strong> {item.statutoryContext}
                      </p>
                    )}
                  </article>
                ))}
              </div>
              <p className="chs-coop-hint" style={{ marginTop: '0.85rem' }}>
                <strong>Scope Note:</strong> {FEATURE_SPEC.explicitNonGoals.join(' • ')}
              </p>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
