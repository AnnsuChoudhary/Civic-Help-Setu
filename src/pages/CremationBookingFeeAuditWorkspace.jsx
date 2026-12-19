import { useContext, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  FileWarning,
  HeartHandshake,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import { LanguageContext } from '../context/LanguageContext';
import { SUPPORTED_LANGUAGES } from '../utils/languagePreference';
import { safeHttpUrl } from '../utils/safeContent';
import { getApplicabilityLabel } from '../services/jurisdictionService';
import {
  CREMATION_BURIAL_AUTHORITIES,
  CREMATION_BURIAL_FACILITY_SERVICES,
  DOCUMENT_CHECKLIST_ITEMS,
  INITIAL_AUDIT_CORRECTION_HISTORY,
  INITIAL_USER_REPORTS_SEED,
  RECEIPT_AUDIT_CHECKLIST_ITEMS,
  REPORT_CATEGORIES,
  TERMINOLOGY_GLOSSARY,
  USER_JOURNEY_STAGES,
} from '../data/cremationBookingFeeAuditData.js';
import { getCremationAuditCopy } from '../data/cremationBookingFeeAuditI18n.js';
import {
  VALID_REPORT_DECISIONS,
  auditFeeReceiptObservation,
  buildPrintableAuditSummary,
  computeChecklistCompletion,
  createUserTransparencyReport,
  detectSensitiveSubmissionData,
  evaluateRecordAnomalies,
  filterFacilityServices,
  getAuthorityForFacility,
  moderateUserReport,
  summarizePublishedFees,
} from '../services/cremationBookingFeeAuditService.js';
import {
  exportCremationAuditJson,
  grantCremationAuditConsent,
  loadCremationAuditEnvelope,
  saveCremationAuditEnvelope,
  withdrawCremationAuditConsent,
} from '../services/cremationBookingFeeAuditStorage.js';
import './CremationBookingFeeAuditWorkspace.css';

const TABS = [
  { id: 'official', copyKey: 'tabOfficialInfo' },
  { id: 'checklists', copyKey: 'tabChecklists' },
  { id: 'report', copyKey: 'tabReportIssue' },
  { id: 'queue', copyKey: 'tabVerificationQueue' },
  { id: 'terms', copyKey: 'tabTerminology' },
];

export default function CremationBookingFeeAuditWorkspace({
  facilities = CREMATION_BURIAL_FACILITY_SERVICES,
  authorities = CREMATION_BURIAL_AUTHORITIES,
  initialReports = INITIAL_USER_REPORTS_SEED,
  initialHistory = INITIAL_AUDIT_CORRECTION_HISTORY,
  storage = undefined,
  referenceDateIso = '2026-12-19',
  initialLanguage = 'en',
  onPrint = undefined,
} = {}) {
  const languageCtx = useContext(LanguageContext);
  const [localLanguage, setLocalLanguage] = useState(initialLanguage);
  const activeLanguage = languageCtx?.language || localLanguage;
  const setLanguage = (code) => {
    setLocalLanguage(code);
    languageCtx?.setLanguage?.(code);
  };

  const copy = useMemo(() => getCremationAuditCopy(activeLanguage), [activeLanguage]);
  const referenceDate = useMemo(() => new Date(`${referenceDateIso}T00:00:00Z`), [referenceDateIso]);

  const savedEnvelope = useMemo(() => loadCremationAuditEnvelope(storage), [storage]);

  const [consentGranted, setConsentGranted] = useState(savedEnvelope.consent);
  const [lowBandwidthMode, setLowBandwidthMode] = useState(savedEnvelope.lowBandwidthMode);
  const [activeTab, setActiveTab] = useState('official');
  const [stateFilter, setStateFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [anomalyFilter, setAnomalyFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedFacilityId, setSelectedFacilityId] = useState(facilities[0]?.id || '');
  const [checkedDocIds, setCheckedDocIds] = useState(savedEnvelope.checkedDocIds);
  const [checkedReceiptIds, setCheckedReceiptIds] = useState(savedEnvelope.checkedReceiptIds);

  const [userReports, setUserReports] = useState(() =>
    savedEnvelope.userReports.length > 0 ? savedEnvelope.userReports : initialReports
  );
  const [correctionHistory, setCorrectionHistory] = useState(() =>
    savedEnvelope.correctionHistory.length > 0 ? savedEnvelope.correctionHistory : initialHistory
  );

  // Fee audit & complaint form state
  const [reportFacilityId, setReportFacilityId] = useState(facilities[0]?.id || '');
  const [reportCategory, setReportCategory] = useState(REPORT_CATEGORIES[0].id);
  const [claimedAmountInr, setClaimedAmountInr] = useState('');
  const [hasPrintedReceipt, setHasPrintedReceipt] = useState(true);
  const [hasRegisterSerial, setHasRegisterSerial] = useState(true);
  const [paymentChannelObserved, setPaymentChannelObserved] = useState('Municipal cash counter');
  const [maskedReceiptRef, setMaskedReceiptRef] = useState('');
  const [reportSummary, setReportSummary] = useState('');
  const [reportFeedback, setReportFeedback] = useState(null);

  // Human verification queue state
  const [verifierRole, setVerifierRole] = useState('municipal_auditor');
  const [verifierState, setVerifierState] = useState('');
  const [queueNotes, setQueueNotes] = useState({});
  const [queueSources, setQueueSources] = useState({});
  const [queueFeedback, setQueueFeedback] = useState(null);

  // Printable summary state
  const [printablePreview, setPrintablePreview] = useState('');
  const [storageNotice, setStorageNotice] = useState('');
  const [copyFeedback, setCopyFeedback] = useState('');

  const tabRefs = useRef({});

  const persistIfConsented = (overrides = {}) => {
    const nextState = {
      consent: consentGranted,
      checkedDocIds,
      checkedReceiptIds,
      userReports,
      correctionHistory,
      lowBandwidthMode,
      ...overrides,
    };
    if (!nextState.consent) return;
    saveCremationAuditEnvelope(nextState, storage);
  };

  const uniqueStates = useMemo(() => {
    const set = new Set();
    facilities.forEach((f) => {
      (f.jurisdiction?.states || []).forEach((s) => set.add(s));
    });
    return Array.from(set).sort();
  }, [facilities]);

  const uniqueTypes = useMemo(() => {
    return Array.from(new Set(facilities.map((f) => f.facilityType).filter(Boolean))).sort();
  }, [facilities]);

  const filteredFacilities = useMemo(
    () =>
      filterFacilityServices(
        facilities,
        {
          state: stateFilter,
          facilityType: typeFilter,
          anomalyFilter,
          query: searchQuery,
        },
        referenceDate
      ),
    [facilities, stateFilter, typeFilter, anomalyFilter, searchQuery, referenceDate]
  );

  const selectedFacility = useMemo(
    () => facilities.find((f) => f.id === selectedFacilityId) || filteredFacilities[0] || facilities[0] || null,
    [facilities, filteredFacilities, selectedFacilityId]
  );

  const selectedAuthority = useMemo(
    () => getAuthorityForFacility(selectedFacility, authorities),
    [selectedFacility, authorities]
  );

  const reportFacility = useMemo(
    () => facilities.find((f) => f.id === reportFacilityId) || selectedFacility,
    [facilities, reportFacilityId, selectedFacility]
  );

  const liveFeeAudit = useMemo(
    () =>
      auditFeeReceiptObservation({
        facility: reportFacility,
        paidAmountInr: claimedAmountInr,
        hasPrintedReceipt,
        hasRegisterSerial,
        paymentChannel: paymentChannelObserved,
      }),
    [reportFacility, claimedAmountInr, hasPrintedReceipt, hasRegisterSerial, paymentChannelObserved]
  );

  const livePiiWarning = useMemo(() => {
    const check = detectSensitiveSubmissionData({
      summary: reportSummary,
      paymentChannelObserved,
      maskedReceiptRef,
    });
    return check.hasSensitiveData ? check.matches.map((m) => m.label).join(', ') : '';
  }, [reportSummary, paymentChannelObserved, maskedReceiptRef]);

  const docProgress = useMemo(
    () => computeChecklistCompletion(checkedDocIds, DOCUMENT_CHECKLIST_ITEMS),
    [checkedDocIds]
  );
  const receiptProgress = useMemo(
    () => computeChecklistCompletion(checkedReceiptIds, RECEIPT_AUDIT_CHECKLIST_ITEMS),
    [checkedReceiptIds]
  );

  const handleToggleConsent = () => {
    if (!consentGranted) {
      const res = grantCremationAuditConsent(
        {
          checkedDocIds,
          checkedReceiptIds,
          userReports,
          correctionHistory,
          lowBandwidthMode,
        },
        storage
      );
      if (res.saved) {
        setConsentGranted(true);
        setStorageNotice('Private browser progress tracking enabled. Zero PII is written to storage.');
      } else {
        setStorageNotice('Unable to enable browser storage in this environment.');
      }
    } else {
      withdrawCremationAuditConsent(storage);
      setConsentGranted(false);
      setStorageNotice('Saved browser data cleared and storage consent withdrawn.');
    }
  };

  const handleToggleLowBandwidth = () => {
    const next = !lowBandwidthMode;
    setLowBandwidthMode(next);
    persistIfConsented({ lowBandwidthMode: next });
  };

  const toggleDocCheck = (id) => {
    const next = checkedDocIds.includes(id)
      ? checkedDocIds.filter((item) => item !== id)
      : [...checkedDocIds, id];
    setCheckedDocIds(next);
    persistIfConsented({ checkedDocIds: next });
  };

  const toggleReceiptCheck = (id) => {
    const next = checkedReceiptIds.includes(id)
      ? checkedReceiptIds.filter((item) => item !== id)
      : [...checkedReceiptIds, id];
    setCheckedReceiptIds(next);
    persistIfConsented({ checkedReceiptIds: next });
  };

  const handleTabKeyDown = (event, index) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const nextIndex = (index + delta + TABS.length) % TABS.length;
    const nextTab = TABS[nextIndex];
    setActiveTab(nextTab.id);
    tabRefs.current[nextTab.id]?.focus?.();
  };

  const handleReportSubmit = (e) => {
    e.preventDefault();
    setReportFeedback(null);
    const result = createUserTransparencyReport(
      {
        facilityId: reportFacility?.id,
        category: reportCategory,
        claimedAmountInr,
        paymentChannelObserved,
        maskedReceiptRef,
        summary: reportSummary,
      },
      { facilities, authorities, now: referenceDate }
    );

    if (!result.ok) {
      setReportFeedback({ type: 'error', text: result.errors.join(' ') });
      return;
    }

    const nextReports = [result.report, ...userReports];
    setUserReports(nextReports);
    setReportSummary('');
    setClaimedAmountInr('');
    setMaskedReceiptRef('');
    setReportFeedback({
      type: 'success',
      text: `Report ${result.report.reportId} logged separately as unverified user content with seal ${result.report.verificationSeal}.`,
    });
    persistIfConsented({ userReports: nextReports });
  };

  const handleDeleteUserReport = (reportId) => {
    const nextReports = userReports.filter((r) => r.reportId !== reportId);
    setUserReports(nextReports);
    persistIfConsented({ userReports: nextReports });
  };

  const handleModerateReport = (report, decision) => {
    setQueueFeedback(null);
    const result = moderateUserReport({
      report,
      decision,
      actor: {
        role: verifierRole,
        state: verifierState.trim() || undefined,
      },
      verificationNote: queueNotes[report.reportId] || '',
      sourceUrl: queueSources[report.reportId] || '',
      now: referenceDate,
    });

    if (!result.ok) {
      setQueueFeedback({ type: 'error', text: result.error });
      return;
    }

    const nextReports = userReports.map((r) =>
      r.reportId === report.reportId ? result.updatedReport : r
    );
    const nextHistory = [result.historyEntry, ...correctionHistory];
    setUserReports(nextReports);
    setCorrectionHistory(nextHistory);
    setQueueFeedback({
      type: 'success',
      text: `Report ${report.reportId} marked "${result.updatedReport.verificationStatus}" (seal ${result.historyEntry.verificationSeal}).`,
    });
    persistIfConsented({ userReports: nextReports, correctionHistory: nextHistory });
  };

  const handleBuildPrintableSummary = () => {
    const text = buildPrintableAuditSummary({
      facility: selectedFacility,
      authority: selectedAuthority,
      checkedDocIds,
      checkedReceiptIds,
      userReports,
      referenceDate,
    });
    setPrintablePreview(text);
    return text;
  };

  const handlePrintSummary = () => {
    handleBuildPrintableSummary();
    if (typeof onPrint === 'function') {
      onPrint();
    } else if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  const handleCopySummary = async () => {
    const text = handleBuildPrintableSummary();
    try {
      await navigator?.clipboard?.writeText?.(text);
      setCopyFeedback('Plain-text evidence summary copied.');
    } catch {
      setCopyFeedback('Preview generated below; copy manually if clipboard is restricted.');
    }
  };

  const handleExportJson = () => {
    const json = exportCremationAuditJson({
      checkedDocIds,
      checkedReceiptIds,
      userReports,
      correctionHistory,
      lowBandwidthMode,
    });
    try {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'cremation-fee-audit-summary.json';
      link.click();
      URL.revokeObjectURL(url);
      setStorageNotice('Exported privacy-safe audit JSON.');
    } catch {
      setStorageNotice('JSON export prepared.');
    }
  };

  return (
    <main
      className={`cbf-workspace ${lowBandwidthMode ? 'cbf-workspace--low-bandwidth' : ''}`}
      aria-label="Cremation and Burial Ground Booking Transparency and Fee Receipt Audit"
    >
      <div className="cbf-container">
        <StandardPageHeader
          eyebrow={copy.pageEyebrow}
          eyebrowIcon={<HeartHandshake size={15} style={{ color: 'var(--accent-main)' }} />}
          title={copy.pageTitle}
          subtitle={copy.pageSubtitle}
          badgeText="Official Sources + Human Verification"
          badgeType="accent"
        />

        {/* Top Utility Toolbar: Multilingual, Low-Bandwidth, Directory Link */}
        <section className="cbf-toolbar cbf-no-print" aria-label="Workspace display and language controls">
          <div className="cbf-toolbar-group">
            <label htmlFor="cbf-lang-select" style={{ fontWeight: 600, fontSize: '0.88rem' }}>
              {copy.languageLabel}:
            </label>
            <select
              id="cbf-lang-select"
              className="cbf-select"
              value={activeLanguage}
              onChange={(e) => setLanguage(e.target.value)}
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.native} ({lang.label})
                </option>
              ))}
            </select>

            <button
              type="button"
              className={`cbf-btn ${lowBandwidthMode ? 'cbf-btn--primary' : ''}`}
              aria-pressed={lowBandwidthMode}
              onClick={handleToggleLowBandwidth}
            >
              {lowBandwidthMode ? copy.lowBandwidthActive : copy.lowBandwidthEnable}
            </button>
          </div>

          <div className="cbf-toolbar-group">
            <Link to="/crematorium-directory" className="cbf-btn" style={{ textDecoration: 'none' }}>
              <BookOpen size={16} aria-hidden="true" />
              {copy.directoryLinkLabel}
            </Link>
          </div>
        </section>

        {/* Privacy-by-Default & Zero-Outcome-Guarantee Banner */}
        <section className="cbf-banner cbf-banner--privacy" role="note" aria-label={copy.privacyBannerTitle}>
          <ShieldCheck size={20} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
          <div>
            <strong>{copy.privacyBannerTitle}:</strong> {copy.privacyBannerBody}
          </div>
        </section>

        {/* Consent-Gated Private Progress Banner */}
        <section className="cbf-banner cbf-banner--consent cbf-no-print" aria-label="Private local storage consent">
          <div style={{ fontSize: '0.88rem' }}>
            <strong>Private Progress Tracking:</strong>{' '}
            {consentGranted
              ? 'Active (browser-local only; zero PII).'
              : 'Off by default. Nothing is saved until you opt in.'}
            {storageNotice && (
              <div role="status" aria-live="polite" style={{ marginTop: '0.25rem', fontWeight: 600 }}>
                {storageNotice}
              </div>
            )}
          </div>
          <div className="cbf-toolbar-group">
            <button
              type="button"
              className={`cbf-btn ${consentGranted ? 'cbf-btn--danger' : 'cbf-btn--primary'}`}
              onClick={handleToggleConsent}
            >
              {consentGranted ? copy.saveConsentWithdraw : copy.saveConsentGrant}
            </button>
            <button type="button" className="cbf-btn" onClick={handleExportJson}>
              <Download size={16} aria-hidden="true" />
              {copy.exportJsonBtn}
            </button>
          </div>
        </section>

        {/* Keyboard-Navigable Section Tabs */}
        <div className="cbf-tablist cbf-no-print" role="tablist" aria-label="Workflow sections">
          {TABS.map((tab, idx) => (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[tab.id] = el;
              }}
              id={`cbf-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls={`cbf-panel-${tab.id}`}
              tabIndex={activeTab === tab.id ? 0 : -1}
              className="cbf-tab"
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
            >
              {copy[tab.copyKey]}
            </button>
          ))}
        </div>

        {/* TAB 1: OFFICIAL BOOKING CHANNELS & FEE SCHEDULES */}
        {activeTab === 'official' && (
          <section
            id="cbf-panel-official"
            role="tabpanel"
            aria-labelledby="cbf-tab-official"
            style={{ display: 'grid', gap: '1.1rem' }}
          >
            <div className="cbf-card cbf-no-print">
              <h2 style={{ marginTop: 0, fontSize: '1.08rem' }}>
                Filter by Jurisdiction, Facility Type, or Notice Status
              </h2>
              <div className="cbf-grid-filters">
                <div className="cbf-field">
                  <label htmlFor="cbf-filter-state">{copy.filterState}</label>
                  <select
                    id="cbf-filter-state"
                    className="cbf-select"
                    value={stateFilter}
                    onChange={(e) => setStateFilter(e.target.value)}
                  >
                    <option value="all">{copy.allOption}</option>
                    {uniqueStates.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="cbf-field">
                  <label htmlFor="cbf-filter-type">{copy.filterType}</label>
                  <select
                    id="cbf-filter-type"
                    className="cbf-select"
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                  >
                    <option value="all">{copy.allOption}</option>
                    {uniqueTypes.map((tp) => (
                      <option key={tp} value={tp}>
                        {tp.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="cbf-field">
                  <label htmlFor="cbf-filter-anomaly">{copy.filterAnomaly}</label>
                  <select
                    id="cbf-filter-anomaly"
                    className="cbf-select"
                    value={anomalyFilter}
                    onChange={(e) => setAnomalyFilter(e.target.value)}
                  >
                    <option value="all">{copy.allOption}</option>
                    <option value="clean">Verified Current Only</option>
                    <option value="changed_notice">Changed Notice</option>
                    <option value="conflicting_rules">Conflicting Rules</option>
                    <option value="missing_data">Missing Official Data</option>
                    <option value="stale_or_expired">Stale Link / Expired Source</option>
                    <option value="unavailable">Temporarily Unavailable</option>
                  </select>
                </div>

                <div className="cbf-field">
                  <label htmlFor="cbf-filter-search">{copy.filterSearch}</label>
                  <input
                    id="cbf-filter-search"
                    type="search"
                    className="cbf-input"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="e.g. Nigambodh, BBMP, 560027"
                  />
                </div>
              </div>
            </div>

            {filteredFacilities.length === 0 ? (
              <div className="cbf-card" role="status">
                No matching facilities found for this jurisdiction or filter combination.
              </div>
            ) : (
              <div className="cbf-grid-cards">
                {filteredFacilities.map((fac) => {
                  const authority = getAuthorityForFacility(fac, authorities);
                  const anomalies = evaluateRecordAnomalies(fac, referenceDate);
                  const feeSummary = summarizePublishedFees(fac);
                  const officialUrl = safeHttpUrl(fac.sourceProvenance?.sourceUrl || '');
                  const jurisdictionText = getApplicabilityLabel(fac);

                  return (
                    <article
                      key={fac.id}
                      className="cbf-card cbf-card--official"
                      aria-label={`${fac.facilityName} official record`}
                    >
                      <div className="cbf-badge-row">
                        <span className="cbf-badge cbf-badge--official">
                          <ShieldCheck size={13} aria-hidden="true" />
                          {copy.officialBadge}
                        </span>
                        <span className="cbf-badge cbf-badge--neutral">
                          {copy.schemeYearLabel}: {fac.schemeYear}
                        </span>
                        {anomalies.isServiceUnavailable && (
                          <span className="cbf-badge cbf-badge--danger">Temporarily Unavailable</span>
                        )}
                        {anomalies.hasChangedNotice && (
                          <span className="cbf-badge cbf-badge--warning">Changed Notice</span>
                        )}
                        {anomalies.hasConflictingRules && (
                          <span className="cbf-badge cbf-badge--danger">Conflicting Rules</span>
                        )}
                        {anomalies.hasMissingData && (
                          <span className="cbf-badge cbf-badge--warning">Missing Official Data</span>
                        )}
                        {(anomalies.hasStaleOrBrokenLink || anomalies.isExpiredSource) && (
                          <span className="cbf-badge cbf-badge--danger">Stale / Expired Source</span>
                        )}
                      </div>

                      <h3 style={{ margin: '0.25rem 0', fontSize: '1.08rem' }}>{fac.facilityName}</h3>
                      <p style={{ margin: '0 0 0.5rem', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                        <strong>{copy.jurisdictionLabel}:</strong> {jurisdictionText} • PIN {fac.pincode}
                      </p>
                      <p style={{ margin: '0 0 0.65rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        <strong>Authority:</strong> {authority?.name || fac.authorityId} •{' '}
                        <strong>Helplines:</strong> {(authority?.officialHelplines || []).join(', ') || 'Not listed'}
                      </p>

                      {/* Explicit Anomaly Disclosures */}
                      {anomalies.isServiceUnavailable && (
                        <div className="cbf-banner cbf-banner--error" style={{ marginBottom: '0.6rem', padding: '0.7rem' }}>
                          <AlertTriangle size={16} aria-hidden="true" />
                          <div>
                            <strong>Service Unavailable:</strong> {fac.serviceStatusReason}
                          </div>
                        </div>
                      )}

                      {anomalies.hasChangedNotice && fac.changedNotice && (
                        <div className="cbf-banner cbf-banner--warning" style={{ marginBottom: '0.6rem', padding: '0.7rem' }}>
                          <FileWarning size={16} aria-hidden="true" />
                          <div>
                            <strong>Changed Notice ({fac.changedNotice.effectiveDate}):</strong>{' '}
                            {fac.changedNotice.updatedSummary} (Previous circular: {fac.changedNotice.previousCircularRef})
                          </div>
                        </div>
                      )}

                      {anomalies.hasConflictingRules && fac.conflictingRules && (
                        <div className="cbf-banner cbf-banner--error" style={{ marginBottom: '0.6rem', padding: '0.7rem' }}>
                          <ShieldAlert size={16} aria-hidden="true" />
                          <div>
                            <strong>Conflicting Rules — {fac.conflictingRules.conflictTopic}:</strong>{' '}
                            {fac.conflictingRules.sourceA.label} ({fac.conflictingRules.sourceA.ruleText}) vs.{' '}
                            {fac.conflictingRules.sourceB.label} ({fac.conflictingRules.sourceB.ruleText}).{' '}
                            {fac.conflictingRules.guidance}
                          </div>
                        </div>
                      )}

                      {anomalies.hasMissingData && (
                        <div className="cbf-banner cbf-banner--warning" style={{ marginBottom: '0.6rem', padding: '0.7rem' }}>
                          <AlertTriangle size={16} aria-hidden="true" />
                          <div>
                            <strong>Missing Official Data:</strong> Unpublished fields ({fac.missingFields.join(', ') || 'fee schedule'}). Do not rely on verbal estimates.
                          </div>
                        </div>
                      )}

                      {(anomalies.isExpiredSource || anomalies.hasStaleOrBrokenLink) && (
                        <div className="cbf-banner cbf-banner--error" style={{ marginBottom: '0.6rem', padding: '0.7rem' }}>
                          <AlertTriangle size={16} aria-hidden="true" />
                          <div>
                            <strong>Source Freshness / Link Warning:</strong> {anomalies.freshness.reason}{' '}
                            {anomalies.linkHealth.message}
                          </div>
                        </div>
                      )}

                      {/* Official Booking Channels */}
                      <div style={{ marginTop: '0.65rem' }}>
                        <strong style={{ fontSize: '0.88rem' }}>Official Booking Channels (No Live Slots Tracked):</strong>
                        <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.1rem', fontSize: '0.84rem' }}>
                          {fac.bookingChannels.map((ch) => {
                            const chUrl = safeHttpUrl(ch.portalUrl || '');
                            return (
                              <li key={ch.id} style={{ marginBottom: '0.3rem' }}>
                                <strong>{ch.label}</strong> ({ch.officeHours}): {ch.instructions}{' '}
                                {chUrl && (
                                  <a href={chUrl} target="_blank" rel="noopener noreferrer">
                                    Official Portal <ExternalLink size={12} aria-hidden="true" />
                                  </a>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      </div>

                      {/* Published Fee Components */}
                      <div style={{ marginTop: '0.75rem' }}>
                        <strong style={{ fontSize: '0.88rem' }}>
                          Published Fee Components ({fac.schemeYear}):
                        </strong>
                        {feeSummary.status === 'missing' ? (
                          <p style={{ fontSize: '0.84rem', margin: '0.35rem 0 0' }}>{feeSummary.disclaimer}</p>
                        ) : (
                          <div className="cbf-table-wrap">
                            <table className="cbf-table" aria-label={`Published fees for ${fac.facilityName}`}>
                              <thead>
                                <tr>
                                  <th>Fee Component</th>
                                  <th>Amount</th>
                                  <th>Exemption / Rule</th>
                                </tr>
                              </thead>
                              <tbody>
                                {feeSummary.components.map((comp) => (
                                  <tr key={comp.id}>
                                    <td>{comp.item}</td>
                                    <td>
                                      <strong>₹{comp.amountInr}</strong>
                                    </td>
                                    <td>{comp.exemptionRule}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>

                      {/* Source Provenance */}
                      <div
                        style={{
                          marginTop: '0.75rem',
                          paddingTop: '0.65rem',
                          borderTop: '1px solid var(--border-main)',
                          fontSize: '0.8rem',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        <div>
                          <strong>Source:</strong> {fac.sourceProvenance?.sourceName} (Ref:{' '}
                          {fac.sourceProvenance?.circularRef})
                        </div>
                        <div>
                          <strong>{copy.effectiveFromLabel}:</strong>{' '}
                          {fac.effectiveWindow?.effectiveFrom || 'Unpublished'} •{' '}
                          <strong>Valid Until:</strong> {fac.effectiveWindow?.validUntil || 'Unpublished'} •{' '}
                          <strong>{copy.lastVerifiedLabel}:</strong>{' '}
                          {fac.sourceProvenance?.lastVerified || 'Unverified'} ({anomalies.freshness.state})
                        </div>
                        {officialUrl && (
                          <div style={{ marginTop: '0.25rem' }}>
                            <a href={officialUrl} target="_blank" rel="noopener noreferrer">
                              Verify Official Source Document <ExternalLink size={12} aria-hidden="true" />
                            </a>
                          </div>
                        )}
                      </div>

                      <div className="cbf-toolbar-group cbf-no-print" style={{ marginTop: '0.85rem' }}>
                        <button
                          type="button"
                          className="cbf-btn cbf-btn--primary"
                          onClick={() => {
                            setSelectedFacilityId(fac.id);
                            setReportFacilityId(fac.id);
                            setActiveTab('report');
                          }}
                        >
                          <ClipboardCheck size={16} aria-hidden="true" />
                          {copy.auditThisFacility}
                        </button>
                        <button
                          type="button"
                          className="cbf-btn"
                          onClick={() => {
                            setSelectedFacilityId(fac.id);
                            setActiveTab('checklists');
                          }}
                        >
                          <Printer size={16} aria-hidden="true" />
                          Checklist & Summary
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: PLAIN-LANGUAGE JOURNEY, CHECKLISTS & PRINTABLE SUMMARY */}
        {activeTab === 'checklists' && (
          <section
            id="cbf-panel-checklists"
            role="tabpanel"
            aria-labelledby="cbf-tab-checklists"
            style={{ display: 'grid', gap: '1.1rem' }}
          >
            <div className="cbf-card">
              <div className="cbf-field" style={{ maxWidth: '480px', marginBottom: '0.85rem' }}>
                <label htmlFor="cbf-summary-facility">Active Facility for Evidence Summary</label>
                <select
                  id="cbf-summary-facility"
                  className="cbf-select"
                  value={selectedFacility?.id || ''}
                  onChange={(e) => setSelectedFacilityId(e.target.value)}
                >
                  {facilities.map((fac) => (
                    <option key={fac.id} value={fac.id}>
                      {fac.facilityName} ({fac.schemeYear})
                    </option>
                  ))}
                </select>
              </div>
              {selectedFacility && (
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  <strong>{copy.jurisdictionLabel}:</strong> {getApplicabilityLabel(selectedFacility)} •{' '}
                  <strong>{copy.schemeYearLabel}:</strong> {selectedFacility.schemeYear}
                </p>
              )}
            </div>

            <div className="cbf-card">
              <h2 style={{ marginTop: 0, fontSize: '1.08rem' }}>Plain-Language Civic Journey (5 Steps)</h2>
              <ol style={{ margin: 0, paddingLeft: '1.25rem', display: 'grid', gap: '0.55rem' }}>
                {USER_JOURNEY_STAGES.map((stage) => (
                  <li key={stage.id}>
                    <strong>{copy[stage.titleKey]}:</strong> {copy[stage.summaryKey]}
                  </li>
                ))}
              </ol>
            </div>

            <div className="cbf-grid-cards">
              <div className="cbf-card">
                <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>
                  Document Readiness Checklist ({docProgress.completed}/{docProgress.total})
                </h2>
                <div style={{ display: 'grid', gap: '0.55rem' }}>
                  {DOCUMENT_CHECKLIST_ITEMS.map((item) => {
                    const checked = checkedDocIds.includes(item.id);
                    return (
                      <label key={item.id} className="cbf-checklist-item">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleDocCheck(item.id)}
                        />
                        <span>
                          <strong>{copy[item.labelKey]}</strong>
                          {item.mandatory ? ' (Mandatory)' : ' (Conditional / Optional)'}
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                            {copy[item.whyKey]} — Source: {item.sourceName} ({item.lastVerified})
                          </div>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="cbf-card">
                <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>
                  Fee Receipt Audit Checklist ({receiptProgress.completed}/{receiptProgress.total})
                </h2>
                <div style={{ display: 'grid', gap: '0.55rem' }}>
                  {RECEIPT_AUDIT_CHECKLIST_ITEMS.map((item) => {
                    const checked = checkedReceiptIds.includes(item.id);
                    return (
                      <label key={item.id} className="cbf-checklist-item">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleReceiptCheck(item.id)}
                        />
                        <span>
                          <strong>{copy[item.labelKey]}</strong>
                          {item.mandatory ? ' (Mandatory)' : ' (If Applicable)'}
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                            {copy[item.whyKey]} — Source: {item.sourceName} ({item.lastVerified})
                          </div>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="cbf-card">
              <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>Printable Evidence & Request Summary</h2>
              <div className="cbf-toolbar-group cbf-no-print" style={{ marginBottom: '0.75rem' }}>
                <button type="button" className="cbf-btn cbf-btn--primary" onClick={handlePrintSummary}>
                  <Printer size={16} aria-hidden="true" />
                  {copy.printSummaryBtn}
                </button>
                <button type="button" className="cbf-btn" onClick={handleCopySummary}>
                  <Copy size={16} aria-hidden="true" />
                  {copy.copySummaryBtn}
                </button>
              </div>
              {copyFeedback && (
                <div role="status" aria-live="polite" style={{ fontSize: '0.85rem', marginBottom: '0.5rem', fontWeight: 600 }}>
                  {copyFeedback}
                </div>
              )}
              {printablePreview && (
                <pre className="cbf-printable-pre" aria-label="Printable evidence summary preview">
                  {printablePreview}
                </pre>
              )}
            </div>
          </section>
        )}

        {/* TAB 3: FEE RECEIPT AUDIT & SENSITIVE COMPLAINT WORKFLOW */}
        {activeTab === 'report' && (
          <section
            id="cbf-panel-report"
            role="tabpanel"
            aria-labelledby="cbf-tab-report"
            style={{ display: 'grid', gap: '1.1rem' }}
          >
            <div className="cbf-card cbf-card--user-report">
              <span className="cbf-badge cbf-badge--warning" style={{ marginBottom: '0.5rem' }}>
                {copy.userReportBadge}
              </span>
              <h2 style={{ margin: '0.25rem 0 0.75rem', fontSize: '1.08rem' }}>
                Audit Observed Fee Receipt or File Privacy-Safe Complaint
              </h2>

              <form onSubmit={handleReportSubmit} style={{ display: 'grid', gap: '0.85rem' }}>
                <div className="cbf-grid-filters">
                  <div className="cbf-field">
                    <label htmlFor="cbf-report-facility">Facility & Jurisdiction</label>
                    <select
                      id="cbf-report-facility"
                      className="cbf-select"
                      value={reportFacility?.id || ''}
                      onChange={(e) => setReportFacilityId(e.target.value)}
                    >
                      {facilities.map((fac) => (
                        <option key={fac.id} value={fac.id}>
                          {fac.facilityName} — {getApplicabilityLabel(fac)} ({fac.schemeYear})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="cbf-field">
                    <label htmlFor="cbf-report-category">Report / Complaint Category</label>
                    <select
                      id="cbf-report-category"
                      className="cbf-select"
                      value={reportCategory}
                      onChange={(e) => setReportCategory(e.target.value)}
                    >
                      {REPORT_CATEGORIES.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="cbf-field">
                    <label htmlFor="cbf-report-amount">Amount Demanded / Paid (₹)</label>
                    <input
                      id="cbf-report-amount"
                      type="number"
                      min="0"
                      className="cbf-input"
                      value={claimedAmountInr}
                      onChange={(e) => setClaimedAmountInr(e.target.value)}
                      placeholder="e.g. 1200"
                    />
                  </div>

                  <div className="cbf-field">
                    <label htmlFor="cbf-report-channel">Payment Channel Observed</label>
                    <input
                      id="cbf-report-channel"
                      type="text"
                      className="cbf-input"
                      value={paymentChannelObserved}
                      onChange={(e) => setPaymentChannelObserved(e.target.value)}
                      placeholder="e.g. Counter cash / Gate QR / Agent cash demand"
                    />
                  </div>
                </div>

                <div className="cbf-toolbar-group">
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.88rem' }}>
                    <input
                      type="checkbox"
                      checked={hasPrintedReceipt}
                      onChange={(e) => setHasPrintedReceipt(e.target.checked)}
                    />
                    Official printed/digital itemized receipt issued
                  </label>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.88rem' }}>
                    <input
                      type="checkbox"
                      checked={hasRegisterSerial}
                      onChange={(e) => setHasRegisterSerial(e.target.checked)}
                    />
                    Cremation/Burial Register Serial Number shown on slip
                  </label>
                </div>

                {liveFeeAudit.warnings.length > 0 && (
                  <div className="cbf-banner cbf-banner--warning" role="status">
                    <AlertTriangle size={18} aria-hidden="true" />
                    <div>
                      <strong>Live Receipt Audit Flags:</strong>
                      <ul style={{ margin: '0.25rem 0 0', paddingLeft: '1.1rem' }}>
                        {liveFeeAudit.warnings.map((w, idx) => (
                          <li key={idx}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                <div className="cbf-grid-filters">
                  <div className="cbf-field">
                    <label htmlFor="cbf-masked-ref">Masked Receipt Ref (Optional, no full IDs)</label>
                    <input
                      id="cbf-masked-ref"
                      type="text"
                      className="cbf-input"
                      value={maskedReceiptRef}
                      onChange={(e) => setMaskedReceiptRef(e.target.value)}
                      placeholder="e.g. RCP-****-4419"
                    />
                  </div>
                </div>

                <div className="cbf-field">
                  <label htmlFor="cbf-report-summary">
                    Observation / Sensitive Complaint Description (No OTPs, passwords, Aadhaar, phones, or deceased names)
                  </label>
                  <textarea
                    id="cbf-report-summary"
                    className="cbf-textarea"
                    value={reportSummary}
                    onChange={(e) => setReportSummary(e.target.value)}
                    placeholder="Describe fee overcharge, missing receipt, conflicting gate board, or dignity/facility issue..."
                  />
                </div>

                {livePiiWarning && (
                  <div className="cbf-banner cbf-banner--error" role="alert">
                    <ShieldAlert size={18} aria-hidden="true" />
                    <div>
                      <strong>Privacy Guard Warning:</strong> Remove sensitive data ({livePiiWarning}) before submitting.
                    </div>
                  </div>
                )}

                {reportFeedback && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`cbf-banner ${
                      reportFeedback.type === 'error' ? 'cbf-banner--error' : 'cbf-banner--success'
                    }`}
                  >
                    <div>{reportFeedback.text}</div>
                  </div>
                )}

                <div className="cbf-toolbar-group">
                  <button type="submit" className="cbf-btn cbf-btn--primary">
                    <CheckCircle2 size={16} aria-hidden="true" />
                    Submit Privacy-Safe Audit Report
                  </button>
                </div>
              </form>
            </div>
          </section>
        )}

        {/* TAB 4: SEPARATE USER REPORTS, HUMAN VERIFICATION QUEUE & CORRECTION HISTORY */}
        {activeTab === 'queue' && (
          <section
            id="cbf-panel-queue"
            role="tabpanel"
            aria-labelledby="cbf-tab-queue"
            style={{ display: 'grid', gap: '1.1rem' }}
          >
            <div className="cbf-card cbf-card--user-report">
              <div className="cbf-badge-row">
                <span className="cbf-badge cbf-badge--warning">{copy.userReportBadge}</span>
              </div>
              <h2 style={{ margin: '0.25rem 0 0.5rem', fontSize: '1.08rem' }}>
                Human Verification Queue (Separated from Official Published Data)
              </h2>
              <p style={{ margin: '0 0 0.85rem', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                User-submitted reports never overwrite official municipal rules automatically. Only authorized human verifiers checking dated official circulars can approve updates.
              </p>

              <div className="cbf-grid-filters cbf-no-print" style={{ marginBottom: '0.85rem' }}>
                <div className="cbf-field">
                  <label htmlFor="cbf-verifier-role">Active Verifier Role</label>
                  <select
                    id="cbf-verifier-role"
                    className="cbf-select"
                    value={verifierRole}
                    onChange={(e) => setVerifierRole(e.target.value)}
                  >
                    <option value="citizen">citizen (read-only — blocked from moderating)</option>
                    <option value="municipal_auditor">municipal_auditor</option>
                    <option value="verifier">verifier</option>
                    <option value="admin">admin (all states)</option>
                  </select>
                </div>
                <div className="cbf-field">
                  <label htmlFor="cbf-verifier-state">Verifier Jurisdiction State (Optional scope)</label>
                  <input
                    id="cbf-verifier-state"
                    type="text"
                    className="cbf-input"
                    value={verifierState}
                    onChange={(e) => setVerifierState(e.target.value)}
                    placeholder="Leave blank or e.g. Uttar Pradesh"
                  />
                </div>
              </div>

              {queueFeedback && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`cbf-banner ${
                    queueFeedback.type === 'error' ? 'cbf-banner--error' : 'cbf-banner--success'
                  }`}
                  style={{ marginBottom: '0.85rem' }}
                >
                  <div>{queueFeedback.text}</div>
                </div>
              )}

              <div style={{ display: 'grid', gap: '0.75rem' }}>
                {userReports.map((rep) => (
                  <article
                    key={rep.reportId}
                    style={{
                      padding: '0.9rem',
                      border: '1px solid var(--border-main)',
                      borderRadius: '0.65rem',
                      background: 'var(--bg-main)',
                    }}
                  >
                    <div className="cbf-badge-row">
                      <span className="cbf-badge cbf-badge--warning">User Report ({rep.verificationStatus})</span>
                      <span className="cbf-badge cbf-badge--neutral">Seal: {rep.verificationSeal}</span>
                      <span className="cbf-badge cbf-badge--neutral">Scheme Year: {rep.schemeYear}</span>
                    </div>
                    <h3 style={{ margin: '0.2rem 0', fontSize: '0.98rem' }}>{rep.facilityName}</h3>
                    <p style={{ margin: '0 0 0.35rem', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      {rep.jurisdictionLabel} • Category: {rep.category}
                      {rep.claimedAmountInr !== null ? ` • Observed: ₹${rep.claimedAmountInr}` : ''}
                    </p>
                    <p style={{ margin: '0 0 0.5rem', fontSize: '0.88rem' }}>{rep.summary}</p>

                    {rep.verificationStatus === 'pending_review' && (
                      <div className="cbf-no-print" style={{ display: 'grid', gap: '0.5rem', marginTop: '0.5rem' }}>
                        <div className="cbf-grid-filters">
                          <div className="cbf-field">
                            <label htmlFor={`note-${rep.reportId}`}>Verification Note (min 8 chars)</label>
                            <input
                              id={`note-${rep.reportId}`}
                              type="text"
                              className="cbf-input"
                              value={queueNotes[rep.reportId] || ''}
                              onChange={(e) =>
                                setQueueNotes((prev) => ({ ...prev, [rep.reportId]: e.target.value }))
                              }
                              placeholder="Verified against dated municipal circular..."
                            />
                          </div>
                          <div className="cbf-field">
                            <label htmlFor={`src-${rep.reportId}`}>Official Source URL (required to verify)</label>
                            <input
                              id={`src-${rep.reportId}`}
                              type="url"
                              className="cbf-input"
                              value={queueSources[rep.reportId] || ''}
                              onChange={(e) =>
                                setQueueSources((prev) => ({ ...prev, [rep.reportId]: e.target.value }))
                              }
                              placeholder="https://..."
                            />
                          </div>
                        </div>

                        <div className="cbf-toolbar-group">
                          <button
                            type="button"
                            className="cbf-btn cbf-btn--primary"
                            onClick={() => handleModerateReport(rep, VALID_REPORT_DECISIONS.APPROVE_VERIFIED)}
                          >
                            Approve Verified
                          </button>
                          <button
                            type="button"
                            className="cbf-btn"
                            onClick={() => handleModerateReport(rep, VALID_REPORT_DECISIONS.FLAG_CONFLICT)}
                          >
                            Flag Conflict
                          </button>
                          <button
                            type="button"
                            className="cbf-btn"
                            onClick={() => handleModerateReport(rep, VALID_REPORT_DECISIONS.REJECT)}
                          >
                            Reject
                          </button>
                          <button
                            type="button"
                            className="cbf-btn cbf-btn--danger"
                            onClick={() => handleDeleteUserReport(rep.reportId)}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                            Delete
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </div>

            <div className="cbf-card">
              <h2 style={{ marginTop: 0, fontSize: '1.08rem' }}>Auditable Correction History</h2>
              <div className="cbf-table-wrap">
                <table className="cbf-table" aria-label="Auditable correction history">
                  <thead>
                    <tr>
                      <th>Target</th>
                      <th>Action</th>
                      <th>Status Change</th>
                      <th>Reviewer Role</th>
                      <th>Verification Note & Seal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {correctionHistory.map((entry) => (
                      <tr key={entry.historyId}>
                        <td>{entry.targetLabel}</td>
                        <td>{entry.action}</td>
                        <td>
                          {entry.previousStatus} → {entry.newStatus}
                        </td>
                        <td>{entry.reviewerRole}</td>
                        <td>
                          {entry.verificationNote} ({entry.verificationSeal})
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* TAB 5: CONTEXTUAL TERMINOLOGY */}
        {activeTab === 'terms' && (
          <section
            id="cbf-panel-terms"
            role="tabpanel"
            aria-labelledby="cbf-tab-terms"
            className="cbf-card"
          >
            <h2 style={{ marginTop: 0, fontSize: '1.08rem' }}>
              Plain-Language Contextual Terminology
            </h2>
            <dl style={{ margin: 0, display: 'grid', gap: '0.85rem' }}>
              {TERMINOLOGY_GLOSSARY.map((term) => {
                const href = safeHttpUrl(term.sourceUrl);
                return (
                  <div
                    key={term.id}
                    style={{
                      padding: '0.85rem',
                      borderRadius: '0.6rem',
                      border: '1px solid var(--border-main)',
                      background: 'var(--bg-main)',
                    }}
                  >
                    <dt style={{ fontWeight: 700, marginBottom: '0.25rem' }}>{copy[term.termKey]}</dt>
                    <dd style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                      {copy[term.definitionKey]}{' '}
                      {href && (
                        <a href={href} target="_blank" rel="noopener noreferrer">
                          Official Reference <ExternalLink size={12} aria-hidden="true" />
                        </a>
                      )}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </section>
        )}
      </div>
    </main>
  );
}
