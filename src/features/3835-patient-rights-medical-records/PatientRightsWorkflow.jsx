import { useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { LanguageContext, SUPPORTED_LANGUAGES } from '../../context/LanguageContext.jsx';
import { useOptionalAuth } from '../../context/AuthContext.jsx';
import { getServiceFallbackStatus } from '../../utils/translationCoverage.js';
import { safeHttpUrl } from '../../utils/safeContent.js';
import { PETITION_PRINT_BODY_STYLE, fillTextPrintWindow } from '../../utils/printHtml.js';
import {
  DOCUMENT_CHECKLISTS,
  FIXTURE_REFERENCE_NOW,
  PATIENT_RIGHTS_AUTHORITIES,
  PATIENT_WORKFLOW_SERVICES,
} from './__fixtures__/patientRightsFixtures.js';
import {
  EVIDENCE_ITEM_STATUSES,
  EVIDENCE_ITEM_TYPES,
  HOSPITAL_TIERS,
  JOURNEY_STAGES,
  PROGRESS_STATUSES,
  REPORT_CATEGORIES,
  REQUESTER_ROLES,
  REVIEW_DECISIONS,
  SERVICE_CATEGORIES,
  buildPatientRightsSnapshot,
  buildPrintablePatientRequestSummary,
  createEvidenceIndexEntry,
  detectEvidenceIndexDuplicates,
  evaluatePatientRequestWorkflow,
  scanSensitivePatientInput,
} from './patientRightsModel.js';
import {
  PATIENT_CONTEXTUAL_TERMINOLOGY,
  PATIENT_JOURNEY_STEPS,
  getWorkflowLocale,
} from './patientRightsLocales.js';
import {
  createInitialWorkflowProgress,
  deletePatientRightsProgress,
  exportPatientRightsDraftJson,
  importPatientRightsDraftJson,
  readPatientRightsProgress,
  savePatientRightsProgress,
} from './patientRightsStorage.js';
import './PatientRightsWorkflow.css';

const TAB_KEYS = ['authorities', 'planner', 'journey', 'evidence', 'reports'];

const CATEGORY_LABELS = {
  medical_record_access: 'Medical Record Access (Indoor Case Sheet / Labs)',
  discharge_summary_request: 'Discharge Summary & Handover Packet',
  itemised_bill_request: 'Itemised Bill & Consumable Breakup',
  record_factual_correction: 'Factual / Clerical Record Correction (DPDP Sec. 12)',
  facility_grievance_route: 'Hospital Facility Grievance Route (MRD / MS / GRO)',
  regulator_escalation_route: 'District / State / National Regulator Escalation',
};

const ROLE_LABELS = {
  patient_self: 'Patient (Self)',
  authorized_representative: 'Patient-Authorized Attendant / Representative',
  parent_or_guardian: 'Parent / Legal Guardian (Minor or Incapacitated)',
  legal_heir_deceased: 'Legal Heir / Next-of-Kin (Deceased Patient)',
};

const HOSPITAL_TIER_LABELS = {
  public_government_hospital: 'Public / District Government Hospital',
  medical_college_hospital: 'Government Medical College / Teaching Hospital',
  empaneled_pmjay_hospital: 'AB-PMJAY / CGHS Empanelled Hospital',
  registered_private_hospital: 'Registered Private Hospital / Nursing Home',
};

const EVIDENCE_TYPE_LABELS = {
  written_request_copy: 'Written Request / Requisition Copy',
  mrd_acknowledgement_slip: 'MRD Stamped Acknowledgement Slip',
  discharge_handover_log: 'Discharge Handover / Delay Log',
  itemised_bill_request_log: 'Itemised Bill Request Slip',
  facility_grievance_receipt: 'Medical Superintendent / GRO Grievance Receipt',
  regulator_escalation_receipt: 'CMO / Commission / RTI / CPGRAMS Receipt',
  postal_dispatch_proof: 'Registered / Speed Post Dispatch Proof',
};

const EVIDENCE_STATUS_LABELS = {
  prepared_offline: 'Prepared offline',
  submitted_at_counter: 'Submitted at counter / official portal',
  acknowledgement_held: 'Stamped acknowledgement held privately',
  escalated: 'Escalated to next authority tier',
};

const STAGE_LABELS = {
  identify_jurisdiction_and_channel: '1. Identify Jurisdiction & Hospital Channel',
  prepare_request_and_id_safeguards: '2. Prepare Dated Requisition & ID Safeguards',
  submit_via_official_mrd_or_desk: '3. Submit at Official MRD / Billing / Discharge Desk',
  index_private_evidence: '4. Record Private Evidence Index Metadata',
  facility_grievance_escalation: '5. Escalate Inside Facility (MS / GRO)',
  regulator_escalation_if_unresolved: '6. Escalate to Regulator / RTI / CPGRAMS',
};

const PROGRESS_LABELS = {
  not_started: 'Not started',
  in_progress: 'Checking applicable rules & channels',
  request_prepared: 'Offline request & checklist prepared',
  evidence_indexed_privately: 'Private evidence index updated',
  escalated_to_facility_or_regulator: 'Escalated to facility GRO or regulator',
};

const REPORT_CATEGORY_LABELS = {
  mrd_request_channel_missing: 'Hospital MRD request process or counter missing',
  discharge_summary_delay_pattern: 'Discharge summary handover delay pattern',
  itemised_bill_refused_or_incomplete: 'Itemised bill breakup refused or incomplete',
  grievance_officer_contact_stale: 'Facility or district grievance contact stale',
  changed_or_superseded_notice: 'Official rule or circular superseded/changed',
  stale_or_broken_link: 'Official portal link stale or broken',
  conflicting_state_central_rule: 'Conflicting Central vs. State rule guidance',
  duplicate_or_wrong_authority: 'Duplicate or misattributed authority entry',
  general_correction: 'Jurisdiction or directory correction',
};

function badgeClass(status) {
  if (status === 'current' || status === 'supported') return 'prw-badge prw-badge--ok';
  if (status === 'stale' || status === 'conflicting' || status === 'unverified' || status === 'changed') {
    return 'prw-badge prw-badge--warn';
  }
  if (status === 'expired' || status === 'broken_link' || status === 'unavailable' || status === 'missing') {
    return 'prw-badge prw-badge--danger';
  }
  return 'prw-badge prw-badge--neutral';
}

function downloadTextFile(filename, content, mimeType) {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const href = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

function SourceProvenanceBlock({ source, evaluation, locale }) {
  const safeUrl = safeHttpUrl(source?.sourceUrl || '');
  return (
    <div className="prw-meta">
      <div>
        <strong>Issuing authority:</strong> {source?.issuingAuthority || 'Not specified'}
      </div>
      <div>
        <strong>Official source:</strong>{' '}
        {safeUrl ? (
          <a href={safeUrl} target="_blank" rel="noopener noreferrer">
            {source?.sourceTitle || safeUrl}
          </a>
        ) : (
          <span>Unavailable / invalid official URL</span>
        )}
      </div>
      <div>
        <strong>Published:</strong> {source?.publishedAt || 'Not listed'} · <strong>Verified at:</strong>{' '}
        {source?.verifiedAt || 'Unverified'} ·{' '}
        <span className={badgeClass(evaluation?.status)}>
          {locale.badges[evaluation?.status] || evaluation?.label || 'Check status'}
        </span>
      </div>
    </div>
  );
}

function ProvenanceSubList({ heading, items, locale }) {
  if (!Array.isArray(items) || items.length === 0) return null;
  return (
    <div style={{ marginTop: '0.5rem' }}>
      <strong style={{ fontSize: '0.84rem' }}>{heading}:</strong>
      <ul className="prw-list">
        {items.map((item, idx) => {
          const itemUrl = safeHttpUrl(item.source?.sourceUrl || '');
          return (
            <li key={`${heading}-${idx}`} className="prw-meta">
              • {item.label}{' '}
              <span>
                (
                {itemUrl ? (
                  <a href={itemUrl} target="_blank" rel="noopener noreferrer">
                    {item.source?.sourceTitle || itemUrl}
                  </a>
                ) : (
                  locale.badges.broken_link
                )}{' '}
                · Verified: {item.source?.verifiedAt || 'Unverified'})
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function PatientRightsWorkflow({
  authorities = PATIENT_RIGHTS_AUTHORITIES,
  services = PATIENT_WORKFLOW_SERVICES,
  checklists = DOCUMENT_CHECKLISTS,
  referenceNow = FIXTURE_REFERENCE_NOW,
  offlineOverride,
  authOverride,
  initialTab = 'authorities',
  initialAggregates = null,
}) {
  const widgetId = useId();
  const langCtx = useContext(LanguageContext);
  const ctxAuth = useOptionalAuth();
  const auth = authOverride || ctxAuth;

  const [localLang, setLocalLang] = useState('en');
  const [localPlain, setLocalPlain] = useState(true);
  const language = langCtx?.language || localLang;
  const isPlain = langCtx ? Boolean(langCtx.isPlainLanguage) : localPlain;
  const locale = getWorkflowLocale(language);
  const fallbackStatus = useMemo(() => getServiceFallbackStatus(language), [language]);

  const [activeTab, setActiveTab] = useState(TAB_KEYS.includes(initialTab) ? initialTab : 'authorities');
  const tabRefs = useRef([]);

  const [lowBandwidth, setLowBandwidth] = useState(
    () =>
      Boolean(offlineOverride) ||
      (typeof navigator !== 'undefined' && navigator.onLine === false)
  );
  const effectiveOffline = Boolean(offlineOverride) || lowBandwidth;

  const [stateFilter, setStateFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [yearFilter, setYearFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  const [aggregatesData, setAggregatesData] = useState(
    initialAggregates || { totalReports: null, totalDisplay: '< 5 (suppressed)', suppressionThreshold: 5, aggregates: [] }
  );
  const [queueItems, setQueueItems] = useState([]);
  const [correctionHistory, setCorrectionHistory] = useState([]);

  const snapshot = useMemo(
    () =>
      buildPatientRightsSnapshot({
        authorities,
        services,
        reports: [],
        correctionHistory,
        now: referenceNow,
      }),
    [authorities, services, correctionHistory, referenceNow]
  );

  const stateOptions = useMemo(() => {
    const names = new Set();
    [...snapshot.authorities.active, ...snapshot.services.active].forEach((r) => {
      (r.jurisdiction?.states || []).forEach((s) => names.add(s));
    });
    return ['All', ...Array.from(names).sort((a, b) => a.localeCompare(b))];
  }, [snapshot]);

  const yearOptions = useMemo(() => {
    const yrs = new Set();
    [...snapshot.authorities.active, ...snapshot.services.active].forEach((r) => {
      if (r.schemeYear) yrs.add(r.schemeYear);
    });
    return ['All', ...Array.from(yrs).sort()];
  }, [snapshot]);

  const filterRecord = useCallback(
    (rec) => {
      if (stateFilter !== 'All') {
        const recStates = rec.jurisdiction?.states || [];
        if (rec.jurisdiction?.level !== 'national' && !recStates.includes(stateFilter)) return false;
      }
      if (categoryFilter !== 'All' && rec.serviceCategory !== categoryFilter) return false;
      if (yearFilter !== 'All' && rec.schemeYear !== yearFilter) return false;
      if (statusFilter !== 'All') {
        if (statusFilter === 'changed' && !rec.isChangedNotice) return false;
        else if (statusFilter === 'missing' && !rec.isMissingData) return false;
        else if (statusFilter === 'unavailable' && !rec.isUnavailable) return false;
        else if (statusFilter === 'conflicting' && !rec.isConflicting) return false;
        else if (
          ['current', 'stale', 'broken_link', 'unverified'].includes(statusFilter) &&
          rec.sourceEvaluation?.status !== statusFilter
        ) {
          return false;
        }
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = [rec.authorityName, rec.title, rec.applicableStatute, rec.jurisdictionLabel]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    },
    [stateFilter, categoryFilter, yearFilter, statusFilter, searchQuery]
  );

  const visibleAuthorities = useMemo(
    () => snapshot.authorities.active.filter(filterRecord),
    [snapshot, filterRecord]
  );
  const visibleServices = useMemo(() => snapshot.services.active.filter(filterRecord), [snapshot, filterRecord]);

  // Workflow Planner state
  const [planInput, setPlanInput] = useState({
    requestType: 'medical_record_access',
    requesterRole: 'patient_self',
    hospitalTier: 'public_government_hospital',
    state: 'All',
    district: 'All',
    facilityPublicName: '',
    requestDate: '',
    notes: '',
  });
  const [workflowResult, setWorkflowResult] = useState(null);

  // Private Progress & Evidence Index state (memory-only by default)
  const [progress, setProgress] = useState(() => {
    try {
      const saved = readPatientRightsProgress();
      return saved.consentGranted
        ? saved
        : createInitialWorkflowProgress(snapshot.authorities.active[0] || null, snapshot.services.active[0] || null);
    } catch {
      return createInitialWorkflowProgress(snapshot.authorities.active[0] || null, snapshot.services.active[0] || null);
    }
  });
  const [storageNotice, setStorageNotice] = useState('');
  const [storageError, setStorageError] = useState('');
  const [draftImportText, setDraftImportText] = useState('');

  // Evidence Index Form state
  const [evidenceDraft, setEvidenceDraft] = useState({
    itemType: 'mrd_acknowledgement_slip',
    title: '',
    requestDate: '',
    channelUsed: 'Hospital MRD Counter (Offline)',
    maskedReferenceLabel: '',
    physicalStorageHint: '',
    status: 'acknowledgement_held',
  });
  const [evidenceNotice, setEvidenceNotice] = useState('');
  const [evidenceError, setEvidenceError] = useState('');

  const evidenceDuplicates = useMemo(
    () => detectEvidenceIndexDuplicates(progress.evidenceIndex),
    [progress.evidenceIndex]
  );

  // Citizen Report Form state
  const [reportDraft, setReportDraft] = useState({
    authorityId: snapshot.authorities.active[0]?.id || 'nmc-ethics-central',
    serviceId: snapshot.services.active[0]?.id || '',
    jurisdictionLabel: 'National',
    schemeYear: '2026-27',
    category: 'mrd_request_channel_missing',
    observedIssueDate: '',
    officialSourceUrl: 'https://www.nmc.org.in/',
    details: '',
    consent: false,
  });
  const [reportFeedback, setReportFeedback] = useState(null);
  const [reportBusy, setReportBusy] = useState(false);

  // Admin inline review queue state
  const [queueBusy, setQueueBusy] = useState(false);
  const [queueMsg, setQueueMsg] = useState('');
  const [queueReasons, setQueueReasons] = useState({});

  const isAdmin = Boolean(auth?.user?.isClerk && auth?.user?.role === 'admin');

  useEffect(() => {
    if (effectiveOffline) return undefined;
    let cancelled = false;
    fetch('/api/patient-rights-reports')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && Array.isArray(data.aggregates)) {
          setAggregatesData(data);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [effectiveOffline]);

  const handleLanguageChange = (nextLang) => {
    if (langCtx?.setLanguage) langCtx.setLanguage(nextLang);
    else setLocalLang(nextLang);
  };

  const handlePlainToggle = () => {
    if (langCtx?.togglePlainLanguage) langCtx.togglePlainLanguage();
    else setLocalPlain((prev) => !prev);
  };

  const handleTabKeyDown = (idx, event) => {
    let nextIdx = null;
    if (event.key === 'ArrowRight') nextIdx = (idx + 1) % TAB_KEYS.length;
    else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    else if (event.key === 'Home') nextIdx = 0;
    else if (event.key === 'End') nextIdx = TAB_KEYS.length - 1;
    if (nextIdx !== null) {
      event.preventDefault();
      setActiveTab(TAB_KEYS[nextIdx]);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  const persistIfConsented = (nextState) => {
    setStorageError('');
    setProgress(nextState);
    if (nextState.consentGranted) {
      try {
        savePatientRightsProgress(nextState);
        setStorageNotice('Saved locally on this device under consent (non-identifying metadata only).');
      } catch (err) {
        setStorageError(err.message);
      }
    }
  };

  const toggleConsent = (checked) => {
    setStorageError('');
    if (!checked) {
      deletePatientRightsProgress();
      const reset = { ...progress, consentGranted: false };
      setProgress(reset);
      setStorageNotice('Device-local storage consent withdrawn; persisted local copy removed (memory-only active).');
      return;
    }
    const next = { ...progress, consentGranted: true };
    try {
      const saved = savePatientRightsProgress(next);
      setProgress(saved);
      setStorageNotice('Saved locally on this device under consent (non-identifying metadata only).');
    } catch (err) {
      setStorageError(err.message);
    }
  };

  const toggleChecklistItem = (id) => {
    const exists = progress.completedChecklistIds.includes(id);
    const nextIds = exists
      ? progress.completedChecklistIds.filter((x) => x !== id)
      : [...progress.completedChecklistIds, id];
    persistIfConsented({ ...progress, completedChecklistIds: nextIds });
  };

  const handlePurgeLocal = () => {
    deletePatientRightsProgress();
    setProgress(
      createInitialWorkflowProgress(snapshot.authorities.active[0] || null, snapshot.services.active[0] || null)
    );
    setStorageError('');
    setStorageNotice('Local progress and private evidence index purged.');
  };

  const handleExportDraft = () => {
    const activeAuth = snapshot.authorities.active.find((a) => a.id === progress.authorityId) || snapshot.authorities.active[0];
    const activeSvc = snapshot.services.active.find((s) => s.id === progress.serviceId) || snapshot.services.active[0];
    const json = exportPatientRightsDraftJson(progress, activeAuth, activeSvc);
    downloadTextFile('patient-rights-workflow-draft.json', json, 'application/json');
    setStorageNotice('Exported sanitized JSON workflow draft (zero OTPs, PHI, or raw files).');
  };

  const handleImportDraft = () => {
    setStorageError('');
    try {
      const activeAuth = snapshot.authorities.active.find((a) => a.id === progress.authorityId) || snapshot.authorities.active[0];
      const activeSvc = snapshot.services.active.find((s) => s.id === progress.serviceId) || snapshot.services.active[0];
      const result = importPatientRightsDraftJson(draftImportText, {
        activeAuthority: activeAuth,
        activeService: activeSvc,
      });
      persistIfConsented(result.progress);
      setStorageNotice(result.message);
    } catch (err) {
      setStorageError(err.message);
    }
  };

  const handleAddEvidenceItem = (e) => {
    e.preventDefault();
    setEvidenceError('');
    setEvidenceNotice('');
    const result = createEvidenceIndexEntry(evidenceDraft, {
      existingItems: progress.evidenceIndex,
      now: referenceNow,
    });
    if (!result.ok) {
      setEvidenceError(result.error);
      return;
    }
    const nextEvidence = [...progress.evidenceIndex, result.entry];
    persistIfConsented({
      ...progress,
      evidenceIndex: nextEvidence,
      status: progress.status === 'not_started' ? 'evidence_indexed_privately' : progress.status,
    });
    setEvidenceDraft((prev) => ({ ...prev, title: '', maskedReferenceLabel: '', physicalStorageHint: '' }));
    setEvidenceNotice(
      result.hasDuplicateWarning
        ? `Added ${result.entry.id}, with duplicate warning: ${result.duplicateWarnings[0]?.message}`
        : `Added non-identifying evidence entry ${result.entry.id} privately.`
    );
  };

  const handleRemoveEvidenceItem = (id) => {
    persistIfConsented({
      ...progress,
      evidenceIndex: progress.evidenceIndex.filter((item) => item.id !== id),
    });
  };

  const handleRunPlanner = (e) => {
    e.preventDefault();
    const res = evaluatePatientRequestWorkflow(planInput, {
      authorities,
      services,
      checklists,
      evidenceIndex: progress.evidenceIndex,
      now: referenceNow,
    });
    setWorkflowResult(res);
  };

  const activeAuthority = useMemo(
    () =>
      workflowResult?.matchingAuthorities?.[0] ||
      snapshot.authorities.active.find((a) => a.id === progress.authorityId) ||
      snapshot.authorities.active[0] ||
      null,
    [workflowResult, snapshot, progress.authorityId]
  );

  const activeService = useMemo(
    () =>
      workflowResult?.matchingServices?.[0] ||
      snapshot.services.active.find((s) => s.id === progress.serviceId) ||
      snapshot.services.active[0] ||
      null,
    [workflowResult, snapshot, progress.serviceId]
  );

  const printableText = useMemo(
    () =>
      buildPrintablePatientRequestSummary({
        authority: activeAuthority,
        service: activeService,
        workflowResult,
        progress,
        evidenceIndex: progress.evidenceIndex,
        checklistItems: checklists,
        notes: progress.notes,
      }),
    [activeAuthority, activeService, workflowResult, progress, checklists]
  );

  const handlePrintSummary = () => {
    if (typeof window === 'undefined') return;
    const win = typeof window.open === 'function' ? window.open('', '_blank', 'noopener,noreferrer') : null;
    if (win) {
      fillTextPrintWindow(win, 'Patient Rights & Medical Record Request Summary', printableText, PETITION_PRINT_BODY_STYLE);
      if (typeof win.print === 'function') win.print();
    } else if (typeof window.print === 'function') {
      window.print();
    }
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    setReportFeedback(null);
    const sensitive = scanSensitivePatientInput(reportDraft);
    if (!sensitive.safe) {
      setReportFeedback({ ok: false, message: sensitive.message });
      return;
    }
    if (!reportDraft.consent) {
      setReportFeedback({
        ok: false,
        message: 'Confirm privacy consent (no OTPs, passwords, Aadhaar, ABHA, UHID, or diagnoses) before submitting.',
      });
      return;
    }
    if (effectiveOffline) {
      setReportFeedback({
        ok: false,
        message:
          'Offline / low-bandwidth mode is active. Save or print your summary locally and submit directly through an official .gov.in/.nic.in/NMC portal when connected.',
      });
      return;
    }
    setReportBusy(true);
    try {
      const res = await fetch('/api/patient-rights-reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reportDraft),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setReportFeedback({ ok: false, message: data.error || 'Report submission rejected.' });
        return;
      }
      setReportFeedback({
        ok: true,
        message: `Queued ${data.reportId} (${data.status}) for human verification. Official rules remain unchanged.`,
      });
      setReportDraft((prev) => ({ ...prev, details: '', consent: false }));
    } catch {
      setReportFeedback({
        ok: false,
        message: 'Network unavailable; export your sanitized summary offline instead.',
      });
    } finally {
      setReportBusy(false);
    }
  };

  const loadVerificationQueue = async () => {
    setQueueBusy(true);
    setQueueMsg('');
    try {
      const token = await auth?.getSessionToken?.();
      const res = await fetch('/api/patient-rights-reports?view=queue', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setQueueMsg(data.error || 'Failed to load verification queue.');
        return;
      }
      setQueueItems(Array.isArray(data.items) ? data.items : []);
      if (Array.isArray(data.correctionHistory)) setCorrectionHistory(data.correctionHistory);
      setQueueMsg(`Loaded ${(data.items || []).length} queued report(s).`);
    } catch {
      setQueueMsg('Network unavailable while fetching verification queue.');
    } finally {
      setQueueBusy(false);
    }
  };

  const moderateQueueItem = async (id, status) => {
    setQueueBusy(true);
    setQueueMsg('');
    try {
      const token = await auth?.getSessionToken?.();
      const res = await fetch('/api/patient-rights-reports', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ id, status, reason: queueReasons[id] || '' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setQueueMsg(data.error || 'Failed to record moderation decision.');
        return;
      }
      setQueueItems((prev) => prev.map((it) => (it.id === id ? data.item : it)));
      if (data.auditEntry) setCorrectionHistory((prev) => [data.auditEntry, ...prev]);
      setQueueMsg(`Decision "${status}" recorded in auditable correction history.`);
    } catch {
      setQueueMsg('Network unavailable while recording decision.');
    } finally {
      setQueueBusy(false);
    }
  };

  const staticHistory = useMemo(
    () =>
      [...snapshot.authorities.active, ...snapshot.services.active]
        .filter((r) => r.isChangedNotice)
        .map((r) => ({
          id: `change-${r.id}`,
          recordId: r.id,
          action: 'superseded_notice_revision',
          timestamp: r.source?.verifiedAt || r.effectiveFrom,
          jurisdictionLabel: r.jurisdictionLabel,
          schemeYear: r.schemeYear,
          actor: r.source?.issuingAuthority || 'Official source',
          summary: r.changeSummary || `Supersedes ${r.corrects}`,
          previousRef: r.corrects,
          sourceUrl: r.source?.sourceUrl,
        })),
    [snapshot]
  );

  const combinedLedger = useMemo(
    () => [
      ...snapshot.correctionHistory.map((c) => ({
        id: c.id,
        recordId: c.recordId,
        action: `moderator_${c.nextStatus}`,
        timestamp: c.timestamp,
        jurisdictionLabel: c.jurisdictionLabel,
        schemeYear: c.schemeYear,
        actor: c.reviewerId,
        summary: c.reason,
        previousRef: c.previousStatus,
        sourceUrl: c.sourceUrl,
      })),
      ...staticHistory,
    ],
    [snapshot.correctionHistory, staticHistory]
  );

  return (
    <section
      className={`prw-shell${effectiveOffline ? ' prw-low-bandwidth' : ''}`}
      aria-labelledby={`${widgetId}-title`}
    >
      <header className="prw-header">
        <div style={{ flex: '1 1 340px' }}>
          <span className="prw-badge prw-badge--neutral">Issue #3835 · Civic Patient Rights Workflow</span>
          <h1 id={`${widgetId}-title`} style={{ margin: '0.4rem 0 0.35rem', fontSize: 'clamp(1.35rem, 3vw, 1.85rem)' }}>
            {locale.title}
          </h1>
          <p className="prw-meta" style={{ fontSize: '0.94rem' }}>
            {locale.subtitle}
          </p>
        </div>
        <div className="prw-controls">
          <label className="prw-field" style={{ minWidth: '150px' }}>
            <span className="sr-only">Select display language</span>
            <select
              aria-label="Select display language"
              className="prw-select"
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value)}
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeLabel} ({lang.label})
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="prw-btn"
            aria-pressed={isPlain}
            onClick={handlePlainToggle}
          >
            {locale.plainToggle}: {isPlain ? 'ON' : locale.standardLabel}
          </button>
          <button
            type="button"
            className="prw-btn"
            aria-pressed={effectiveOffline}
            onClick={() => setLowBandwidth((v) => !v)}
          >
            {effectiveOffline ? locale.lowBandwidth : locale.standardView}
          </button>
        </div>
      </header>

      <div className="prw-banner prw-banner--warn" role="note">
        <strong>Boundary:</strong> {locale.nonGuarantee}
      </div>
      <div className="prw-banner prw-banner--danger" role="note">
        <strong>Clinical / Medical Boundary:</strong> {locale.nonClinical}
      </div>
      <div className="prw-banner prw-banner--privacy" role="note">
        <strong>Privacy-by-default:</strong> {locale.privacyNote}
      </div>

      {fallbackStatus.usesEnglishServiceFallback && (
        <div className="prw-banner prw-banner--info" role="status">
          <strong>Official Source Language Notice:</strong> UI labels are shown in{' '}
          {SUPPORTED_LANGUAGES.find((l) => l.code === language)?.label || language} ({fallbackStatus.interfaceCoverage.percent}% UI coverage); official statutory excerpts remain in English without machine alteration.
        </div>
      )}

      {effectiveOffline && (
        <div className="prw-banner prw-banner--info" role="status" aria-live="polite">
          {locale.offlineBanner}
        </div>
      )}

      <div className="prw-tablist" role="tablist" aria-label="Patient rights workflow sections">
        {TAB_KEYS.map((key, idx) => {
          const selected = activeTab === key;
          return (
            <button
              key={key}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              id={`${widgetId}-tab-${key}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${widgetId}-panel-${key}`}
              tabIndex={selected ? 0 : -1}
              className="prw-tab"
              onClick={() => setActiveTab(key)}
              onKeyDown={(e) => handleTabKeyDown(idx, e)}
            >
              {locale.tabs[key]}
            </button>
          );
        })}
      </div>

      {activeTab === 'authorities' && (
        <div id={`${widgetId}-panel-authorities`} role="tabpanel" aria-labelledby={`${widgetId}-tab-authorities`}>
          <div className="prw-filters" role="search" aria-label="Filter patient rights authorities and services">
            <label className="prw-field">
              <span>{locale.filters.state}</span>
              <select className="prw-select" value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
                {stateOptions.map((s) => (
                  <option key={s} value={s}>
                    {s === 'All' ? locale.filters.all : s}
                  </option>
                ))}
              </select>
            </label>
            <label className="prw-field">
              <span>{locale.filters.category}</span>
              <select className="prw-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                <option value="All">{locale.filters.all}</option>
                {SERVICE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>
            </label>
            <label className="prw-field">
              <span>{locale.filters.year}</span>
              <select className="prw-select" value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}>
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y === 'All' ? locale.filters.all : y}
                  </option>
                ))}
              </select>
            </label>
            <label className="prw-field">
              <span>{locale.filters.status}</span>
              <select className="prw-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="All">{locale.filters.all}</option>
                <option value="current">{locale.badges.current}</option>
                <option value="changed">{locale.badges.changed}</option>
                <option value="stale">{locale.badges.stale}</option>
                <option value="broken_link">{locale.badges.broken_link}</option>
                <option value="conflicting">{locale.badges.conflicting}</option>
                <option value="missing">{locale.badges.missing}</option>
                <option value="unavailable">{locale.badges.unavailable}</option>
              </select>
            </label>
            <label className="prw-field">
              <span>{locale.filters.search}</span>
              <input
                type="search"
                className="prw-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="NMC, NHRC, Lucknow, discharge..."
              />
            </label>
            <div className="prw-actions" style={{ alignItems: 'end', marginTop: 0 }}>
              <button
                type="button"
                className="prw-btn"
                onClick={() => {
                  setStateFilter('All');
                  setCategoryFilter('All');
                  setYearFilter('All');
                  setStatusFilter('All');
                  setSearchQuery('');
                }}
              >
                {locale.filters.reset}
              </button>
              <button
                type="button"
                className="prw-btn"
                aria-pressed={showArchived}
                onClick={() => setShowArchived((v) => !v)}
              >
                {showArchived ? 'Hide' : 'Show'} Superseded &amp; Expired Archives ({snapshot.authorities.archived.length + snapshot.services.archived.length})
              </button>
            </div>
          </div>

          {(snapshot.authorities.alerts.length > 0 || snapshot.services.alerts.length > 0) && (
            <div className="prw-banner prw-banner--warn" role="alert">
              <strong>Explicit Notice, Conflict &amp; Availability Alerts:</strong>
              <ul className="prw-list">
                {[...snapshot.authorities.alerts, ...snapshot.services.alerts].map((al, idx) => (
                  <li key={`${al.recordId}-${al.type}-${idx}`}>
                    <strong>[{al.type}]</strong> ({al.jurisdictionLabel} · Year: {al.schemeYear}) — {al.message}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <h2 style={{ fontSize: '1.15rem', marginBottom: '0.6rem' }}>
            Official Patient Rights &amp; Record Authorities ({visibleAuthorities.length})
          </h2>
          <div className="prw-grid">
            {visibleAuthorities.map((authItem) => (
              <article key={authItem.id} className="prw-card prw-card--official" data-origin="official_record">
                <div className="prw-badges">
                  <span className="prw-badge prw-badge--neutral">Jurisdiction: {authItem.jurisdictionLabel}</span>
                  <span className="prw-badge prw-badge--neutral">Year: {authItem.schemeYear}</span>
                  <span className="prw-badge prw-badge--neutral">
                    Effective: {authItem.effectiveFrom} → {authItem.effectiveTo || 'Ongoing'}
                  </span>
                  {authItem.isChangedNotice && <span className={badgeClass('changed')}>{locale.badges.changed}</span>}
                  {authItem.isConflicting && <span className={badgeClass('conflicting')}>{locale.badges.conflicting}</span>}
                  {authItem.isMissingData && <span className={badgeClass('missing')}>{locale.badges.missing}</span>}
                  {authItem.isUnavailable && <span className={badgeClass('unavailable')}>{locale.badges.unavailable}</span>}
                </div>
                <h3 style={{ margin: '0 0 0.35rem', fontSize: '1rem' }}>{authItem.authorityName}</h3>
                <p className="prw-meta">
                  <strong>Statute:</strong> {authItem.applicableStatute} · <strong>Category:</strong>{' '}
                  {CATEGORY_LABELS[authItem.serviceCategory] || authItem.serviceCategory}
                </p>
                {authItem.changeSummary && (
                  <p className="prw-meta">
                    <strong>Change note:</strong> {authItem.changeSummary}
                  </p>
                )}
                {authItem.conflictNote && (
                  <p className="prw-meta" role="alert">
                    <strong>Conflict note:</strong> {authItem.conflictNote}
                  </p>
                )}
                <SourceProvenanceBlock source={authItem.source} evaluation={authItem.sourceEvaluation} locale={locale} />
                <ProvenanceSubList heading="Rules" items={authItem.rules} locale={locale} />
                <ProvenanceSubList heading="Fees" items={authItem.fees} locale={locale} />
                <ProvenanceSubList heading="Statuses" items={authItem.statuses} locale={locale} />
                <ProvenanceSubList heading="Procedures" items={authItem.procedures} locale={locale} />
              </article>
            ))}
          </div>

          <h2 style={{ fontSize: '1.15rem', marginBottom: '0.6rem' }}>
            Official Record, Discharge, Billing &amp; Grievance Pathways ({visibleServices.length})
          </h2>
          <div className="prw-grid">
            {visibleServices.map((svc) => (
              <article key={svc.id} className="prw-card prw-card--official" data-origin="official_record">
                <div className="prw-badges">
                  <span className="prw-badge prw-badge--neutral">Jurisdiction: {svc.jurisdictionLabel}</span>
                  <span className="prw-badge prw-badge--neutral">Year: {svc.schemeYear}</span>
                  <span className="prw-badge prw-badge--neutral">
                    {CATEGORY_LABELS[svc.serviceCategory] || svc.serviceCategory}
                  </span>
                  {svc.isChangedNotice && <span className={badgeClass('changed')}>{locale.badges.changed}</span>}
                </div>
                <h3 style={{ margin: '0 0 0.35rem', fontSize: '1rem' }}>{svc.title}</h3>
                <p className="prw-meta">
                  <strong>Statute:</strong> {svc.applicableStatute}
                </p>
                <p className="prw-meta">
                  <strong>Turnaround benchmark:</strong> {svc.turnaroundWindow}
                </p>
                <SourceProvenanceBlock source={svc.source} evaluation={svc.sourceEvaluation} locale={locale} />
                <ProvenanceSubList heading="Rules" items={svc.rules} locale={locale} />
                <ProvenanceSubList heading="Fees" items={svc.fees} locale={locale} />
                <ProvenanceSubList heading="Statuses" items={svc.statuses} locale={locale} />
                <ProvenanceSubList heading="Procedures" items={svc.procedures} locale={locale} />
                <div className="prw-actions">
                  <button
                    type="button"
                    className="prw-btn prw-btn--primary"
                    onClick={() => {
                      setPlanInput((prev) => ({ ...prev, requestType: svc.serviceCategory }));
                      setProgress((prev) => ({
                        ...prev,
                        serviceId: svc.id,
                        serviceRevision: svc.revision,
                        authorityId: svc.authorityId,
                        jurisdictionLabel: svc.jurisdictionLabel,
                        effectiveFrom: svc.effectiveFrom,
                      }));
                      setActiveTab('planner');
                    }}
                  >
                    Use in Request Planner
                  </button>
                </div>
              </article>
            ))}
          </div>

          {showArchived && (
            <section aria-label="Superseded and expired notices" style={{ marginTop: '1rem' }}>
              <h2 style={{ fontSize: '1.05rem' }}>
                Archived Records ({snapshot.authorities.archived.length + snapshot.services.archived.length})
              </h2>
              <div className="prw-grid">
                {[...snapshot.authorities.archived, ...snapshot.services.archived].map((arch) => (
                  <article key={arch.id} className="prw-card">
                    <div className="prw-badges">
                      <span className="prw-badge prw-badge--danger">Archived: {arch.archivedBecause}</span>
                      <span className="prw-badge prw-badge--neutral">Year: {arch.schemeYear}</span>
                      <span className="prw-badge prw-badge--neutral">Jurisdiction: {arch.jurisdictionLabel}</span>
                    </div>
                    <h3 style={{ margin: '0 0 0.3rem', fontSize: '0.96rem' }}>
                      {arch.authorityName || arch.title}
                    </h3>
                    <p className="prw-meta">
                      Effective: {arch.effectiveFrom} to {arch.effectiveTo || '—'}
                      {arch.supersededBy ? ` · Superseded by: ${arch.supersededBy.id}` : ''}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {activeTab === 'planner' && (
        <div id={`${widgetId}-panel-planner`} role="tabpanel" aria-labelledby={`${widgetId}-tab-planner`}>
          <form onSubmit={handleRunPlanner} className="prw-card prw-card--official">
            <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>
              Patient Record, Discharge Summary, Itemised Bill &amp; Grievance Planner
            </h2>
            <p className="prw-meta">
              Plan your official request and escalation pathway using non-identifying details. Never enter patient names, diagnoses, UHID/MRN, Aadhaar, ABHA, OTPs, or passwords.
            </p>
            <div className="prw-filters" style={{ border: 0, padding: 0 }}>
              <label className="prw-field">
                <span>Request / Workflow Type</span>
                <select
                  className="prw-select"
                  value={planInput.requestType}
                  onChange={(e) => setPlanInput((p) => ({ ...p, requestType: e.target.value }))}
                >
                  {SERVICE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {CATEGORY_LABELS[c]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="prw-field">
                <span>Requester Role</span>
                <select
                  className="prw-select"
                  value={planInput.requesterRole}
                  onChange={(e) => setPlanInput((p) => ({ ...p, requesterRole: e.target.value }))}
                >
                  {REQUESTER_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="prw-field">
                <span>Hospital Tier</span>
                <select
                  className="prw-select"
                  value={planInput.hospitalTier}
                  onChange={(e) => setPlanInput((p) => ({ ...p, hospitalTier: e.target.value }))}
                >
                  {HOSPITAL_TIERS.map((t) => (
                    <option key={t} value={t}>
                      {HOSPITAL_TIER_LABELS[t]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="prw-field">
                <span>State / UT</span>
                <select
                  className="prw-select"
                  value={planInput.state}
                  onChange={(e) => setPlanInput((p) => ({ ...p, state: e.target.value }))}
                >
                  {stateOptions.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
              <label className="prw-field">
                <span>District (optional)</span>
                <input
                  type="text"
                  className="prw-input"
                  value={planInput.district === 'All' ? '' : planInput.district}
                  onChange={(e) => setPlanInput((p) => ({ ...p, district: e.target.value || 'All' }))}
                  placeholder="e.g. Lucknow"
                />
              </label>
              <label className="prw-field">
                <span>Hospital / Facility Public Name (optional)</span>
                <input
                  type="text"
                  className="prw-input"
                  value={planInput.facilityPublicName}
                  onChange={(e) => setPlanInput((p) => ({ ...p, facilityPublicName: e.target.value }))}
                  placeholder="Public hospital name (no patient IDs)"
                />
              </label>
              <label className="prw-field">
                <span>Request / Observation Date</span>
                <input
                  type="date"
                  className="prw-input"
                  value={planInput.requestDate}
                  onChange={(e) => setPlanInput((p) => ({ ...p, requestDate: e.target.value }))}
                />
              </label>
              <label className="prw-field" style={{ gridColumn: '1 / -1' }}>
                <span>Non-sensitive question or observation</span>
                <textarea
                  className="prw-textarea"
                  value={planInput.notes}
                  onChange={(e) => setPlanInput((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="Describe administrative delay without patient names, diagnoses, UHID, Aadhaar, or OTPs."
                />
              </label>
            </div>
            <div className="prw-actions">
              <button type="submit" className="prw-btn prw-btn--primary">
                Evaluate Request &amp; Grievance Route
              </button>
            </div>
          </form>

          {workflowResult && !workflowResult.ok && (
            <div className="prw-banner prw-banner--danger" role="alert" style={{ marginTop: '0.9rem' }}>
              <strong>Request blocked:</strong> {workflowResult.error}
            </div>
          )}

          {workflowResult && workflowResult.ok && (
            <section className="prw-card prw-card--official" style={{ marginTop: '0.9rem' }} aria-live="polite">
              <div className="prw-badges">
                <span className="prw-badge prw-badge--neutral">Jurisdiction: {workflowResult.jurisdictionLabel}</span>
                <span className="prw-badge prw-badge--neutral">Year: {workflowResult.schemeYear}</span>
                <span className="prw-badge prw-badge--neutral">Effective: {workflowResult.effectiveWindow}</span>
                <span className="prw-badge prw-badge--warn">Outcome Guaranteed: No</span>
                <span className="prw-badge prw-badge--danger">Clinical Advice Provided: No</span>
              </div>
              <h3 style={{ marginTop: 0 }}>
                {CATEGORY_LABELS[workflowResult.requestType]} — {ROLE_LABELS[workflowResult.requesterRole]}
              </h3>
              {workflowResult.warnings.length > 0 && (
                <div className="prw-banner prw-banner--warn" role="alert">
                  {workflowResult.warnings.map((w, i) => (
                    <div key={i}>• {w}</div>
                  ))}
                </div>
              )}
              <h4 style={{ marginBottom: '0.4rem' }}>Facility &amp; Regulator Escalation Sequence</h4>
              <ul className="prw-list">
                {workflowResult.escalationRoutes.map((route) => (
                  <li key={route.tier} className="prw-card">
                    <strong>{route.label}</strong>
                    <p className="prw-meta">{route.guidance}</p>
                  </li>
                ))}
              </ul>
              <h4 style={{ marginBottom: '0.4rem' }}>Tailored Document &amp; Action Checklist ({workflowResult.tailoredChecklist.length})</h4>
              <ul className="prw-list">
                {workflowResult.tailoredChecklist.map((chk) => (
                  <li key={chk.id} className="prw-meta">
                    • {chk.label} (Source: {chk.source.sourceUrl} · Verified: {chk.source.verifiedAt})
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {activeTab === 'journey' && (
        <div id={`${widgetId}-panel-journey`} role="tabpanel" aria-labelledby={`${widgetId}-tab-journey`}>
          <section className="prw-card prw-card--official">
            <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>
              Step-by-Step User Journey ({isPlain ? 'Plain Language' : 'Standard'})
            </h2>
            <ul className="prw-list">
              {PATIENT_JOURNEY_STEPS.map((step) => (
                <li key={step.id} className="prw-card">
                  <strong>{isPlain ? step.plainTitle : step.standardTitle}</strong>
                  <p className="prw-meta">{isPlain ? step.plainText : step.standardText}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="prw-card" style={{ marginTop: '1rem' }}>
            <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>Document &amp; Safeguard Checklist</h2>
            <ul className="prw-list">
              {checklists.map((item) => {
                const checked = progress.completedChecklistIds.includes(item.id);
                const itemUrl = safeHttpUrl(item.source?.sourceUrl || '');
                return (
                  <li key={item.id} className="prw-check-row">
                    <input
                      id={`${widgetId}-chk-${item.id}`}
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleChecklistItem(item.id)}
                    />
                    <label htmlFor={`${widgetId}-chk-${item.id}`}>
                      <div>{item.label}</div>
                      <div className="prw-meta">
                        Source:{' '}
                        {itemUrl ? (
                          <a href={itemUrl} target="_blank" rel="noopener noreferrer">
                            {item.source.sourceTitle}
                          </a>
                        ) : (
                          'Official notice'
                        )}{' '}
                        · Verified: {item.source?.verifiedAt}
                      </div>
                    </label>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="prw-card" style={{ marginTop: '1rem' }}>
            <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>Contextual Terminology</h2>
            <dl className="prw-list">
              {PATIENT_CONTEXTUAL_TERMINOLOGY.map((entry) => (
                <div key={entry.term} className="prw-card">
                  <dt style={{ fontWeight: 700 }}>{entry.term}</dt>
                  <dd style={{ margin: '0.35rem 0 0' }} className="prw-meta">
                    {isPlain ? entry.plain : entry.standard}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      )}

      {activeTab === 'evidence' && (
        <div id={`${widgetId}-panel-evidence`} role="tabpanel" aria-labelledby={`${widgetId}-tab-evidence`}>
          <div className="prw-grid">
            <section className="prw-card prw-card--official">
              <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>Private Evidence Index (Non-Identifying)</h2>
              <p className="prw-meta">
                Log dates, counter channels, masked receipt labels, and where you keep paper slips offline. Never upload scans or enter Aadhaar, ABHA, UHID/MRN, or diagnoses.
              </p>
              <form onSubmit={handleAddEvidenceItem} className="prw-list">
                <label className="prw-field">
                  <span>Evidence Item Type</span>
                  <select
                    className="prw-select"
                    value={evidenceDraft.itemType}
                    onChange={(e) => setEvidenceDraft((p) => ({ ...p, itemType: e.target.value }))}
                  >
                    {EVIDENCE_ITEM_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {EVIDENCE_TYPE_LABELS[t]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="prw-field">
                  <span>Non-identifying Item Label</span>
                  <input
                    type="text"
                    className="prw-input"
                    value={evidenceDraft.title}
                    onChange={(e) => setEvidenceDraft((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g. Inpatient MRD copy request slip"
                  />
                </label>
                <label className="prw-field">
                  <span>Request / Slip Date</span>
                  <input
                    type="date"
                    className="prw-input"
                    value={evidenceDraft.requestDate}
                    onChange={(e) => setEvidenceDraft((p) => ({ ...p, requestDate: e.target.value }))}
                  />
                </label>
                <label className="prw-field">
                  <span>Channel Used</span>
                  <input
                    type="text"
                    className="prw-input"
                    value={evidenceDraft.channelUsed}
                    onChange={(e) => setEvidenceDraft((p) => ({ ...p, channelUsed: e.target.value }))}
                  />
                </label>
                <label className="prw-field">
                  <span>Masked Reference Label (optional, non-PII)</span>
                  <input
                    type="text"
                    className="prw-input"
                    value={evidenceDraft.maskedReferenceLabel}
                    onChange={(e) => setEvidenceDraft((p) => ({ ...p, maskedReferenceLabel: e.target.value }))}
                    placeholder="e.g. MRD-SLIP-DEC-01"
                  />
                </label>
                <label className="prw-field">
                  <span>Paper Storage Hint (offline location)</span>
                  <input
                    type="text"
                    className="prw-input"
                    value={evidenceDraft.physicalStorageHint}
                    onChange={(e) => setEvidenceDraft((p) => ({ ...p, physicalStorageHint: e.target.value }))}
                    placeholder="e.g. Blue hospital folder, front pocket"
                  />
                </label>
                <label className="prw-field">
                  <span>Item Status</span>
                  <select
                    className="prw-select"
                    value={evidenceDraft.status}
                    onChange={(e) => setEvidenceDraft((p) => ({ ...p, status: e.target.value }))}
                  >
                    {EVIDENCE_ITEM_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {EVIDENCE_STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="prw-actions">
                  <button type="submit" className="prw-btn prw-btn--primary">
                    Add to Private Evidence Index
                  </button>
                </div>
              </form>
              {evidenceError && (
                <p role="alert" className="prw-banner prw-banner--danger" style={{ marginTop: '0.6rem' }}>
                  {evidenceError}
                </p>
              )}
              {evidenceNotice && (
                <p role="status" className="prw-meta" style={{ marginTop: '0.6rem', fontWeight: 600 }}>
                  {evidenceNotice}
                </p>
              )}
              {evidenceDuplicates.length > 0 && (
                <div className="prw-banner prw-banner--warn" role="alert" style={{ marginTop: '0.6rem' }}>
                  {evidenceDuplicates.map((d, i) => (
                    <div key={i}>• {d.message}</div>
                  ))}
                </div>
              )}
              <h3 style={{ fontSize: '0.96rem', marginTop: '0.85rem' }}>
                Indexed Items ({progress.evidenceIndex.length})
              </h3>
              <ul className="prw-list">
                {progress.evidenceIndex.map((item) => (
                  <li key={item.id} className="prw-card">
                    <strong>{item.title}</strong> ({EVIDENCE_TYPE_LABELS[item.itemType]})
                    <div className="prw-meta">
                      Date: {item.requestDate} · Channel: {item.channelUsed} · Ref:{' '}
                      {item.maskedReferenceLabel || 'None'} · Location: {item.physicalStorageHint}
                    </div>
                    <div className="prw-actions">
                      <button
                        type="button"
                        className="prw-btn"
                        onClick={() => handleRemoveEvidenceItem(item.id)}
                      >
                        Remove Item ({item.id})
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section className="prw-card">
              <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>Private Progress &amp; Sanitized Storage</h2>
              <label className="prw-check-row" style={{ marginBottom: '0.75rem' }}>
                <input
                  type="checkbox"
                  checked={progress.consentGranted}
                  onChange={(e) => toggleConsent(e.target.checked)}
                />
                <span>
                  Opt in to save non-sensitive checklist progress and evidence index locally on this device (memory-only when unchecked).
                </span>
              </label>

              <div className="prw-list">
                <label className="prw-field">
                  <span>Current Journey Stage</span>
                  <select
                    className="prw-select"
                    value={progress.stage}
                    onChange={(e) => persistIfConsented({ ...progress, stage: e.target.value })}
                  >
                    {JOURNEY_STAGES.map((st) => (
                      <option key={st} value={st}>
                        {STAGE_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="prw-field">
                  <span>Private Progress Status</span>
                  <select
                    className="prw-select"
                    value={progress.status}
                    onChange={(e) => persistIfConsented({ ...progress, status: e.target.value })}
                  >
                    {PROGRESS_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {PROGRESS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="prw-field">
                  <span>Non-sensitive private notes</span>
                  <textarea
                    className="prw-textarea"
                    value={progress.notes}
                    onChange={(e) => persistIfConsented({ ...progress, notes: e.target.value })}
                    placeholder="Optional offline prep notes (no patient names, diagnoses, UHID, Aadhaar, phone, or OTPs)."
                  />
                </label>
              </div>

              <div className="prw-actions">
                <button type="button" className="prw-btn prw-btn--primary" onClick={handleExportDraft}>
                  Export Sanitized JSON Draft
                </button>
                <button type="button" className="prw-btn prw-btn--danger" onClick={handlePurgeLocal}>
                  Clear &amp; Purge Local Data
                </button>
              </div>

              <label className="prw-field" style={{ marginTop: '0.85rem' }}>
                <span>Restore sanitized JSON draft</span>
                <textarea
                  className="prw-textarea"
                  value={draftImportText}
                  onChange={(e) => setDraftImportText(e.target.value)}
                  placeholder="Paste exported JSON draft here to restore safely..."
                />
              </label>
              <div className="prw-actions">
                <button type="button" className="prw-btn" onClick={handleImportDraft}>
                  Import JSON Draft
                </button>
              </div>
              {storageNotice && (
                <p role="status" className="prw-meta" style={{ marginTop: '0.6rem', fontWeight: 600 }}>
                  {storageNotice}
                </p>
              )}
              {storageError && (
                <p role="alert" className="prw-banner prw-banner--danger" style={{ marginTop: '0.6rem' }}>
                  {storageError}
                </p>
              )}
            </section>
          </div>

          <section className="prw-card" style={{ marginTop: '1rem' }}>
            <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>Printable Evidence &amp; Request Summary</h2>
            <pre className="prw-print-preview" aria-label="Printable request and evidence summary">
              {printableText}
            </pre>
            <div className="prw-actions prw-no-print">
              <button type="button" className="prw-btn prw-btn--primary" onClick={handlePrintSummary}>
                Print Evidence Summary
              </button>
              <button
                type="button"
                className="prw-btn"
                onClick={() => downloadTextFile('patient-rights-summary.txt', printableText, 'text/plain;charset=utf-8')}
              >
                Download .txt Summary
              </button>
            </div>
          </section>
        </div>
      )}

      {activeTab === 'reports' && (
        <div id={`${widgetId}-panel-reports`} role="tabpanel" aria-labelledby={`${widgetId}-tab-reports`}>
          <div className="prw-banner prw-banner--info" role="note">
            <strong>Official vs. User-Reported Separation:</strong> {snapshot.originNotice}
          </div>

          <div className="prw-grid">
            <section className="prw-card prw-card--report" data-origin="user_report">
              <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>
                Report Incorrect, Missing, or Stale Official Entry
              </h2>
              <form onSubmit={handleSubmitReport} className="prw-list">
                <label className="prw-field">
                  <span>Related Official Authority</span>
                  <select
                    className="prw-select"
                    value={reportDraft.authorityId}
                    onChange={(e) => setReportDraft((p) => ({ ...p, authorityId: e.target.value }))}
                  >
                    {snapshot.authorities.active.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.authorityName} ({a.jurisdictionLabel})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="prw-field">
                  <span>Discrepancy Category</span>
                  <select
                    className="prw-select"
                    value={reportDraft.category}
                    onChange={(e) => setReportDraft((p) => ({ ...p, category: e.target.value }))}
                  >
                    {REPORT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {REPORT_CATEGORY_LABELS[c]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="prw-field">
                  <span>Jurisdiction / State Label</span>
                  <input
                    type="text"
                    className="prw-input"
                    value={reportDraft.jurisdictionLabel}
                    onChange={(e) => setReportDraft((p) => ({ ...p, jurisdictionLabel: e.target.value }))}
                  />
                </label>
                <label className="prw-field">
                  <span>Scheme / Registry Year</span>
                  <input
                    type="text"
                    className="prw-input"
                    value={reportDraft.schemeYear}
                    onChange={(e) => setReportDraft((p) => ({ ...p, schemeYear: e.target.value }))}
                  />
                </label>
                <label className="prw-field">
                  <span>Observed Issue Date (optional)</span>
                  <input
                    type="date"
                    className="prw-input"
                    value={reportDraft.observedIssueDate}
                    onChange={(e) => setReportDraft((p) => ({ ...p, observedIssueDate: e.target.value }))}
                  />
                </label>
                <label className="prw-field">
                  <span>Official Reference URL (.gov.in / .nic.in / nmc.org.in)</span>
                  <input
                    type="url"
                    className="prw-input"
                    value={reportDraft.officialSourceUrl}
                    onChange={(e) => setReportDraft((p) => ({ ...p, officialSourceUrl: e.target.value }))}
                  />
                </label>
                <label className="prw-field">
                  <span>Non-identifying discrepancy details</span>
                  <textarea
                    className="prw-textarea"
                    value={reportDraft.details}
                    onChange={(e) => setReportDraft((p) => ({ ...p, details: e.target.value }))}
                    placeholder="Describe stale link, missing fee table, or wrong contact without patient names, UHID, Aadhaar, phone, or OTPs."
                  />
                </label>
                <label className="prw-check-row">
                  <input
                    type="checkbox"
                    checked={reportDraft.consent}
                    onChange={(e) => setReportDraft((p) => ({ ...p, consent: e.target.checked }))}
                  />
                  <span>
                    Confirm zero OTPs, passwords, Aadhaar, ABHA, UHID/MRN, or medical files are included; queue for human review only.
                  </span>
                </label>
                <div className="prw-actions">
                  <button type="submit" className="prw-btn prw-btn--primary" disabled={reportBusy}>
                    Submit to Human Verification Queue
                  </button>
                </div>
              </form>
              {reportFeedback && (
                <p
                  role={reportFeedback.ok ? 'status' : 'alert'}
                  className={`prw-banner ${reportFeedback.ok ? 'prw-banner--privacy' : 'prw-banner--danger'}`}
                  style={{ marginTop: '0.75rem' }}
                >
                  {reportFeedback.message}
                </p>
              )}
            </section>

            <section className="prw-card prw-card--report" data-origin="user_report">
              <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>Privacy-Suppressed Report Aggregates</h2>
              <p className="prw-meta">
                Total accepted reports: <strong>{aggregatesData.totalDisplay}</strong> (threshold:{' '}
                {aggregatesData.suppressionThreshold})
              </p>
              {aggregatesData.aggregates.length === 0 ? (
                <p className="prw-meta">No aggregated community correction reports yet.</p>
              ) : (
                <ul className="prw-list">
                  {aggregatesData.aggregates.map((agg) => (
                    <li key={`${agg.jurisdictionLabel}-${agg.category}`} className="prw-card">
                      <strong>{agg.jurisdictionLabel}</strong> · {REPORT_CATEGORY_LABELS[agg.category] || agg.category}:{' '}
                      <span>{agg.displayCount}</span>
                    </li>
                  ))}
                </ul>
              )}

              {isAdmin && (
                <div style={{ marginTop: '1rem' }}>
                  <h3 style={{ fontSize: '0.98rem' }}>Human Verification Queue (Admin)</h3>
                  <button
                    type="button"
                    className="prw-btn prw-btn--primary"
                    disabled={queueBusy}
                    onClick={loadVerificationQueue}
                  >
                    Load Pending Verification Queue
                  </button>
                  {queueMsg && (
                    <p role="status" className="prw-meta" style={{ marginTop: '0.5rem' }}>
                      {queueMsg}
                    </p>
                  )}
                  {queueItems.map((item) => (
                    <fieldset key={item.id} disabled={queueBusy} className="prw-card" style={{ marginTop: '0.6rem' }}>
                      <legend style={{ fontWeight: 700, fontSize: '0.84rem' }}>
                        {item.id} · {item.jurisdictionLabel} [{item.schemeYear}] · {item.status}
                      </legend>
                      <p className="prw-meta">{item.details}</p>
                      <label className="prw-field">
                        <span>Verification reason</span>
                        <input
                          type="text"
                          className="prw-input"
                          value={queueReasons[item.id] || ''}
                          onChange={(e) => setQueueReasons((p) => ({ ...p, [item.id]: e.target.value }))}
                        />
                      </label>
                      <div className="prw-actions">
                        {REVIEW_DECISIONS.filter((d) => d !== 'pending_review').map((decision) => (
                          <button
                            key={decision}
                            type="button"
                            className="prw-btn"
                            disabled={item.status !== 'pending_review' && item.status !== 'needs_correction'}
                            onClick={() => moderateQueueItem(item.id, decision)}
                          >
                            {decision}
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  ))}
                </div>
              )}
            </section>
          </div>

          <section className="prw-card" style={{ marginTop: '1rem' }} aria-label="Auditable correction history">
            <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>
              Auditable Correction &amp; Verification History ({combinedLedger.length})
            </h2>
            <ul className="prw-list">
              {combinedLedger.map((entry) => (
                <li key={entry.id} className="prw-card">
                  <div className="prw-badges">
                    <span className="prw-badge prw-badge--neutral">{entry.action}</span>
                    <span className="prw-badge prw-badge--neutral">Jurisdiction: {entry.jurisdictionLabel}</span>
                    <span className="prw-badge prw-badge--neutral">Year: {entry.schemeYear}</span>
                  </div>
                  <div>
                    <strong>{entry.recordId}</strong> — {entry.summary}
                  </div>
                  <div className="prw-meta">
                    Actor: {entry.actor} · Timestamp: {entry.timestamp}
                    {entry.previousRef ? ` · Supersedes/Prev: ${entry.previousRef}` : ''}
                    {safeHttpUrl(entry.sourceUrl || '') ? ` · Source: ${entry.sourceUrl}` : ''}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </section>
  );
}
