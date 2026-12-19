import { useCallback, useContext, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  FileWarning,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { LanguageContext } from '../context/LanguageContext.jsx';
import { SUPPORTED_LANGUAGES } from '../utils/languagePreference.js';
import {
  MUNICIPAL_AUTHORITIES,
  SUPPORTED_FINANCIAL_YEARS,
  TRADE_LICENCE_CATEGORIES,
  TRADE_SERVICE_TYPES,
} from '../data/tradeLicenceNocPlannerData.js';
import {
  getPlannerLanguageStatus,
  translatePlannerMessage,
} from '../data/tradeLicenceNocPlannerMessages.js';
import {
  ALLOWED_REPORT_TYPES,
  buildTradeLicencePlan,
  createCitizenReport,
  formatPrintableSummaryText,
  NOT_SPECIFIED_TEXT,
  REPORT_STATUSES,
  reviewCitizenReport,
} from '../services/tradeLicenceNocPlannerService.js';
import {
  clearPlannerState,
  exportPlannerStateJson,
  loadPlannerState,
  savePlannerState,
} from '../services/tradeLicenceNocPlannerStorage.js';
import { safeHttpUrl } from '../utils/safeContent.js';
import './TradeLicenceNocPlannerPage.css';

const TABS = [
  { id: 'journey', msgKey: 'tabs.journey' },
  { id: 'fees', msgKey: 'tabs.fees' },
  { id: 'checklist', msgKey: 'tabs.checklist' },
  { id: 'terminology', msgKey: 'tabs.terminology' },
  { id: 'summary', msgKey: 'tabs.summary' },
  { id: 'verification', msgKey: 'tabs.verification' },
];

const STATUS_BADGE_MAP = {
  active: { className: 'tlp-badge tlp-badge--official', msgKey: 'status.active' },
  expiring_soon: { className: 'tlp-badge tlp-badge--warn', msgKey: 'status.expiring_soon' },
  expired: { className: 'tlp-badge tlp-badge--danger', msgKey: 'status.expired' },
  stale_link: { className: 'tlp-badge tlp-badge--warn', msgKey: 'status.stale_link' },
  unavailable: { className: 'tlp-badge tlp-badge--danger', msgKey: 'status.unavailable' },
};

function detectLowBandwidthDefault() {
  if (typeof navigator !== 'undefined') {
    if (navigator.onLine === false) return true;
    if (navigator.connection?.saveData) return true;
  }
  return false;
}

function ProvenanceLine({ provenance, tr }) {
  if (!provenance) return null;
  const safeUrl = safeHttpUrl(provenance.sourceUrl);
  const badge = STATUS_BADGE_MAP[provenance.status] || STATUS_BADGE_MAP.active;
  return (
    <div className="tlp-provenance">
      <span className={badge.className}>{tr(badge.msgKey)}</span>
      <span>
        <strong>Source:</strong>{' '}
        {safeUrl ? (
          <a href={safeUrl} target="_blank" rel="noopener noreferrer">
            {provenance.sourceTitle} <ExternalLink size={12} aria-hidden="true" />
          </a>
        ) : (
          <span>{provenance.sourceTitle || NOT_SPECIFIED_TEXT}</span>
        )}
      </span>
      <span>
        <strong>Verified:</strong> {provenance.verificationTimestamp || NOT_SPECIFIED_TEXT}
      </span>
      {provenance.circularRef && provenance.circularRef !== NOT_SPECIFIED_TEXT && (
        <span>
          <strong>Ref:</strong> {provenance.circularRef}
        </span>
      )}
    </div>
  );
}

export default function TradeLicenceNocPlannerPage({
  initialAuthorities = MUNICIPAL_AUTHORITIES,
  initialTab = 'journey',
  initialLowBandwidth,
  storage,
  onPrint,
  allowModeratorPreview = false,
} = {}) {
  const langCtx = useContext(LanguageContext);
  const [localLanguage, setLocalLanguage] = useState(langCtx?.language || 'en');
  const language = langCtx?.language || localLanguage;
  const handleLanguageChange = (nextLang) => {
    setLocalLanguage(nextLang);
    langCtx?.setLanguage?.(nextLang);
  };

  const [localPlainLang, setLocalPlainLang] = useState(Boolean(langCtx?.isPlainLanguage ?? true));
  const isPlainLanguage = langCtx?.isPlainLanguage ?? localPlainLang;
  const togglePlainLanguage = () => {
    if (langCtx?.togglePlainLanguage) {
      langCtx.togglePlainLanguage();
    } else {
      setLocalPlainLang((p) => !p);
    }
  };

  const [lowBandwidth, setLowBandwidth] = useState(() =>
    initialLowBandwidth !== undefined ? Boolean(initialLowBandwidth) : detectLowBandwidthDefault()
  );

  const tr = useCallback((key) => translatePlannerMessage(language, key).text, [language]);
  const langStatus = useMemo(() => getPlannerLanguageStatus(language), [language]);

  const loaded = useMemo(() => loadPlannerState(storage), [storage]);
  const [consentGranted, setConsentGranted] = useState(() => Boolean(loaded.state.consentGranted));
  const [jurisdictionId, setJurisdictionId] = useState(() => {
    const savedId = loaded.state.jurisdictionId;
    return initialAuthorities.some((a) => a.jurisdictionId === savedId)
      ? savedId
      : initialAuthorities[0]?.jurisdictionId || 'IN-DL-MCD';
  });
  const [financialYear, setFinancialYear] = useState(() => loaded.state.financialYear || '2026-27');
  const [asOfDate, setAsOfDate] = useState('2026-11-20');
  const [serviceId, setServiceId] = useState(() => loaded.state.serviceId || 'renewal');
  const [categoryId, setCategoryId] = useState(() => loaded.state.categoryId || 'retail_general');
  const [areaSqFt, setAreaSqFt] = useState(() => String(loaded.state.areaSqFt ?? 250));
  const [motorHp, setMotorHp] = useState(() => String(loaded.state.motorHp ?? 0));
  const [hasCookingOrFlame, setHasCookingOrFlame] = useState(false);
  const [hasFoodHandling, setHasFoodHandling] = useState(false);
  const [hasHazardousMaterials, setHasHazardousMaterials] = useState(false);
  const [lateNightAfter11Pm, setLateNightAfter11Pm] = useState(false);
  const [generatesBiomedicalWaste, setGeneratesBiomedicalWaste] = useState(false);
  const [establishmentLabel, setEstablishmentLabel] = useState(() => loaded.state.establishmentLabel || '');
  const [wardLabel, setWardLabel] = useState(() => loaded.state.wardLabel || '');
  const [checkedDocs, setCheckedDocs] = useState(() => loaded.state.checkedDocs || {});

  const [citizenReports, setCitizenReports] = useState(() => loaded.state.citizenReports || []);
  const [correctionHistory, setCorrectionHistory] = useState(() => loaded.state.correctionHistory || []);
  const [activeTab, setActiveTab] = useState(initialTab);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [storageStatusMsg, setStorageStatusMsg] = useState(loaded.error || '');
  const [exportedJson, setExportedJson] = useState('');

  // Citizen report form state
  const [reportType, setReportType] = useState('fee_change');
  const [targetSection, setTargetSection] = useState('dated_fee_schedule');
  const [reportSummary, setReportSummary] = useState('');
  const [reportUrl, setReportUrl] = useState('');
  const [reportSourceDate, setReportSourceDate] = useState('');
  const [sourceUnavailableConfirmed, setSourceUnavailableConfirmed] = useState(false);
  const [reportErrors, setReportErrors] = useState([]);
  const [reportSuccess, setReportSuccess] = useState('');

  // Human reviewer preview state (strictly separated from official rules)
  const [reviewerRole, setReviewerRole] = useState(allowModeratorPreview ? 'moderator' : 'citizen');
  const [reviewNoteDraft, setReviewNoteDraft] = useState('');
  const [queueFeedback, setQueueFeedback] = useState('');

  const tabRefs = useRef([]);

  const plan = useMemo(
    () =>
      buildTradeLicencePlan(
        {
          jurisdictionId,
          financialYear,
          asOfDate,
          serviceId,
          categoryId,
          areaSqFt,
          motorHp,
          hasCookingOrFlame,
          hasFoodHandling,
          hasHazardousMaterials,
          lateNightAfter11Pm,
          generatesBiomedicalWaste,
          establishmentLabel,
          wardLabel,
        },
        { authorities: initialAuthorities }
      ),
    [
      jurisdictionId,
      financialYear,
      asOfDate,
      serviceId,
      categoryId,
      areaSqFt,
      motorHp,
      hasCookingOrFlame,
      hasFoodHandling,
      hasHazardousMaterials,
      lateNightAfter11Pm,
      generatesBiomedicalWaste,
      establishmentLabel,
      wardLabel,
      initialAuthorities,
    ]
  );

  const printableText = useMemo(
    () => formatPrintableSummaryText(plan, checkedDocs, establishmentLabel),
    [plan, checkedDocs, establishmentLabel]
  );

  const handleTabKeyDown = (e, index) => {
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
  };

  const toggleDocTick = (docId) => {
    setCheckedDocs((prev) => {
      const next = { ...prev, [docId]: !prev[docId] };
      setLiveAnnouncement(`Checklist updated for ${docId}.`);
      return next;
    });
  };

  const handleSaveProgress = () => {
    const res = savePlannerState(
      {
        consentGranted,
        jurisdictionId,
        financialYear,
        serviceId,
        categoryId,
        areaSqFt,
        motorHp,
        establishmentLabel,
        wardLabel,
        checkedDocs,
        citizenReports,
        correctionHistory,
      },
      storage,
      { hasConsent: consentGranted }
    );
    if (!res.ok) {
      setStorageStatusMsg(res.error);
      setLiveAnnouncement(res.error);
      return;
    }
    setStorageStatusMsg('Progress saved locally on this device only.');
    setLiveAnnouncement('Progress saved locally on this device.');
  };

  const handleClearProgress = () => {
    const reset = clearPlannerState(storage);
    setConsentGranted(false);
    setCheckedDocs(reset.checkedDocs);
    setEstablishmentLabel('');
    setWardLabel('');
    setExportedJson('');
    setStorageStatusMsg('Cleared all saved local planner progress from this browser.');
    setLiveAnnouncement('Local planner progress cleared.');
  };

  const handleExportProgress = () => {
    const json = exportPlannerStateJson({
      jurisdictionId,
      financialYear,
      serviceId,
      categoryId,
      establishmentLabel,
      wardLabel,
      checkedDocs,
      citizenReports,
      correctionHistory,
    });
    setExportedJson(json);
    setLiveAnnouncement('Exported device-only JSON snapshot.');
  };

  const handleCopySummary = async () => {
    try {
      await navigator?.clipboard?.writeText?.(printableText);
      setLiveAnnouncement('Printable plain-text summary copied to clipboard.');
    } catch {
      setLiveAnnouncement('Copy failed; use the summary text box or Print button.');
    }
  };

  const handlePrintClick = () => {
    if (typeof onPrint === 'function') {
      onPrint(printableText);
    } else if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  const handleSubmitReport = (e) => {
    e.preventDefault();
    setReportErrors([]);
    setReportSuccess('');
    const created = createCitizenReport({
      jurisdictionId,
      financialYear,
      reportType,
      targetSection,
      summary: reportSummary,
      officialSourceUrl: reportUrl,
      sourceDate: reportSourceDate,
      sourceUnavailableConfirmed,
    });
    if (!created.ok) {
      setReportErrors(created.errors);
      setLiveAnnouncement('Report validation failed. Review error messages.');
      return;
    }
    const nextReports = [created.report, ...citizenReports];
    setCitizenReports(nextReports);
    setReportSummary('');
    setReportUrl('');
    setReportSourceDate('');
    setSourceUnavailableConfirmed(false);
    setReportSuccess(
      `Report ${created.report.reportId} added to the unverified Human Verification Queue. Verified official rules were not modified.`
    );
    setLiveAnnouncement('Report submitted to human verification queue.');
    if (consentGranted) {
      savePlannerState(
        {
          consentGranted,
          jurisdictionId,
          financialYear,
          serviceId,
          categoryId,
          areaSqFt,
          motorHp,
          establishmentLabel,
          wardLabel,
          checkedDocs,
          citizenReports: nextReports,
          correctionHistory,
        },
        storage,
        { hasConsent: true }
      );
    }
  };

  const handleQueueDecision = (reportId, decision) => {
    setQueueFeedback('');
    const result = reviewCitizenReport({
      reports: citizenReports,
      correctionHistory,
      reportId,
      decision,
      reviewerId: 'local-moderator',
      reviewerRole,
      reviewNote: reviewNoteDraft,
    });
    if (!result.ok) {
      setQueueFeedback(result.error);
      setLiveAnnouncement(result.error);
      return;
    }
    setCitizenReports(result.reports);
    setCorrectionHistory(result.correctionHistory);
    setReviewNoteDraft('');
    setQueueFeedback(`Recorded audit entry ${result.auditEntry.auditId} (${decision}).`);
    setLiveAnnouncement(`Verification decision recorded: ${decision}.`);
  };

  const completedChecklistCount = plan.checklist.allItems.filter(
    (item) => checkedDocs[item.docId]
  ).length;

  return (
    <main
      id="tlp-main"
      className={`tlp-page${lowBandwidth ? ' tlp-low-bandwidth' : ''}`}
      aria-label="Municipal Trade Licence Renewal and NOC Dependency Planner"
    >
      <a href="#tlp-workspace" className="tlp-skip-link tlp-no-print">
        Skip to planner workspace
      </a>

      <div className="sr-only" role="status" aria-live="polite">
        {liveAnnouncement}
      </div>

      {/* Header & Accessibility / Language / Low-Bandwidth Controls */}
      <header className="tlp-card tlp-header">
        <p className="tlp-eyebrow">{tr('header.eyebrow')}</p>
        <h1 className="tlp-title">{tr('header.title')}</h1>
        <p className="tlp-subtitle">{tr('header.subtitle')}</p>

        <div className="tlp-toolbar tlp-no-print">
          <span className="tlp-badge tlp-badge--official">
            <ShieldCheck size={14} aria-hidden="true" /> {tr('badge.verifiedOfficial')}
          </span>
          {lowBandwidth && (
            <span className="tlp-badge tlp-badge--neutral">
              <WifiOff size={14} aria-hidden="true" /> {tr('badge.lowBandwidth')}
            </span>
          )}

          <label className="tlp-checkbox-label" htmlFor="tlp-lang-select">
            <span>{tr('controls.language')}:</span>
            <select
              id="tlp-lang-select"
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value)}
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.native} ({lang.label})
                </option>
              ))}
            </select>
          </label>

          <button
            id="tlp-plain-lang-btn"
            type="button"
            className="tlp-btn"
            aria-pressed={isPlainLanguage}
            onClick={togglePlainLanguage}
          >
            {tr('controls.plainLanguage')}: {isPlainLanguage ? 'ON' : 'OFF'}
          </button>

          <button
            id="tlp-low-bandwidth-btn"
            type="button"
            className="tlp-btn"
            aria-pressed={lowBandwidth}
            onClick={() => setLowBandwidth((prev) => !prev)}
          >
            {tr('controls.lowBandwidth')}: {lowBandwidth ? 'ON' : 'OFF'}
          </button>
        </div>
      </header>

      {/* Multilingual Fallback Notice */}
      {langStatus.isPartialFallback && (
        <div className="tlp-banner tlp-banner--info" role="note">
          {tr('fallback.notice')} ({langStatus.translatedKeys}/{langStatus.totalKeys} UI keys localized).
        </div>
      )}

      {/* Low-Bandwidth / Offline Banner */}
      {lowBandwidth && (
        <div className="tlp-banner tlp-banner--info" role="status">
          <strong>{tr('badge.lowBandwidth')}:</strong> {tr('offline.banner')}
        </div>
      )}

      {/* Non-Guarantee & Privacy-by-Default Banners */}
      <div className="tlp-banner tlp-banner--disclaimer" role="note">
        <strong>Important Notice:</strong> {tr('disclaimer.nonGuarantee')}{' '}
        {plan.nonGuaranteeNotice.legalCaveat}
      </div>
      <div className="tlp-banner tlp-banner--privacy" role="note">
        <strong>Privacy-by-Default:</strong> {tr('privacy.banner')}
      </div>

      {/* Jurisdiction & Financial/Scheme Year Visibility Strip (Always visible wherever results depend on them) */}
      <section
        className="tlp-context-strip"
        aria-label="Active jurisdiction and financial year context"
      >
        <div>
          <strong>Jurisdiction:</strong> {plan.authority.authorityName} ({plan.authority.city},{' '}
          {plan.authority.state}) <code>{plan.jurisdictionId}</code>
        </div>
        <div>
          <strong>Financial / Scheme Year:</strong> FY {plan.financialYear} (As of {plan.asOfDate})
        </div>
        <div>
          <strong>Source Freshness:</strong>{' '}
          <span
            className={
              (STATUS_BADGE_MAP[plan.authorityProvenance.status] || STATUS_BADGE_MAP.active)
                .className
            }
          >
            {tr((STATUS_BADGE_MAP[plan.authorityProvenance.status] || STATUS_BADGE_MAP.active).msgKey)}
          </span>
        </div>
      </section>

      {/* Planner Parameters Form */}
      <section id="tlp-workspace" className="tlp-card tlp-no-print" aria-label="Trade licence parameters">
        <div className="tlp-form-grid">
          <div className="tlp-field">
            <label htmlFor="tlp-jurisdiction">{tr('controls.jurisdiction')}</label>
            <select
              id="tlp-jurisdiction"
              value={jurisdictionId}
              onChange={(e) => setJurisdictionId(e.target.value)}
            >
              {initialAuthorities.map((auth) => (
                <option key={auth.jurisdictionId} value={auth.jurisdictionId}>
                  {auth.city} — {auth.authorityName}
                </option>
              ))}
            </select>
          </div>

          <div className="tlp-field">
            <label htmlFor="tlp-fy">{tr('controls.financialYear')}</label>
            <select
              id="tlp-fy"
              value={financialYear}
              onChange={(e) => setFinancialYear(e.target.value)}
            >
              {SUPPORTED_FINANCIAL_YEARS.map((fy) => (
                <option key={fy} value={fy}>
                  FY {fy}
                </option>
              ))}
            </select>
          </div>

          <div className="tlp-field">
            <label htmlFor="tlp-as-of">{tr('controls.asOfDate')}</label>
            <input
              id="tlp-as-of"
              type="date"
              value={asOfDate}
              onChange={(e) => setAsOfDate(e.target.value)}
            />
          </div>

          <div className="tlp-field">
            <label htmlFor="tlp-service">{tr('controls.serviceType')}</label>
            <select
              id="tlp-service"
              value={serviceId}
              onChange={(e) => setServiceId(e.target.value)}
            >
              {TRADE_SERVICE_TYPES.map((svc) => (
                <option key={svc.serviceId} value={svc.serviceId}>
                  {isPlainLanguage ? svc.plainLabel : svc.label}
                </option>
              ))}
            </select>
          </div>

          <div className="tlp-field">
            <label htmlFor="tlp-category">{tr('controls.tradeCategory')}</label>
            <select
              id="tlp-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              {TRADE_LICENCE_CATEGORIES.map((cat) => (
                <option key={cat.categoryId} value={cat.categoryId}>
                  {isPlainLanguage ? cat.plainLabel : cat.label}
                </option>
              ))}
            </select>
          </div>

          <div className="tlp-field">
            <label htmlFor="tlp-area">{tr('controls.areaSqFt')}</label>
            <input
              id="tlp-area"
              type="number"
              min="1"
              max="1000000"
              value={areaSqFt}
              onChange={(e) => setAreaSqFt(e.target.value)}
            />
          </div>

          <div className="tlp-field">
            <label htmlFor="tlp-hp">{tr('controls.motorHp')}</label>
            <input
              id="tlp-hp"
              type="number"
              min="0"
              max="10000"
              step="0.5"
              value={motorHp}
              onChange={(e) => setMotorHp(e.target.value)}
            />
          </div>
        </div>

        <div className="tlp-checkbox-row" role="group" aria-label="Operational NOC triggers">
          <label className="tlp-checkbox-label">
            <input
              type="checkbox"
              checked={hasCookingOrFlame}
              onChange={(e) => setHasCookingOrFlame(e.target.checked)}
            />
            <span>Open flame / commercial kitchen cooking</span>
          </label>
          <label className="tlp-checkbox-label">
            <input
              type="checkbox"
              checked={hasFoodHandling}
              onChange={(e) => setHasFoodHandling(e.target.checked)}
            />
            <span>Handles, stores, or serves food</span>
          </label>
          <label className="tlp-checkbox-label">
            <input
              type="checkbox"
              checked={hasHazardousMaterials}
              onChange={(e) => setHasHazardousMaterials(e.target.checked)}
            />
            <span>Stores LPG, solvents, chemicals, or flammable goods</span>
          </label>
          <label className="tlp-checkbox-label">
            <input
              type="checkbox"
              checked={lateNightAfter11Pm}
              onChange={(e) => setLateNightAfter11Pm(e.target.checked)}
            />
            <span>Operates past 11:00 PM / dine-in seating</span>
          </label>
          <label className="tlp-checkbox-label">
            <input
              type="checkbox"
              checked={generatesBiomedicalWaste}
              onChange={(e) => setGeneratesBiomedicalWaste(e.target.checked)}
            />
            <span>Clinic / generates bio-medical or sharps waste</span>
          </label>
        </div>
      </section>

      {/* Validation Errors */}
      {!plan.validation.valid && (
        <div className="tlp-banner tlp-banner--alert" role="alert">
          <strong>Parameter boundary warning:</strong>
          <ul>
            {plan.validation.errors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Unavailable Service / Expired Source / Stale Link Explicit Alerts */}
      {(plan.service.isUnavailable ||
        plan.authorityProvenance.isExpired ||
        plan.authorityProvenance.isStaleLink) && (
        <div className="tlp-banner tlp-banner--alert" role="alert">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, flexWrap: 'wrap' }}>
            <AlertTriangle size={16} aria-hidden="true" />
            <span>Service / Source Reliability Notice</span>
            {plan.service.isUnavailable && (
              <span className="tlp-badge tlp-badge--danger">{tr('status.unavailable')}</span>
            )}
          </div>
          {plan.service.isUnavailable && <p>{plan.service.unavailableReason}</p>}
          {plan.authorityProvenance.warnings.map((w) => (
            <p key={w} style={{ margin: '0.25rem 0 0' }}>
              {w}
            </p>
          ))}
        </div>
      )}

      {/* Keyboard-Navigable Stage Tabs */}
      <div
        className="tlp-tabs tlp-no-print"
        role="tablist"
        aria-label="Trade licence and NOC workflow stages"
      >
        {TABS.map((tab, index) => (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            id={`tlp-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`tlp-panel-${tab.id}`}
            tabIndex={activeTab === tab.id ? 0 : -1}
            className="tlp-tab"
            onClick={() => setActiveTab(tab.id)}
            onKeyDown={(e) => handleTabKeyDown(e, index)}
          >
            {tr(tab.msgKey)}
          </button>
        ))}
      </div>

      {/* Tab 1: Plain-Language Journey & Multi-Department NOC Dependency Plan */}
      <section
        id="tlp-panel-journey"
        role="tabpanel"
        aria-labelledby="tlp-tab-journey"
        hidden={activeTab !== 'journey'}
        className="tlp-card"
      >
        <h2>
          Official Workflow &amp; Multi-Department NOC Dependency Chain (FY {plan.financialYear})
        </h2>
        <p>
          <strong>Governing Act:</strong> {plan.authority.statutoryAct} ·{' '}
          <strong>City Schedule:</strong> {plan.category.cityScheduleLabel}
        </p>
        <p>
          <strong>Turnaround Reference:</strong> {plan.authority.processingEstimateDays}
        </p>
        <ProvenanceLine provenance={plan.authorityProvenance} tr={tr} />

        <h3 style={{ marginTop: '1.25rem' }}>
          Required Pre-Filing &amp; Parallel NOC Dependencies ({plan.nocPlan.triggeredNocs.length})
        </h3>
        <ol className="tlp-list">
          {plan.nocPlan.triggeredNocs.map((noc) => (
            <li key={noc.nocId} className="tlp-item">
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                <strong>
                  Step {noc.stepOrder}: {noc.clearanceName}
                </strong>
                <span className="tlp-badge tlp-badge--official">{noc.departmentName}</span>
              </div>
              <p style={{ margin: '0.4rem 0' }}>
                {isPlainLanguage ? noc.plainExplanation : noc.triggerReason}
              </p>
              <p style={{ margin: '0.25rem 0', fontSize: '0.88rem' }}>
                <strong>Trigger:</strong> {noc.triggerReason}
                {noc.dependsOn.length > 0 ? ` · Depends on: ${noc.dependsOn.join(', ')}` : ''}
              </p>
              {noc.jurisdictionNote && (
                <p style={{ margin: '0.25rem 0', fontSize: '0.88rem' }}>
                  <strong>City Rule ({plan.authority.city}):</strong> {noc.jurisdictionNote}
                </p>
              )}
              <ProvenanceLine provenance={noc.provenance} tr={tr} />
            </li>
          ))}
        </ol>

        {plan.nocPlan.notTriggeredNocs.length > 0 && (
          <details style={{ marginTop: '1rem' }}>
            <summary>
              Other Department NOCs Not Triggered by Current Inputs ({plan.nocPlan.notTriggeredNocs.length})
            </summary>
            <ul className="tlp-list" style={{ marginTop: '0.65rem' }}>
              {plan.nocPlan.notTriggeredNocs.map((noc) => (
                <li key={noc.nocId} className="tlp-item">
                  <strong>{noc.clearanceName}</strong> ({noc.departmentName}) — {noc.triggerReason}
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      {/* Tab 2: Dated Fees, Changed Notices, Missing Data & Conflicting Rules */}
      <section
        id="tlp-panel-fees"
        role="tabpanel"
        aria-labelledby="tlp-tab-fees"
        hidden={activeTab !== 'fees'}
        className="tlp-card"
      >
        <h2>
          Dated Fee Assessment &amp; Renewal Window ({plan.authority.city} · FY {plan.financialYear})
        </h2>
        <div className="tlp-item" style={{ marginBottom: '1rem' }}>
          <p>
            <strong>Renewal Window Status:</strong> {plan.feeEvaluation.windowDetail}
          </p>
          <p>
            <strong>Fee Assessment:</strong> {plan.feeEvaluation.displayAmount}
          </p>
          <p>
            <strong>Amendment Fee Note:</strong> {plan.feeEvaluation.amendmentFeeNote}
          </p>
          <p>
            <strong>Late Penalty Rule:</strong> {plan.feeEvaluation.latePenaltyRule}
          </p>
          <ProvenanceLine provenance={plan.feeEvaluation.provenance} tr={tr} />
        </div>

        <h3>Changed Notices, Conflicting Rules &amp; Missing Data</h3>
        {plan.advisories.missingDataFlags.length > 0 && (
          <div className="tlp-banner tlp-banner--alert" role="note">
            <strong>Missing / Unavailable Data Disclosures:</strong>
            <ul>
              {plan.advisories.missingDataFlags.map((flag) => (
                <li key={flag}>{flag}</li>
              ))}
            </ul>
          </div>
        )}

        {plan.advisories.conflictingRules.map((conflict) => (
          <article key={conflict.noticeId} className="tlp-item" style={{ marginBottom: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700 }}>
              <FileWarning size={16} aria-hidden="true" />
              <span>{conflict.title}</span>
            </div>
            <div className="tlp-conflict-grid">
              <div className="tlp-banner tlp-banner--info" style={{ margin: 0 }}>
                <strong>{conflict.sourceA.label}:</strong> {conflict.sourceA.claim}
              </div>
              <div className="tlp-banner tlp-banner--disclaimer" style={{ margin: 0 }}>
                <strong>{conflict.sourceB.label}:</strong> {conflict.sourceB.claim}
              </div>
            </div>
            <p>
              <strong>Safe Action:</strong> {conflict.resolutionNote}
            </p>
            <ProvenanceLine provenance={conflict.provenance} tr={tr} />
          </article>
        ))}

        {plan.advisories.changedNotices.map((notice) => (
          <article key={notice.noticeId} className="tlp-item" style={{ marginBottom: '0.75rem' }}>
            <strong>Changed Circular: {notice.title}</strong>
            <p style={{ margin: '0.35rem 0' }}>
              <strong>Previous expectation:</strong> {notice.previousRule}
            </p>
            <p style={{ margin: '0.35rem 0' }}>
              <strong>Current rule:</strong> {notice.currentRule}
            </p>
            <ProvenanceLine provenance={notice.provenance} tr={tr} />
          </article>
        ))}

        {plan.advisories.staleLinkNotices.map((stale) => (
          <article key={stale.noticeId} className="tlp-item">
            <strong>Stale Portal Link Alert: {stale.title}</strong>
            <p>{stale.resolutionNote}</p>
            <ProvenanceLine provenance={stale.provenance} tr={tr} />
          </article>
        ))}
      </section>

      {/* Tab 3: Document Checklist */}
      <section
        id="tlp-panel-checklist"
        role="tabpanel"
        aria-labelledby="tlp-tab-checklist"
        hidden={activeTab !== 'checklist'}
        className="tlp-card"
      >
        <h2>
          Document Readiness Checklist ({completedChecklistCount}/{plan.checklist.allItems.length} Checked)
        </h2>
        <p className="tlp-subtitle">
          Do not upload files here. Use this checklist to prepare originals/PDFs for the official{' '}
          {plan.authority.portalName}.
        </p>
        <ul className="tlp-list">
          {plan.checklist.allItems.map((doc) => (
            <li key={doc.docId} className="tlp-item">
              <label className="tlp-checkbox-label">
                <input
                  type="checkbox"
                  checked={Boolean(checkedDocs[doc.docId])}
                  onChange={() => toggleDocTick(doc.docId)}
                />
                <span>
                  <strong>[{doc.requirementLevel.toUpperCase()}]</strong> {doc.title}
                </span>
              </label>
              <p style={{ margin: '0.35rem 0 0 1.5rem', fontSize: '0.9rem' }}>{doc.plainHint}</p>
              <div style={{ marginLeft: '1.5rem' }}>
                <ProvenanceLine provenance={doc.provenance} tr={tr} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Tab 4: Contextual Terminology */}
      <section
        id="tlp-panel-terminology"
        role="tabpanel"
        aria-labelledby="tlp-tab-terminology"
        hidden={activeTab !== 'terminology'}
        className="tlp-card"
      >
        <h2>Contextual Municipal &amp; NOC Terminology</h2>
        <ul className="tlp-list">
          {plan.terminology.map((item) => (
            <li key={item.termId} className="tlp-item">
              <strong>{item.term}</strong>{' '}
              <span className="tlp-badge tlp-badge--neutral">{item.jurisdictionContext}</span>
              <p style={{ margin: '0.4rem 0' }}>
                <strong>Plain language:</strong> {item.plainLanguage}
              </p>
              <p style={{ margin: '0.25rem 0', fontSize: '0.9rem' }}>
                <strong>Statutory meaning:</strong> {item.legalMeaning}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* Tab 5: Private Device-Only Progress & Printable Evidence/Request Summary */}
      <section
        id="tlp-panel-summary"
        role="tabpanel"
        aria-labelledby="tlp-tab-summary"
        hidden={activeTab !== 'summary'}
        className="tlp-card"
      >
        <h2>{tr('progress.heading')}</h2>
        <div className="tlp-no-print">
          <div className="tlp-form-grid" style={{ marginBottom: '0.75rem' }}>
            <div className="tlp-field">
              <label htmlFor="tlp-est-label">Establishment Nickname (No PAN/GSTIN/Phone)</label>
              <input
                id="tlp-est-label"
                type="text"
                maxLength={80}
                placeholder="e.g., Main Market Bakery Unit"
                value={establishmentLabel}
                onChange={(e) => setEstablishmentLabel(e.target.value)}
              />
            </div>
            <div className="tlp-field">
              <label htmlFor="tlp-ward-label">Municipal Ward / Zone Label</label>
              <input
                id="tlp-ward-label"
                type="text"
                maxLength={60}
                placeholder="e.g., Ward 14 South Zone"
                value={wardLabel}
                onChange={(e) => setWardLabel(e.target.value)}
              />
            </div>
          </div>

          <label className="tlp-checkbox-label" style={{ marginBottom: '0.75rem' }}>
            <input
              type="checkbox"
              checked={consentGranted}
              onChange={(e) => setConsentGranted(e.target.checked)}
            />
            <span>{tr('progress.consentRequired')}</span>
          </label>

          <div className="tlp-toolbar">
            <button type="button" className="tlp-btn tlp-btn--primary" onClick={handleSaveProgress}>
              <ClipboardCheck size={15} aria-hidden="true" /> {tr('progress.save')}
            </button>
            <button type="button" className="tlp-btn" onClick={handleExportProgress}>
              <Download size={15} aria-hidden="true" /> {tr('progress.export')}
            </button>
            <button type="button" className="tlp-btn tlp-btn--danger" onClick={handleClearProgress}>
              <Trash2 size={15} aria-hidden="true" /> {tr('progress.clear')}
            </button>
            <button type="button" className="tlp-btn" onClick={handlePrintClick}>
              <Printer size={15} aria-hidden="true" /> {tr('summary.print')}
            </button>
            <button type="button" className="tlp-btn" onClick={handleCopySummary}>
              <Copy size={15} aria-hidden="true" /> {tr('summary.copy')}
            </button>
          </div>

          {storageStatusMsg && (
            <p role="status" style={{ marginTop: '0.65rem', fontWeight: 600 }}>
              {storageStatusMsg}
            </p>
          )}
          {exportedJson && (
            <pre className="tlp-pre" aria-label="Exported progress JSON">
              {exportedJson}
            </pre>
          )}
        </div>

        <h3 style={{ marginTop: '1.25rem' }}>Printable Evidence &amp; Pre-Filing Request Summary</h3>
        <pre className="tlp-pre" aria-label="Printable trade licence and NOC summary">
          {printableText}
        </pre>
      </section>

      {/* Tab 6: Separate User Reports & Human Verification Queue */}
      <section
        id="tlp-panel-verification"
        role="tabpanel"
        aria-labelledby="tlp-tab-verification"
        hidden={activeTab !== 'verification'}
        className="tlp-card"
      >
        <div className="tlp-banner tlp-banner--disclaimer" role="note">
          <span className="tlp-badge tlp-badge--unverified">{tr('badge.unverifiedReport')}</span>{' '}
          {tr('queue.officialSeparation')}
        </div>

        <h2>{tr('report.heading')}</h2>
        <form onSubmit={handleSubmitReport} className="tlp-no-print">
          <div className="tlp-form-grid">
            <div className="tlp-field">
              <label htmlFor="tlp-report-type">Report Category</label>
              <select
                id="tlp-report-type"
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
              >
                {ALLOWED_REPORT_TYPES.map((rt) => (
                  <option key={rt} value={rt}>
                    {rt}
                  </option>
                ))}
              </select>
            </div>
            <div className="tlp-field">
              <label htmlFor="tlp-report-section">Affected Section / NOC</label>
              <input
                id="tlp-report-section"
                type="text"
                value={targetSection}
                onChange={(e) => setTargetSection(e.target.value)}
              />
            </div>
            <div className="tlp-field">
              <label htmlFor="tlp-report-url">Official Source URL (.gov.in / .nic.in HTTPS)</label>
              <input
                id="tlp-report-url"
                type="url"
                placeholder="https://mcdonline.nic.in/..."
                value={reportUrl}
                onChange={(e) => setReportUrl(e.target.value)}
              />
            </div>
            <div className="tlp-field">
              <label htmlFor="tlp-report-date">Official Circular Date</label>
              <input
                id="tlp-report-date"
                type="date"
                value={reportSourceDate}
                onChange={(e) => setReportSourceDate(e.target.value)}
              />
            </div>
          </div>

          <div className="tlp-field" style={{ marginTop: '0.75rem' }}>
            <label htmlFor="tlp-report-summary">
              Describe the error, fee change, or stale link (No OTPs, passwords, or personal IDs)
            </label>
            <textarea
              id="tlp-report-summary"
              rows={3}
              value={reportSummary}
              onChange={(e) => setReportSummary(e.target.value)}
            />
          </div>

          <label className="tlp-checkbox-label" style={{ margin: '0.65rem 0' }}>
            <input
              type="checkbox"
              checked={sourceUnavailableConfirmed}
              onChange={(e) => setSourceUnavailableConfirmed(e.target.checked)}
            />
            <span>No official circular URL is published online yet (coverage/availability gap)</span>
          </label>

          {reportErrors.length > 0 && (
            <div className="tlp-banner tlp-banner--alert" role="alert">
              <ul>
                {reportErrors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {reportSuccess && (
            <div className="tlp-banner tlp-banner--official" role="status">
              <CheckCircle2 size={15} aria-hidden="true" /> {reportSuccess}
            </div>
          )}

          <button type="submit" className="tlp-btn tlp-btn--primary">
            <ShieldAlert size={15} aria-hidden="true" /> {tr('report.submit')}
          </button>
        </form>

        <hr style={{ margin: '1.5rem 0' }} />

        <h2>{tr('queue.heading')}</h2>
        <div className="tlp-toolbar tlp-no-print" style={{ marginBottom: '0.75rem' }}>
          <label className="tlp-checkbox-label" htmlFor="tlp-reviewer-role">
            <span>Queue Role View:</span>
            <select
              id="tlp-reviewer-role"
              value={reviewerRole}
              onChange={(e) => setReviewerRole(e.target.value)}
            >
              <option value="citizen">Citizen (Read-Only)</option>
              <option value="moderator">Human Reviewer (Moderator)</option>
            </select>
          </label>
          {reviewerRole === 'moderator' && (
            <input
              type="text"
              aria-label="Reviewer verification note"
              placeholder="Optional circular verification note"
              value={reviewNoteDraft}
              onChange={(e) => setReviewNoteDraft(e.target.value)}
              style={{ padding: '0.4rem 0.6rem', border: '1px solid #94a3b8', borderRadius: '0.35rem' }}
            />
          )}
        </div>

        {queueFeedback && (
          <p role="status" style={{ fontWeight: 600 }}>
            {queueFeedback}
          </p>
        )}

        {citizenReports.length === 0 ? (
          <p className="tlp-subtitle">No unverified citizen reports queued yet.</p>
        ) : (
          <ul className="tlp-list">
            {citizenReports.map((rpt) => (
              <li key={rpt.reportId} className="tlp-item">
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <strong>
                    {rpt.jurisdictionId} · FY {rpt.financialYear} ({rpt.reportType})
                  </strong>
                  <span className="tlp-badge tlp-badge--unverified">
                    {rpt.sourceLayer} · {rpt.status}
                  </span>
                </div>
                <p style={{ margin: '0.35rem 0' }}>{rpt.summary}</p>
                <p style={{ margin: '0.2rem 0', fontSize: '0.84rem' }}>
                  Source: {rpt.officialSourceUrl || 'Coverage gap (no official URL)'}{' '}
                  {rpt.sourceDate ? `(${rpt.sourceDate})` : ''}
                </p>
                {reviewerRole === 'moderator' && rpt.status === REPORT_STATUSES.PENDING_REVIEW && (
                  <div className="tlp-toolbar">
                    <button
                      type="button"
                      className="tlp-btn tlp-btn--primary"
                      onClick={() =>
                        handleQueueDecision(rpt.reportId, REPORT_STATUSES.APPROVED_FOR_CATALOG_UPDATE)
                      }
                    >
                      Approve for Catalog Update
                    </button>
                    <button
                      type="button"
                      className="tlp-btn"
                      onClick={() =>
                        handleQueueDecision(rpt.reportId, REPORT_STATUSES.NEEDS_OFFICIAL_CITATION)
                      }
                    >
                      Request Official Citation
                    </button>
                    <button
                      type="button"
                      className="tlp-btn tlp-btn--danger"
                      onClick={() => handleQueueDecision(rpt.reportId, REPORT_STATUSES.REJECTED)}
                    >
                      Reject
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        <h3 style={{ marginTop: '1.25rem' }}>Auditable Correction History ({correctionHistory.length})</h3>
        <ul className="tlp-list">
          {correctionHistory.map((entry) => (
            <li key={entry.auditId} className="tlp-item">
              <strong>{entry.jurisdictionId}</strong> (FY {entry.financialYear}) —{' '}
              <code>{entry.action}</code> ({entry.previousStatus} → {entry.nextStatus}) by{' '}
              {entry.reviewerId} ({entry.reviewerRole}) at {entry.timestamp}
              <p style={{ margin: '0.3rem 0 0', fontSize: '0.88rem' }}>{entry.reviewNote}</p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
