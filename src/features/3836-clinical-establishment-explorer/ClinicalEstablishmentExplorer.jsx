import { useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { LanguageContext, SUPPORTED_LANGUAGES } from '../../context/LanguageContext.jsx';
import { useOptionalAuth } from '../../context/AuthContext.jsx';
import { getServiceFallbackStatus } from '../../utils/translationCoverage.js';
import { safeHttpUrl } from '../../utils/safeContent.js';
import { PETITION_PRINT_BODY_STYLE, fillTextPrintWindow } from '../../utils/printHtml.js';
import {
  DISCLOSURE_CHECKLIST_ITEMS,
  FACILITY_DISCLOSURE_RECORDS,
  FIXTURE_REFERENCE_NOW,
  REGISTERING_AUTHORITIES,
} from './__fixtures__/clinicalEstablishmentFixtures.js';
import {
  FACILITY_CATEGORIES,
  JOURNEY_STAGES,
  PROGRESS_STATUSES,
  REPORT_CATEGORIES,
  REVIEW_DECISIONS,
  buildAuditableCorrectionLedger,
  buildClinicalExplorerSnapshot,
  buildDisclosureGapSummary,
  buildPrintableDisclosureSummary,
  detectClinicalOrQualityPrompt,
  evaluateFacilityDisclosureAndDuplicates,
  scanSensitiveEstablishmentInput,
} from './clinicalEstablishmentExplorerModel.js';
import {
  CONTEXTUAL_TERMINOLOGY,
  JOURNEY_STEPS,
  getExplorerLocale,
} from './clinicalEstablishmentExplorerLocales.js';
import {
  createInitialProgress,
  deleteClinicalExplorerProgress,
  exportEstablishmentDraftJson,
  importEstablishmentDraftJson,
  readClinicalExplorerProgress,
  saveClinicalExplorerProgress,
} from './clinicalEstablishmentExplorerStorage.js';
import './ClinicalEstablishmentExplorer.css';

const TAB_KEYS = ['registry', 'verify', 'journey', 'progress', 'reports'];

const CATEGORY_LABELS = {
  hospital_nursing_home: 'Hospital / Nursing Home',
  clinic_polyclinic: 'Clinic / Polyclinic',
  diagnostic_pathology_lab: 'Diagnostic / Pathology Lab',
  maternity_home: 'Maternity Home',
  ayush_establishment: 'AYUSH Establishment',
  dental_physiotherapy_clinic: 'Dental / Physiotherapy Clinic',
};

const REGISTRATION_STATUS_LABELS = {
  provisional: 'Provisional Registration',
  permanent: 'Permanent Registration',
  renewal_pending: 'Renewal Pending',
  suspended_or_cancelled: 'Suspended / Cancelled',
  missing_from_portal: 'Missing from Digital Portal',
  conflicting_entries: 'Conflicting Entries Across Lists',
};

const STAGE_LABELS = {
  identify_applicable_act: '1. Identify Central CEA 2010 vs. State Act',
  check_category_and_status: '2. Confirm Facility Category & Validity',
  inspect_public_disclosures: '3. Audit Posted Certificate & Tariff Display',
  resolve_duplicates_or_gaps: '4. Resolve Duplicates & Portal Gaps',
  prepare_evidence_summary: '5. Export Printable Evidence / Request Summary',
  contact_official_registry: '6. Verify / File with Registering Authority (External)',
};

const PROGRESS_LABELS = {
  not_started: 'Not started',
  in_progress: 'Checking official register & disclosures',
  disclosure_checked: 'Disclosure & duplicate check completed',
  correction_drafted_locally: 'Correction summary prepared locally',
  submitted_to_authority: 'Submitted externally to Registering Authority',
};

const REPORT_CATEGORY_LABELS = {
  missing_facility_record: 'Facility missing from online state/district register',
  duplicate_facility_entry: 'Duplicate facility entries on registry',
  wrong_category_or_bed_count: 'Wrong category or sanctioned bed capacity listed',
  expired_or_renewed_status_mismatch: 'Expired provisional status or unreflected renewal',
  missing_tariff_or_certificate_display: 'Registration certificate or tariff display missing',
  changed_or_superseded_notice: 'Official rule or fee circular changed/superseded',
  stale_or_broken_link: 'Official registry link stale or broken',
  conflicting_state_central_rule: 'Conflicting Central CEA vs. State Act guidance',
  general_correction: 'Jurisdiction or directory correction',
};

function badgeClass(status) {
  if (status === 'current' || status === 'supported' || status === 'permanent' || status === 'displayed_verified') {
    return 'cee-badge cee-badge--ok';
  }
  if (
    status === 'stale' ||
    status === 'conflicting' ||
    status === 'unverified' ||
    status === 'changed' ||
    status === 'provisional' ||
    status === 'renewal_pending' ||
    status === 'partial_disclosure'
  ) {
    return 'cee-badge cee-badge--warn';
  }
  if (
    status === 'expired' ||
    status === 'broken_link' ||
    status === 'unavailable' ||
    status === 'missing' ||
    status === 'missing_from_portal' ||
    status === 'suspended_or_cancelled' ||
    status === 'missing_tariff_display'
  ) {
    return 'cee-badge cee-badge--danger';
  }
  return 'cee-badge cee-badge--neutral';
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
    <div className="cee-meta">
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

export default function ClinicalEstablishmentExplorer({
  authorities = REGISTERING_AUTHORITIES,
  facilities = FACILITY_DISCLOSURE_RECORDS,
  referenceNow = FIXTURE_REFERENCE_NOW,
  offlineOverride,
  authOverride,
  initialTab = 'registry',
  initialAggregates = null,
}) {
  const explorerId = useId();
  const langCtx = useContext(LanguageContext);
  const ctxAuth = useOptionalAuth();
  const auth = authOverride || ctxAuth;

  const [localLang, setLocalLang] = useState('en');
  const [localPlain, setLocalPlain] = useState(true);
  const language = langCtx?.language || localLang;
  const isPlain = langCtx ? Boolean(langCtx.isPlainLanguage) : localPlain;
  const locale = getExplorerLocale(language);
  const fallbackStatus = useMemo(() => getServiceFallbackStatus(language), [language]);

  const [browserOffline, setBrowserOffline] = useState(
    () => (typeof navigator !== 'undefined' ? navigator.onLine === false : false)
  );
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onOnline = () => setBrowserOffline(false);
    const onOffline = () => setBrowserOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const isOffline = offlineOverride !== undefined ? Boolean(offlineOverride) : browserOffline;
  const [lowBandwidth, setLowBandwidth] = useState(
    () => (typeof navigator !== 'undefined' && Boolean(navigator.connection?.saveData)) || false
  );
  const effectiveLowBandwidth = lowBandwidth || isOffline;

  const [activeTab, setActiveTab] = useState(TAB_KEYS.includes(initialTab) ? initialTab : 'registry');
  const tabRefs = useRef([]);
  const [announcement, setAnnouncement] = useState('');

  // Registry filters
  const [selectedState, setSelectedState] = useState('All');
  const [selectedAuthority, setSelectedAuthority] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedYear, setSelectedYear] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  const snapshot = useMemo(
    () => buildClinicalExplorerSnapshot({ authorities, facilities }, { now: referenceNow }),
    [authorities, facilities, referenceNow]
  );

  const states = useMemo(() => {
    const vals = new Set();
    [...snapshot.authorities, ...snapshot.currentFacilities].forEach((item) => {
      if (item.jurisdiction?.level === 'national') vals.add('National');
      (item.jurisdiction?.states || []).forEach((s) => vals.add(s));
    });
    return ['All', ...Array.from(vals).sort()];
  }, [snapshot.authorities, snapshot.currentFacilities]);

  const authorityOptions = useMemo(() => {
    const map = new Map();
    snapshot.authorities.forEach((a) => map.set(a.id, a.authorityName));
    snapshot.currentFacilities.forEach((f) => map.set(f.authorityId, f.authorityName));
    return [{ id: 'All', name: locale.filters.all }, ...Array.from(map.entries()).map(([id, name]) => ({ id, name }))];
  }, [snapshot, locale.filters.all]);

  const years = useMemo(() => {
    const vals = new Set();
    [...snapshot.authorities, ...snapshot.currentFacilities].forEach((item) => item.schemeYear && vals.add(item.schemeYear));
    return ['All', ...Array.from(vals).sort()];
  }, [snapshot.authorities, snapshot.currentFacilities]);

  const matchesFilter = useCallback(
    (item) => {
      if (selectedState !== 'All') {
        if (selectedState === 'National' && item.jurisdiction?.level !== 'national') return false;
        if (selectedState !== 'National' && !(item.jurisdiction?.states || []).includes(selectedState)) return false;
      }
      if (selectedAuthority !== 'All' && item.authorityId !== selectedAuthority) return false;
      if (selectedYear !== 'All' && item.schemeYear !== selectedYear) return false;
      const evalStatus = item.sourceEvaluation?.status || 'current';
      if (selectedStatus !== 'All') {
        if (selectedStatus === 'changed' && !item.isChangedNotice) return false;
        if (selectedStatus === 'stale' && !item.stale) return false;
        if (selectedStatus === 'broken_link' && evalStatus !== 'broken_link') return false;
        if (selectedStatus === 'conflicting' && item.dataStatus !== 'conflicting') return false;
        if (selectedStatus === 'unavailable' && !item.unavailable) return false;
        if (selectedStatus === 'current' && (item.stale || evalStatus !== 'current' || item.unavailable)) return false;
      }
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return [
        item.id,
        item.authorityName,
        item.applicableAct,
        item.facilityPublicName,
        item.registrationNumber,
        item.facilityCategory,
        item.jurisdictionLabel,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    },
    [selectedState, selectedAuthority, selectedYear, selectedStatus, searchQuery]
  );

  const filteredAuthorities = useMemo(
    () => snapshot.authorities.filter(matchesFilter),
    [snapshot.authorities, matchesFilter]
  );

  const filteredFacilities = useMemo(
    () =>
      snapshot.currentFacilities.filter(
        (fac) =>
          (selectedCategory === 'All' || fac.facilityCategory === selectedCategory) &&
          matchesFilter(fac)
      ),
    [snapshot.currentFacilities, selectedCategory, matchesFilter]
  );

  const [selectedFacilityId, setSelectedFacilityId] = useState(
    () => snapshot.currentFacilities[0]?.id || ''
  );
  const selectedFacility = useMemo(
    () =>
      snapshot.currentFacilities.find((f) => f.id === selectedFacilityId) ||
      snapshot.currentFacilities[0] ||
      null,
    [snapshot.currentFacilities, selectedFacilityId]
  );
  const selectedAuthorityObj = useMemo(
    () =>
      snapshot.authorities.find((a) => a.id === selectedFacility?.authorityId) ||
      snapshot.authorities[0] ||
      null,
    [snapshot.authorities, selectedFacility]
  );

  // Disclosure & Duplicate Check state (Tab 2)
  const [chkFacilityName, setChkFacilityName] = useState('');
  const [chkRegNumber, setChkRegNumber] = useState('');
  const [chkDistrict, setChkDistrict] = useState('');
  const [chkCertDisplayed, setChkCertDisplayed] = useState(true);
  const [chkTariffDisplayed, setChkTariffDisplayed] = useState(false);
  const [chkDraDisplayed, setChkDraDisplayed] = useState(true);
  const [chkQueryNotes, setChkQueryNotes] = useState('');
  const [evaluationResult, setEvaluationResult] = useState(null);

  const runDisclosureCheck = (e) => {
    e?.preventDefault?.();
    const res = evaluateFacilityDisclosureAndDuplicates(
      {
        facilityPublicName: chkFacilityName || selectedFacility?.facilityPublicName || '',
        registrationNumber: chkRegNumber || selectedFacility?.registrationNumber || '',
        district: chkDistrict || selectedFacility?.jurisdiction?.districts?.[0] || '',
        certificateDisplayed: chkCertDisplayed,
        tariffScheduleDisplayed: chkTariffDisplayed,
        draContactDisplayed: chkDraDisplayed,
        notes: chkQueryNotes,
      },
      selectedFacility,
      [...snapshot.currentFacilities, ...snapshot.archivedFacilities],
      { now: referenceNow }
    );
    setEvaluationResult(res);
    setAnnouncement(
      res.ok
        ? `Disclosure check updated: ${res.primaryFinding}. No registration outcome or clinical quality is guaranteed.`
        : res.error || 'Disclosure check blocked by validation.'
    );
  };

  // Private progress & consent-gated storage
  const [progress, setProgress] = useState(() => {
    try {
      const stored = readClinicalExplorerProgress();
      return stored.consentGranted ? stored : createInitialProgress(selectedFacility);
    } catch {
      return createInitialProgress(selectedFacility);
    }
  });
  const [storageNotice, setStorageNotice] = useState('');
  const [draftPasteText, setDraftPasteText] = useState('');
  const [draftNotice, setDraftNotice] = useState('');

  const updateProgress = useCallback(
    (patch) => {
      setStorageNotice('');
      setProgress((prev) => {
        const next = {
          ...prev,
          ...patch,
          facilityId: selectedFacility?.id || prev.facilityId,
          facilityRevision: selectedFacility?.revision || prev.facilityRevision,
          effectiveFrom: selectedFacility?.effectiveFrom || prev.effectiveFrom,
          jurisdictionLabel: selectedFacility?.jurisdictionLabel || prev.jurisdictionLabel,
        };
        if (next.consentGranted) {
          try {
            return saveClinicalExplorerProgress(next);
          } catch (err) {
            setStorageNotice(err.message);
            return prev;
          }
        }
        return next;
      });
    },
    [selectedFacility]
  );

  const toggleChecklistItem = (itemId) => {
    const exists = progress.completedChecklistIds.includes(itemId);
    const nextIds = exists
      ? progress.completedChecklistIds.filter((x) => x !== itemId)
      : [...progress.completedChecklistIds, itemId];
    updateProgress({ completedChecklistIds: nextIds });
  };

  const handleConsentToggle = (checked) => {
    if (!checked) {
      deleteClinicalExplorerProgress();
      setProgress((prev) => ({ ...prev, consentGranted: false }));
      setStorageNotice('Device-local storage disabled and purged (memory-only active).');
      return;
    }
    try {
      const saved = saveClinicalExplorerProgress({ ...progress, consentGranted: true });
      setProgress(saved);
      setStorageNotice('Saved locally on this device under consent.');
    } catch (err) {
      setStorageNotice(err.message);
    }
  };

  const handleRestorePastedDraft = () => {
    setDraftNotice('');
    try {
      if (!draftPasteText.trim() || draftPasteText.length > 32768) {
        throw new Error('Paste a valid sanitized JSON draft under 32 KB.');
      }
      const res = importEstablishmentDraftJson(draftPasteText, selectedFacility);
      setProgress(res.progress);
      setDraftPasteText('');
      setDraftNotice(
        res.sourceChanged
          ? 'Official facility revision changed since draft export. Checklist ticks reset for re-verification.'
          : 'Sanitized draft restored into memory.'
      );
    } catch (err) {
      setDraftNotice(err.message);
    }
  };

  const printableSummary = useMemo(
    () =>
      buildPrintableDisclosureSummary({
        facility: selectedFacility,
        authority: selectedAuthorityObj,
        evaluation: evaluationResult,
        progress,
        checklistItems: DISCLOSURE_CHECKLIST_ITEMS,
        notes: progress.notes,
      }),
    [selectedFacility, selectedAuthorityObj, evaluationResult, progress]
  );

  const handlePrintSummary = () => {
    if (typeof window === 'undefined') return;
    const win = window.open?.('', '_blank', 'noopener,noreferrer');
    if (win && win.document) {
      fillTextPrintWindow(
        win,
        'Clinical Establishment Disclosure & Verification Summary',
        printableSummary,
        PETITION_PRINT_BODY_STYLE
      );
      win.focus?.();
      win.print?.();
    } else {
      setAnnouncement('Pop-up print window unavailable. Use Download (.txt) summary instead.');
    }
  };

  // Reports, privacy-safe aggregates, and human verification queue
  const [aggregatesData, setAggregatesData] = useState(
    () => initialAggregates || buildDisclosureGapSummary([])
  );
  const [reportCategory, setReportCategory] = useState('missing_tariff_or_certificate_display');
  const [reportJurisdiction, setReportJurisdiction] = useState('Lucknow, Uttar Pradesh');
  const [reportDate, setReportDate] = useState('2026-12-20');
  const [reportSourceUrl, setReportSourceUrl] = useState('https://www.clinicalestablishments.gov.in/');
  const [reportDetails, setReportDetails] = useState('');
  const [reportConsent, setReportConsent] = useState(false);
  const [reportBusy, setReportBusy] = useState(false);
  const [reportStatusMsg, setReportStatusMsg] = useState('');

  const [queueItems, setQueueItems] = useState([]);
  const [queueReasons, setQueueReasons] = useState({});
  const [queueBusy, setQueueBusy] = useState(false);
  const [queueMsg, setQueueMsg] = useState('');
  const [moderationEvents, setModerationEvents] = useState([]);

  const isAdmin = Boolean(auth?.user?.isClerk && auth?.user?.role === 'admin');

  const loadAggregates = useCallback(async () => {
    if (effectiveLowBandwidth || typeof fetch !== 'function') return;
    try {
      const res = await fetch('/api/clinical-establishment-reports', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data && Array.isArray(data.aggregates)) {
        setAggregatesData(data);
      }
    } catch {
      // Offline-first fallback: keep embedded aggregates without surfacing noise
    }
  }, [effectiveLowBandwidth]);

  useEffect(() => {
    if (activeTab !== 'reports' || effectiveLowBandwidth || initialAggregates || typeof fetch !== 'function') {
      return undefined;
    }
    let cancelled = false;
    fetch('/api/clinical-establishment-reports', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && Array.isArray(data.aggregates)) {
          setAggregatesData(data);
        }
      })
      .catch(() => {
        // Offline-first fallback: keep embedded aggregates without surfacing noise
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, effectiveLowBandwidth, initialAggregates]);

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    setReportStatusMsg('');

    const sensitive = scanSensitiveEstablishmentInput({ details: reportDetails, sourceUrl: reportSourceUrl });
    if (!sensitive.safe) {
      setReportStatusMsg(sensitive.message);
      return;
    }
    const clinical = detectClinicalOrQualityPrompt({ details: reportDetails });
    if (clinical.refused) {
      setReportStatusMsg(clinical.notice);
      return;
    }
    if (!reportConsent) {
      setReportStatusMsg('Confirm that your correction note contains zero patient records, OTPs, or personal PII.');
      return;
    }
    if (effectiveLowBandwidth) {
      setReportStatusMsg(
        'Offline / low-bandwidth mode: report cannot be sent over network right now. Export your printable summary instead.'
      );
      return;
    }

    setReportBusy(true);
    try {
      const res = await fetch('/api/clinical-establishment-reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorityId: selectedFacility?.authorityId || 'mohfw-cea-central',
          facilityRecordId: selectedFacility?.id || '',
          revision: selectedFacility?.revision || 1,
          jurisdictionLabel: reportJurisdiction,
          schemeYear: selectedFacility?.schemeYear || '2026-27',
          category: reportCategory,
          observedIssueDate: reportDate,
          officialSourceUrl: reportSourceUrl,
          details: reportDetails,
          consent: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setReportStatusMsg(data.error || `Submission declined (HTTP ${res.status}).`);
      } else {
        setReportDetails('');
        setReportConsent(false);
        setReportStatusMsg(
          `Correction report ${data.reportId || ''} queued for human verification only. Official records remain unchanged.`
        );
        loadAggregates();
      }
    } catch {
      setReportStatusMsg('Unable to reach server right now. Save a printable evidence summary locally.');
    } finally {
      setReportBusy(false);
    }
  };

  const loadVerificationQueue = async () => {
    if (!isAdmin || typeof auth?.getSessionToken !== 'function') return;
    setQueueBusy(true);
    try {
      const token = await auth.getSessionToken();
      const res = await fetch('/api/clinical-establishment-reports?view=queue', {
        cache: 'no-store',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !Array.isArray(data.items)) {
        setQueueMsg(data.error || 'Unable to load human verification queue.');
        return;
      }
      setQueueItems(data.items);
      if (Array.isArray(data.correctionHistory)) {
        setModerationEvents(data.correctionHistory);
      }
      setQueueMsg(`${data.items.length} report(s) loaded for human verification.`);
    } catch {
      setQueueMsg('Verification queue unreachable.');
    } finally {
      setQueueBusy(false);
    }
  };

  const moderateQueueItem = async (id, status) => {
    if (!isAdmin || typeof auth?.getSessionToken !== 'function') return;
    const reason = (queueReasons[id] || '').trim();
    if (reason.length < 5) {
      setQueueMsg('Enter a verification reason of at least 5 characters.');
      return;
    }
    setQueueBusy(true);
    try {
      const token = await auth.getSessionToken();
      const res = await fetch('/api/clinical-establishment-reports', {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ id, status, reason }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setQueueMsg(data.error || `Review failed (HTTP ${res.status}).`);
        return;
      }
      setQueueItems((prev) => prev.map((it) => (it.id === id ? data.item || { ...it, status } : it)));
      setQueueReasons((prev) => ({ ...prev, [id]: '' }));
      if (data.auditEntry) {
        setModerationEvents((prev) => [data.auditEntry, ...prev]);
      }
      setQueueMsg(`Decision "${status}" recorded in auditable correction history.`);
    } catch {
      setQueueMsg('Failed to record verification decision.');
    } finally {
      setQueueBusy(false);
    }
  };

  const combinedLedger = useMemo(
    () =>
      buildAuditableCorrectionLedger(
        [...snapshot.authorities, ...snapshot.archivedAuthorities],
        [...snapshot.currentFacilities, ...snapshot.archivedFacilities],
        moderationEvents
      ),
    [snapshot, moderationEvents]
  );

  const handleLanguageChange = (code) => {
    if (langCtx?.setLanguage) langCtx.setLanguage(code);
    else setLocalLang(code);
    setAnnouncement(`Interface language switched to ${code.toUpperCase()}.`);
  };

  const handlePlainToggle = () => {
    if (langCtx?.togglePlainLanguage) langCtx.togglePlainLanguage();
    else setLocalPlain((p) => !p);
    setAnnouncement(`Plain language mode ${isPlain ? 'off' : 'on'}.`);
  };

  const handleTabKeyDown = (event, index) => {
    let next = null;
    if (event.key === 'ArrowRight') next = (index + 1) % TAB_KEYS.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = TAB_KEYS.length - 1;
    if (next === null) return;
    event.preventDefault();
    setActiveTab(TAB_KEYS[next]);
    tabRefs.current[next]?.focus();
  };

  return (
    <section
      aria-labelledby={`${explorerId}-title`}
      className={`cee-shell ${effectiveLowBandwidth ? 'cee-low-bandwidth' : ''}`}
    >
      <header className="cee-header">
        <div style={{ flex: '1 1 320px' }}>
          <h1 id={`${explorerId}-title`} style={{ margin: '0 0 0.35rem 0', fontSize: '1.35rem' }}>
            {locale.title}
          </h1>
          <p className="cee-meta">{locale.subtitle}</p>
        </div>

        <div className="cee-controls" role="group" aria-label="Language, plain-language, and bandwidth controls">
          <label className="cee-field" style={{ flexDirection: 'row', alignItems: 'center', gap: '0.35rem' }}>
            <span>Language</span>
            <select
              aria-label="Select display language"
              className="cee-select"
              style={{ width: 'auto' }}
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value)}
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className={`cee-btn ${isPlain ? 'cee-btn--primary' : ''}`}
            aria-pressed={isPlain}
            onClick={handlePlainToggle}
          >
            {isPlain ? `${locale.plainToggle}: ON` : `${locale.standardLabel}: ON`}
          </button>

          <button
            type="button"
            className={`cee-btn ${effectiveLowBandwidth ? 'cee-btn--primary' : ''}`}
            aria-pressed={effectiveLowBandwidth}
            onClick={() => setLowBandwidth((v) => !v)}
          >
            {effectiveLowBandwidth ? locale.lowBandwidth : locale.standardView}
          </button>
        </div>
      </header>

      <div aria-live="polite" className="cee-meta" style={{ minHeight: '1.2rem' }}>
        {announcement}
      </div>

      {fallbackStatus.usesEnglishServiceFallback && (
        <div className="cee-banner cee-banner--info" role="note">
          <strong>Official Source Language Notice:</strong> UI labels are shown in {language.toUpperCase()} (
          {fallbackStatus.interfaceCoverage.percent}% UI coverage); official statutory rules and circulars remain in English without machine translation.
        </div>
      )}

      {effectiveLowBandwidth && (
        <div className="cee-banner cee-banner--info" role="status">
          {locale.offlineBanner}
        </div>
      )}

      <div className="cee-banner cee-banner--warn" role="note">
        <strong>Boundary:</strong> {locale.nonGuarantee}
      </div>
      <div className="cee-banner cee-banner--danger" role="note">
        <strong>Non-Clinical Guarantee:</strong> {locale.nonClinical}
      </div>
      <div className="cee-banner cee-banner--privacy" role="note">
        <strong>Privacy-by-Default:</strong> {locale.privacyNote}
      </div>

      <div className="cee-tablist" role="tablist" aria-label="Clinical establishment explorer sections">
        {TAB_KEYS.map((key, idx) => (
          <button
            key={key}
            ref={(el) => {
              tabRefs.current[idx] = el;
            }}
            id={`${explorerId}-tab-${key}`}
            type="button"
            role="tab"
            className="cee-tab"
            aria-selected={activeTab === key}
            aria-controls={`${explorerId}-panel-${key}`}
            tabIndex={activeTab === key ? 0 : -1}
            onClick={() => setActiveTab(key)}
            onKeyDown={(e) => handleTabKeyDown(e, idx)}
          >
            {locale.tabs[key]}
          </button>
        ))}
      </div>

      {/* TAB 1: State Registries & Public Facility Disclosure Explorer */}
      {activeTab === 'registry' && (
        <div
          id={`${explorerId}-panel-registry`}
          role="tabpanel"
          aria-labelledby={`${explorerId}-tab-registry`}
        >
          <div className="cee-filters" role="search" aria-label="Filter clinical establishment authorities and facilities">
            <label className="cee-field">
              <span>{locale.filters.state}</span>
              <select
                className="cee-select"
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
              >
                {states.map((st) => (
                  <option key={st} value={st}>
                    {st === 'All' ? locale.filters.all : st}
                  </option>
                ))}
              </select>
            </label>

            <label className="cee-field">
              <span>{locale.filters.authority}</span>
              <select
                className="cee-select"
                value={selectedAuthority}
                onChange={(e) => setSelectedAuthority(e.target.value)}
              >
                {authorityOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="cee-field">
              <span>Facility Category</span>
              <select
                className="cee-select"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="All">{locale.filters.all}</option>
                {FACILITY_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat] || cat}
                  </option>
                ))}
              </select>
            </label>

            <label className="cee-field">
              <span>{locale.filters.year}</span>
              <select
                className="cee-select"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
              >
                {years.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr === 'All' ? locale.filters.all : yr}
                  </option>
                ))}
              </select>
            </label>

            <label className="cee-field">
              <span>{locale.filters.status}</span>
              <select
                className="cee-select"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
              >
                <option value="All">{locale.filters.all}</option>
                <option value="current">Verified Current</option>
                <option value="changed">Changed / Superseded</option>
                <option value="stale">Stale (&gt;90d)</option>
                <option value="broken_link">Broken Portal Link</option>
                <option value="conflicting">Conflicting Rules</option>
                <option value="unavailable">Unavailable / Missing</option>
              </select>
            </label>

            <label className="cee-field">
              <span>{locale.filters.search}</span>
              <input
                type="search"
                className="cee-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="e.g. Lucknow, WB/KOL, CEA 2010..."
              />
            </label>

            <div className="cee-field" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="cee-btn"
                onClick={() => {
                  setSelectedState('All');
                  setSelectedAuthority('All');
                  setSelectedCategory('All');
                  setSelectedYear('All');
                  setSelectedStatus('All');
                  setSearchQuery('');
                }}
              >
                {locale.filters.reset}
              </button>
            </div>
          </div>

          {snapshot.conflicts.length > 0 && (
            <div className="cee-banner cee-banner--danger" role="alert">
              <strong>Conflicting Rules / Duplicate Alerts ({snapshot.conflicts.length}):</strong>{' '}
              {snapshot.conflicts.map((c) => c.summary).join(' | ')}
            </div>
          )}

          {snapshot.duplicateRecords.length > 0 && (
            <div className="cee-banner cee-banner--warn" role="alert">
              <strong>Duplicate Records Flagged ({snapshot.duplicateRecords.length}):</strong>{' '}
              {snapshot.duplicateRecords.map((d) => `${d.id} (${d.reason})`).join(', ')} — withheld from auto-merging pending verification.
            </div>
          )}

          <h2 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>
            State &amp; District Registering Authorities ({filteredAuthorities.length})
          </h2>
          <div className="cee-grid" data-origin="official_record">
            {filteredAuthorities.map((authItem) => (
              <article key={authItem.id} className="cee-card cee-card--official">
                <div className="cee-badges">
                  <span className="cee-badge cee-badge--neutral">
                    Jurisdiction: {authItem.jurisdictionLabel}
                  </span>
                  <span className="cee-badge cee-badge--neutral">Year: {authItem.schemeYear}</span>
                  <span className={authItem.ceaAdopted ? 'cee-badge cee-badge--ok' : 'cee-badge cee-badge--warn'}>
                    {authItem.ceaAdopted ? 'CEA 2010 Adopted' : 'Dedicated State Act'}
                  </span>
                  {authItem.unavailable && (
                    <span className="cee-badge cee-badge--danger">{locale.badges.unavailable}</span>
                  )}
                </div>

                <h3 style={{ margin: '0 0 0.35rem 0', fontSize: '1rem' }}>{authItem.authorityName}</h3>
                <p className="cee-meta">
                  <strong>Applicable Statute:</strong> {authItem.applicableAct}
                </p>
                <p className="cee-meta">
                  <strong>Effective:</strong> {authItem.effectiveFrom} to {authItem.effectiveTo || 'Ongoing'}
                </p>

                {authItem.sourceEvaluation?.warning && (
                  <p className="cee-banner cee-banner--warn" role="alert">
                    {authItem.sourceEvaluation.warning}
                  </p>
                )}

                {authItem.conflictNote && (
                  <p className="cee-banner cee-banner--danger" role="alert">
                    {authItem.conflictNote}
                  </p>
                )}

                <SourceProvenanceBlock
                  source={authItem.source}
                  evaluation={authItem.sourceEvaluation}
                  locale={locale}
                />

                <details style={{ marginTop: '0.55rem' }}>
                  <summary style={{ cursor: 'pointer', fontWeight: 600 }}>
                    Source-linked Rules, Fees &amp; Procedures ({authItem.rules.length + authItem.procedures.length})
                  </summary>
                  <ul className="cee-list">
                    {authItem.rules.map((r, idx) => (
                      <li key={`r-${idx}`} className="cee-meta">
                        <strong>Rule:</strong> {r.label} ({r.source?.sourceUrl} · {r.source?.verifiedAt})
                      </li>
                    ))}
                    {(authItem.fees || []).map((f, idx) => (
                      <li key={`f-${idx}`} className="cee-meta">
                        <strong>Fee:</strong> {f.label} ({f.source?.sourceUrl} · {f.source?.verifiedAt})
                      </li>
                    ))}
                    {authItem.procedures.map((p, idx) => (
                      <li key={`p-${idx}`} className="cee-meta">
                        <strong>Procedure:</strong> {p.label} ({p.source?.sourceUrl} · {p.source?.verifiedAt})
                      </li>
                    ))}
                  </ul>
                </details>
              </article>
            ))}
          </div>

          <h2 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>
            Public Facility Disclosure Snapshots ({filteredFacilities.length})
          </h2>
          {filteredFacilities.length === 0 ? (
            <p className="cee-banner cee-banner--warn" role="status">
              No public facility disclosure entries match the current filters.
            </p>
          ) : (
            <div className="cee-grid" data-origin="official_record">
              {filteredFacilities.map((fac) => (
                <article key={fac.id} className="cee-card cee-card--official">
                  <div className="cee-badges">
                    <span className="cee-badge cee-badge--neutral">
                      Jurisdiction: {fac.jurisdictionLabel}
                    </span>
                    <span className="cee-badge cee-badge--neutral">Year: {fac.schemeYear}</span>
                    <span className={badgeClass(fac.registrationStatus)}>
                      {REGISTRATION_STATUS_LABELS[fac.registrationStatus] || fac.registrationStatus}
                    </span>
                    <span className={badgeClass(fac.disclosureStatus)}>
                      Disclosure: {fac.disclosureStatus}
                    </span>
                    {fac.isChangedNotice && (
                      <span className="cee-badge cee-badge--warn">{locale.badges.changed}</span>
                    )}
                    {fac.dataStatus === 'missing' && (
                      <span className="cee-badge cee-badge--danger">{locale.badges.missing}</span>
                    )}
                  </div>

                  <h3 style={{ margin: '0 0 0.35rem 0', fontSize: '1rem' }}>{fac.facilityPublicName}</h3>
                  <p className="cee-meta">
                    <strong>Reg. ID:</strong> {fac.registrationNumber} · <strong>Category:</strong>{' '}
                    {CATEGORY_LABELS[fac.facilityCategory] || fac.facilityCategory} ({fac.systemOfMedicine})
                  </p>
                  <p className="cee-meta">
                    <strong>Sanctioned Beds:</strong>{' '}
                    {fac.sanctionedBedCapacity === null ? 'Not disclosed' : fac.sanctionedBedCapacity} (Live vacancy NOT claimed)
                  </p>
                  <p className="cee-meta">
                    <strong>Effective:</strong> {fac.effectiveFrom} to {fac.effectiveTo || 'Ongoing'} ·{' '}
                    <strong>Revision:</strong> v{fac.revision}
                  </p>

                  {fac.changeSummary && (
                    <p className="cee-meta">
                      <strong>Update note:</strong> {fac.changeSummary}
                    </p>
                  )}

                  {fac.sourceEvaluation?.warning && (
                    <p className="cee-banner cee-banner--warn" role="alert">
                      {fac.sourceEvaluation.warning}
                    </p>
                  )}

                  <SourceProvenanceBlock
                    source={fac.source}
                    evaluation={fac.sourceEvaluation}
                    locale={locale}
                  />

                  <div className="cee-actions">
                    <button
                      type="button"
                      className="cee-btn cee-btn--primary"
                      onClick={() => {
                        setSelectedFacilityId(fac.id);
                        setChkFacilityName(fac.facilityPublicName);
                        setChkRegNumber(fac.registrationNumber);
                        setChkDistrict(fac.jurisdiction?.districts?.[0] || '');
                        setActiveTab('verify');
                      }}
                    >
                      Verify Disclosures &amp; Duplicates
                    </button>
                    <button
                      type="button"
                      className="cee-btn"
                      onClick={() => {
                        setSelectedFacilityId(fac.id);
                        setReportJurisdiction(fac.jurisdictionLabel);
                        setActiveTab('reports');
                      }}
                    >
                      Report Discrepancy
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="cee-actions">
            <button
              type="button"
              className="cee-btn"
              onClick={() => setShowArchived((s) => !s)}
              aria-expanded={showArchived}
            >
              {showArchived
                ? 'Hide Superseded & Expired Archives'
                : `Show Superseded & Expired Archives (${snapshot.archivedAuthorities.length + snapshot.archivedFacilities.length})`}
            </button>
          </div>

          {showArchived && (
            <div className="cee-grid" style={{ marginTop: '0.85rem' }}>
              {[...snapshot.archivedAuthorities, ...snapshot.archivedFacilities].map((item) => (
                <article key={item.id} className="cee-card">
                  <div className="cee-badges">
                    <span className="cee-badge cee-badge--danger">Archived: {item.archivedBecause}</span>
                    <span className="cee-badge cee-badge--neutral">Jurisdiction: {item.jurisdictionLabel}</span>
                    <span className="cee-badge cee-badge--neutral">Year: {item.schemeYear}</span>
                  </div>
                  <h4 style={{ margin: '0 0 0.35rem 0' }}>{item.facilityPublicName || item.authorityName}</h4>
                  <p className="cee-meta">
                    Effective: {item.effectiveFrom} to {item.effectiveTo || 'Superseded'}
                  </p>
                  <SourceProvenanceBlock source={item.source} evaluation={item.sourceEvaluation} locale={locale} />
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Facility Disclosure Check & Duplicate Resolution */}
      {activeTab === 'verify' && (
        <div
          id={`${explorerId}-panel-verify`}
          role="tabpanel"
          aria-labelledby={`${explorerId}-tab-verify`}
        >
          <form className="cee-card cee-card--official" onSubmit={runDisclosureCheck}>
            <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>
              Facility Registration, Disclosure &amp; Duplicate Resolution Check
            </h2>
            <p className="cee-meta">
              Non-clinical check only: checks statutory certificate/tariff display obligations and flags duplicate or conflicting entries across state and district registries.
            </p>

            <div className="cee-filters" style={{ marginTop: '0.75rem' }}>
              <label className="cee-field">
                <span>Selected Official Snapshot</span>
                <select
                  className="cee-select"
                  value={selectedFacility?.id || ''}
                  onChange={(e) => setSelectedFacilityId(e.target.value)}
                >
                  {snapshot.currentFacilities.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.facilityPublicName} ({f.registrationNumber})
                    </option>
                  ))}
                </select>
              </label>

              <label className="cee-field">
                <span>Public Facility Name</span>
                <input
                  type="text"
                  className="cee-input"
                  value={chkFacilityName}
                  onChange={(e) => setChkFacilityName(e.target.value)}
                  placeholder="Enter public hospital/clinic/lab name"
                />
              </label>

              <label className="cee-field">
                <span>Registration Identifier</span>
                <input
                  type="text"
                  className="cee-input"
                  value={chkRegNumber}
                  onChange={(e) => setChkRegNumber(e.target.value)}
                  placeholder="e.g. UP/LCK/CE/2026/00142"
                />
              </label>

              <label className="cee-field">
                <span>District / Area</span>
                <input
                  type="text"
                  className="cee-input"
                  value={chkDistrict}
                  onChange={(e) => setChkDistrict(e.target.value)}
                  placeholder="e.g. Lucknow"
                />
              </label>
            </div>

            <div className="cee-list" style={{ marginTop: '0.65rem' }}>
              <label className="cee-check-row">
                <input
                  type="checkbox"
                  checked={chkCertDisplayed}
                  onChange={(e) => setChkCertDisplayed(e.target.checked)}
                />
                <span>Registration certificate with category &amp; validity date visibly displayed at reception</span>
              </label>
              <label className="cee-check-row">
                <input
                  type="checkbox"
                  checked={chkTariffDisplayed}
                  onChange={(e) => setChkTariffDisplayed(e.target.checked)}
                />
                <span>Standardized rate / procedure tariff chart displayed in local language &amp; English</span>
              </label>
              <label className="cee-check-row">
                <input
                  type="checkbox"
                  checked={chkDraDisplayed}
                  onChange={(e) => setChkDraDisplayed(e.target.checked)}
                />
                <span>District Registering Authority (CMO / DM) grievance contact visibly posted</span>
              </label>
            </div>

            <label className="cee-field" style={{ marginTop: '0.75rem' }}>
              <span>Non-sensitive question or observation</span>
              <textarea
                className="cee-textarea"
                value={chkQueryNotes}
                onChange={(e) => setChkQueryNotes(e.target.value)}
                placeholder="Do not enter OTPs, Aadhaar, ABHA, patient names, diagnoses, or clinical questions."
              />
            </label>

            <div className="cee-actions">
              <button type="submit" className="cee-btn cee-btn--primary">
                Run Disclosure &amp; Duplicate Check
              </button>
            </div>
          </form>

          {evaluationResult && !evaluationResult.ok && (
            <div className="cee-banner cee-banner--danger" role="alert" style={{ marginTop: '0.9rem' }}>
              {evaluationResult.error}
            </div>
          )}

          {evaluationResult && evaluationResult.ok && (
            <div className="cee-card" style={{ marginTop: '0.9rem' }} role="region" aria-label="Disclosure check result">
              <div className="cee-badges">
                <span className="cee-badge cee-badge--neutral">Jurisdiction: {evaluationResult.jurisdictionLabel}</span>
                <span className="cee-badge cee-badge--neutral">Year: {evaluationResult.schemeYear}</span>
                <span className="cee-badge cee-badge--warn">Outcome Guaranteed: No</span>
                <span className="cee-badge cee-badge--warn">Clinical Quality Rating: None</span>
              </div>

              <p>
                <strong>Primary Finding:</strong> {evaluationResult.primaryFinding} ·{' '}
                <strong>Applicable Statute:</strong> {evaluationResult.applicableStatute}
              </p>

              {evaluationResult.clinicalAdviceRefused && (
                <div className="cee-banner cee-banner--danger" role="alert">
                  {evaluationResult.clinicalBoundaryReasons.join(' ')} {evaluationResult.nonClinicalNotice}
                </div>
              )}

              {evaluationResult.verificationWarning && (
                <div className="cee-banner cee-banner--warn" role="alert">
                  {evaluationResult.verificationWarning}
                </div>
              )}

              {evaluationResult.disclosureGaps.length > 0 && (
                <div className="cee-banner cee-banner--warn">
                  <strong>Observed Public Display Gaps:</strong>
                  <ul className="cee-list">
                    {evaluationResult.disclosureGaps.map((gap) => (
                      <li key={gap}>{gap}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div>
                <strong>Duplicate Resolution Matches ({evaluationResult.duplicateCandidates.length}):</strong>
                {evaluationResult.duplicateCandidates.length === 0 ? (
                  <p className="cee-meta">No overlapping duplicate facility entries found in the embedded snapshot.</p>
                ) : (
                  <ul className="cee-list">
                    {evaluationResult.duplicateCandidates.map((dup) => (
                      <li key={dup.id} className="cee-card">
                        <strong>{dup.facilityPublicName}</strong> ({dup.registrationNumber}) —{' '}
                        {dup.matchBasis} · {dup.hasConflictingAttributes ? 'Conflicting attributes' : 'Potential duplicate'}
                        <div className="cee-meta">{dup.resolutionGuidance}</div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Plain-Language User Journey, Checklist & Contextual Terminology */}
      {activeTab === 'journey' && (
        <div
          id={`${explorerId}-panel-journey`}
          role="tabpanel"
          aria-labelledby={`${explorerId}-tab-journey`}
        >
          <div className="cee-card cee-card--official">
            <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>
              Step-by-Step User Journey ({isPlain ? 'Plain Language' : 'Standard'})
            </h2>
            <ol className="cee-list">
              {JOURNEY_STEPS.map((step) => (
                <li key={step.id} className="cee-card">
                  <strong>{isPlain ? step.plainTitle : step.standardTitle}</strong>
                  <p className="cee-meta">{isPlain ? step.plainText : step.standardText}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="cee-card" style={{ marginTop: '1rem' }}>
            <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>
              Facility Registration &amp; Disclosure Checklist ({progress.completedChecklistIds.length}/
              {DISCLOSURE_CHECKLIST_ITEMS.length})
            </h2>
            <ul className="cee-list">
              {DISCLOSURE_CHECKLIST_ITEMS.map((item) => {
                const checked = progress.completedChecklistIds.includes(item.id);
                return (
                  <li key={item.id} className="cee-check-row">
                    <input
                      id={`${explorerId}-chk-${item.id}`}
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleChecklistItem(item.id)}
                    />
                    <label htmlFor={`${explorerId}-chk-${item.id}`}>
                      <div>{item.label}</div>
                      <div className="cee-meta">
                        Source: {item.source.sourceUrl} · Verified: {item.source.verifiedAt}
                      </div>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="cee-card" style={{ marginTop: '1rem' }}>
            <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>Contextual Terminology</h2>
            <dl className="cee-list">
              {CONTEXTUAL_TERMINOLOGY.map((entry) => (
                <div key={entry.term} className="cee-card">
                  <dt style={{ fontWeight: 700 }}>{entry.term}</dt>
                  <dd style={{ margin: '0.25rem 0 0 0' }} className="cee-meta">
                    {isPlain ? entry.plain : entry.standard}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}

      {/* TAB 4: Private Progress Tracking & Printable Summary */}
      {activeTab === 'progress' && (
        <div
          id={`${explorerId}-panel-progress`}
          role="tabpanel"
          aria-labelledby={`${explorerId}-tab-progress`}
        >
          <div className="cee-card cee-card--official">
            <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>
              Private Progress Tracking (Memory-Only by Default)
            </h2>
            <p className="cee-meta">
              Jurisdiction: <strong>{selectedFacility?.jurisdictionLabel || 'National'}</strong> · Registry Year:{' '}
              <strong>{selectedFacility?.schemeYear || '2026-27'}</strong> · Revision:{' '}
              <strong>v{selectedFacility?.revision || 1}</strong>
            </p>

            <label className="cee-check-row" style={{ marginTop: '0.65rem' }}>
              <input
                type="checkbox"
                checked={progress.consentGranted}
                onChange={(e) => handleConsentToggle(e.target.checked)}
              />
              <span>
                Opt in to save non-sensitive checklist progress locally on this device (never stores OTPs, Aadhaar, ABHA, or patient details)
              </span>
            </label>

            {storageNotice && (
              <div className="cee-banner cee-banner--info" role="status" style={{ marginTop: '0.65rem' }}>
                {storageNotice}
              </div>
            )}

            <div className="cee-filters" style={{ marginTop: '0.85rem' }}>
              <label className="cee-field">
                <span>Journey Stage</span>
                <select
                  className="cee-select"
                  value={progress.stage}
                  onChange={(e) => updateProgress({ stage: e.target.value })}
                >
                  {JOURNEY_STAGES.map((st) => (
                    <option key={st} value={st}>
                      {STAGE_LABELS[st] || st}
                    </option>
                  ))}
                </select>
              </label>

              <label className="cee-field">
                <span>Progress Status</span>
                <select
                  className="cee-select"
                  value={progress.status}
                  onChange={(e) => updateProgress({ status: e.target.value })}
                >
                  {PROGRESS_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {PROGRESS_LABELS[st] || st}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="cee-field">
              <span>Private Non-Identifying Notes</span>
              <textarea
                className="cee-textarea"
                value={progress.notes}
                onChange={(e) => updateProgress({ notes: e.target.value })}
                placeholder="Record public certificate observation dates or DRA enquiry notes without personal identifiers."
              />
            </label>

            <div className="cee-actions">
              <button type="button" className="cee-btn cee-btn--primary" onClick={handlePrintSummary}>
                Print Summary
              </button>
              <button
                type="button"
                className="cee-btn"
                onClick={() =>
                  downloadTextFile('clinical-establishment-summary.txt', printableSummary, 'text/plain;charset=utf-8')
                }
              >
                Download Summary (.txt)
              </button>
              <button
                type="button"
                className="cee-btn"
                onClick={() =>
                  downloadTextFile(
                    'clinical-establishment-draft.json',
                    exportEstablishmentDraftJson(progress, selectedFacility),
                    'application/json'
                  )
                }
              >
                Export Sanitized Draft (.json)
              </button>
              <button
                type="button"
                className="cee-btn cee-btn--danger"
                onClick={() => {
                  deleteClinicalExplorerProgress();
                  setProgress(createInitialProgress(selectedFacility));
                  setStorageNotice('Local progress purged.');
                }}
              >
                Clear &amp; Purge Local Data
              </button>
            </div>

            <div style={{ marginTop: '1rem' }}>
              <label className="cee-field">
                <span>Restore Sanitized JSON Draft (Paste JSON)</span>
                <textarea
                  className="cee-textarea"
                  value={draftPasteText}
                  onChange={(e) => setDraftPasteText(e.target.value)}
                  placeholder='{"schemaVersion":1,"progress":{...}}'
                />
              </label>
              <div className="cee-actions">
                <button type="button" className="cee-btn" onClick={handleRestorePastedDraft}>
                  Restore Draft
                </button>
              </div>
              {draftNotice && (
                <div className="cee-banner cee-banner--info" role="status" style={{ marginTop: '0.5rem' }}>
                  {draftNotice}
                </div>
              )}
            </div>

            <h3 style={{ marginTop: '1rem', fontSize: '1rem' }}>Printable Summary Preview</h3>
            <pre className="cee-pre">{printableSummary}</pre>
          </div>
        </div>
      )}

      {/* TAB 5: Separated User Reports, Human Verification Queue & Auditable History */}
      {activeTab === 'reports' && (
        <div
          id={`${explorerId}-panel-reports`}
          role="tabpanel"
          aria-labelledby={`${explorerId}-tab-reports`}
        >
          <div className="cee-banner cee-banner--info" role="note">
            <strong>Official vs. Reported Data Separation:</strong> Citizen reports below are unverified observations (`data-origin=&quot;user_report&quot;`) and never alter official `.gov.in` / `.nic.in` records automatically. Counts below 5 are suppressed for privacy.
          </div>

          <div className="cee-grid">
            <form className="cee-card cee-card--report" data-origin="user_report" onSubmit={handleSubmitReport}>
              <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>Report Incorrect Entry or Missing Disclosure</h2>

              <div className="cee-list">
                <label className="cee-field">
                  <span>Discrepancy Category</span>
                  <select
                    className="cee-select"
                    value={reportCategory}
                    onChange={(e) => setReportCategory(e.target.value)}
                  >
                    {REPORT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {REPORT_CATEGORY_LABELS[cat] || cat}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="cee-field">
                  <span>Jurisdiction / District &amp; State</span>
                  <input
                    type="text"
                    className="cee-input"
                    value={reportJurisdiction}
                    onChange={(e) => setReportJurisdiction(e.target.value)}
                  />
                </label>

                <label className="cee-field">
                  <span>Observed Issue Date</span>
                  <input
                    type="date"
                    className="cee-input"
                    value={reportDate}
                    onChange={(e) => setReportDate(e.target.value)}
                  />
                </label>

                <label className="cee-field">
                  <span>Official Registry URL (.gov.in / .nic.in)</span>
                  <input
                    type="url"
                    className="cee-input"
                    value={reportSourceUrl}
                    onChange={(e) => setReportSourceUrl(e.target.value)}
                  />
                </label>

                <label className="cee-field">
                  <span>Non-identifying discrepancy details</span>
                  <textarea
                    className="cee-textarea"
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder="Describe missing rate display, duplicate entry, or broken portal link without OTPs, phone numbers, or patient records."
                  />
                </label>

                <label className="cee-check-row">
                  <input
                    type="checkbox"
                    checked={reportConsent}
                    onChange={(e) => setReportConsent(e.target.checked)}
                  />
                  <span>
                    Confirm zero OTPs, passwords, Aadhaar, ABHA, PAN, phone, email, or patient records are included
                  </span>
                </label>
              </div>

              <div className="cee-actions">
                <button type="submit" className="cee-btn cee-btn--primary" disabled={reportBusy}>
                  Submit to Human Verification Queue
                </button>
              </div>

              {reportStatusMsg && (
                <div className="cee-banner cee-banner--warn" role="alert" style={{ marginTop: '0.75rem' }}>
                  {reportStatusMsg}
                </div>
              )}
            </form>

            <section className="cee-card cee-card--report" data-origin="user_report">
              <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>Privacy-Suppressed Report Aggregates</h2>
              <p className="cee-meta">
                Total accepted reports: <strong>{aggregatesData.totalDisplay}</strong> (threshold:{' '}
                {aggregatesData.suppressionThreshold})
              </p>
              {aggregatesData.aggregates.length === 0 ? (
                <p className="cee-meta">No aggregated community correction reports yet.</p>
              ) : (
                <ul className="cee-list">
                  {aggregatesData.aggregates.map((agg) => (
                    <li key={`${agg.jurisdictionLabel}-${agg.category}`} className="cee-card">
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
                    className="cee-btn cee-btn--primary"
                    disabled={queueBusy}
                    onClick={loadVerificationQueue}
                  >
                    Load Pending Verification Queue
                  </button>
                  {queueMsg && (
                    <p role="status" className="cee-meta" style={{ marginTop: '0.5rem' }}>
                      {queueMsg}
                    </p>
                  )}
                  {queueItems.map((item) => (
                    <fieldset key={item.id} disabled={queueBusy} className="cee-card" style={{ marginTop: '0.6rem' }}>
                      <legend style={{ fontWeight: 700, fontSize: '0.84rem' }}>
                        {item.id} · {item.jurisdictionLabel} [{item.schemeYear}] · {item.status}
                      </legend>
                      <p className="cee-meta">{item.details}</p>
                      <label className="cee-field">
                        <span>Verification reason</span>
                        <input
                          type="text"
                          className="cee-input"
                          value={queueReasons[item.id] || ''}
                          onChange={(e) => setQueueReasons((p) => ({ ...p, [item.id]: e.target.value }))}
                        />
                      </label>
                      <div className="cee-actions">
                        {REVIEW_DECISIONS.filter((d) => d !== 'pending_review').map((decision) => (
                          <button
                            key={decision}
                            type="button"
                            className="cee-btn"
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

          <section className="cee-card" style={{ marginTop: '1rem' }} aria-label="Auditable correction history">
            <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>
              Auditable Correction &amp; Verification History ({combinedLedger.length})
            </h2>
            <ul className="cee-list">
              {combinedLedger.map((entry) => (
                <li key={entry.id} className="cee-card">
                  <div className="cee-badges">
                    <span className="cee-badge cee-badge--neutral">{entry.action}</span>
                    <span className="cee-badge cee-badge--neutral">Jurisdiction: {entry.jurisdictionLabel}</span>
                    <span className="cee-badge cee-badge--neutral">Year: {entry.schemeYear}</span>
                  </div>
                  <div>
                    <strong>{entry.recordId}</strong> — {entry.summary}
                  </div>
                  <div className="cee-meta">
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
