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
import { useAuth } from '../context/AuthContext';
import { createCanvasEncoder } from '../services/attachmentCanvasEncoder';
import { createAttachmentBatch, DEFAULT_POLICY, formatBytes } from '../services/attachmentSafeUploadService';
import {
  AUTHORITY_LEVELS,
  BINDING_NATURE,
  DEFAULT_REFERENCE_DATE,
  FAILURE_MODES,
  FEATURE_SPEC,
  GLOSSARY_TERMS,
  NO_GUARANTEE_DISCLAIMER,
  OFFICIAL_HANDOFF_NOTICE,
  OFFICIAL_SOURCES,
  RESPONSIBLE_AUTHORITIES,
  SCHEME_CATEGORIES,
  SOURCE_REVIEW_STATES,
  UPLOAD_PRIVACY_DISCLOSURE,
  buildStructuredSummaryDraft,
  createDefaultFilters,
  createSourceGovernanceEngine,
  evaluateSourceFreshness,
  exportChecklistBundle,
  prepareSummarySharePayload,
  projectPublicSources,
  searchAndFilterReversalItems,
  validateAndPrepareEvidenceFile,
  validateReversalIntake,
} from '../services/benefitPaymentReversalService';
import {
  clearBenefitReversalState,
  loadBenefitReversalState,
  saveBenefitReversalState,
} from '../services/benefitPaymentReversalStorage';
import './BenefitPaymentReversalWorkspace.css';

const TABS = Object.freeze([
  { id: 'checklist', key: 'benefitReversal.tabs.checklist', fallback: '1. Triage & Evidence Checklist' },
  { id: 'authorities', key: 'benefitReversal.tabs.authorities', fallback: '2. Authorities & Official Sources' },
  { id: 'filesSummary', key: 'benefitReversal.tabs.filesSummary', fallback: '3. Safe Files & Review Summary' },
  { id: 'moderationGlossary', key: 'benefitReversal.tabs.moderationGlossary', fallback: '4. Corrections, Review Queue & Glossary' },
]);

const JURISDICTIONS = Object.freeze([
  'All India',
  'Maharashtra',
  'Tamil Nadu',
  'Uttar Pradesh',
  'Municipal / Urban Local Bodies',
]);

function readFileBytes(file) {
  if (typeof file?.arrayBuffer === 'function') {
    return file.arrayBuffer().then((buf) => new Uint8Array(buf));
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result));
    reader.onerror = () => reject(new Error('Could not read file.'));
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

