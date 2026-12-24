import { useEffect, useMemo, useRef, useState } from 'react';
import { safeHttpUrl } from '../../utils/safeContent.js';
import { matchesJurisdiction } from '../../services/jurisdictionService.js';
import {
  ACKNOWLEDGEMENT_STAGES,
  ACKNOWLEDGEMENT_STATUSES,
  CHRONOLOGY_STAGES,
  EVIDENCE_ITEM_STATUSES,
  EVIDENCE_ITEM_TYPES,
  INSTITUTION_TYPES,
  NON_GUARANTEE_NOTICE,
  NON_LEGAL_ADVISORY_NOTICE,
  OFFICIAL_VS_REPORTED_NOTICE,
  PROGRESS_STATUSES,
  REPORT_CATEGORIES,
  REQUESTER_ROLES,
  SERVICE_CATEGORIES,
  SUPPRESSION_THRESHOLD,
  buildOmbudspersonSnapshot,
  buildPrintableEscalationSummary,
  createAcknowledgementRecord,
  createChronologyEntry,
  createEvidenceIndexEntry,
  detectAcknowledgementDuplicates,
  detectChronologyDuplicates,
  detectEvidenceIndexDuplicates,
  detectOutcomeOrLegalAdvicePrompt,
  evaluateAcknowledgementWindow,
  evaluateEscalationRoute,
  evaluateSourceStatus,
  scanSensitiveStudentInput,
} from './ombudspersonModel.js';
import {
  CONTEXTUAL_GLOSSARY,
  CORRECTION_HISTORY_SEED,
  FIXTURE_REFERENCE_NOW,
  PLAIN_LANGUAGE_JOURNEY_STEPS,
  SAMPLE_REPORT_SEED,
  STUDENT_GRIEVANCE_AUTHORITIES,
  STUDENT_GRIEVANCE_SERVICES,
} from './__fixtures__/ombudspersonFixtures.js';
import { getServiceFallbackStatus, getTrackerLocale } from './ombudspersonLocales.js';
import {
  createInitialTrackerProgress,
  exportTrackerDraftJson,
  importTrackerDraftJson,
  loadTrackerProgress,
  purgeTrackerProgress,
  saveTrackerProgress,
} from './ombudspersonStorage.js';
import './OmbudspersonTracker.css';

const TAB_KEYS = ['authorities', 'planner', 'journey', 'tracker', 'reports'];

const INSTITUTION_LABELS = {
  central_university: 'Central University / CFTI',
  state_public_university: 'State Public University',
  deemed_university: 'Deemed-to-be University',
  affiliated_public_college: 'Affiliated Government / Aided College',
  state_private_university: 'State Private University',
};

const CATEGORY_LABELS = {
  sgrc_institution_grievance: 'Institution SGRC Grievance',
  ombudsperson_appeal: 'University Ombudsperson (Lokpal) Appeal',
  regulator_escalation: 'Regulator Escalation (UGC e-Samadhaan / State HED / CPGRAMS)',
  fee_refund_document_return: 'Fee Refund & Original Certificate Return',
  exam_marksheet_revaluation: 'Examination, Marksheet & Revaluation Delay',
  scholarship_fellowship_delay: 'Scholarship / Fellowship Forwarding Delay',
  campus_safety_harassment_discrimination: 'Campus Safety, Anti-Ragging & ICC / Discrimination',
};

const ROLE_LABELS = {
  enrolled_student: 'Enrolled Student',
  prospective_withdrawn_student: 'Prospective / Withdrawn Applicant (Fee Refund)',
  research_scholar: 'M.Phil / Ph.D. Research Scholar',
  parent_or_authorized_representative: 'Parent / Authorized Representative',
};

const CHRONOLOGY_STAGE_LABELS = {
  department_nodal_officer: 'Department / Nodal Officer / Principal',
  institution_sgrc: 'Institution SGRC (or ICC / Anti-Ragging)',
  university_ombudsperson: 'University Ombudsperson (Lokpal)',
  ugc_esamadhaan_or_council: 'UGC e-Samadhaan / Statutory Council',
  cpgrams_or_state_department: 'CPGRAMS / State Higher Education Dept',
  rti_information_route: 'RTI Act 2005 Information Request',
};

const EVIDENCE_TYPE_LABELS = {
  sgrc_complaint_copy: 'SGRC Written Complaint Copy',
  sgrc_acknowledgement_receipt: 'SGRC Stamped / Digital Acknowledgement',
  fee_receipt_or_refund_request: 'Masked Fee Receipt / Withdrawal Request',
  exam_application_or_marksheet_log: 'Exam / Revaluation Application Log',
  ombudsperson_appeal_copy: 'Ombudsperson Appeal Copy',
  ombudsperson_acknowledgement: 'Ombudsperson Appeal Acknowledgement',
  regulator_docket_receipt: 'UGC e-Samadhaan / CPGRAMS / State Docket',
  speed_post_dispatch_proof: 'Registered / Speed Post Dispatch Proof',
};

const EVIDENCE_STATUS_LABELS = {
  prepared_offline: 'Prepared offline',
  submitted_to_sgrc: 'Submitted to institution SGRC',
  acknowledgement_held: 'Acknowledgement receipt held privately',
  escalated_to_ombudsperson: 'Escalated to University Ombudsperson',
  escalated_to_regulator: 'Escalated to UGC / State Regulator',
};

const ACK_STAGE_LABELS = {
  institution_sgrc: 'Institution SGRC (Ref. 15 working days / ~21 days)',
  university_ombudsperson: 'University Ombudsperson (Ref. 30 days)',
  regulator_portal: 'Regulator Portal (UGC e-Samadhaan / State / CPGRAMS)',
};

const ACK_STATUS_LABELS = {
  pending_receipt: 'Submitted — awaiting diary acknowledgement',
  acknowledged_in_review: 'Acknowledgement received — in review',
  timeline_reference_elapsed: 'Reference period elapsed without final reply',
  decision_received_unsatisfied: 'Reply received — preparing escalation',
  closed_or_resolved: 'Closed / resolved',
};

const PROGRESS_LABELS = {
  not_started: 'Not started',
  identifying_route: 'Identifying university jurisdiction & SGRC/Ombudsperson route',
  chronology_and_evidence_prepared: 'Confidential chronology & evidence index prepared locally',
  submitted_with_acknowledgement: 'Submitted — tracking acknowledgement receipt',
  escalated_to_ombudsperson_or_regulator: 'Escalated to Ombudsperson or Regulator',
};

const REPORT_CATEGORY_LABELS = {
  sgrc_not_constituted_or_missing: 'Institution SGRC not constituted or contact missing',
  ombudsperson_not_appointed_or_stale: 'University Ombudsperson not appointed or details stale',
  fee_refund_or_certificate_rule_discrepancy: 'Fee refund or original certificate policy discrepancy',
  changed_or_superseded_circular: 'Official circular superseded or updated',
  stale_or_broken_link: 'Official portal link stale or broken',
  conflicting_state_central_rule: 'Conflicting Central / UGC vs State University rule',
  duplicate_or_wrong_authority: 'Duplicate or misattributed authority record',
  portal_unavailable_or_broken: 'Portal unavailable or unreachable',
  general_correction: 'Jurisdiction or directory correction',
};

