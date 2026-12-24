import { useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { LanguageContext } from '../../context/LanguageContext';
import { useOptionalAuth } from '../../context/AuthContext';
import { SUPPORTED_LANGUAGES } from '../../utils/languagePreference';
import { getServiceFallbackStatus } from '../../utils/translationCoverage';
import { safeHttpUrl } from '../../utils/safeContent';
import { PETITION_PRINT_BODY_STYLE, fillTextPrintWindow } from '../../utils/printHtml';
import {
  DOCUMENT_CHECKLIST_ITEMS,
  FIXTURE_REFERENCE_NOW,
  MEDICINE_AUTHORITIES,
  PRICE_NOTIFICATIONS,
} from './__fixtures__/medicinePriceFixtures.js';
import {
  DOSAGE_FORMS,
  JOURNEY_STAGES,
  PROGRESS_STATUSES,
  REPORT_CATEGORIES,
  REVIEW_DECISIONS,
  buildAuditableCorrectionLedger,
  buildAvailabilityGapSummary,
  buildMedicineBoardSnapshot,
  buildPrintableEvidenceSummary,
  compareFormulationAndPrice,
  detectClinicalAdvicePrompt,
  scanSensitiveMedicineInput,
} from './medicinePriceModel.js';
import {
  CONTEXTUAL_TERMINOLOGY,
  JOURNEY_STEPS,
  getMedicineLocale,
} from './medicinePriceLocales.js';
import {
  createInitialProgress,
  deleteMedicinePriceProgress,
  exportMedicineDraftJson,
  importMedicineDraftJson,
  readMedicinePriceProgress,
  saveMedicinePriceProgress,
} from './medicinePriceStorage.js';
import './MedicinePriceControlBoard.css';

const TAB_KEYS = ['notifications', 'compare', 'journey', 'progress', 'reports'];

const STAGE_LABELS = {
  verify_label_and_batch: '1. Verify Generic Salt, Strength & Batch Date',
  check_price_and_pack: '2. Compare Printed MRP & NPPA Ceiling',
  compare_essential_sources: '3. Check NLEM, State EDL & Jan Aushadhi Scope',
  prepare_evidence_checklist: '4. Gather Pack & Receipt Evidence',
  draft_summary_or_report: '5. Prepare Printable Summary / Source Report',
  submit_official_portal: '6. File via Official Portal (External)',
};

const PROGRESS_LABELS = {
  not_started: 'Not started',
  in_progress: 'Checking official source & price math',
  evidence_ready: 'Evidence checklist & summary prepared',
  report_queued_locally: 'Correction draft prepared locally',
  submitted_externally: 'Filed on external government portal',
};

const REPORT_CATEGORY_LABELS = {
  overcharge_above_mrp: 'Retailer charged above printed MRP',
  above_nppa_ceiling: 'Printed pack MRP exceeds NPPA ceiling + GST',
  gst_added_on_mrp: 'Extra GST billed on top of tax-inclusive MRP',
  cut_strip_pro_rata_error: 'Loose / cut-strip pro-rata overcharge',
  tampered_or_missing_mrp: 'Tampered, defaced, or missing MRP label',
  essential_drug_unavailability: 'Public facility EDL / essential medicine unavailable',
  changed_or_superseded_notice: 'Official notification superseded or changed',
  stale_or_broken_link: 'Official source link stale or broken',
  conflicting_rule_discrepancy: 'Conflicting official rules / rates',
  general_correction: 'Directory or jurisdiction correction',
};

function badgeClass(status) {
  if (status === 'current' || status === 'supported') return 'mpc-badge mpc-badge--ok';
  if (status === 'stale' || status === 'conflicting' || status === 'unverified' || status === 'changed') {
    return 'mpc-badge mpc-badge--warn';
  }
  if (status === 'expired' || status === 'broken_link' || status === 'unavailable' || status === 'missing') {
    return 'mpc-badge mpc-badge--danger';
  }
  return 'mpc-badge mpc-badge--neutral';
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
    <div className="mpc-meta">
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

export default function MedicinePriceControlBoard({
  authorities = MEDICINE_AUTHORITIES,
  notifications = PRICE_NOTIFICATIONS,
  referenceNow = FIXTURE_REFERENCE_NOW,
  offlineOverride,
  authOverride,
  initialTab = 'notifications',
  initialAggregates = null,
}) {
  const boardId = useId();
  const langCtx = useContext(LanguageContext);
  const ctxAuth = useOptionalAuth();
  const auth = authOverride || ctxAuth;

  const [localLang, setLocalLang] = useState('en');
  const [localPlain, setLocalPlain] = useState(true);
  const language = langCtx?.language || localLang;
  const isPlain = langCtx ? Boolean(langCtx.isPlainLanguage) : localPlain;
  const locale = getMedicineLocale(language);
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

  const [activeTab, setActiveTab] = useState(TAB_KEYS.includes(initialTab) ? initialTab : 'notifications');
  const tabRefs = useRef([]);
  const [announcement, setAnnouncement] = useState('');

  // Filters
  const [selectedState, setSelectedState] = useState('All');
  const [selectedAuthority, setSelectedAuthority] = useState('All');
  const [selectedYear, setSelectedYear] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  const snapshot = useMemo(
    () => buildMedicineBoardSnapshot({ authorities, notifications }, { now: referenceNow }),
    [authorities, notifications, referenceNow]
  );

  const states = useMemo(() => {
    const vals = new Set();
    snapshot.currentNotifications.forEach((n) => {
      if (n.jurisdiction?.level === 'national') vals.add('National');
      (n.jurisdiction?.states || []).forEach((s) => vals.add(s));
    });
    return ['All', ...Array.from(vals).sort()];
  }, [snapshot.currentNotifications]);

  const authorityOptions = useMemo(() => {
    const map = new Map();
    snapshot.authorities.forEach((a) => map.set(a.id, a.authorityName));
    snapshot.currentNotifications.forEach((n) => map.set(n.authorityId, n.authorityName));
    return [{ id: 'All', name: locale.filters.all }, ...Array.from(map.entries()).map(([id, name]) => ({ id, name }))];
  }, [snapshot, locale.filters.all]);

  const years = useMemo(() => {
    const vals = new Set();
    snapshot.currentNotifications.forEach((n) => n.schemeYear && vals.add(n.schemeYear));
    return ['All', ...Array.from(vals).sort()];
  }, [snapshot.currentNotifications]);

  const filteredNotifications = useMemo(() => {
    return snapshot.currentNotifications.filter((n) => {
      if (selectedState !== 'All') {
        if (selectedState === 'National' && n.jurisdiction?.level !== 'national') return false;
        if (selectedState !== 'National' && !(n.jurisdiction?.states || []).includes(selectedState)) return false;
      }
      if (selectedAuthority !== 'All' && n.authorityId !== selectedAuthority) return false;
      if (selectedYear !== 'All' && n.schemeYear !== selectedYear) return false;
      const evalStatus = n.sourceEvaluation?.status || 'current';
      if (selectedStatus !== 'All') {
        if (selectedStatus === 'changed' && !n.isChangedNotice) return false;
        if (selectedStatus === 'stale' && !n.stale) return false;
        if (selectedStatus === 'broken_link' && evalStatus !== 'broken_link') return false;
        if (selectedStatus === 'conflicting' && n.dataStatus !== 'conflicting') return false;
        if (selectedStatus === 'unavailable' && !n.unavailable) return false;
        if (selectedStatus === 'current' && (n.stale || evalStatus !== 'current' || n.unavailable)) return false;
      }
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return [n.id, n.soNumber, n.saltName, n.strength, n.authorityName, n.jurisdictionLabel]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [snapshot.currentNotifications, selectedState, selectedAuthority, selectedYear, selectedStatus, searchQuery]);

  // Selected notification for comparison & progress
  const [selectedNotificationId, setSelectedNotificationId] = useState(
    () => snapshot.currentNotifications[0]?.id || ''
  );
  const selectedNotification = useMemo(
    () =>
      snapshot.currentNotifications.find((n) => n.id === selectedNotificationId) ||
      snapshot.currentNotifications[0] ||
      null,
    [snapshot.currentNotifications, selectedNotificationId]
  );

  // Comparison calculator state
  const [cmpSalt, setCmpSalt] = useState('');
  const [cmpStrength, setCmpStrength] = useState('');
  const [cmpDosageForm, setCmpDosageForm] = useState('');
  const [cmpCombination, setCmpCombination] = useState('');
  const [cmpPackMrp, setCmpPackMrp] = useState('65');
  const [cmpPackUnits, setCmpPackUnits] = useState('10');
  const [cmpPurchasedUnits, setCmpPurchasedUnits] = useState('10');
  const [cmpCharged, setCmpCharged] = useState('80');
  const [cmpExtraTax, setCmpExtraTax] = useState(false);
  const [cmpTampered, setCmpTampered] = useState(false);
  const [cmpQueryText, setCmpQueryText] = useState('');
  const [comparisonResult, setComparisonResult] = useState(null);

  const runComparison = (e) => {
    e?.preventDefault?.();
    const res = compareFormulationAndPrice(
      {
        saltName: cmpSalt || undefined,
        strength: cmpStrength || undefined,
        dosageForm: cmpDosageForm || undefined,
        combinationType: cmpCombination || undefined,
        printedPackMrp: Number(cmpPackMrp),
        printedPackUnits: Number(cmpPackUnits),
        purchasedUnits: Number(cmpPurchasedUnits),
        amountCharged: Number(cmpCharged),
        extraTaxAddedOnTopOfMrp: cmpExtraTax,
        mrpTamperedOrMissing: cmpTampered,
        notes: cmpQueryText,
      },
      selectedNotification,
      { now: referenceNow }
    );
    setComparisonResult(res);
    setAnnouncement(
      res.ok
        ? `Comparison updated: ${res.primaryScenario}. Outcome is not guaranteed.`
        : res.error || 'Comparison blocked by validation.'
    );
  };

  // Private progress & consent-gated device-local storage
  const [progress, setProgress] = useState(() => {
    try {
      const stored = readMedicinePriceProgress();
      return stored.consentGranted ? stored : createInitialProgress(selectedNotification);
    } catch {
      return createInitialProgress(selectedNotification);
    }
  });
  const [storageNotice, setStorageNotice] = useState('');
  const [draftWarning, setDraftWarning] = useState('');

  const updateProgress = useCallback(
    (patch) => {
      setStorageNotice('');
      setProgress((prev) => {
        const next = {
          ...prev,
          ...patch,
          notificationId: selectedNotification?.id || prev.notificationId,
          notificationRevision: selectedNotification?.revision || prev.notificationRevision,
          effectiveFrom: selectedNotification?.effectiveFrom || prev.effectiveFrom,
          jurisdictionLabel: selectedNotification?.jurisdictionLabel || prev.jurisdictionLabel,
        };
        if (next.consentGranted) {
          try {
            return saveMedicinePriceProgress(next);
          } catch (err) {
            setStorageNotice(err.message);
            return prev;
          }
        }
        return next;
      });
    },
    [selectedNotification]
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
      deleteMedicinePriceProgress();
      setProgress((prev) => ({ ...prev, consentGranted: false }));
      setStorageNotice('Device-local storage disabled and cleared (memory-only active).');
      return;
    }
    try {
      const saved = saveMedicinePriceProgress({ ...progress, consentGranted: true });
      setProgress(saved);
      setStorageNotice('Saved locally on this device under consent.');
    } catch (err) {
      setStorageNotice(err.message);
    }
  };

  const handleDraftImport = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      if (file.size > 32768 || !/\.json$/i.test(file.name)) {
        throw new Error('Select a valid .json draft under 32 KB.');
      }
      const result = importMedicineDraftJson(await file.text(), selectedNotification);
      setProgress(result.progress);
      setDraftWarning(
        result.sourceChanged
          ? 'Official price notification changed since this draft was saved. Checklist progress was reset for re-verification.'
          : 'Sanitized draft restored into memory.'
      );
    } catch (err) {
      setDraftWarning(err.message);
    }
  };

  const printableSummary = useMemo(
    () =>
      buildPrintableEvidenceSummary({
        notification: selectedNotification,
        comparison: comparisonResult,
        progress,
        checklistItems: DOCUMENT_CHECKLIST_ITEMS,
        notes: progress.notes,
      }),
    [selectedNotification, comparisonResult, progress]
  );

  const handlePrintSummary = () => {
    if (typeof window === 'undefined') return;
    const win = window.open?.('', '_blank', 'noopener,noreferrer');
    if (win && win.document) {
      fillTextPrintWindow(
        win,
        'Medicine Price-Control Evidence Summary',
        printableSummary,
        PETITION_PRINT_BODY_STYLE
      );
      win.focus?.();
      win.print?.();
    } else {
      setAnnouncement('Pop-up print window unavailable. Use Download (.txt) summary instead.');
    }
  };

  // Reports, privacy-safe aggregates, and admin moderation queue
  const [aggregatesData, setAggregatesData] = useState(
    () => initialAggregates || buildAvailabilityGapSummary([])
  );
  const [reportCategory, setReportCategory] = useState('overcharge_above_mrp');
  const [reportJurisdiction, setReportJurisdiction] = useState('National');
  const [reportDate, setReportDate] = useState('2026-12-20');
  const [reportSourceUrl, setReportSourceUrl] = useState('https://nppaipdms.gov.in/');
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

  const correctionLedger = useMemo(
    () => buildAuditableCorrectionLedger(snapshot.currentNotifications, moderationEvents),
    [snapshot.currentNotifications, moderationEvents]
  );

  const loadAggregates = useCallback(async () => {
    if (isOffline) return;
    try {
      const res = await fetch('/api/medicine-price-reports', { cache: 'no-store' });
      const data = await res.json().catch(() => null);
      if (res.ok && data && Array.isArray(data.aggregates)) {
        setAggregatesData(data);
      }
    } catch {
      // Offline / static preview safe fallback
    }
  }, [isOffline]);

  useEffect(() => {
    if (activeTab !== 'reports' || initialAggregates || isOffline) return undefined;
    let active = true;
    fetch('/api/medicine-price-reports', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && Array.isArray(data.aggregates)) {
          setAggregatesData(data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [activeTab, initialAggregates, isOffline]);

  const submitReport = async (e) => {
    e.preventDefault();
    if (!reportConsent || reportBusy || isOffline) return;

    const sensitive = scanSensitiveMedicineInput({
      jurisdictionLabel: reportJurisdiction,
      officialSourceUrl: reportSourceUrl,
      details: reportDetails,
    });
    if (!sensitive.safe) {
      setReportStatusMsg(sensitive.message);
      return;
    }
    const clinical = detectClinicalAdvicePrompt({ details: reportDetails });
    if (clinical.refused) {
      setReportStatusMsg(clinical.notice);
      return;
    }

    setReportBusy(true);
    setReportStatusMsg('');
    try {
      const res = await fetch('/api/medicine-price-reports', {
        method: 'POST',
        credentials: 'omit',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorityId: selectedNotification?.authorityId || 'nppa-central-dpco',
          notificationId: selectedNotification?.id || 'nppa-atorvastatin-10mg-v2',
          revision: selectedNotification?.revision || 1,
          jurisdictionLabel: reportJurisdiction,
          schemeYear: selectedNotification?.schemeYear || '2026-27',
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
          `Report ${data.reportId || ''} queued for human verification only. Official records are unchanged.`
        );
        loadAggregates();
      }
    } catch {
      setReportStatusMsg('Could not submit report right now. Save a local evidence summary instead.');
    } finally {
      setReportBusy(false);
    }
  };

  const loadVerificationQueue = async () => {
    if (!isAdmin || typeof auth?.getSessionToken !== 'function') return;
    setQueueBusy(true);
    try {
      const token = await auth.getSessionToken();
      const res = await fetch('/api/medicine-price-reports?view=queue', {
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
      setQueueMsg('Enter a review reason of at least 5 characters.');
      return;
    }
    setQueueBusy(true);
    try {
      const token = await auth.getSessionToken();
      const res = await fetch('/api/medicine-price-reports', {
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
      aria-labelledby={`${boardId}-title`}
      className={`mpc-shell ${effectiveLowBandwidth ? 'mpc-low-bandwidth' : ''}`}
    >
      <header className="mpc-header">
        <div style={{ flex: '1 1 320px' }}>
          <h1 id={`${boardId}-title`} style={{ margin: '0 0 0.35rem 0', fontSize: '1.35rem' }}>
            {locale.title}
          </h1>
          <p className="mpc-meta">{locale.subtitle}</p>
        </div>

        <div className="mpc-controls" role="group" aria-label="Language, plain-language, and bandwidth controls">
          <label className="mpc-field" style={{ flexDirection: 'row', alignItems: 'center', gap: '0.35rem' }}>
            <span>Language</span>
            <select
              aria-label="Select display language"
              className="mpc-select"
              style={{ width: 'auto' }}
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value)}
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.native} ({lang.code.toUpperCase()})
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className={`mpc-btn ${isPlain ? 'mpc-btn--primary' : ''}`}
            aria-pressed={isPlain}
            onClick={handlePlainToggle}
          >
            {locale.plainToggle}: {isPlain ? 'ON' : locale.standardLabel}
          </button>

          <button
            type="button"
            className={`mpc-btn ${effectiveLowBandwidth ? 'mpc-btn--primary' : ''}`}
            aria-pressed={effectiveLowBandwidth}
            onClick={() => setLowBandwidth((v) => !v)}
          >
            {effectiveLowBandwidth ? locale.standardView : locale.lowBandwidth}
          </button>
        </div>
      </header>

      {fallbackStatus.usesEnglishServiceFallback && (
        <div className="mpc-banner mpc-banner--info" role="note">
          <strong>Official Source Language Notice:</strong> UI labels are shown in {language.toUpperCase()} (
          {fallbackStatus.interfaceCoverage.percent}% app coverage). Authoritative NPPA/CDSCO notifications remain in English.
        </div>
      )}

      {effectiveLowBandwidth && (
        <div className="mpc-banner mpc-banner--warn" role="status">
          {locale.offlineBanner}
        </div>
      )}

      <div className="mpc-banner mpc-banner--warn" role="note">
        <strong>Safeguard:</strong> {locale.nonGuarantee} <strong>{locale.nonClinical}</strong>
      </div>

      <div className="mpc-banner mpc-banner--privacy" role="note">
        <strong>Privacy-by-Default:</strong> {locale.privacyNote}
      </div>

      <div role="status" aria-live="polite" className="mpc-meta" style={{ minHeight: '1.2rem' }}>
        {announcement}
      </div>

      <div className="mpc-tablist" role="tablist" aria-label="Medicine price-control workflow sections">
        {TAB_KEYS.map((key, idx) => {
          const isSelected = activeTab === key;
          return (
            <button
              key={key}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              id={`${boardId}-tab-${key}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`${boardId}-panel-${key}`}
              tabIndex={isSelected ? 0 : -1}
              className="mpc-tab"
              onClick={() => setActiveTab(key)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
            >
              {locale.tabs[key]}
            </button>
          );
        })}
      </div>

      {activeTab === 'notifications' && (
        <div id={`${boardId}-panel-notifications`} role="tabpanel" aria-labelledby={`${boardId}-tab-notifications`}>
          <div className="mpc-filters" role="search" aria-label="Filter official medicine notifications">
            <label className="mpc-field">
              <span>{locale.filters.state}</span>
              <select
                className="mpc-select"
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

            <label className="mpc-field">
              <span>{locale.filters.authority}</span>
              <select
                className="mpc-select"
                value={selectedAuthority}
                onChange={(e) => setSelectedAuthority(e.target.value)}
              >
                {authorityOptions.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="mpc-field">
              <span>{locale.filters.year}</span>
              <select
                className="mpc-select"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y === 'All' ? locale.filters.all : y}
                  </option>
                ))}
              </select>
            </label>

            <label className="mpc-field">
              <span>{locale.filters.status}</span>
              <select
                className="mpc-select"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
              >
                <option value="All">{locale.filters.all}</option>
                <option value="current">Current Verified</option>
                <option value="changed">Changed / Superseded Notice</option>
                <option value="stale">Stale (&gt;90d)</option>
                <option value="broken_link">Broken Link</option>
                <option value="conflicting">Conflicting</option>
                <option value="unavailable">Unavailable</option>
              </select>
            </label>

            <label className="mpc-field">
              <span>{locale.filters.search}</span>
              <input
                type="search"
                className="mpc-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="e.g. Atorvastatin, S.O. 1618"
              />
            </label>

            <div className="mpc-field" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="mpc-btn"
                onClick={() => {
                  setSelectedState('All');
                  setSelectedAuthority('All');
                  setSelectedYear('All');
                  setSelectedStatus('All');
                  setSearchQuery('');
                  setAnnouncement('Filters reset.');
                }}
              >
                {locale.filters.reset}
              </button>
            </div>
          </div>

          {snapshot.conflicts.length > 0 && (
            <section className="mpc-banner mpc-banner--danger" role="alert" aria-label="Conflicting rules detected">
              <strong>Conflicting Official Rules / Duplicate Alerts ({snapshot.conflicts.length}):</strong>
              <ul>
                {snapshot.conflicts.map((c) => (
                  <li key={c.id}>
                    [{c.jurisdictionLabel}] {c.summary}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <h2>Official Price Notifications &amp; Essential Drug Sources ({filteredNotifications.length})</h2>
          {filteredNotifications.length === 0 ? (
            <p className="mpc-card" role="status">
              No active notifications match these filters. Missing data never implies a medicine is price-exempt or in stock.
            </p>
          ) : (
            <div className="mpc-grid">
              {filteredNotifications.map((n) => (
                <article
                  key={n.id}
                  data-origin="official_record"
                  className="mpc-card mpc-card--official"
                  aria-label={`${n.saltName} ${n.strength}`}
                >
                  <div className="mpc-badges">
                    <span className="mpc-badge mpc-badge--neutral">Official Notification</span>
                    <span className="mpc-badge mpc-badge--neutral">Jurisdiction: {n.jurisdictionLabel}</span>
                    <span className="mpc-badge mpc-badge--neutral">Year: {n.schemeYear}</span>
                    {n.isChangedNotice && <span className="mpc-badge mpc-badge--warn">{locale.badges.changed}</span>}
                    {n.dataStatus === 'conflicting' && (
                      <span className="mpc-badge mpc-badge--warn">{locale.badges.conflicting}</span>
                    )}
                    {n.dataStatus === 'missing' && (
                      <span className="mpc-badge mpc-badge--danger">{locale.badges.missing}</span>
                    )}
                    {n.unavailable && <span className="mpc-badge mpc-badge--danger">{locale.badges.unavailable}</span>}
                  </div>

                  <h3 style={{ margin: '0.25rem 0' }}>
                    {n.saltName} {n.strength} ({n.dosageForm} · {n.combinationType.toUpperCase()})
                  </h3>
                  <p className="mpc-meta">
                    <strong>Ref:</strong> {n.soNumber} (Rev {n.revision}) · <strong>Effective:</strong>{' '}
                    {n.effectiveFrom} to {n.effectiveTo || 'Current / Until Superseded'}
                  </p>
                  {n.isChangedNotice && (
                    <p className="mpc-banner mpc-banner--warn" role="note" style={{ margin: '0.45rem 0' }}>
                      <strong>Changed Notice:</strong> Replaces <code>{n.corrects}</code> — {n.changeSummary}
                    </p>
                  )}
                  {n.sourceEvaluation?.warning && (
                    <p className="mpc-banner mpc-banner--danger" role="alert" style={{ margin: '0.45rem 0' }}>
                      {n.sourceEvaluation.warning}
                    </p>
                  )}
                  <p className="mpc-meta">
                    <strong>NPPA Ceiling (excl. GST):</strong>{' '}
                    {n.ceilingPricePerUnitExclGst !== null
                      ? `Rs. ${n.ceilingPricePerUnitExclGst}/unit + ${n.gstRatePercent}% GST (Ref pack: ${n.packSizeUnits} ${n.packUnitLabel})`
                      : 'Not listed / Missing ceiling data'}
                  </p>
                  <p className="mpc-meta">
                    <strong>Jan Aushadhi Reference (informational):</strong>{' '}
                    {n.janAushadhiPackMrpInclGst !== null
                      ? `Rs. ${n.janAushadhiPackMrpInclGst} / ${n.janAushadhiPackUnits} ${n.packUnitLabel} (incl. GST)`
                      : 'No PMBJP benchmark attached'}
                  </p>
                  <p className="mpc-meta">
                    <strong>3-Layer Availability:</strong> Policy ({n.availabilityLayers?.inNlem ? 'NLEM' : 'Check EDL'}) · Tier ({n.availabilityLayers?.facilityFormularyTier || 'Unverified'}) · Live Stock (
                    <em>{n.availabilityLayers?.liveStockNotice || 'Unknown — verify at counter'}</em>)
                  </p>

                  <SourceProvenanceBlock source={n.source} evaluation={n.sourceEvaluation} locale={locale} />

                  <div className="mpc-actions">
                    <button
                      type="button"
                      className="mpc-btn mpc-btn--primary"
                      onClick={() => {
                        setSelectedNotificationId(n.id);
                        setActiveTab('compare');
                        setAnnouncement(`Loaded ${n.saltName} ${n.strength} for formulation & pack comparison.`);
                      }}
                    >
                      Compare Pack &amp; Overcharge
                    </button>
                    <button
                      type="button"
                      className="mpc-btn"
                      onClick={() => {
                        setSelectedNotificationId(n.id);
                        setReportJurisdiction(n.jurisdictionLabel);
                        setActiveTab('reports');
                      }}
                    >
                      Report Issue
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          <h2>Authorities, Statutory Rules, Fees &amp; Procedures</h2>
          <div className="mpc-grid">
            {snapshot.authorities.map((authItem) => (
              <article key={authItem.id} data-origin="official_record" className="mpc-card mpc-card--official">
                <div className="mpc-badges">
                  <span className="mpc-badge mpc-badge--neutral">{authItem.jurisdictionLabel}</span>
                  <span className="mpc-badge mpc-badge--neutral">Year: {authItem.schemeYear}</span>
                </div>
                <h3 style={{ margin: '0.25rem 0' }}>{authItem.authorityName}</h3>
                <SourceProvenanceBlock source={authItem.source} evaluation={authItem.sourceEvaluation} locale={locale} />
                <ul className="mpc-list">
                  {[...authItem.rules, ...(authItem.fees || []), ...authItem.procedures].map((entry, idx) => (
                    <li key={`${authItem.id}-item-${idx}`} className="mpc-meta">
                      • {entry.label}{' '}
                      {safeHttpUrl(entry.source?.sourceUrl) && (
                        <>
                          (
                          <a href={safeHttpUrl(entry.source.sourceUrl)} target="_blank" rel="noopener noreferrer">
                            Source
                          </a>
                          , verified {entry.source.verifiedAt})
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          <button
            type="button"
            className="mpc-btn"
            aria-expanded={showArchived}
            onClick={() => setShowArchived((v) => !v)}
          >
            {showArchived ? 'Hide' : 'Show'} Archived Notices (Superseded / Expired: {snapshot.archivedNotifications.length})
          </button>
          {showArchived && (
            <div className="mpc-grid" style={{ marginTop: '0.75rem' }}>
              {snapshot.archivedNotifications.map((arch) => (
                <article key={arch.id} className="mpc-card">
                  <div className="mpc-badges">
                    <span className="mpc-badge mpc-badge--danger">Archived: {arch.archivedBecause}</span>
                    <span className="mpc-badge mpc-badge--neutral">Year: {arch.schemeYear}</span>
                  </div>
                  <h3>
                    {arch.saltName} {arch.strength} ({arch.soNumber})
                  </h3>
                  <p className="mpc-meta">
                    Window: {arch.effectiveFrom} to {arch.effectiveTo || 'Superseded'} · Verified at {arch.source?.verifiedAt}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'compare' && (
        <div id={`${boardId}-panel-compare`} role="tabpanel" aria-labelledby={`${boardId}-tab-compare`}>
          <h2>Equivalent Formulation, Strength, Pack &amp; Overcharge Check</h2>
          <form onSubmit={runComparison} className="mpc-card mpc-card--official">
            <div className="mpc-filters" style={{ border: 'none', padding: 0 }}>
              <label className="mpc-field">
                <span>Reference Official Notification</span>
                <select
                  className="mpc-select"
                  value={selectedNotificationId}
                  onChange={(e) => setSelectedNotificationId(e.target.value)}
                >
                  {snapshot.currentNotifications.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.saltName} {n.strength} ({n.dosageForm}) — {n.jurisdictionLabel} [{n.schemeYear}]
                    </option>
                  ))}
                </select>
              </label>

              <label className="mpc-field">
                <span>Pack Salt on Strip (optional check)</span>
                <input
                  className="mpc-input"
                  value={cmpSalt}
                  onChange={(e) => setCmpSalt(e.target.value)}
                  placeholder={selectedNotification?.saltName || 'Leave blank to use selected'}
                />
              </label>

              <label className="mpc-field">
                <span>Pack Strength (optional check)</span>
                <input
                  className="mpc-input"
                  value={cmpStrength}
                  onChange={(e) => setCmpStrength(e.target.value)}
                  placeholder={selectedNotification?.strength || 'e.g. 10 mg or 650 mg'}
                />
              </label>

              <label className="mpc-field">
                <span>Pack Dosage Form (optional check)</span>
                <select
                  className="mpc-select"
                  value={cmpDosageForm}
                  onChange={(e) => setCmpDosageForm(e.target.value)}
                >
                  <option value="">Match selected ({selectedNotification?.dosageForm})</option>
                  {DOSAGE_FORMS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </label>

              <label className="mpc-field">
                <span>Combination Type</span>
                <select
                  className="mpc-select"
                  value={cmpCombination}
                  onChange={(e) => setCmpCombination(e.target.value)}
                >
                  <option value="">Match selected ({selectedNotification?.combinationType})</option>
                  <option value="single">single</option>
                  <option value="fdc">fdc</option>
                </select>
              </label>

              <label className="mpc-field">
                <span>Printed Pack MRP (Rs., incl. all taxes)</span>
                <input
                  type="number"
                  step="0.01"
                  className="mpc-input"
                  value={cmpPackMrp}
                  onChange={(e) => setCmpPackMrp(e.target.value)}
                />
              </label>

              <label className="mpc-field">
                <span>Printed Pack Units (e.g. 10 or 15)</span>
                <input
                  type="number"
                  step="1"
                  className="mpc-input"
                  value={cmpPackUnits}
                  onChange={(e) => setCmpPackUnits(e.target.value)}
                />
              </label>

              <label className="mpc-field">
                <span>Units Purchased (for cut-strip check)</span>
                <input
                  type="number"
                  step="1"
                  className="mpc-input"
                  value={cmpPurchasedUnits}
                  onChange={(e) => setCmpPurchasedUnits(e.target.value)}
                />
              </label>

              <label className="mpc-field">
                <span>Amount Charged on Bill (Rs.)</span>
                <input
                  type="number"
                  step="0.01"
                  className="mpc-input"
                  value={cmpCharged}
                  onChange={(e) => setCmpCharged(e.target.value)}
                />
              </label>
            </div>

            <div className="mpc-actions">
              <label style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                <input
                  type="checkbox"
                  checked={cmpExtraTax}
                  onChange={(e) => setCmpExtraTax(e.target.checked)}
                />
                <span>Pharmacy added extra GST on top of printed MRP</span>
              </label>
              <label style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                <input
                  type="checkbox"
                  checked={cmpTampered}
                  onChange={(e) => setCmpTampered(e.target.checked)}
                />
                <span>Printed MRP scratched, double-stickered, or missing</span>
              </label>
            </div>

            <label className="mpc-field" style={{ marginTop: '0.75rem' }}>
              <span>Non-sensitive question or observation (no OTP, Aadhaar, or substitution prompts)</span>
              <input
                className="mpc-input"
                value={cmpQueryText}
                onChange={(e) => setCmpQueryText(e.target.value)}
                placeholder="e.g. Compare 15-tablet strip against 10-tablet S.O. rate"
              />
            </label>

            <div className="mpc-actions">
              <button type="submit" className="mpc-btn mpc-btn--primary">
                Run Price &amp; Equivalence Check
              </button>
            </div>
          </form>

          {comparisonResult && (
            <section
              className={`mpc-card ${comparisonResult.ok ? 'mpc-card--official' : ''}`}
              aria-label="Comparison result"
              style={{ marginTop: '1rem' }}
            >
              {!comparisonResult.ok ? (
                <p role="alert" className="mpc-banner mpc-banner--danger">
                  {comparisonResult.error}
                </p>
              ) : (
                <>
                  <div className="mpc-badges">
                    <span className="mpc-badge mpc-badge--neutral">
                      Jurisdiction: {comparisonResult.jurisdictionLabel}
                    </span>
                    <span className="mpc-badge mpc-badge--neutral">Year: {comparisonResult.schemeYear}</span>
                    <span
                      className={badgeClass(
                        comparisonResult.equivalenceStatus === 'exact_match' ? 'current' : 'conflicting'
                      )}
                    >
                      Equivalence: {comparisonResult.equivalenceStatus}
                    </span>
                    <span className="mpc-badge mpc-badge--warn">Outcome Guaranteed: No</span>
                  </div>

                  {comparisonResult.clinicalAdviceRefused && (
                    <p role="alert" className="mpc-banner mpc-banner--danger">
                      {comparisonResult.clinicalBoundaryReasons?.join(' ')} {comparisonResult.nonClinicalNotice}
                    </p>
                  )}

                  {comparisonResult.verificationWarning && (
                    <p role="alert" className="mpc-banner mpc-banner--danger">
                      {comparisonResult.verificationWarning}
                    </p>
                  )}

                  {comparisonResult.equivalenceReasons?.length > 0 && (
                    <ul role="alert" className="mpc-banner mpc-banner--warn">
                      {comparisonResult.equivalenceReasons.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  )}

                  <p>
                    <strong>Printed Per-Unit MRP:</strong> Rs. {comparisonResult.printedPerUnitMrp} ·{' '}
                    <strong>Expected Pro-Rata Bill ({comparisonResult.purchasedUnits} unit(s)):</strong> Rs.{' '}
                    {comparisonResult.expectedProRataMrp} · <strong>Charged:</strong> Rs.{' '}
                    {comparisonResult.amountCharged} (Excess over printed pro-rata MRP: Rs.{' '}
                    {comparisonResult.retailExcessOverMrp})
                  </p>
                  {comparisonResult.ceilingAnalysis && (
                    <p>
                      <strong>NPPA Ceiling ({comparisonResult.ceilingAnalysis.soNumber}):</strong> Rs.{' '}
                      {comparisonResult.ceilingAnalysis.ceilingPricePerUnitExclGst}/unit excl. GST +{' '}
                      {comparisonResult.ceilingAnalysis.gstRatePercent}% GST = Rs.{' '}
                      {comparisonResult.ceilingAnalysis.ceilingPerUnitInclGst}/unit incl. GST (Normalized pack ceiling:
                      Rs. {comparisonResult.ceilingAnalysis.ceilingForPrintedPackInclGst}).{' '}
                      {comparisonResult.ceilingAnalysis.packNormalizationNote}
                    </p>
                  )}
                  {comparisonResult.janAushadhiReference && (
                    <p className="mpc-meta">
                      <strong>PMBJP Jan Aushadhi Reference:</strong> Rs.{' '}
                      {comparisonResult.janAushadhiReference.perUnitInclGst}/unit incl. GST —{' '}
                      {comparisonResult.janAushadhiReference.informationalNote}
                    </p>
                  )}
                  <p className="mpc-meta">
                    <strong>Discrepancy classification:</strong> {comparisonResult.primaryScenario} —{' '}
                    {comparisonResult.nonGuaranteeNotice}
                  </p>
                </>
              )}
            </section>
          )}
        </div>
      )}

      {activeTab === 'journey' && (
        <div id={`${boardId}-panel-journey`} role="tabpanel" aria-labelledby={`${boardId}-tab-journey`}>
          <h2>Plain-Language User Journey</h2>
          <ol className="mpc-list">
            {JOURNEY_STEPS.map((step) => (
              <li key={step.id} className="mpc-card mpc-card--official">
                <strong>{isPlain ? step.plainTitle : step.stdTitle}</strong>
                <p className="mpc-meta">{step.detail}</p>
                <p className="mpc-meta">
                  Source:{' '}
                  <a href={safeHttpUrl(step.sourceUrl)} target="_blank" rel="noopener noreferrer">
                    {step.sourceUrl}
                  </a>{' '}
                  (verified {step.verifiedAt})
                </p>
              </li>
            ))}
          </ol>

          <h2 style={{ marginTop: '1.25rem' }}>Source-Linked Pack &amp; Receipt Evidence Checklist</h2>
          <ul className="mpc-list">
            {DOCUMENT_CHECKLIST_ITEMS.map((item) => {
              const checked = progress.completedChecklistIds.includes(item.id);
              return (
                <li key={item.id} className="mpc-check-row">
                  <input
                    id={`${boardId}-${item.id}`}
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleChecklistItem(item.id)}
                  />
                  <label htmlFor={`${boardId}-${item.id}`}>
                    <strong>{isPlain ? item.plainTitle : item.title}</strong>
                    <div className="mpc-meta">
                      {item.detail} —{' '}
                      <a href={safeHttpUrl(item.sourceUrl)} target="_blank" rel="noopener noreferrer">
                        Official guidance
                      </a>{' '}
                      (verified {item.verifiedAt})
                    </div>
                  </label>
                </li>
              );
            })}
          </ul>

          <details open={!effectiveLowBandwidth} style={{ marginTop: '1rem' }}>
            <summary style={{ cursor: 'pointer', fontWeight: 700, padding: '0.4rem 0' }}>
              Contextual Civic Terminology ({CONTEXTUAL_TERMINOLOGY.length} terms)
            </summary>
            <div className="mpc-grid" style={{ marginTop: '0.6rem' }}>
              {CONTEXTUAL_TERMINOLOGY.map((term) => (
                <article key={term.term} className="mpc-card">
                  <h3 style={{ margin: '0 0 0.35rem 0', fontSize: '0.96rem' }}>{term.term}</h3>
                  <p className="mpc-meta">{term.plain}</p>
                  <p className="mpc-meta">
                    <a href={safeHttpUrl(term.sourceUrl)} target="_blank" rel="noopener noreferrer">
                      Source
                    </a>{' '}
                    · Verified {term.verifiedAt}
                  </p>
                </article>
              ))}
            </div>
          </details>
        </div>
      )}

      {activeTab === 'progress' && (
        <div id={`${boardId}-panel-progress`} role="tabpanel" aria-labelledby={`${boardId}-tab-progress`}>
          <h2>Private Progress Tracking &amp; Printable Evidence Summary</h2>
          <div className="mpc-card mpc-card--official">
            <div className="mpc-filters" style={{ border: 'none', padding: 0 }}>
              <label className="mpc-field">
                <span>Current Journey Stage</span>
                <select
                  className="mpc-select"
                  value={progress.stage}
                  onChange={(e) => updateProgress({ stage: e.target.value })}
                >
                  {JOURNEY_STAGES.map((st) => (
                    <option key={st} value={st}>
                      {STAGE_LABELS[st]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="mpc-field">
                <span>Preparation Status</span>
                <select
                  className="mpc-select"
                  value={progress.status}
                  onChange={(e) => updateProgress({ status: e.target.value })}
                >
                  {PROGRESS_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {PROGRESS_LABELS[st]}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="mpc-field" style={{ marginTop: '0.75rem' }}>
              <span>Private Notes (no OTPs, passwords, Aadhaar, ABHA, phone, email, or clinical info)</span>
              <textarea
                className="mpc-textarea"
                value={progress.notes}
                maxLength={800}
                onChange={(e) => updateProgress({ notes: e.target.value })}
                placeholder="Write non-identifying follow-up notes or store discrepancy reminder..."
              />
            </label>

            <div className="mpc-actions">
              <label style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
                <input
                  type="checkbox"
                  checked={Boolean(progress.consentGranted)}
                  onChange={(e) => handleConsentToggle(e.target.checked)}
                />
                <span>Save private progress on this device only (consent-gated)</span>
              </label>

              <button
                type="button"
                className="mpc-btn"
                onClick={() =>
                  downloadTextFile(
                    `medicine-price-draft-${selectedNotification?.id || 'local'}.json`,
                    exportMedicineDraftJson(progress, selectedNotification),
                    'application/json'
                  )
                }
              >
                Export Draft (.json)
              </button>

              <label className="mpc-btn" style={{ display: 'inline-flex', alignItems: 'center' }}>
                <span>Restore Draft (.json)</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleDraftImport}
                  style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }}
                />
              </label>

              <button
                type="button"
                className="mpc-btn mpc-btn--danger"
                onClick={() => {
                  deleteMedicinePriceProgress();
                  setProgress(createInitialProgress(selectedNotification));
                  setStorageNotice('Local progress deleted and reset.');
                }}
              >
                Delete Local Progress
              </button>
            </div>

            {storageNotice && (
              <p role="status" className="mpc-banner mpc-banner--info" style={{ marginTop: '0.75rem' }}>
                {storageNotice}
              </p>
            )}
            {draftWarning && (
              <p role="alert" className="mpc-banner mpc-banner--warn" style={{ marginTop: '0.75rem' }}>
                {draftWarning}
              </p>
            )}
          </div>

          <section className="mpc-card" style={{ marginTop: '1rem' }} aria-label="Printable evidence summary">
            <h3>Printable Evidence &amp; Request Summary</h3>
            <pre className="mpc-pre">{printableSummary}</pre>
            <div className="mpc-actions">
              <button type="button" className="mpc-btn mpc-btn--primary" onClick={handlePrintSummary}>
                Print Evidence Summary
              </button>
              <button
                type="button"
                className="mpc-btn"
                onClick={() =>
                  downloadTextFile('medicine-overcharge-evidence-summary.txt', printableSummary, 'text/plain;charset=utf-8')
                }
              >
                Download Summary (.txt)
              </button>
            </div>
          </section>
        </div>
      )}

      {activeTab === 'reports' && (
        <div id={`${boardId}-panel-reports`} role="tabpanel" aria-labelledby={`${boardId}-tab-reports`}>
          <section className="mpc-card mpc-card--report" data-origin="user_report">
            <div className="mpc-badges">
              <span className="mpc-badge mpc-badge--warn">User-Reported Data (Unverified)</span>
              <span className="mpc-badge mpc-badge--neutral">Privacy Threshold: Suppress &lt; 5</span>
            </div>
            <h2 style={{ marginTop: 0 }}>Community Overcharge &amp; Source Correction Aggregates</h2>
            <p className="mpc-meta">{aggregatesData.disclaimer}</p>
            {aggregatesData.aggregates?.length ? (
              <ul className="mpc-list">
                {aggregatesData.aggregates.map((agg, idx) => (
                  <li key={`${agg.jurisdictionLabel}-${agg.category}-${idx}`} className="mpc-meta">
                    • [{agg.jurisdictionLabel}] {REPORT_CATEGORY_LABELS[agg.category] || agg.category}:{' '}
                    <strong>{agg.countDisplay}</strong> ({agg.originLabel})
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mpc-meta">No aggregate user reports recorded yet.</p>
            )}
          </section>

          <form
            onSubmit={submitReport}
            className="mpc-card mpc-card--report"
            data-origin="user_report"
            style={{ marginTop: '1rem' }}
          >
            <h2 style={{ marginTop: 0 }}>Report Incorrect Entry, Overcharge Pattern, or Stale Link</h2>
            <p className="mpc-meta">
              Submissions enter a human verification queue and never modify official NPPA/EDL records automatically.
            </p>
            <div className="mpc-filters" style={{ border: 'none', padding: 0 }}>
              <label className="mpc-field">
                <span>Report Category</span>
                <select
                  className="mpc-select"
                  value={reportCategory}
                  onChange={(e) => setReportCategory(e.target.value)}
                >
                  {REPORT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {REPORT_CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="mpc-field">
                <span>Jurisdiction / State</span>
                <input
                  className="mpc-input"
                  value={reportJurisdiction}
                  onChange={(e) => setReportJurisdiction(e.target.value)}
                />
              </label>

              <label className="mpc-field">
                <span>Observed Date</span>
                <input
                  type="date"
                  className="mpc-input"
                  value={reportDate}
                  onChange={(e) => setReportDate(e.target.value)}
                />
              </label>

              <label className="mpc-field">
                <span>Official Source URL Reference (HTTPS)</span>
                <input
                  type="url"
                  className="mpc-input"
                  value={reportSourceUrl}
                  onChange={(e) => setReportSourceUrl(e.target.value)}
                />
              </label>
            </div>

            <label className="mpc-field" style={{ marginTop: '0.75rem' }}>
              <span>Non-identifying discrepancy details (minimum 10 characters; no PII or clinical prompts)</span>
              <textarea
                className="mpc-textarea"
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Describe the S.O. mismatch, broken .gov.in link, or pro-rata calculation discrepancy..."
              />
            </label>

            <div className="mpc-actions">
              <label style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
                <input
                  type="checkbox"
                  checked={reportConsent}
                  onChange={(e) => setReportConsent(e.target.checked)}
                />
                <span>Confirm zero OTPs, passwords, Aadhaar, ABHA, PAN, phone, or email included</span>
              </label>
              <button
                type="submit"
                className="mpc-btn mpc-btn--primary"
                disabled={!reportConsent || isOffline || reportBusy}
              >
                Submit for Human Review
              </button>
            </div>
            {reportStatusMsg && (
              <p role="status" className="mpc-banner mpc-banner--info" style={{ marginTop: '0.75rem' }}>
                {reportStatusMsg}
              </p>
            )}
          </form>

          {isAdmin && (
            <section className="mpc-card mpc-card--official" style={{ marginTop: '1rem' }} aria-label="Human verification queue">
              <h2 style={{ marginTop: 0 }}>Human Verification Queue (Admin Only)</h2>
              <button type="button" className="mpc-btn" disabled={queueBusy} onClick={loadVerificationQueue}>
                Load Pending Medicine Price Reports
              </button>
              {queueMsg && <p role="status" className="mpc-meta">{queueMsg}</p>}
              {queueItems.map((item) => (
                <fieldset key={item.id} disabled={queueBusy} style={{ marginTop: '0.75rem', padding: '0.75rem' }}>
                  <legend>
                    {item.id} · {item.category} · {item.jurisdictionLabel} [{item.schemeYear}] · Status: {item.status}
                  </legend>
                  <p className="mpc-meta">{item.details}</p>
                  <label className="mpc-field">
                    <span>Verification decision reason (min 5 chars)</span>
                    <input
                      className="mpc-input"
                      value={queueReasons[item.id] || ''}
                      onChange={(e) => setQueueReasons((prev) => ({ ...prev, [item.id]: e.target.value }))}
                    />
                  </label>
                  <div className="mpc-actions">
                    {REVIEW_DECISIONS.filter((d) => d !== 'pending_review').map((decision) => (
                      <button
                        key={decision}
                        type="button"
                        className="mpc-btn"
                        onClick={() => moderateQueueItem(item.id, decision)}
                      >
                        {decision}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ))}
            </section>
          )}

          <section className="mpc-card" style={{ marginTop: '1rem' }} aria-label="Auditable correction history">
            <h2 style={{ marginTop: 0 }}>Auditable Correction History ({correctionLedger.length})</h2>
            <ul className="mpc-list">
              {correctionLedger.map((entry) => (
                <li key={entry.id} className="mpc-meta">
                  <strong>{entry.timestamp}</strong> · <code>{entry.action}</code> · [{entry.jurisdictionLabel} ·{' '}
                  {entry.schemeYear}] · {entry.recordId}: {entry.summary}
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </section>
  );
}