export default function BenefitPaymentReversalWorkspace({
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

  const authCtx = useAuth();
  const currentUser = authCtx?.user || null;
  const actorId = currentUser?.id || null;
  const isReviewerOrAdmin = currentUser?.role === 'admin' || currentUser?.role === 'reviewer';

  const [plainLanguage, setPlainLanguage] = useState(Boolean(langCtx?.isPlainLanguage));
  const [lowBandwidth, setLowBandwidth] = useState(false);
  const [activeTab, setActiveTab] = useState('checklist');
  const [liveMessage, setLiveMessage] = useState('');
  const tabRefs = useRef([]);

  const [isOffline, setIsOffline] = useState(() =>
    initialOffline !== undefined
      ? Boolean(initialOffline)
      : typeof navigator !== 'undefined'
        ? navigator.onLine === false
        : false
  );
  const [loading, setLoading] = useState(Boolean(loadInitialData));
  const [loadError, setLoadError] = useState('');
  const [partialDataNotice, setPartialDataNotice] = useState('');

  const [sources, setSources] = useState(() => OFFICIAL_SOURCES);
  const [authorities, setAuthorities] = useState(() => RESPONSIBLE_AUTHORITIES);

  // Consent-gated, account-scoped state (switches cleanly without cascading effects)
  const initialSnapshot = loadBenefitReversalState({ storage: customStorage, actorId });
  const [trackedActorId, setTrackedActorId] = useState(actorId);
  const [consentGranted, setConsentGranted] = useState(() => Boolean(initialSnapshot.consentGranted));
  const [intake, setIntake] = useState(() => initialSnapshot.intake);
  const [intakeErrors, setIntakeErrors] = useState([]);
  const [checkedItemIds, setCheckedItemIds] = useState(() => initialSnapshot.checkedItemIds || []);
  const [filters, setFilters] = useState(() => createDefaultFilters());
  const [showMatchDetails, setShowMatchDetails] = useState(true);

  // Pre-upload privacy disclosure & safe local file batch
  const [disclosureAccepted, setDisclosureAccepted] = useState(false);
  const [attachmentBatch] = useState(() =>
    createAttachmentBatch({
      policy: DEFAULT_POLICY,
      encoder: encoder || (typeof window !== 'undefined' ? createCanvasEncoder() : undefined),
    })
  );
  const [attachmentList, setAttachmentList] = useState(() => initialSnapshot.attachmentSummaries || []);
  const [uploadError, setUploadError] = useState('');

  // Editable summary + mandatory review gate
  const [summaryText, setSummaryText] = useState(() => initialSnapshot.summaryDraft || '');
  const [reviewedByUser, setReviewedByUser] = useState(() => Boolean(initialSnapshot.reviewedByUser));
  const [summaryActionError, setSummaryActionError] = useState('');
  const [summaryCopied, setSummaryCopied] = useState(false);

  if (trackedActorId !== actorId) {
    setTrackedActorId(actorId);
    const nextSnapshot = loadBenefitReversalState({ storage: customStorage, actorId });
    setConsentGranted(Boolean(nextSnapshot.consentGranted));
    setIntake(nextSnapshot.intake);
    setCheckedItemIds(nextSnapshot.checkedItemIds || []);
    setSummaryText(nextSnapshot.summaryDraft || '');
    setReviewedByUser(Boolean(nextSnapshot.reviewedByUser));
    setAttachmentList(nextSnapshot.attachmentSummaries || []);
  }

  // Source Governance Engine (submissions, moderation queue, appeals, audit)
  const [governanceEngine] = useState(() =>
    createSourceGovernanceEngine({ initialSources: OFFICIAL_SOURCES })
  );
  const [governanceVersion, setGovernanceVersion] = useState(0);
  const [flagForm, setFlagForm] = useState({
    sourceId: OFFICIAL_SOURCES[0].id,
    submissionType: 'stale_or_conflict_flag',
    jurisdiction: 'All India',
    reportedIssue: '',
    proposedCorrection: '',
    sourceUrl: '',
  });
  const [flagFeedback, setFlagFeedback] = useState({ type: '', text: '' });
  const [moderationReasons, setModerationReasons] = useState({});
  const [moderationFeedback, setModerationFeedback] = useState('');
  const [appealTargetId, setAppealTargetId] = useState('');
  const [appealReason, setAppealReason] = useState('');

  const refreshData = useCallback(async () => {
    if (!loadInitialData) return;
    setLoading(true);
    setLoadError('');
    setPartialDataNotice('');
    try {
      const payload = await loadInitialData();
      if (Array.isArray(payload?.sources)) setSources(payload.sources);
      if (Array.isArray(payload?.authorities)) setAuthorities(payload.authorities);
      if (payload?.partial) {
        setPartialDataNotice(
          payload.partialMessage ||
            'Some regional source records are currently unavailable or awaiting verification. Verify directly on the official portal.'
        );
      }
      setLiveMessage('Official payment reversal guidance loaded.');
    } catch (err) {
      setLoadError(err?.message || 'Unable to reach live source registry. Local offline guidance remains available.');
      setLiveMessage('Failed to load live source updates.');
    } finally {
      setLoading(false);
    }
  }, [loadInitialData]);

  useEffect(() => {
    if (!loadInitialData) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const payload = await loadInitialData();
        if (cancelled) return;
        if (Array.isArray(payload?.sources)) setSources(payload.sources);
        if (Array.isArray(payload?.authorities)) setAuthorities(payload.authorities);
        if (payload?.partial) {
          setPartialDataNotice(
            payload.partialMessage ||
              'Some regional source records are currently unavailable or awaiting verification. Verify directly on the official portal.'
          );
        }
        setLiveMessage('Official payment reversal guidance loaded.');
      } catch (err) {
        if (cancelled) return;
        setLoadError(err?.message || 'Unable to reach live source registry. Local offline guidance remains available.');
        setLiveMessage('Failed to load live source updates.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadInitialData]);

  useEffect(() => {
    if (typeof window === 'undefined' || initialOffline !== undefined) return undefined;
    const onOnline = () => {
      setIsOffline(false);
      setLiveMessage('Back online.');
    };
    const onOffline = () => {
      setIsOffline(true);
      setLiveMessage('You are offline. Local checklists, file checks, and exports remain available.');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [initialOffline]);

  const effectiveFilters = useMemo(
    () => ({
      ...filters,
      failureMode: filters.failureMode === 'all' ? 'all' : filters.failureMode,
    }),
    [filters]
  );

  const searchResult = useMemo(
    () =>
      searchAndFilterReversalItems(effectiveFilters, {
        sources,
        authorities,
        asOfDate: referenceDate,
      }),
    [effectiveFilters, sources, authorities, referenceDate]
  );

  const activeFailureMode = useMemo(
    () => FAILURE_MODES.find((m) => m.id === intake.failureMode) || FAILURE_MODES[0],
    [intake.failureMode]
  );

  const generatedSummary = useMemo(
    () =>
      buildStructuredSummaryDraft({
        intake,
        checkedItemIds,
        attachments: attachmentList,
        sources,
        authorities,
        asOfDate: referenceDate,
      }),
    [intake, checkedItemIds, attachmentList, sources, authorities, referenceDate]
  );

  const activeSummaryText = summaryText || generatedSummary.text;

  const publicGovernanceView = useMemo(
    () => governanceEngine.getPublicView(referenceDate),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [governanceEngine, governanceVersion, referenceDate]
  );

  const reviewerQueue = useMemo(() => {
    if (!isReviewerOrAdmin) return null;
    try {
      return governanceEngine.listQueue({ id: currentUser?.id || 'admin', role: currentUser?.role });
    } catch {
      return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [governanceEngine, governanceVersion, isReviewerOrAdmin, currentUser]);

  const auditEntries = useMemo(() => {
    if (!isReviewerOrAdmin) return [];
    try {
      return governanceEngine.getAuditLog({ id: currentUser?.id || 'admin', role: currentUser?.role });
    } catch {
      return [];
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [governanceEngine, governanceVersion, isReviewerOrAdmin, currentUser]);

  function handleIntakeChange(field, value) {
    const next = { ...intake, [field]: value };
    setIntake(next);
    const check = validateReversalIntake(next, referenceDate);
    setIntakeErrors(check.errors);
    if (field === 'failureMode') {
      setFilters((prev) => ({ ...prev, failureMode: value }));
    }
    if (field === 'jurisdiction') {
      setFilters((prev) => ({ ...prev, jurisdiction: value === 'All India' ? 'all' : value }));
    }
  }

  function toggleChecklistItem(id) {
    setCheckedItemIds((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
      setLiveMessage(exists ? 'Evidence item unchecked.' : 'Evidence item marked ready.');
      return next;
    });
  }

  function resetAllFilters() {
    setFilters(createDefaultFilters());
    setLiveMessage('All search and filter controls reset to default.');
  }

  function handleTabKeyDown(index, e) {
    let nextIndex = null;
    if (e.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') nextIndex = 0;
    else if (e.key === 'End') nextIndex = TABS.length - 1;
    if (nextIndex !== null) {
      e.preventDefault();
      setActiveTab(TABS[nextIndex].id);
      tabRefs.current[nextIndex]?.focus();
    }
  }

  async function handleFileSelection(e) {
    const files = Array.from(e.target.files || []);
    setUploadError('');
    for (const file of files) {
      try {
        const bytes = await readFileBytes(file);
        const res = await validateAndPrepareEvidenceFile({
          name: file.name,
          type: file.type,
          bytes,
          batch: attachmentBatch,
          disclosureAccepted,
        });
        if (!res.ok) {
          setUploadError(`${res.error.message} ${res.error.fix || ''}`.trim());
          setLiveMessage(`File rejected: ${res.error.message}`);
        } else {
          setAttachmentList(attachmentBatch.list());
          setLiveMessage(`${res.attachment.displayName} verified and metadata stripped.`);
        }
      } catch {
        setUploadError('The selected file could not be read.');
      }
    }
    e.target.value = '';
  }

  function removeVerifiedAttachment(id) {
    attachmentBatch.remove(id);
    setAttachmentList(attachmentBatch.list());
    setLiveMessage('Attachment removed from local preparation list.');
  }

  function handleSaveConsentState(nextConsent) {
    setConsentGranted(nextConsent);
    if (!nextConsent) {
      clearBenefitReversalState({ storage: customStorage, actorId });
      setLiveMessage('Local storage consent withdrawn and saved data purged for this account.');
      return;
    }
    const check = validateReversalIntake(intake, referenceDate);
    if (!check.ok) {
      setIntakeErrors(check.errors);
      return;
    }
    const res = saveBenefitReversalState(
      {
        consentGranted: true,
        intake: check.normalized,
        checkedItemIds,
        attachmentSummaries: attachmentList,
        summaryDraft: summaryText,
        reviewedByUser,
      },
      { storage: customStorage, actorId }
    );
    setLiveMessage(res.ok ? 'Private draft saved locally.' : `Could not save draft (${res.reason}).`);
  }

  function handleSaveDraftNow() {
    const check = validateReversalIntake(intake, referenceDate);
    if (!check.ok) {
      setIntakeErrors(check.errors);
      return;
    }
    const res = saveBenefitReversalState(
      {
        consentGranted: true,
        intake: check.normalized,
        checkedItemIds,
        attachmentSummaries: attachmentList,
        summaryDraft: summaryText,
        reviewedByUser,
      },
      { storage: customStorage, actorId }
    );
    setConsentGranted(true);
    setLiveMessage(res.ok ? 'Draft saved privately for your current account.' : `Save blocked: ${res.reason}`);
  }

  function handleClearSavedDraft() {
    clearBenefitReversalState({ storage: customStorage, actorId });
    setConsentGranted(false);
    setCheckedItemIds([]);
    setSummaryText('');
    setReviewedByUser(false);
    setLiveMessage('Saved draft cleared.');
  }

  function handleExport(format) {
    const bundle = exportChecklistBundle({
      format,
      intake,
      checkedItemIds,
      attachments: attachmentList,
      summaryText: activeSummaryText,
      asOfDate: referenceDate,
      sources,
      authorities,
    });
    triggerDownload(bundle.filename, bundle.content, bundle.mimeType);
    setLiveMessage(`Exported ${format.toUpperCase()} checklist with source citations and verification dates.`);
  }

  async function handleCopySummary() {
    setSummaryActionError('');
    setSummaryCopied(false);
    const prepared = prepareSummarySharePayload({
      summaryText: activeSummaryText,
      reviewedByUser,
      citedSources: generatedSummary.citedSources,
    });
    if (!prepared.ok) {
      setSummaryActionError(prepared.error);
      setLiveMessage(prepared.error);
      return;
    }
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(prepared.text);
      }
      setSummaryCopied(true);
      setLiveMessage('Reviewed summary copied with source citations.');
    } catch {
      setSummaryActionError('Clipboard unavailable in this browser; use Download Markdown/JSON instead.');
    }
  }

  function handleSubmitSourceFlag(e) {
    e.preventDefault();
    setFlagFeedback({ type: '', text: '' });
    try {
      const res = governanceEngine.submitFlagOrCorrection(flagForm, {
        id: actorId || 'public-visitor',
        role: currentUser?.role || 'citizen',
      });
      setGovernanceVersion((v) => v + 1);
      setFlagForm((prev) => ({ ...prev, reportedIssue: '', proposedCorrection: '', sourceUrl: '' }));
      setFlagFeedback({
        type: 'success',
        text: `Report ${res.submission.id} recorded with status "${res.submission.reviewStatus}" (marked as unverified submission until reviewed).`,
      });
      setAppealTargetId(res.submission.id);
      setLiveMessage('Source report submitted for moderation.');
    } catch (err) {
      setFlagFeedback({ type: 'error', text: err.message });
    }
  }

  function handleModerationDecision(targetKind, targetId, decision) {
    setModerationFeedback('');
    const reason = moderationReasons[`${targetKind}:${targetId}`] || '';
    try {
      governanceEngine.moderateItem(
        { id: currentUser?.id || 'admin', role: currentUser?.role || 'citizen' },
        { targetKind, targetId, decision, reason }
      );
      setGovernanceVersion((v) => v + 1);
      setModerationFeedback(`Updated ${targetId} to "${decision}".`);
      setLiveMessage(`Moderation decision ${decision} recorded.`);
    } catch (err) {
      setModerationFeedback(err.message);
    }
  }

  function handleSubmitAppeal(e) {
    e.preventDefault();
    setModerationFeedback('');
    try {
      governanceEngine.appealModeration(
        { id: actorId || 'citizen', role: currentUser?.role || 'citizen' },
        { targetKind: 'submission', targetId: appealTargetId, reason: appealReason }
      );
      setGovernanceVersion((v) => v + 1);
      setAppealReason('');
      setModerationFeedback(`Appeal filed for ${appealTargetId}; returned to awaiting_verification.`);
    } catch (err) {
      setModerationFeedback(err.message);
    }
  }

  const pageTitle = plainLanguage
    ? t('benefitReversal.plainTitle', 'Fix Failed, Returned, Delayed, or Misdirected Benefit Payments')
    : t('benefitReversal.title', 'Government Benefit Payment Reversal & Failed Credit Assistant');

  const pageSubtitle = plainLanguage
    ? t(
        'benefitReversal.plainSubtitle',
        'Follow clear steps to gather proof for bounced or delayed government benefit money without sharing OTPs, PINs, or full bank numbers.'
      )
    : t(
        'benefitReversal.subtitle',
        'Prepare a cross-scheme evidence checklist for failed, returned, delayed, or misdirected DBT payments, inspect official authorities across all levels, verify files privately, and hand off cleanly to government portals.'
      );

  return (
    <div className={`bpr-page ${lowBandwidth ? 'bpr-low-bw' : ''}`}>
      <a href="#bpr-main-content" className="bpr-skip-link">
        Skip to payment reversal workspace
      </a>

      <div aria-live="polite" aria-atomic="true" className="bpr-sr-only" data-testid="bpr-live-region">
        {liveMessage}
      </div>

      <StandardPageHeader
        eyebrow={t('benefitReversal.eyebrow', 'Cross-Scheme DBT Reconciliation')}
        badgeText={t('benefitReversal.badge', 'Source-Verified • Privacy-First • No Registration Required')}
        badgeType="accent"
        title={pageTitle}
        subtitle={pageSubtitle}
      >
        <div className="bpr-toolbar-row bpr-no-print">
          <button
            type="button"
            className="bpr-btn"
            aria-pressed={plainLanguage}
            onClick={() => setPlainLanguage((p) => !p)}
          >
            <BookOpen size={16} aria-hidden="true" />
            <span>{plainLanguage ? 'Plain Language: ON' : 'Plain Language: OFF'}</span>
          </button>
          <button
            type="button"
            className="bpr-btn"
            aria-pressed={lowBandwidth}
            onClick={() => setLowBandwidth((b) => !b)}
          >
            <span>{lowBandwidth ? 'Low-Bandwidth Mode: ON' : 'Low-Bandwidth Mode: OFF'}</span>
          </button>
          <button type="button" className="bpr-btn" onClick={() => handleExport('markdown')}>
            <Download size={16} aria-hidden="true" />
            <span>Export Checklist (.md)</span>
          </button>
          <button type="button" className="bpr-btn" onClick={() => handleExport('json')}>
            <Download size={16} aria-hidden="true" />
            <span>Export Index (.json)</span>
          </button>
          <button type="button" className="bpr-btn" onClick={() => typeof window !== 'undefined' && window.print?.()}>
            <Printer size={16} aria-hidden="true" />
            <span>Print Checklist</span>
          </button>
        </div>
      </StandardPageHeader>

      <UntranslatedBadge />
      {language !== 'en' && (
        <aside className="bpr-banner bpr-banner--info" role="note">
          <strong>Unofficial Interface Translation:</strong>{' '}
          {t(
            'benefitReversal.unofficialTranslationLabel',
            'Interface labels are translated for convenience; authoritative government rules and source quotes remain in their original English wording.'
          )}
        </aside>
      )}

      {isOffline && (
        <div className="bpr-banner bpr-banner--warning" role="status" data-testid="bpr-offline-banner">
          <WifiOff size={16} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: '0.4rem' }} />
          <strong>Offline Mode Active:</strong> Evidence checklists, glossary definitions, local file verification, and Markdown/JSON exports continue to work on your device. Live source-registry sync waits until you reconnect.
        </div>
      )}

      {loading && (
        <div className="bpr-banner bpr-banner--info" role="status" data-testid="bpr-loading-state">
          Loading verified benefit payment reversal sources and authority mappings...
        </div>
      )}

      {loadError && (
        <div className="bpr-banner bpr-banner--danger" role="alert" data-testid="bpr-error-state">
          <strong>Live Registry Sync Failed:</strong> {loadError}{' '}
          <button type="button" className="bpr-btn" onClick={refreshData} style={{ marginLeft: '0.5rem' }}>
            <RefreshCw size={14} aria-hidden="true" /> Retry
          </button>
        </div>
      )}

      {partialDataNotice && (
        <div className="bpr-banner bpr-banner--warning" role="status" data-testid="bpr-partial-state">
          <AlertTriangle size={16} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: '0.4rem' }} />
          <strong>Partial Source Coverage:</strong> {partialDataNotice}
        </div>
      )}

      <div className="bpr-banner bpr-banner--info" role="note">
        <ShieldCheck size={16} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: '0.4rem' }} />
        <strong>No Official Submission Inside This App:</strong> {NO_GUARANTEE_DISCLAIMER}
      </div>

      {/* Consent-Gated Account-Scoped Local Draft Bar */}
      <section className="bpr-card bpr-no-print" aria-label="Private local storage controls">
        <div className="bpr-meta-row" style={{ justifyContent: 'space-between' }}>
          <div>
            <strong>Private Draft Storage ({actorId ? `Account Scoped` : 'Guest Device Mode'})</strong>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              Registration is optional for checklists and exports. Saved drafts are isolated per account and never accept full bank account numbers, Aadhaar, PAN, OTPs, or passwords.
            </p>
          </div>
          <div className="bpr-actions-row" style={{ marginTop: 0 }}>
            <button type="button" className="bpr-btn bpr-btn--primary" onClick={handleSaveDraftNow}>
              Save Draft Locally
            </button>
            <button
              type="button"
              className="bpr-btn"
              onClick={() => handleSaveConsentState(!consentGranted)}
            >
              {consentGranted ? 'Withdraw Consent & Purge' : 'Enable Consent'}
            </button>
            <button type="button" className="bpr-btn bpr-btn--danger" onClick={handleClearSavedDraft}>
              <Trash2 size={14} aria-hidden="true" /> Clear Draft
            </button>
          </div>
        </div>
      </section>

      {/* Accessible Keyboard Tablist */}
      <div className="bpr-tablist bpr-no-print" role="tablist" aria-label="Payment reversal assistant sections">
        {TABS.map((tab, index) => (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            id={`bpr-tab-${tab.id}`}
            type="button"
            role="tab"
            className="bpr-tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`bpr-panel-${tab.id}`}
            tabIndex={activeTab === tab.id ? 0 : -1}
            onClick={() => setActiveTab(tab.id)}
            onKeyDown={(e) => handleTabKeyDown(index, e)}
          >
            {t(tab.key, tab.fallback)}
          </button>
        ))}
      </div>

      <main id="bpr-main-content" tabIndex={-1}>
        {activeTab === 'checklist' && (
          <section id="bpr-panel-checklist" role="tabpanel" aria-labelledby="bpr-tab-checklist">
            {/* Step 1: Intake Classification */}
            <div className="bpr-card">
              <h2>1. Classify Payment Reversal or Failed Credit</h2>
              {intakeErrors.length > 0 && (
                <div className="bpr-banner bpr-banner--danger" role="alert" data-testid="bpr-intake-error">
                  {intakeErrors.map((err) => (
                    <div key={err}>{err}</div>
                  ))}
                </div>
              )}

              <div className="bpr-grid-3">
                <div className="bpr-field">
                  <label htmlFor="bpr-scheme-cat">Scheme Category</label>
                  <select
                    id="bpr-scheme-cat"
                    className="bpr-select"
                    value={intake.schemeCategory}
                    onChange={(e) => handleIntakeChange('schemeCategory', e.target.value)}
                  >
                    {SCHEME_CATEGORIES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="bpr-field">
                  <label htmlFor="bpr-failure-mode">Payment Issue / Return Symptom</label>
                  <select
                    id="bpr-failure-mode"
                    className="bpr-select"
                    value={intake.failureMode}
                    onChange={(e) => handleIntakeChange('failureMode', e.target.value)}
                  >
                    {FAILURE_MODES.map((m) => (
                      <option key={m.id} value={m.id}>
                        {plainLanguage ? m.plainLabel : m.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="bpr-field">
                  <label htmlFor="bpr-jurisdiction">Jurisdiction (Central / State / Municipal)</label>
                  <select
                    id="bpr-jurisdiction"
                    className="bpr-select"
                    value={intake.jurisdiction}
                    onChange={(e) => handleIntakeChange('jurisdiction', e.target.value)}
                  >
                    {JURISDICTIONS.map((j) => (
                      <option key={j} value={j}>
                        {j}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="bpr-field">
                  <label htmlFor="bpr-failure-date">Sanction / Failed Credit Date</label>
                  <input
                    id="bpr-failure-date"
                    type="date"
                    className="bpr-input"
                    value={intake.failureDate}
                    max={referenceDate}
                    min="2014-01-01"
                    onChange={(e) => handleIntakeChange('failureDate', e.target.value)}
                  />
                </div>

                <div className="bpr-field">
                  <label htmlFor="bpr-acct-suffix">Bank Account Last 4 Digits Only (Optional)</label>
                  <input
                    id="bpr-acct-suffix"
                    type="text"
                    className="bpr-input"
                    placeholder="e.g. ••••1234"
                    value={intake.maskedAccountSuffix}
                    onChange={(e) => handleIntakeChange('maskedAccountSuffix', e.target.value)}
                  />
                </div>

                <div className="bpr-field">
                  <label htmlFor="bpr-masked-ref">Masked Sanction / PFMS Ref (Optional)</label>
                  <input
                    id="bpr-masked-ref"
                    type="text"
                    className="bpr-input"
                    placeholder="e.g. PFMS-2026-XXXX-419"
                    value={intake.maskedReference}
                    onChange={(e) => handleIntakeChange('maskedReference', e.target.value)}
                  />
                </div>
              </div>

              <div className="bpr-banner bpr-banner--info" style={{ marginTop: '1rem', marginBottom: 0 }}>
                <strong>Typical Return Indicators:</strong> {activeFailureMode.typicalReturnCodes.join(' • ')}
                <br />
                <strong>Official Next Steps:</strong>
                <ol style={{ margin: '0.35rem 0 0 1.25rem' }}>
                  {activeFailureMode.officialNextSteps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>
            </div>

            {/* Step 2: Search, Multi-Filter, Sort, Reset & Checklist */}
            <div className="bpr-card">
              <div className="bpr-meta-row" style={{ justifyContent: 'space-between' }}>
                <h2 style={{ margin: 0 }}>2. Cross-Scheme Evidence Checklist ({searchResult.totalCount} items)</h2>
                <button type="button" className="bpr-btn" onClick={resetAllFilters}>
                  <RotateCcw size={14} aria-hidden="true" /> Reset Filters
                </button>
              </div>

              {(searchResult.staleSourceCount > 0 ||
                searchResult.awaitingVerificationCount > 0 ||
                searchResult.conflictCount > 0) && (
                <div className="bpr-banner bpr-banner--warning" role="status" data-testid="bpr-stale-warning">
                  <AlertTriangle size={16} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: '0.35rem' }} />
                  <strong>Source Caution:</strong>{' '}
                  {searchResult.staleSourceCount} item(s) cite stale sources,{' '}
                  {searchResult.awaitingVerificationCount} await verification, and{' '}
                  {searchResult.conflictCount} carry conflicting guidance notes. Always confirm on the linked official portal.
                </div>
              )}

              <fieldset style={{ border: '1px solid var(--border-main, #cbd5e1)', borderRadius: '0.65rem', padding: '0.85rem', marginBottom: '1rem' }}>
                <legend style={{ fontWeight: 700, padding: '0 0.4rem' }}>Search &amp; Multi-Filter Controls</legend>
                <div className="bpr-grid-3">
                  <div className="bpr-field">
                    <label htmlFor="bpr-filter-query">Search Terms / Authority</label>
                    <input
                      id="bpr-filter-query"
                      type="search"
                      className="bpr-input"
                      placeholder="e.g. NPCI, passbook, IFSC, treasury"
                      value={filters.query}
                      onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
                    />
                  </div>

                  <div className="bpr-field">
                    <label htmlFor="bpr-filter-level">Authority Level</label>
                    <select
                      id="bpr-filter-level"
                      className="bpr-select"
                      value={filters.authorityLevel}
                      onChange={(e) => setFilters((f) => ({ ...f, authorityLevel: e.target.value }))}
                    >
                      <option value="all">All Levels (Central to Institutional)</option>
                      {AUTHORITY_LEVELS.map((lvl) => (
                        <option key={lvl.id} value={lvl.id}>
                          {plainLanguage ? lvl.plainLabel : lvl.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="bpr-field">
                    <label htmlFor="bpr-filter-binding">Requirement Nature</label>
                    <select
                      id="bpr-filter-binding"
                      className="bpr-select"
                      value={filters.bindingNature}
                      onChange={(e) => setFilters((f) => ({ ...f, bindingNature: e.target.value }))}
                    >
                      <option value="all">All Types</option>
                      <option value={BINDING_NATURE.BINDING_REQUIREMENT}>Binding Requirement</option>
                      <option value={BINDING_NATURE.EXPLANATORY_NOTE}>Explanatory Note</option>
                      <option value={BINDING_NATURE.UNVERIFIED_SUBMISSION}>Unverified User Submission</option>
                    </select>
                  </div>

                  <div className="bpr-field">
                    <label htmlFor="bpr-filter-status">Verification Status</label>
                    <select
                      id="bpr-filter-status"
                      className="bpr-select"
                      value={filters.verificationStatus}
                      onChange={(e) => setFilters((f) => ({ ...f, verificationStatus: e.target.value }))}
                    >
                      <option value="all">All Verification States</option>
                      <option value={SOURCE_REVIEW_STATES.APPROVED}>Approved</option>
                      <option value={SOURCE_REVIEW_STATES.NEEDS_CORRECTION}>Needs Correction</option>
                      <option value={SOURCE_REVIEW_STATES.AWAITING_VERIFICATION}>Awaiting Verification</option>
                    </select>
                  </div>

                  <div className="bpr-field">
                    <label htmlFor="bpr-filter-date-from">Source Checked From</label>
                    <input
                      id="bpr-filter-date-from"
                      type="date"
                      className="bpr-input"
                      value={filters.dateFrom}
                      onChange={(e) => setFilters((f) => ({ ...f, dateFrom: e.target.value }))}
                    />
                  </div>

                  <div className="bpr-field">
                    <label htmlFor="bpr-filter-sort">Sort Order</label>
                    <select
                      id="bpr-filter-sort"
                      className="bpr-select"
                      value={filters.sortBy}
                      onChange={(e) => setFilters((f) => ({ ...f, sortBy: e.target.value }))}
                    >
                      <option value="relevance">Transparent Relevance Score</option>
                      <option value="binding_first">Binding Requirements First</option>
                      <option value="newest_verified">Newest Verified Source First</option>
                      <option value="title_asc">Alphabetical (A–Z)</option>
                    </select>
                  </div>
                </div>

                <div className="bpr-actions-row">
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.88rem' }}>
                    <input
                      type="checkbox"
                      checked={filters.onlyFresh}
                      onChange={(e) => setFilters((f) => ({ ...f, onlyFresh: e.target.checked }))}
                    />
                    Only show items with non-stale sources
                  </label>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.88rem' }}>
                    <input
                      type="checkbox"
                      checked={showMatchDetails}
                      onChange={(e) => setShowMatchDetails(e.target.checked)}
                    />
                    Show transparent matching &amp; ordering reasons
                  </label>
                </div>
              </fieldset>

              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                <strong>Ordering Logic:</strong> {searchResult.orderingExplanation}
              </p>

              {searchResult.results.length === 0 ? (
                <div className="bpr-banner bpr-banner--warning" role="status" data-testid="bpr-empty-state">
                  <strong>No checklist items matched these filters.</strong>{' '}
                  Try resetting filters or broadening your search terms.
                </div>
              ) : (
                searchResult.results.map(({ item, linkedSources, freshnessList, orderingReason }) => {
                  const isChecked = checkedItemIds.includes(item.id);
                  const badgeClass =
                    item.bindingNature === BINDING_NATURE.BINDING_REQUIREMENT
                      ? 'bpr-badge--binding'
                      : item.bindingNature === BINDING_NATURE.UNVERIFIED_SUBMISSION
                        ? 'bpr-badge--unverified'
                        : 'bpr-badge--explanatory';

                  return (
                    <article key={item.id} className="bpr-checklist-item">
                      <div className="bpr-meta-row">
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleChecklistItem(item.id)}
                          />
                          <span>{plainLanguage ? item.plainTitle : item.title}</span>
                        </label>
                        <span className={`bpr-badge ${badgeClass}`}>{item.bindingNature}</span>
                        <span className="bpr-badge bpr-badge--level">{item.authorityLevel}</span>
                      </div>
                      <p style={{ margin: '0.35rem 0', fontSize: '0.92rem' }}>{item.acceptedEvidenceNote}</p>
                      <p style={{ margin: '0.25rem 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                        <strong>Privacy Caution:</strong> {item.privacyCaution}
                      </p>
                      {showMatchDetails && (
                        <p style={{ margin: '0.25rem 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                          <strong>Why matched &amp; ordered here:</strong> {orderingReason}
                        </p>
                      )}
                      {freshnessList.some((fl) => fl.freshness.needsCautionBanner) && (
                        <div className="bpr-banner bpr-banner--warning" style={{ marginTop: '0.5rem', marginBottom: '0.35rem' }}>
                          {freshnessList.flatMap((fl) => fl.freshness.warnings).join(' | ')}
                        </div>
                      )}
                      <div style={{ fontSize: '0.82rem', marginTop: '0.35rem' }}>
                        <strong>Sources:</strong>{' '}
                        {linkedSources.map((s, idx) => (
                          <span key={s.id}>
                            {idx > 0 ? ' • ' : ''}
                            <a href={s.url} target="_blank" rel="noopener noreferrer">
                              {s.sourceName} (Verified {s.lastCheckedAt})
                            </a>
                          </span>
                        ))}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        )}

        {activeTab === 'authorities' && (
          <section id="bpr-panel-authorities" role="tabpanel" aria-labelledby="bpr-tab-authorities">
            <div className="bpr-banner bpr-banner--warning" role="note">
              <ExternalLink size={16} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: '0.35rem' }} />
              {OFFICIAL_HANDOFF_NOTICE}
            </div>

            <div className="bpr-card">
              <h2>Responsible Authorities Across Central, State, District, Municipal &amp; Institutional Levels</h2>
              <div className="bpr-table-wrap">
                <table className="bpr-table">
                  <thead>
                    <tr>
                      <th scope="col">Level</th>
                      <th scope="col">Authority</th>
                      <th scope="col">Jurisdiction</th>
                      <th scope="col">Role in Reversal / Failed Credit</th>
                      <th scope="col">Official Channels</th>
                    </tr>
                  </thead>
                  <tbody>
                    {authorities.map((auth) => (
                      <tr key={auth.id}>
                        <td>
                          <span className="bpr-badge bpr-badge--level">{auth.level}</span>
                        </td>
                        <td>
                          <strong>{auth.name}</strong>
                        </td>
                        <td>{auth.jurisdiction}</td>
                        <td>{auth.roleSummary}</td>
                        <td>
                          <a href={auth.portalUrl} target="_blank" rel="noopener noreferrer">
                            Official Portal
                          </a>
                          {' | '}
                          <a href={auth.grievanceUrl} target="_blank" rel="noopener noreferrer">
                            Grievance Channel
                          </a>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                            Helpline: {auth.helpline}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bpr-card">
              <h2>Primary Source Registry &amp; Uncertainty Disclosures</h2>
              {projectPublicSources(sources, referenceDate).map((src) => {
                const freshness = evaluateSourceFreshness(src, referenceDate);
                return (
                  <article key={src.id} className="bpr-checklist-item">
                    <div className="bpr-meta-row">
                      <strong>{src.sourceName}</strong>
                      <span className="bpr-badge bpr-badge--level">{src.authorityLevel}</span>
                      <span
                        className={`bpr-badge ${
                          src.bindingNature === BINDING_NATURE.BINDING_REQUIREMENT
                            ? 'bpr-badge--binding'
                            : src.bindingNature === BINDING_NATURE.UNVERIFIED_SUBMISSION
                              ? 'bpr-badge--unverified'
                              : 'bpr-badge--explanatory'
                        }`}
                      >
                        {src.bindingNature}
                      </span>
                      {freshness.isStale && <span className="bpr-badge bpr-badge--stale">Stale</span>}
                    </div>
                    <p style={{ margin: '0.25rem 0', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                      <strong>Authority:</strong> {src.authority} | <strong>Jurisdiction:</strong> {src.jurisdiction} |{' '}
                      <strong>Issue Date:</strong> {src.issueDate || 'Missing'} |{' '}
                      <strong>Last Checked:</strong> {src.lastCheckedAt} |{' '}
                      <strong>Review Interval:</strong> Every {src.reviewIntervalDays} days |{' '}
                      <strong>Status:</strong> {src.verificationStatus}
                    </p>
                    <p style={{ margin: '0.35rem 0', fontSize: '0.9rem' }}>
                      <strong>Authoritative Wording:</strong> {src.authoritativeWording || 'Unavailable'}
                    </p>
                    {plainLanguage && (
                      <p style={{ margin: '0.35rem 0', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                        <strong>Plain-Language Note:</strong> {src.plainSummary}
                      </p>
                    )}
                    {freshness.warnings.length > 0 && (
                      <div className="bpr-banner bpr-banner--warning" style={{ margin: '0.45rem 0' }}>
                        {freshness.warnings.join(' | ')}
                      </div>
                    )}
                    <a href={src.url} target="_blank" rel="noopener noreferrer">
                      Open Primary Source ({src.url})
                    </a>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {activeTab === 'filesSummary' && (
          <section id="bpr-panel-filesSummary" role="tabpanel" aria-labelledby="bpr-tab-filesSummary">
            {/* Safe File Verification */}
            <div className="bpr-card">
              <h2>
                <FileCheck2 size={18} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: '0.4rem' }} />
                Private File Validation &amp; Metadata Stripping
              </h2>

              <div className="bpr-banner bpr-banner--info" role="note">
                <p style={{ margin: '0 0 0.4rem' }}>
                  <strong>Storage:</strong> {UPLOAD_PRIVACY_DISCLOSURE.storageModel}
                </p>
                <p style={{ margin: '0 0 0.4rem' }}>
                  <strong>Retention:</strong> {UPLOAD_PRIVACY_DISCLOSURE.retentionPolicy}
                </p>
                <p style={{ margin: '0 0 0.4rem' }}>
                  <strong>Sharing:</strong> {UPLOAD_PRIVACY_DISCLOSURE.sharingPolicy}
                </p>
                <strong>Residual Risks:</strong>
                <ul style={{ margin: '0.3rem 0 0 1.25rem' }}>
                  {UPLOAD_PRIVACY_DISCLOSURE.residualRisks.map((risk) => (
                    <li key={risk}>{risk}</li>
                  ))}
                </ul>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.85rem', fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={disclosureAccepted}
                  onChange={(e) => setDisclosureAccepted(e.target.checked)}
                />
                <span>I understand how local file checks, retention, and residual risks work before adding a file.</span>
              </label>

              <div className="bpr-actions-row">
                <label className="bpr-btn bpr-btn--primary" style={{ cursor: 'pointer' }}>
                  <Upload size={16} aria-hidden="true" />
                  <span>Select PDF / JPEG / PNG / WebP Evidence</span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    multiple
                    onChange={handleFileSelection}
                    className="bpr-sr-only"
                  />
                </label>
              </div>

              {uploadError && (
                <div className="bpr-banner bpr-banner--danger" role="alert" style={{ marginTop: '0.85rem' }} data-testid="bpr-upload-error">
                  {uploadError}
                </div>
              )}

              {attachmentList.length > 0 && (
                <div style={{ marginTop: '1rem' }}>
                  <h3>Verified Local Evidence Files ({attachmentList.length})</h3>
                  {attachmentList.map((att) => (
                    <div key={att.id} className="bpr-checklist-item">
                      <div className="bpr-meta-row" style={{ justifyContent: 'space-between' }}>
                        <div>
                          <strong>{att.displayName}</strong> ({att.mimeType}, {formatBytes(att.finalBytes)})
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                            SHA-256: {String(att.sha256 || '').slice(0, 16)}... | Stripped:{' '}
                            {(att.metadata?.removed || att.removed || []).join(', ') || 'No unsafe metadata found'}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="bpr-btn bpr-btn--danger"
                          onClick={() => removeVerifiedAttachment(att.id)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Editable Structured Summary & Review Gate */}
            <div className="bpr-card">
              <h2>Editable Structured Summary &amp; Evidence Index</h2>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                Edit dates, masked references, or notes below. Source citations and verification dates stay attached in every export and print view.
              </p>

              <div className="bpr-field">
                <label htmlFor="bpr-summary-editor">Editable Grievance / Reconciliation Summary</label>
                <textarea
                  id="bpr-summary-editor"
                  className="bpr-textarea"
                  value={activeSummaryText}
                  onChange={(e) => {
                    setSummaryText(e.target.value);
                    setSummaryCopied(false);
                  }}
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.85rem', fontWeight: 700 }}>
                <input
                  type="checkbox"
                  checked={reviewedByUser}
                  onChange={(e) => {
                    setReviewedByUser(e.target.checked);
                    setSummaryActionError('');
                  }}
                />
                <span>
                  I have reviewed this generated summary, verified dates and masked references, and confirmed no unintended personal data is included.
                </span>
              </label>

              {summaryActionError && (
                <div className="bpr-banner bpr-banner--danger" role="alert" style={{ marginTop: '0.75rem' }} data-testid="bpr-summary-error">
                  {summaryActionError}
                </div>
              )}
              {summaryCopied && (
                <div className="bpr-banner bpr-banner--success" role="status" style={{ marginTop: '0.75rem' }}>
                  <CheckCircle2 size={16} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: '0.35rem' }} />
                  Summary copied with official source citations and verification dates.
                </div>
              )}

              <div className="bpr-actions-row">
                <button type="button" className="bpr-btn bpr-btn--primary" onClick={handleCopySummary}>
                  <Copy size={16} aria-hidden="true" /> Copy Reviewed Summary
                </button>
                <button type="button" className="bpr-btn" onClick={() => handleExport('markdown')}>
                  <Download size={16} aria-hidden="true" /> Download Markdown
                </button>
                <button type="button" className="bpr-btn" onClick={() => handleExport('json')}>
                  <Download size={16} aria-hidden="true" /> Download JSON
                </button>
                <button type="button" className="bpr-btn" onClick={() => handleExport('print-html')}>
                  <Download size={16} aria-hidden="true" /> Download Printable HTML
                </button>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'moderationGlossary' && (
          <section id="bpr-panel-moderationGlossary" role="tabpanel" aria-labelledby="bpr-tab-moderationGlossary">
            {/* Plain-Language Glossary */}
            <div className="bpr-card">
              <h2>Plain-Language Banking &amp; DBT Glossary</h2>
              <div className="bpr-grid-2">
                {GLOSSARY_TERMS.map((g) => (
                  <article key={g.term} className="bpr-checklist-item">
                    <strong>{g.term}</strong>
                    <p style={{ margin: '0.35rem 0', fontSize: '0.9rem' }}>{g.plainMeaning}</p>
                    <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      <strong>Official Context:</strong> {g.officialContext}
                    </p>
                  </article>
                ))}
              </div>
            </div>

            {/* Citizen Correction / Staleness Flagging (Public-Safe, Unverified Submission) */}
            <div className="bpr-card">
              <h2>Report Stale, Conflicting, or Missing Official Source</h2>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                Reports are stored as <strong>unverified submissions</strong> until verified by a reviewer. Do not enter Aadhaar, PAN, phone numbers, emails, or bank account numbers.
              </p>

              <form onSubmit={handleSubmitSourceFlag}>
                <div className="bpr-grid-2">
                  <div className="bpr-field">
                    <label htmlFor="bpr-flag-source">Source Record</label>
                    <select
                      id="bpr-flag-source"
                      className="bpr-select"
                      value={flagForm.sourceId}
                      onChange={(e) => setFlagForm((f) => ({ ...f, sourceId: e.target.value }))}
                    >
                      {sources.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.sourceName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="bpr-field">
                    <label htmlFor="bpr-flag-type">Report Type</label>
                    <select
                      id="bpr-flag-type"
                      className="bpr-select"
                      value={flagForm.submissionType}
                      onChange={(e) => setFlagForm((f) => ({ ...f, submissionType: e.target.value }))}
                    >
                      <option value="stale_or_conflict_flag">Stale or Conflicting Rule</option>
                      <option value="missing_authority_or_url">Missing Authority / Broken Link</option>
                      <option value="correction_proposal">Correction Proposal</option>
                    </select>
                  </div>
                </div>

                <div className="bpr-field" style={{ marginTop: '0.75rem' }}>
                  <label htmlFor="bpr-flag-issue">Observed Issue (No Personal Info)</label>
                  <input
                    id="bpr-flag-issue"
                    type="text"
                    className="bpr-input"
                    placeholder="e.g. State portal updated re-push workflow on 2026-12-01"
                    value={flagForm.reportedIssue}
                    onChange={(e) => setFlagForm((f) => ({ ...f, reportedIssue: e.target.value }))}
                  />
                </div>

                <div className="bpr-field" style={{ marginTop: '0.75rem' }}>
                  <label htmlFor="bpr-flag-url">Supporting Official URL (https://*.gov.in or .nic.in, optional)</label>
                  <input
                    id="bpr-flag-url"
                    type="url"
                    className="bpr-input"
                    placeholder="https://pfms.nic.in/..."
                    value={flagForm.sourceUrl}
                    onChange={(e) => setFlagForm((f) => ({ ...f, sourceUrl: e.target.value }))}
                  />
                </div>

                <div className="bpr-actions-row">
                  <button type="submit" className="bpr-btn bpr-btn--primary">
                    Submit for Source Review
                  </button>
                </div>
              </form>

              {flagFeedback.text && (
                <div
                  className={`bpr-banner ${flagFeedback.type === 'error' ? 'bpr-banner--danger' : 'bpr-banner--success'}`}
                  role={flagFeedback.type === 'error' ? 'alert' : 'status'}
                  style={{ marginTop: '0.75rem' }}
                >
                  {flagFeedback.text}
                </div>
              )}

              <div style={{ marginTop: '1rem', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                <strong>Public Registry Summary:</strong> Approved: {publicGovernanceView.moderationSummary.approvedCount} |{' '}
                Awaiting Verification: {publicGovernanceView.moderationSummary.awaitingVerificationCount} |{' '}
                Needs Correction: {publicGovernanceView.moderationSummary.needsCorrectionCount} |{' '}
                Retired: {publicGovernanceView.moderationSummary.retiredCount}
              </div>
            </div>

            {/* Reviewer / Admin Moderation Queue & Audit Log */}
            <div className="bpr-card">
              <h2>
                <Landmark size={18} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: '0.4rem' }} />
                Source-Review Queue &amp; Audit Trail
              </h2>
              {!isReviewerOrAdmin ? (
                <div className="bpr-banner bpr-banner--info" role="note" data-testid="bpr-moderation-locked">
                  <ShieldAlert size={16} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: '0.35rem' }} />
                  Moderation approvals, rejections, retirements, and full audit logs require an authorized Reviewer or Admin role (enforced on the backend as well as in the UI).
                </div>
              ) : (
                <div>
                  {moderationFeedback && (
                    <div className="bpr-banner bpr-banner--info" role="status">
                      {moderationFeedback}
                    </div>
                  )}
                  <h3>Sources &amp; Submissions Queue</h3>
                  {reviewerQueue?.sources.map((src) => (
                    <div key={src.id} className="bpr-checklist-item">
                      <div className="bpr-meta-row">
                        <strong>{src.sourceName}</strong>
                        <span className="bpr-badge bpr-badge--level">{src.verificationStatus}</span>
                      </div>
                      <div className="bpr-field">
                        <label htmlFor={`mod-reason-src-${src.id}`}>Moderation Reason</label>
                        <input
                          id={`mod-reason-src-${src.id}`}
                          type="text"
                          className="bpr-input"
                          value={moderationReasons[`source:${src.id}`] || ''}
                          onChange={(e) =>
                            setModerationReasons((r) => ({ ...r, [`source:${src.id}`]: e.target.value }))
                          }
                        />
                      </div>
                      <div className="bpr-actions-row">
                        {['approved', 'needs_correction', 'rejected', 'retired'].map((dec) => (
                          <button
                            key={dec}
                            type="button"
                            className="bpr-btn"
                            onClick={() => handleModerationDecision('source', src.id, dec)}
                          >
                            Mark {dec}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}

                  {reviewerQueue?.submissions.map((sub) => (
                    <div key={sub.id} className="bpr-checklist-item">
                      <div className="bpr-meta-row">
                        <strong>Submission {sub.id}</strong>
                        <span className="bpr-badge bpr-badge--unverified">{sub.reviewStatus}</span>
                      </div>
                      <p style={{ margin: '0.25rem 0' }}>{sub.reportedIssue}</p>
                      <div className="bpr-field">
                        <label htmlFor={`mod-reason-sub-${sub.id}`}>Moderation Reason</label>
                        <input
                          id={`mod-reason-sub-${sub.id}`}
                          type="text"
                          className="bpr-input"
                          value={moderationReasons[`submission:${sub.id}`] || ''}
                          onChange={(e) =>
                            setModerationReasons((r) => ({ ...r, [`submission:${sub.id}`]: e.target.value }))
                          }
                        />
                      </div>
                      <div className="bpr-actions-row">
                        {['approved', 'needs_correction', 'rejected', 'retired'].map((dec) => (
                          <button
                            key={dec}
                            type="button"
                            className="bpr-btn"
                            onClick={() => handleModerationDecision('submission', sub.id, dec)}
                          >
                            Mark {dec}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}

                  <h3>Appeal a Rejected / Needs-Correction Submission</h3>
                  <form onSubmit={handleSubmitAppeal} className="bpr-grid-2">
                    <div className="bpr-field">
                      <label htmlFor="bpr-appeal-id">Submission ID</label>
                      <input
                        id="bpr-appeal-id"
                        type="text"
                        className="bpr-input"
                        value={appealTargetId}
                        onChange={(e) => setAppealTargetId(e.target.value)}
                      />
                    </div>
                    <div className="bpr-field">
                      <label htmlFor="bpr-appeal-reason">Appeal Justification</label>
                      <input
                        id="bpr-appeal-reason"
                        type="text"
                        className="bpr-input"
                        value={appealReason}
                        onChange={(e) => setAppealReason(e.target.value)}
                      />
                    </div>
                    <div>
                      <button type="submit" className="bpr-btn">
                        Submit Appeal
                      </button>
                    </div>
                  </form>

                  <h3 style={{ marginTop: '1rem' }}>Audit Log ({auditEntries.length})</h3>
                  <ul>
                    {auditEntries.map((entry) => (
                      <li key={entry.id}>
                        <code>{entry.timestamp}</code> — <strong>{entry.action}</strong> on {entry.targetId} ({entry.previousState || 'none'} → {entry.nextState}): {entry.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Scope & Explicit Non-Goals */}
            <div className="bpr-card">
              <h2>Product Scope &amp; Explicit Non-Goals</h2>
              <ul>
                {FEATURE_SPEC.explicitNonGoals.map((ng) => (
                  <li key={ng}>{ng}</li>
                ))}
              </ul>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