function badgeClass(status) {
  if (status === 'current' || status === 'supported') return 'ugt-badge ugt-badge--ok';
  if (status === 'stale' || status === 'conflicting' || status === 'unverified' || status === 'changed') {
    return 'ugt-badge ugt-badge--warn';
  }
  if (status === 'expired' || status === 'broken_link' || status === 'unavailable' || status === 'missing') {
    return 'ugt-badge ugt-badge--danger';
  }
  return 'ugt-badge ugt-badge--neutral';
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
    <div className="ugt-meta">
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
    <div>
      <strong>{heading}:</strong>
      <ul className="ugt-sublist">
        {items.map((item, idx) => {
          const itemUrl = safeHttpUrl(item?.source?.sourceUrl || '');
          const evalStatus = evaluateSourceStatus(item?.source, { now: FIXTURE_REFERENCE_NOW });
          return (
            <li key={`${heading}-${idx}`}>
              <div>{item.label}</div>
              <div className="ugt-meta">
                Source:{' '}
                {itemUrl ? (
                  <a href={itemUrl} target="_blank" rel="noopener noreferrer">
                    {item.source?.sourceTitle || itemUrl}
                  </a>
                ) : (
                  'Unavailable'
                )}{' '}
                · Verified: {item.source?.verifiedAt || 'Unverified'} ({locale.badges[evalStatus.status]})
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function OmbudspersonTracker({
  offlineOverride = false,
  initialTab = 'authorities',
  authoritiesData = STUDENT_GRIEVANCE_AUTHORITIES,
  servicesData = STUDENT_GRIEVANCE_SERVICES,
} = {}) {
  const [lang, setLang] = useState('en');
  const [plainLanguage, setPlainLanguage] = useState(false);
  const [lowBandwidth, setLowBandwidth] = useState(Boolean(offlineOverride));
  const [activeTab, setActiveTab] = useState(TAB_KEYS.includes(initialTab) ? initialTab : 'authorities');
  const [showArchived, setShowArchived] = useState(false);

  const [stateFilter, setStateFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [yearFilter, setYearFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [plannerState, setPlannerState] = useState('Maharashtra');
  const [plannerInstitutionType, setPlannerInstitutionType] = useState('state_public_university');
  const [plannerCategory, setPlannerCategory] = useState('sgrc_institution_grievance');
  const [plannerRole, setPlannerRole] = useState('enrolled_student');
  const [plannerYear, setPlannerYear] = useState('2026-27');
  const [plannerSgrcAvailable, setPlannerSgrcAvailable] = useState(true);
  const [plannerSgrcDays, setPlannerSgrcDays] = useState(0);

  const [progress, setProgress] = useState(() =>
    loadTrackerProgress(authoritiesData[0], servicesData[0])
  );
  const [statusMessage, setStatusMessage] = useState('');
  const [draftJsonInput, setDraftJsonInput] = useState('');

  const [chronForm, setChronForm] = useState({
    eventDate: '',
    stage: 'institution_sgrc',
    actorOrOffice: '',
    factualSummary: '',
    evidenceRefLabel: '',
  });
  const [chronError, setChronError] = useState('');

  const [evidenceForm, setEvidenceForm] = useState({
    itemType: 'sgrc_complaint_copy',
    title: '',
    evidenceDate: '',
    channelUsed: '',
    maskedReferenceLabel: '',
    physicalStorageHint: '',
    status: 'prepared_offline',
  });
  const [evidenceError, setEvidenceError] = useState('');

  const [ackForm, setAckForm] = useState({
    stage: 'institution_sgrc',
    authorityOrOfficeName: '',
    submittedDate: '',
    acknowledgementDate: '',
    maskedDocketLabel: '',
    status: 'pending_receipt',
  });
  const [ackError, setAckError] = useState('');

  const [reportForm, setReportForm] = useState({
    authorityId: authoritiesData[0]?.id || '',
    serviceId: servicesData[0]?.id || '',
    jurisdictionLabel: 'National',
    schemeYear: '2026-27',
    category: 'sgrc_not_constituted_or_missing',
    observedIssueDate: '',
    officialSourceUrl: '',
    details: '',
    consent: false,
  });
  const [reportStatus, setReportStatus] = useState('');
  const [reportError, setReportError] = useState('');
  const [liveReportAggregates, setLiveReportAggregates] = useState(null);
  const [liveCorrectionHistory, setLiveCorrectionHistory] = useState([]);

  const tabRefs = useRef([]);
  const isOffline = Boolean(offlineOverride) || lowBandwidth;
  const locale = getTrackerLocale(lang);
  const langFallback = getServiceFallbackStatus(lang);

  useEffect(() => {
    let active = true;
    if (isOffline || typeof fetch !== 'function') return () => {
      active = false;
    };
    fetch('/api/student-grievance-reports')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (Array.isArray(data.aggregates)) setLiveReportAggregates(data.aggregates);
        if (Array.isArray(data.correctionHistory)) setLiveCorrectionHistory(data.correctionHistory);
      })
      .catch(() => {
        // Offline / low-bandwidth resilient: keep local fixture snapshot
      });
    return () => {
      active = false;
    };
  }, [isOffline]);

  const snapshot = useMemo(
    () =>
      buildOmbudspersonSnapshot({
        authorities: authoritiesData,
        services: servicesData,
        reports: SAMPLE_REPORT_SEED,
        correctionHistory: [...liveCorrectionHistory, ...CORRECTION_HISTORY_SEED],
        now: FIXTURE_REFERENCE_NOW,
      }),
    [authoritiesData, servicesData, liveCorrectionHistory]
  );

  const plan = useMemo(
    () =>
      evaluateEscalationRoute({
        state: plannerState,
        institutionType: plannerInstitutionType,
        serviceCategory: plannerCategory,
        requesterRole: plannerRole,
        schemeYear: plannerYear,
        sgrcAvailable: plannerSgrcAvailable,
        sgrcDaysElapsed: plannerSgrcDays,
        authorities: authoritiesData,
        services: servicesData,
        now: FIXTURE_REFERENCE_NOW,
      }),
    [
      plannerState,
      plannerInstitutionType,
      plannerCategory,
      plannerRole,
      plannerYear,
      plannerSgrcAvailable,
      plannerSgrcDays,
      authoritiesData,
      servicesData,
    ]
  );

  const filteredAuthorities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return snapshot.authorities.active.filter((auth) => {
      if (stateFilter !== 'All' && !matchesJurisdiction(auth, { state: stateFilter })) return false;
      if (categoryFilter !== 'All' && auth.serviceCategory !== categoryFilter) return false;
      if (yearFilter !== 'All' && auth.schemeYear !== yearFilter) return false;
      if (statusFilter !== 'All') {
        const effStatus =
          auth.dataStatus !== 'supported'
            ? auth.dataStatus
            : auth.isChangedNotice
              ? 'changed'
              : auth.sourceEvaluation.status;
        if (effStatus !== statusFilter) return false;
      }
      if (q) {
        const hay = `${auth.authorityName} ${auth.applicableStatute || ''} ${auth.jurisdictionLabel} ${auth.serviceCategory}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [snapshot.authorities.active, stateFilter, categoryFilter, yearFilter, statusFilter, searchQuery]);

  const chronologyDuplicates = useMemo(
    () => detectChronologyDuplicates(progress.chronology),
    [progress.chronology]
  );

  const evidenceDuplicates = useMemo(
    () => detectEvidenceIndexDuplicates(progress.evidenceIndex),
    [progress.evidenceIndex]
  );

  const acknowledgementDuplicates = useMemo(
    () => detectAcknowledgementDuplicates(progress.acknowledgements),
    [progress.acknowledgements]
  );

  const acknowledgementsWithEval = useMemo(
    () =>
      (progress.acknowledgements || []).map((rec) => ({
        ...rec,
        windowEvaluation: evaluateAcknowledgementWindow(rec, { referenceDate: '2026-12-23' }),
      })),
    [progress.acknowledgements]
  );

  const printableSummary = useMemo(
    () =>
      buildPrintableEscalationSummary({
        plan,
        chronology: progress.chronology,
        evidenceItems: progress.evidenceIndex,
        acknowledgements: acknowledgementsWithEval,
        completedChecklistIds: progress.completedChecklistIds,
        notes: progress.notes,
      }),
    [plan, progress, acknowledgementsWithEval]
  );

  function persistNextProgress(next, announcement) {
    const res = saveTrackerProgress(next);
    if (!res.saved && res.error) {
      setStatusMessage(res.error);
      return false;
    }
    setProgress(res.progress);
    if (announcement) setStatusMessage(announcement);
    return true;
  }

  function handleTabKeyDown(event, index) {
    let targetIdx = null;
    if (event.key === 'ArrowRight') targetIdx = (index + 1) % TAB_KEYS.length;
    else if (event.key === 'ArrowLeft') targetIdx = (index - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    else if (event.key === 'Home') targetIdx = 0;
    else if (event.key === 'End') targetIdx = TAB_KEYS.length - 1;
    if (targetIdx !== null) {
      event.preventDefault();
      setActiveTab(TAB_KEYS[targetIdx]);
      tabRefs.current[targetIdx]?.focus();
    }
  }

  function toggleConsent(checked) {
    if (!checked) {
      purgeTrackerProgress();
      setProgress((prev) => ({ ...prev, consentGranted: false }));
      setStatusMessage('Device-local storage consent withdrawn; saved browser data purged.');
    } else {
      persistNextProgress(
        { ...progress, consentGranted: true },
        'Explicit device-local consent enabled. Confidential chronology, evidence index, and acknowledgements are saved locally only.'
      );
    }
  }

  function toggleChecklistItem(id) {
    const exists = progress.completedChecklistIds.includes(id);
    const completedChecklistIds = exists
      ? progress.completedChecklistIds.filter((x) => x !== id)
      : [...progress.completedChecklistIds, id];
    persistNextProgress({ ...progress, completedChecklistIds });
  }

  function handleAddChronology(e) {
    e.preventDefault();
    setChronError('');
    const result = createChronologyEntry(chronForm, {
      existingEntries: progress.chronology,
      now: FIXTURE_REFERENCE_NOW,
    });
    if (!result.ok) {
      setChronError(result.error);
      return;
    }
    const ok = persistNextProgress(
      { ...progress, chronology: result.entries },
      result.hasDuplicate
        ? 'Chronology entry added, but a duplicate date/stage/summary entry was flagged.'
        : 'Confidential chronology entry added (device-local only).'
    );
    if (ok) {
      setChronForm({
        eventDate: '',
        stage: 'institution_sgrc',
        actorOrOffice: '',
        factualSummary: '',
        evidenceRefLabel: '',
      });
    }
  }

  function handleAddEvidence(e) {
    e.preventDefault();
    setEvidenceError('');
    const result = createEvidenceIndexEntry(evidenceForm, {
      existingItems: progress.evidenceIndex,
      now: FIXTURE_REFERENCE_NOW,
    });
    if (!result.ok) {
      setEvidenceError(result.error);
      return;
    }
    const ok = persistNextProgress(
      { ...progress, evidenceIndex: result.items },
      result.hasDuplicate
        ? 'Evidence item added, but a duplicate entry or reference label was flagged.'
        : 'Non-identifying evidence item indexed privately.'
    );
    if (ok) {
      setEvidenceForm({
        itemType: 'sgrc_complaint_copy',
        title: '',
        evidenceDate: '',
        channelUsed: '',
        maskedReferenceLabel: '',
        physicalStorageHint: '',
        status: 'prepared_offline',
      });
    }
  }

  function handleAddAcknowledgement(e) {
    e.preventDefault();
    setAckError('');
    const result = createAcknowledgementRecord(
      {
        ...ackForm,
        jurisdictionLabel: plan.jurisdictionLabel,
        schemeYear: plan.schemeYear,
      },
      {
        existingRecords: progress.acknowledgements,
        now: FIXTURE_REFERENCE_NOW,
      }
    );
    if (!result.ok) {
      setAckError(result.error);
      return;
    }
    const ok = persistNextProgress(
      { ...progress, acknowledgements: result.records },
      result.hasDuplicate
        ? 'Acknowledgement tracked, but a duplicate docket/date entry was flagged.'
        : 'Acknowledgement receipt logged locally.'
    );
    if (ok) {
      setAckForm({
        stage: 'institution_sgrc',
        authorityOrOfficeName: '',
        submittedDate: '',
        acknowledgementDate: '',
        maskedDocketLabel: '',
        status: 'pending_receipt',
      });
    }
  }

  function handleImportDraft() {
    const imported = importTrackerDraftJson(
      draftJsonInput,
      plan.primaryAuthority,
      plan.primaryService
    );
    if (!imported.ok) {
      setStatusMessage(imported.error);
      return;
    }
    persistNextProgress(
      imported.progress,
      imported.warning || 'Sanitized workflow draft imported.'
    );
  }

  async function handleSubmitReport(e) {
    e.preventDefault();
    setReportError('');
    setReportStatus('');

    const sensitive = scanSensitiveStudentInput(reportForm);
    if (!sensitive.safe) {
      setReportError(sensitive.message);
      return;
    }
    const adviceScan = detectOutcomeOrLegalAdvicePrompt(reportForm.details);
    if (adviceScan.refused) {
      setReportError(adviceScan.notice);
      return;
    }
    if (!reportForm.consent) {
      setReportError('Confirm privacy consent before submitting a discrepancy report.');
      return;
    }
    if (reportForm.details.trim().length < 10) {
      setReportError('Describe the discrepancy in at least 10 characters without personal identifiers.');
      return;
    }

    if (isOffline || typeof fetch !== 'function') {
      setReportStatus(
        'Offline mode: discrepancy report checked for privacy and prepared locally. Reconnect to submit to the human verification queue; official records remain unchanged.'
      );
      return;
    }

    try {
      const res = await fetch('/api/student-grievance-reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reportForm),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setReportError(data.error || 'Could not queue discrepancy report.');
        return;
      }
      setReportStatus(
        `Report ${data.reportId || ''} queued for human verification. Official UGC/university records remain unchanged.`
      );
      setReportForm((prev) => ({ ...prev, details: '', officialSourceUrl: '', observedIssueDate: '' }));
    } catch {
      setReportError('Network unavailable; could not reach verification queue.');
    }
  }

  function prefillReportForAuthority(auth) {
    setReportForm((prev) => ({
      ...prev,
      authorityId: auth.id,
      jurisdictionLabel: auth.jurisdictionLabel || 'National',
      schemeYear: auth.schemeYear || '2026-27',
    }));
    setActiveTab('reports');
    setStatusMessage(`Pre-filled discrepancy report for ${auth.authorityName}.`);
  }

  const stateOptions = [
    'All',
    'Maharashtra',
    'Delhi',
    'Uttar Pradesh',
    'West Bengal',
    'Tamil Nadu',
    'Karnataka',
    'Bihar',
    'Rajasthan',
  ];

  const aggregatesToRender = liveReportAggregates || snapshot.reportAggregates.aggregates;

  return (
    <div
      className={`ugt-shell ${isOffline ? 'ugt-shell--low-bw' : ''}`}
      data-low-bandwidth={isOffline ? 'true' : 'false'}
    >
      <header className="ugt-header">
        <div className="ugt-header-top">
          <div>
            <h1 className="ugt-title">{locale.title}</h1>
            <p className="ugt-subtitle">{locale.subtitle}</p>
          </div>
          <div className="ugt-controls no-print">
            <label htmlFor="ugt-lang-select" className="sr-only">
              Select language
            </label>
            <select
              id="ugt-lang-select"
              aria-label="Select language"
              className="ugt-select"
              value={lang}
              onChange={(e) => setLang(e.target.value)}
            >
              <option value="en">English (EN)</option>
              <option value="hi">हिन्दी (HI)</option>
              <option value="bn">বাংলা (BN)</option>
              <option value="ta">தமிழ் (TA)</option>
            </select>
            <button
              type="button"
              className="ugt-btn ugt-btn--secondary"
              aria-pressed={plainLanguage}
              onClick={() => setPlainLanguage((v) => !v)}
            >
              {plainLanguage ? locale.standardLabel : locale.plainToggle}
            </button>
            <button
              type="button"
              className="ugt-btn ugt-btn--secondary"
              aria-pressed={isOffline}
              onClick={() => setLowBandwidth((v) => !v)}
            >
              {isOffline ? locale.standardView : locale.lowBandwidth}
            </button>
          </div>
        </div>

        <div className="ugt-banner ugt-banner--warn" role="note">
          <strong>Boundary &amp; Non-Guarantee:</strong> {locale.nonGuarantee} {locale.nonLegal}
        </div>
        <div className="ugt-banner" role="note">
          <strong>Privacy-by-Default:</strong> {locale.privacyNote}
        </div>
        {isOffline && (
          <div className="ugt-banner" role="status">
            {locale.offlineBanner}
          </div>
        )}
        {langFallback.isFallback && (
          <div className="ugt-banner" role="status">
            {langFallback.notice}
          </div>
        )}
        {statusMessage && (
          <div className="ugt-banner" role="status" aria-live="polite">
            {statusMessage}
          </div>
        )}
      </header>

      <div className="ugt-tablist no-print" role="tablist" aria-label="University grievance tracker sections">
        {TAB_KEYS.map((key, index) => (
          <button
            key={key}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            id={`ugt-tab-${key}`}
            type="button"
            role="tab"
            className="ugt-tab"
            aria-selected={activeTab === key}
            aria-controls={`ugt-panel-${key}`}
            tabIndex={activeTab === key ? 0 : -1}
            onClick={() => setActiveTab(key)}
            onKeyDown={(e) => handleTabKeyDown(e, index)}
          >
            {locale.tabs[key]}
          </button>
        ))}
      </div>

      {activeTab === 'authorities' && (
        <section
          id="ugt-panel-authorities"
          role="tabpanel"
          aria-labelledby="ugt-tab-authorities"
        >
          <div className="ugt-card" data-origin="official_record">
            <div className="ugt-badge-row">
              <span className="ugt-badge ugt-badge--ok">Official Verified Snapshots</span>
              <span>{OFFICIAL_VS_REPORTED_NOTICE}</span>
            </div>

            {snapshot.authorities.alerts.length > 0 && (
              <div className="ugt-banner ugt-banner--alert" role="alert">
                <strong>Active Source, Change, Conflict &amp; Availability Alerts:</strong>
                <ul className="ugt-sublist">
                  {snapshot.authorities.alerts.slice(0, 6).map((a, idx) => (
                    <li key={`${a.recordId}-${idx}`}>
                      <strong>[{a.jurisdictionLabel} · {a.schemeYear}]</strong> {a.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="ugt-grid">
              <div className="ugt-field">
                <label htmlFor="ugt-state-filter">{locale.filters.state}</label>
                <select
                  id="ugt-state-filter"
                  className="ugt-select"
                  value={stateFilter}
                  onChange={(e) => setStateFilter(e.target.value)}
                >
                  {stateOptions.map((s) => (
                    <option key={s} value={s}>
                      {s === 'All' ? locale.filters.all : s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="ugt-field">
                <label htmlFor="ugt-cat-filter">{locale.filters.category}</label>
                <select
                  id="ugt-cat-filter"
                  className="ugt-select"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="All">{locale.filters.all}</option>
                  {SERVICE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {CATEGORY_LABELS[c]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="ugt-field">
                <label htmlFor="ugt-year-filter">{locale.filters.year}</label>
                <select
                  id="ugt-year-filter"
                  className="ugt-select"
                  value={yearFilter}
                  onChange={(e) => setYearFilter(e.target.value)}
                >
                  <option value="All">{locale.filters.all}</option>
                  <option value="2026-27">2026-27</option>
                  <option value="2025-26">2025-26</option>
                  <option value="2024-25">2024-25</option>
                </select>
              </div>
              <div className="ugt-field">
                <label htmlFor="ugt-status-filter">{locale.filters.status}</label>
                <select
                  id="ugt-status-filter"
                  className="ugt-select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="All">{locale.filters.all}</option>
                  <option value="current">Verified Current Source</option>
                  <option value="changed">Updated / Superseded Circular</option>
                  <option value="stale">Stale Verification (&gt;90d)</option>
                  <option value="broken_link">Broken / Unavailable Link</option>
                  <option value="conflicting">Conflicting Rules</option>
                  <option value="missing">Missing Data</option>
                </select>
              </div>
            </div>

            <div className="ugt-grid">
              <div className="ugt-field">
                <label htmlFor="ugt-search">{locale.filters.search}</label>
                <input
                  id="ugt-search"
                  className="ugt-input"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="UGC, SGRC, Ombudsperson, fee refund, Maharashtra..."
                />
              </div>
              <div className="ugt-controls" style={{ alignSelf: 'end', marginBottom: '0.75rem' }}>
                <button
                  type="button"
                  className="ugt-btn ugt-btn--secondary"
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
                  className="ugt-btn ugt-btn--secondary"
                  aria-pressed={showArchived}
                  onClick={() => setShowArchived((v) => !v)}
                >
                  {showArchived
                    ? `Hide Archived / Expired (${snapshot.authorities.archived.length})`
                    : `Show Archived / Expired (${snapshot.authorities.archived.length})`}
                </button>
              </div>
            </div>
          </div>

          {filteredAuthorities.length === 0 && (
            <div className="ugt-banner ugt-banner--warn" role="status">
              No active official authority snapshots matched these filters. Reset filters or inspect archived notices.
            </div>
          )}

          {filteredAuthorities.map((auth) => (
            <article
              key={auth.id}
              className="ugt-card ugt-card--official"
              data-origin="official_record"
            >
              <div className="ugt-badge-row">
                <span className="ugt-badge ugt-badge--neutral">
                  Jurisdiction: {auth.jurisdictionLabel}
                </span>
                <span className="ugt-badge ugt-badge--neutral">
                  Academic / Scheme Year: {auth.schemeYear}
                </span>
                <span className="ugt-badge ugt-badge--neutral">
                  Effective: {auth.effectiveFrom} → {auth.effectiveTo || 'Active'}
                </span>
                {auth.isChangedNotice && (
                  <span className="ugt-badge ugt-badge--warn">{locale.badges.changed}</span>
                )}
                {auth.dataStatus !== 'supported' && (
                  <span className={badgeClass(auth.dataStatus)}>
                    {locale.badges[auth.dataStatus] || auth.dataStatus}
                  </span>
                )}
              </div>

              <h2>{auth.authorityName}</h2>
              <p className="ugt-meta">
                <strong>Statute / Mandate:</strong> {auth.applicableStatute} · <strong>Category:</strong>{' '}
                {CATEGORY_LABELS[auth.serviceCategory] || auth.serviceCategory}
              </p>

              {(auth.dataStatus === 'missing' || auth.dataStatus === 'unavailable') && (
                <div className="ugt-banner ugt-banner--alert" role="alert">
                  {auth.unavailableFallback}
                </div>
              )}
              {auth.dataStatus === 'conflicting' && (
                <div className="ugt-banner ugt-banner--warn" role="note">
                  {auth.conflictSummary}
                </div>
              )}
              {auth.sourceEvaluation.warning && (
                <div className="ugt-banner ugt-banner--warn" role="note">
                  {auth.sourceEvaluation.warning}
                </div>
              )}

              <SourceProvenanceBlock source={auth.source} evaluation={auth.sourceEvaluation} locale={locale} />
              <ProvenanceSubList heading="Rules" items={auth.rules} locale={locale} />
              <ProvenanceSubList heading="Fees" items={auth.fees} locale={locale} />
              <ProvenanceSubList heading="Statuses" items={auth.statuses} locale={locale} />
              <ProvenanceSubList heading="Procedures" items={auth.procedures} locale={locale} />

              <button
                type="button"
                className="ugt-btn ugt-btn--secondary no-print"
                onClick={() => prefillReportForAuthority(auth)}
              >
                Report incorrect or stale entry
              </button>
            </article>
          ))}

          {showArchived && (
            <div className="ugt-card ugt-card--archived" data-origin="official_record">
              <h2>Archived, Expired &amp; Superseded Notices</h2>
              {snapshot.authorities.archived.map((item) => (
                <article key={item.id} className="ugt-card">
                  <div className="ugt-badge-row">
                    <span className="ugt-badge ugt-badge--danger">
                      Archived ({item.archivedBecause})
                    </span>
                    <span className="ugt-badge ugt-badge--neutral">
                      {item.jurisdictionLabel} · {item.schemeYear}
                    </span>
                  </div>
                  <h3>{item.authorityName}</h3>
                  <p className="ugt-meta">
                    Effective {item.effectiveFrom} to {item.effectiveTo || 'superseded'}
                  </p>
                  <SourceProvenanceBlock
                    source={item.source}
                    evaluation={item.sourceEvaluation}
                    locale={locale}
                  />
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === 'planner' && (
        <section
          id="ugt-panel-planner"
          role="tabpanel"
          aria-labelledby="ugt-tab-planner"
        >
          <div className="ugt-card">
            <h2>SGRC, University Ombudsperson &amp; Regulator Route Planner</h2>
            <p className="ugt-meta">
              {NON_GUARANTEE_NOTICE} {NON_LEGAL_ADVISORY_NOTICE}
            </p>
            <div className="ugt-grid">
              <div className="ugt-field">
                <label htmlFor="ugt-plan-state">Jurisdiction / State</label>
                <select
                  id="ugt-plan-state"
                  className="ugt-select"
                  value={plannerState}
                  onChange={(e) => setPlannerState(e.target.value)}
                >
                  {stateOptions.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="ugt-field">
                <label htmlFor="ugt-plan-inst">University / Institution Type</label>
                <select
                  id="ugt-plan-inst"
                  className="ugt-select"
                  value={plannerInstitutionType}
                  onChange={(e) => setPlannerInstitutionType(e.target.value)}
                >
                  {INSTITUTION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {INSTITUTION_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="ugt-field">
                <label htmlFor="ugt-plan-cat">Grievance Category</label>
                <select
                  id="ugt-plan-cat"
                  className="ugt-select"
                  value={plannerCategory}
                  onChange={(e) => setPlannerCategory(e.target.value)}
                >
                  {SERVICE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {CATEGORY_LABELS[c]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="ugt-field">
                <label htmlFor="ugt-plan-role">Applicant Role</label>
                <select
                  id="ugt-plan-role"
                  className="ugt-select"
                  value={plannerRole}
                  onChange={(e) => setPlannerRole(e.target.value)}
                >
                  {REQUESTER_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="ugt-field">
                <label htmlFor="ugt-plan-year">Academic / Scheme Year</label>
                <select
                  id="ugt-plan-year"
                  className="ugt-select"
                  value={plannerYear}
                  onChange={(e) => setPlannerYear(e.target.value)}
                >
                  <option value="2026-27">2026-27</option>
                  <option value="2025-26">2025-26</option>
                </select>
              </div>
              <div className="ugt-field">
                <label htmlFor="ugt-plan-days">Calendar days elapsed since SGRC filing</label>
                <input
                  id="ugt-plan-days"
                  className="ugt-input"
                  type="number"
                  min={0}
                  max={365}
                  value={plannerSgrcDays}
                  onChange={(e) => setPlannerSgrcDays(Number(e.target.value) || 0)}
                />
              </div>
            </div>
            <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={plannerSgrcAvailable}
                onChange={(e) => setPlannerSgrcAvailable(e.target.checked)}
              />
              Institution displays an active SGRC contact / submission channel
            </label>
          </div>

          <div className="ugt-card ugt-card--official" data-origin="official_record">
            <div className="ugt-badge-row">
              <span className="ugt-badge ugt-badge--neutral">Jurisdiction: {plan.jurisdictionLabel}</span>
              <span className="ugt-badge ugt-badge--neutral">Academic / Scheme Year: {plan.schemeYear}</span>
              <span className="ugt-badge ugt-badge--warn">Outcome Guaranteed: No</span>
            </div>

            <h3>Recommended Pathway: {plan.primaryService?.title || CATEGORY_LABELS[plan.serviceCategory]}</h3>
            <p className="ugt-meta">
              <strong>Primary Authority:</strong> {plan.primaryAuthority?.authorityName || 'Verify University Registrar / UGC'} ·{' '}
              <strong>Effective:</strong> {plan.effectiveFrom || 'Active'} → {plan.effectiveTo || 'Open'}
            </p>

            {plan.warnings.length > 0 && (
              <div className="ugt-banner ugt-banner--alert" role="alert">
                <strong>Important Jurisdiction, Conflict &amp; Availability Notices:</strong>
                <ul className="ugt-sublist">
                  {plan.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            <h4>4-Tier Escalation Ladder</h4>
            <ol className="ugt-sublist">
              {plan.escalationLadder.map((tier) => (
                <li key={tier.step}>
                  <strong>{tier.tier}:</strong> {tier.guidance}
                </li>
              ))}
            </ol>

            <h4>Document &amp; Evidence Preparation Checklist</h4>
            <ul className="ugt-sublist">
              {plan.checklist.map((item, idx) => {
                const chkId = `chk-${idx}`;
                return (
                  <li key={chkId}>
                    <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <input
                        type="checkbox"
                        checked={progress.completedChecklistIds.includes(chkId)}
                        onChange={() => toggleChecklistItem(chkId)}
                      />
                      <span>{item}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      {activeTab === 'journey' && (
        <section
          id="ugt-panel-journey"
          role="tabpanel"
          aria-labelledby="ugt-tab-journey"
        >
          <div className="ugt-card">
            <h2>
              {plainLanguage
                ? 'Plain-Language Student Grievance & Ombudsperson Journey'
                : 'Structured Escalation Journey & Statutory Terminology'}
            </h2>
            <ol className="ugt-sublist">
              {PLAIN_LANGUAGE_JOURNEY_STEPS.map((st) => (
                <li key={st.id}>
                  <strong>
                    Step {st.step}: {plainLanguage ? st.plainTitle : st.standardTitle}
                  </strong>
                  <p className="ugt-meta">{plainLanguage ? st.plainDetail : st.standardDetail}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="ugt-card ugt-card--official" data-origin="official_record">
            <h2>Contextual Terminology &amp; Glossary</h2>
            <dl>
              {CONTEXTUAL_GLOSSARY.map((item) => {
                const href = safeHttpUrl(item.sourceUrl);
                return (
                  <div key={item.term} style={{ marginBottom: '0.85rem' }}>
                    <dt style={{ fontWeight: 700 }}>{item.term}</dt>
                    <dd style={{ marginLeft: 0 }}>
                      {item.plainMeaning}{' '}
                      <span className="ugt-meta">
                        (Source:{' '}
                        {href ? (
                          <a href={href} target="_blank" rel="noopener noreferrer">
                            {item.sourceTitle}
                          </a>
                        ) : (
                          item.sourceTitle
                        )}
                        )
                      </span>
                    </dd>
                  </div>
                );
              })}
            </dl>
          </div>
        </section>
      )}

      {activeTab === 'tracker' && (
        <section
          id="ugt-panel-tracker"
          role="tabpanel"
          aria-labelledby="ugt-tab-tracker"
        >
          <div className="ugt-card">
            <h2>Private Progress, Consent-Gated Storage &amp; Draft Backup</h2>
            <p className="ugt-meta">
              By default, confidential chronology, evidence metadata, and acknowledgement logs stay in memory only. Opt in below only if this is your private device.
            </p>
            <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', fontWeight: 700, marginBottom: '0.75rem' }}>
              <input
                type="checkbox"
                checked={progress.consentGranted}
                onChange={(e) => toggleConsent(e.target.checked)}
              />
              Enable device-local storage consent (`chs_university_grievance_tracker_v1`)
            </label>

            <div className="ugt-grid">
              <div className="ugt-field">
                <label htmlFor="ugt-progress-status">Current Private Progress Stage</label>
                <select
                  id="ugt-progress-status"
                  className="ugt-select"
                  value={progress.status}
                  onChange={(e) =>
                    persistNextProgress(
                      {
                        ...progress,
                        status: PROGRESS_STATUSES.includes(e.target.value) ? e.target.value : 'not_started',
                      },
                      'Private progress stage updated.'
                    )
                  }
                >
                  {PROGRESS_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {PROGRESS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="ugt-field">
                <label htmlFor="ugt-private-notes">Private Non-Identifying Reminder Notes</label>
                <input
                  id="ugt-private-notes"
                  className="ugt-input"
                  type="text"
                  value={progress.notes}
                  onChange={(e) => persistNextProgress({ ...progress, notes: e.target.value })}
                  placeholder="e.g. Follow up with Registrar counter next Monday"
                />
              </div>
            </div>

            <div className="ugt-controls no-print">
              <button
                type="button"
                className="ugt-btn ugt-btn--secondary"
                onClick={() =>
                  downloadTextFile(
                    'university-grievance-draft.json',
                    exportTrackerDraftJson(progress),
                    'application/json;charset=utf-8'
                  )
                }
              >
                Export Sanitized JSON Draft
              </button>
              <button
                type="button"
                className="ugt-btn ugt-btn--danger"
                onClick={() => {
                  purgeTrackerProgress();
                  setProgress(createInitialTrackerProgress(plan.primaryAuthority, plan.primaryService));
                  setStatusMessage('All private local progress, chronology, evidence, and acknowledgements cleared.');
                }}
              >
                Purge Local Tracker Data
              </button>
            </div>

            <div className="ugt-field" style={{ marginTop: '0.85rem' }}>
              <label htmlFor="ugt-import-json">Import Previously Exported JSON Draft</label>
              <textarea
                id="ugt-import-json"
                className="ugt-textarea"
                rows={2}
                value={draftJsonInput}
                onChange={(e) => setDraftJsonInput(e.target.value)}
                placeholder="Paste sanitized JSON draft here..."
              />
              <div>
                <button type="button" className="ugt-btn ugt-btn--secondary" onClick={handleImportDraft}>
                  Import Sanitized Draft
                </button>
              </div>
            </div>
          </div>

          {/* Confidential Chronology */}
          <div className="ugt-card">
            <h2>1. Confidential Chronology (Device-Local Only)</h2>
            <p className="ugt-meta">
              Record factual dates and offices contacted. Never enter Aadhaar, APAAR, PAN, full roll numbers, OTPs, passwords, phone numbers, or emails.
            </p>
            {chronError && (
              <div className="ugt-banner ugt-banner--alert" role="alert">
                {chronError}
              </div>
            )}
            {chronologyDuplicates.length > 0 && (
              <div className="ugt-banner ugt-banner--warn" role="alert">
                <strong>Duplicate Chronology Entry Detected:</strong>{' '}
                {chronologyDuplicates.map((d) => d.message).join(' ')}
              </div>
            )}

            <form onSubmit={handleAddChronology}>
              <div className="ugt-grid">
                <div className="ugt-field">
                  <label htmlFor="ugt-chr-date">Event Date</label>
                  <input
                    id="ugt-chr-date"
                    className="ugt-input"
                    type="date"
                    value={chronForm.eventDate}
                    onChange={(e) => setChronForm((p) => ({ ...p, eventDate: e.target.value }))}
                  />
                </div>
                <div className="ugt-field">
                  <label htmlFor="ugt-chr-stage">Escalation Stage / Committee</label>
                  <select
                    id="ugt-chr-stage"
                    className="ugt-select"
                    value={chronForm.stage}
                    onChange={(e) => setChronForm((p) => ({ ...p, stage: e.target.value }))}
                  >
                    {CHRONOLOGY_STAGES.map((s) => (
                      <option key={s} value={s}>
                        {CHRONOLOGY_STAGE_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="ugt-field">
                  <label htmlFor="ugt-chr-office">Office / Committee Label</label>
                  <input
                    id="ugt-chr-office"
                    className="ugt-input"
                    type="text"
                    value={chronForm.actorOrOffice}
                    onChange={(e) => setChronForm((p) => ({ ...p, actorOrOffice: e.target.value }))}
                    placeholder="e.g. SGRC Desk, Registrar Office"
                  />
                </div>
                <div className="ugt-field">
                  <label htmlFor="ugt-chr-ref">Masked Evidence Cross-Ref</label>
                  <input
                    id="ugt-chr-ref"
                    className="ugt-input"
                    type="text"
                    value={chronForm.evidenceRefLabel}
                    onChange={(e) => setChronForm((p) => ({ ...p, evidenceRefLabel: e.target.value }))}
                    placeholder="e.g. EVD-1 / SGRC-Diary-XX89"
                  />
                </div>
              </div>
              <div className="ugt-field">
                <label htmlFor="ugt-chr-summary">Factual Event Summary (No Personal Identifiers)</label>
                <textarea
                  id="ugt-chr-summary"
                  className="ugt-textarea"
                  rows={2}
                  value={chronForm.factualSummary}
                  onChange={(e) => setChronForm((p) => ({ ...p, factualSummary: e.target.value }))}
                  placeholder="Submitted admission withdrawal and fee-refund representation to Accounts & SGRC."
                />
              </div>
              <button type="submit" className="ugt-btn">
                Add to Confidential Chronology
              </button>
            </form>

            {progress.chronology.length > 0 && (
              <table className="ugt-table" style={{ marginTop: '0.85rem' }}>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Stage &amp; Office</th>
                    <th>Factual Summary</th>
                    <th>Ref</th>
                    <th className="no-print">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {progress.chronology.map((c) => (
                    <tr key={c.id}>
                      <td>{c.eventDate}</td>
                      <td>
                        {CHRONOLOGY_STAGE_LABELS[c.stage] || c.stage} ({c.actorOrOffice})
                      </td>
                      <td>{c.factualSummary}</td>
                      <td>{c.evidenceRefLabel || 'NONE'}</td>
                      <td className="no-print">
                        <button
                          type="button"
                          className="ugt-btn ugt-btn--secondary"
                          onClick={() =>
                            persistNextProgress({
                              ...progress,
                              chronology: progress.chronology.filter((x) => x.id !== c.id),
                            })
                          }
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Private Evidence Index */}
          <div className="ugt-card">
            <h2>2. Private Evidence Index (Metadata Only — No Document Uploads)</h2>
            {evidenceError && (
              <div className="ugt-banner ugt-banner--alert" role="alert">
                {evidenceError}
              </div>
            )}
            {evidenceDuplicates.length > 0 && (
              <div className="ugt-banner ugt-banner--warn" role="alert">
                <strong>Duplicate Evidence Index Item Detected:</strong>{' '}
                {evidenceDuplicates.map((d) => d.message).join(' ')}
              </div>
            )}
            <form onSubmit={handleAddEvidence}>
              <div className="ugt-grid">
                <div className="ugt-field">
                  <label htmlFor="ugt-ev-type">Evidence Item Category</label>
                  <select
                    id="ugt-ev-type"
                    className="ugt-select"
                    value={evidenceForm.itemType}
                    onChange={(e) => setEvidenceForm((p) => ({ ...p, itemType: e.target.value }))}
                  >
                    {EVIDENCE_ITEM_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {EVIDENCE_TYPE_LABELS[t]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="ugt-field">
                  <label htmlFor="ugt-ev-title">Evidence Title</label>
                  <input
                    id="ugt-ev-title"
                    className="ugt-input"
                    type="text"
                    value={evidenceForm.title}
                    onChange={(e) => setEvidenceForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g. Stamped SGRC diary slip for fee refund"
                  />
                </div>
                <div className="ugt-field">
                  <label htmlFor="ugt-ev-date">Evidence Date</label>
                  <input
                    id="ugt-ev-date"
                    className="ugt-input"
                    type="date"
                    value={evidenceForm.evidenceDate}
                    onChange={(e) => setEvidenceForm((p) => ({ ...p, evidenceDate: e.target.value }))}
                  />
                </div>
                <div className="ugt-field">
                  <label htmlFor="ugt-ev-ref">Masked Reference Label</label>
                  <input
                    id="ugt-ev-ref"
                    className="ugt-input"
                    type="text"
                    value={evidenceForm.maskedReferenceLabel}
                    onChange={(e) =>
                      setEvidenceForm((p) => ({ ...p, maskedReferenceLabel: e.target.value }))
                    }
                    placeholder="e.g. DIARY-XX41"
                  />
                </div>
                <div className="ugt-field">
                  <label htmlFor="ugt-ev-hint">Physical Storage Hint</label>
                  <input
                    id="ugt-ev-hint"
                    className="ugt-input"
                    type="text"
                    value={evidenceForm.physicalStorageHint}
                    onChange={(e) =>
                      setEvidenceForm((p) => ({ ...p, physicalStorageHint: e.target.value }))
                    }
                    placeholder="e.g. Blue folder — Admission file"
                  />
                </div>
                <div className="ugt-field">
                  <label htmlFor="ugt-ev-status">Evidence Status</label>
                  <select
                    id="ugt-ev-status"
                    className="ugt-select"
                    value={evidenceForm.status}
                    onChange={(e) => setEvidenceForm((p) => ({ ...p, status: e.target.value }))}
                  >
                    {EVIDENCE_ITEM_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {EVIDENCE_STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button type="submit" className="ugt-btn">
                Add to Private Evidence Index
              </button>
            </form>

            {progress.evidenceIndex.length > 0 && (
              <ul className="ugt-sublist" style={{ marginTop: '0.85rem' }}>
                {progress.evidenceIndex.map((ev) => (
                  <li key={ev.id}>
                    <strong>[{EVIDENCE_STATUS_LABELS[ev.status] || ev.status}]</strong> {ev.title} ({ev.evidenceDate}) ·{' '}
                    Ref: {ev.maskedReferenceLabel} · Stored: {ev.physicalStorageHint}{' '}
                    <button
                      type="button"
                      className="ugt-btn ugt-btn--secondary no-print"
                      onClick={() =>
                        persistNextProgress({
                          ...progress,
                          evidenceIndex: progress.evidenceIndex.filter((x) => x.id !== ev.id),
                        })
                      }
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Acknowledgement Tracking */}
          <div className="ugt-card">
            <h2>3. Acknowledgement &amp; Statutory Reference Window Tracker</h2>
            <p className="ugt-meta">
              Statutory windows (e.g., SGRC 15 working days / Ombudsperson 30 days under UGC Regulations 2023) are reference indicators only — institutional turnaround is NEVER guaranteed.
            </p>
            {ackError && (
              <div className="ugt-banner ugt-banner--alert" role="alert">
                {ackError}
              </div>
            )}
            {acknowledgementDuplicates.length > 0 && (
              <div className="ugt-banner ugt-banner--warn" role="alert">
                <strong>Duplicate Acknowledgement Entry Detected:</strong>{' '}
                {acknowledgementDuplicates.map((d) => d.message).join(' ')}
              </div>
            )}

            <form onSubmit={handleAddAcknowledgement}>
              <div className="ugt-grid">
                <div className="ugt-field">
                  <label htmlFor="ugt-ack-stage">Authority Stage</label>
                  <select
                    id="ugt-ack-stage"
                    className="ugt-select"
                    value={ackForm.stage}
                    onChange={(e) => setAckForm((p) => ({ ...p, stage: e.target.value }))}
                  >
                    {ACKNOWLEDGEMENT_STAGES.map((s) => (
                      <option key={s} value={s}>
                        {ACK_STAGE_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="ugt-field">
                  <label htmlFor="ugt-ack-office">Receiving Committee / Ombudsperson Office</label>
                  <input
                    id="ugt-ack-office"
                    className="ugt-input"
                    type="text"
                    value={ackForm.authorityOrOfficeName}
                    onChange={(e) =>
                      setAckForm((p) => ({ ...p, authorityOrOfficeName: e.target.value }))
                    }
                    placeholder="e.g. University SGRC Cell / Ombudsperson Desk"
                  />
                </div>
                <div className="ugt-field">
                  <label htmlFor="ugt-ack-sub">Submitted Date</label>
                  <input
                    id="ugt-ack-sub"
                    className="ugt-input"
                    type="date"
                    value={ackForm.submittedDate}
                    onChange={(e) => setAckForm((p) => ({ ...p, submittedDate: e.target.value }))}
                  />
                </div>
                <div className="ugt-field">
                  <label htmlFor="ugt-ack-date">Acknowledgement Date (optional)</label>
                  <input
                    id="ugt-ack-date"
                    className="ugt-input"
                    type="date"
                    value={ackForm.acknowledgementDate}
                    onChange={(e) =>
                      setAckForm((p) => ({ ...p, acknowledgementDate: e.target.value }))
                    }
                  />
                </div>
                <div className="ugt-field">
                  <label htmlFor="ugt-ack-docket">Masked Docket / Diary Label</label>
                  <input
                    id="ugt-ack-docket"
                    className="ugt-input"
                    type="text"
                    value={ackForm.maskedDocketLabel}
                    onChange={(e) =>
                      setAckForm((p) => ({ ...p, maskedDocketLabel: e.target.value }))
                    }
                    placeholder="e.g. SGRC-XX92"
                  />
                </div>
                <div className="ugt-field">
                  <label htmlFor="ugt-ack-status">Acknowledgement Status</label>
                  <select
                    id="ugt-ack-status"
                    className="ugt-select"
                    value={ackForm.status}
                    onChange={(e) => setAckForm((p) => ({ ...p, status: e.target.value }))}
                  >
                    {ACKNOWLEDGEMENT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {ACK_STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button type="submit" className="ugt-btn">
                Track Acknowledgement
              </button>
            </form>

            {acknowledgementsWithEval.length > 0 && (
              <ul className="ugt-sublist" style={{ marginTop: '0.85rem' }}>
                {acknowledgementsWithEval.map((ack) => (
                  <li key={ack.id}>
                    <strong>{ACK_STAGE_LABELS[ack.stage]}</strong> — {ack.authorityOrOfficeName} ({ack.jurisdictionLabel} · {ack.schemeYear}) |
                    Docket: {ack.maskedDocketLabel} | {ack.windowEvaluation.guidance}{' '}
                    <button
                      type="button"
                      className="ugt-btn ugt-btn--secondary no-print"
                      onClick={() =>
                        persistNextProgress({
                          ...progress,
                          acknowledgements: progress.acknowledgements.filter((x) => x.id !== ack.id),
                        })
                      }
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Printable Summary */}
          <div className="ugt-card">
            <h2>4. Printable Escalation, Chronology &amp; Evidence Summary (`[FILL OFFLINE]`)</h2>
            <div className="ugt-controls no-print" style={{ marginBottom: '0.75rem' }}>
              <button
                type="button"
                className="ugt-btn"
                onClick={() => {
                  if (typeof window !== 'undefined' && typeof window.print === 'function') {
                    window.print();
                  }
                }}
              >
                Print Summary
              </button>
              <button
                type="button"
                className="ugt-btn ugt-btn--secondary"
                onClick={() =>
                  downloadTextFile(
                    'university-grievance-ombudsperson-summary.txt',
                    printableSummary,
                    'text/plain;charset=utf-8'
                  )
                }
              >
                Download .txt Summary
              </button>
            </div>
            <pre className="ugt-pre" aria-label="Printable grievance and evidence summary">
              {printableSummary}
            </pre>
          </div>
        </section>
      )}

      {activeTab === 'reports' && (
        <section
          id="ugt-panel-reports"
          role="tabpanel"
          aria-labelledby="ugt-tab-reports"
        >
          <div className="ugt-card ugt-card--reported" data-origin="user_report">
            <div className="ugt-badge-row">
              <span className="ugt-badge ugt-badge--warn">User Discrepancy Reports (Unverified)</span>
              <span>{OFFICIAL_VS_REPORTED_NOTICE}</span>
            </div>

            <h2>Report Missing SGRC, Stale Ombudsperson, or Rule Discrepancy</h2>
            {reportError && (
              <div className="ugt-banner ugt-banner--alert" role="alert">
                {reportError}
              </div>
            )}
            {reportStatus && (
              <div className="ugt-banner" role="status" aria-live="polite">
                {reportStatus}
              </div>
            )}

            <form onSubmit={handleSubmitReport}>
              <div className="ugt-grid">
                <div className="ugt-field">
                  <label htmlFor="ugt-rep-auth">Related Official Authority</label>
                  <select
                    id="ugt-rep-auth"
                    className="ugt-select"
                    value={reportForm.authorityId}
                    onChange={(e) => setReportForm((p) => ({ ...p, authorityId: e.target.value }))}
                  >
                    {authoritiesData.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.authorityName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="ugt-field">
                  <label htmlFor="ugt-rep-cat">Discrepancy Category</label>
                  <select
                    id="ugt-rep-cat"
                    className="ugt-select"
                    value={reportForm.category}
                    onChange={(e) => setReportForm((p) => ({ ...p, category: e.target.value }))}
                  >
                    {REPORT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {REPORT_CATEGORY_LABELS[c]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="ugt-field">
                  <label htmlFor="ugt-rep-jur">Jurisdiction / State</label>
                  <input
                    id="ugt-rep-jur"
                    className="ugt-input"
                    type="text"
                    value={reportForm.jurisdictionLabel}
                    onChange={(e) =>
                      setReportForm((p) => ({ ...p, jurisdictionLabel: e.target.value }))
                    }
                  />
                </div>
                <div className="ugt-field">
                  <label htmlFor="ugt-rep-year">Academic / Scheme Year</label>
                  <input
                    id="ugt-rep-year"
                    className="ugt-input"
                    type="text"
                    value={reportForm.schemeYear}
                    onChange={(e) => setReportForm((p) => ({ ...p, schemeYear: e.target.value }))}
                  />
                </div>
                <div className="ugt-field">
                  <label htmlFor="ugt-rep-date">Observed Date (optional)</label>
                  <input
                    id="ugt-rep-date"
                    className="ugt-input"
                    type="date"
                    value={reportForm.observedIssueDate}
                    onChange={(e) =>
                      setReportForm((p) => ({ ...p, observedIssueDate: e.target.value }))
                    }
                  />
                </div>
                <div className="ugt-field">
                  <label htmlFor="ugt-rep-url">Official URL Reference (optional, https .gov.in/.nic.in/UGC)</label>
                  <input
                    id="ugt-rep-url"
                    className="ugt-input"
                    type="url"
                    value={reportForm.officialSourceUrl}
                    onChange={(e) =>
                      setReportForm((p) => ({ ...p, officialSourceUrl: e.target.value }))
                    }
                    placeholder="https://www.ugc.gov.in/"
                  />
                </div>
              </div>
              <div className="ugt-field">
                <label htmlFor="ugt-rep-details">Discrepancy Description (No Student PII / OTPs / Roll Nos)</label>
                <textarea
                  id="ugt-rep-details"
                  className="ugt-textarea"
                  rows={3}
                  value={reportForm.details}
                  onChange={(e) => setReportForm((p) => ({ ...p, details: e.target.value }))}
                  placeholder="Describe the missing SGRC link, stale Ombudsperson notice, or circular discrepancy..."
                />
              </div>
              <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.75rem' }}>
                <input
                  type="checkbox"
                  checked={reportForm.consent}
                  onChange={(e) => setReportForm((p) => ({ ...p, consent: e.target.checked }))}
                />
                I confirm this correction report contains zero personal IDs, OTPs, passwords, or private student records.
              </label>
              <button type="submit" className="ugt-btn">
                Submit to Human Verification Queue
              </button>
            </form>
          </div>

          <div className="ugt-card ugt-card--reported" data-origin="user_report">
            <h2>Aggregated User Discrepancy Reports (Counts &lt; {SUPPRESSION_THRESHOLD} Suppressed)</h2>
            <table className="ugt-table">
              <thead>
                <tr>
                  <th>Authority</th>
                  <th>Jurisdiction</th>
                  <th>Academic Year</th>
                  <th>Category</th>
                  <th>Count</th>
                </tr>
              </thead>
              <tbody>
                {aggregatesToRender.map((row, idx) => (
                  <tr key={`${row.authorityId}-${idx}`}>
                    <td>{row.authorityId}</td>
                    <td>{row.jurisdictionLabel}</td>
                    <td>{row.schemeYear}</td>
                    <td>{REPORT_CATEGORY_LABELS[row.category] || row.category}</td>
                    <td>{row.displayCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="ugt-card" data-origin="official_record">
            <h2>Auditable Correction History Ledger</h2>
            <p className="ugt-meta">
              Human reviewers audit queued correction reports in the Admin Portal; decisions append here without automatically altering official rules.
            </p>
            <table className="ugt-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Report ID</th>
                  <th>Jurisdiction · Year</th>
                  <th>Transition</th>
                  <th>Reviewer &amp; Rationale</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.correctionHistory.map((item, idx) => (
                  <tr key={`${item.reportId}-${idx}`}>
                    <td>{item.timestamp}</td>
                    <td>{item.reportId}</td>
                    <td>
                      {item.jurisdictionLabel} · {item.schemeYear}
                    </td>
                    <td>
                      {item.previousStatus} → {item.nextStatus}
                    </td>
                    <td>
                      {item.reviewerId}: {item.reason}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
