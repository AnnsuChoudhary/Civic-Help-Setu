import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Download,
  ExternalLink,
  Eye,
  Flag,
  RefreshCw,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Type,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import UntranslatedBadge from '../components/common/UntranslatedBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/common/AsyncStatePanel';
import { useLanguage } from '../context/LanguageContext';
import { useAccessibility } from '../context/AccessibilityContext';
import { useNetwork } from '../context/NetworkContext';
import { copyLinkToClipboard } from '../services/directoryShareLinkService';
import { safeHttpUrl } from '../utils/safeContent';
import { FALLBACK_NOTE, isServiceContentTranslated } from '../utils/translationCoverage';
import {
  GHARAUNDA_ADMISSION_STEPS,
  GHARAUNDA_COST_SCHEDULE,
  GHARAUNDA_DIRECTORY_RECORDS,
  GHARAUNDA_DOCUMENT_CHECKLIST,
  GHARAUNDA_REGISTRATION_TIERS,
  GHARAUNDA_REPORT_REASONS,
  GHARAUNDA_RULE_CATEGORIES,
  GHARAUNDA_SCHEME_RULES,
  GHARAUNDA_STATUSES,
  INDIA_STATES_AND_UTS,
  NO_VACANCY_GUARANTEE_DISCLAIMER,
  STATUS_LABELS,
  buildSafeGharaundaAnalyticsEvent,
  buildShareableGharaundaPath,
  evaluateGharaundaAdmissionReadiness,
  filterGharaundaListings,
  filterGharaundaRules,
  getLocalizedGharaundaContent,
  hasForbiddenPersonalData,
  validateListingReportSubmission,
} from '../services/gharaundaGuideService';
import {
  GHARAUNDA_ADMISSION_STAGES,
  deleteAllGharaundaLocalData,
  deleteGharaundaListingReport,
  deleteGharaundaPrivateNote,
  exportGharaundaLocalData,
  readGharaundaLocalState,
  saveGharaundaChecklist,
  saveGharaundaListingReport,
  saveGharaundaPrivateNote,
  setGharaundaStorageConsent,
} from '../services/gharaundaGuideStorage';
import './GharaundaGuidePage.css';

const STAGE_LABELS = {
  not_started: 'Not started',
  verifying_ro_and_ngo_darpan: 'Verifying National Trust RO & NGO-Darpan status',
  confirming_vacancy_ratio: 'Confirming 20/26 occupancy & 1:1 BPL/Above-LIG seat',
  preparing_docs_and_llc: 'Preparing UDID, DOB, Income & LLC Guardianship docs',
  assessment_scheduled: 'Individual PwD Assessment scheduled with centre',
};

const REPORT_REASON_MAP = Object.fromEntries(
  GHARAUNDA_REPORT_REASONS.map((item) => [item.id, item.label])
);

export default function GharaundaGuidePage({
  loadDirectorySnapshot,
  onSubmitListingReport,
  loadingOverride = false,
  initialOffline,
  serviceUnavailableOverride = false,
  nowDate,
} = {}) {
  const { t, language, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const a11y = useAccessibility();
  const network = useNetwork();
  const [searchParams, setSearchParams] = useSearchParams();

  const [records, setRecords] = useState(() => GHARAUNDA_DIRECTORY_RECORDS);
  const [loading, setLoading] = useState(
    Boolean(loadingOverride) || Boolean(loadDirectorySnapshot)
  );
  const [serviceError, setServiceError] = useState(
    serviceUnavailableOverride
      ? 'Live Gharaunda directory sync is unavailable. Showing locally bundled official references and awaiting-verification state records.'
      : ''
  );

  const isOffline =
    typeof initialOffline === 'boolean'
      ? initialOffline
      : network
        ? network.isOnline === false
        : typeof navigator !== 'undefined'
          ? navigator.onLine === false
          : false;

  const [searchQuery, setSearchQuery] = useState(() => {
    const raw = searchParams.get('q') || '';
    return hasForbiddenPersonalData(raw) ? '' : raw;
  });
  const [jurisdictionType, setJurisdictionType] = useState(() => searchParams.get('type') || 'all');
  const [statusFilter, setStatusFilter] = useState(() => searchParams.get('status') || 'all');
  const [tierFilter, setTierFilter] = useState(() => searchParams.get('tier') || 'all');
  const [stateFilter, setStateFilter] = useState(() => searchParams.get('state') || 'all');
  const [activeRuleCategory, setActiveRuleCategory] = useState(
    () => searchParams.get('cat') || 'all'
  );

  const [validationAlert, setValidationAlert] = useState('');
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [shareFeedback, setShareFeedback] = useState('');

  // Readiness check inputs (coarse non-PII selections only)
  const [prepJurisdiction, setPrepJurisdiction] = useState('IN-CENTRAL');
  const [ageBand, setAgeBand] = useState('18_plus');
  const [disabilityCategory, setDisabilityCategory] = useState('autism');
  const [incomeTier, setIncomeTier] = useState('bpl_lig');
  const [hasUdidAndAadhaar, setHasUdidAndAadhaar] = useState('yes');
  const [hasLegalGuardianship, setHasLegalGuardianship] = useState('unsure');

  // Consent-gated local state (notes, checklist, and locally saved listing reports)
  const [localState, setLocalState] = useState(() => {
    try {
      return readGharaundaLocalState();
    } catch {
      return {
        consentGranted: false,
        checklistProgress: {},
        privateNotes: {},
        listingReports: [],
        updatedAt: '',
      };
    }
  });
  const [notesJurisdiction, setNotesJurisdiction] = useState('IN-CENTRAL');
  const [noteInput, setNoteInput] = useState(
    () => localState.privateNotes?.['IN-CENTRAL']?.noteText || ''
  );
  const [admissionStage, setAdmissionStage] = useState(
    () => localState.privateNotes?.['IN-CENTRAL']?.admissionStage || 'not_started'
  );
  const [noteError, setNoteError] = useState('');
  const [noteMessage, setNoteMessage] = useState('');
  const [exportPreview, setExportPreview] = useState(null);

  // Listing report form state
  const [reportListingId, setReportListingId] = useState(
    GHARAUNDA_DIRECTORY_RECORDS[0]?.id || 'gharaunda-central-ro-directory'
  );
  const [reportJurisdiction, setReportJurisdiction] = useState('IN-CENTRAL');
  const [reportReason, setReportReason] = useState('outdated_ro_status');
  const [reportSourceUrl, setReportSourceUrl] = useState('');
  const [reportObservedDate, setReportObservedDate] = useState('');
  const [reportSourceUnavailableConfirmed, setReportSourceUnavailableConfirmed] = useState(false);
  const [reportSummary, setReportSummary] = useState('');
  const [reportTrap, setReportTrap] = useState('');
  const [reportErrors, setReportErrors] = useState([]);
  const [reportFeedback, setReportFeedback] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [sessionReports, setSessionReports] = useState([]);

  const evaluationDate = useMemo(() => nowDate || new Date(), [nowDate]);

  const syncSnapshot = useCallback(async () => {
    if (!loadDirectorySnapshot) {
      setRecords(GHARAUNDA_DIRECTORY_RECORDS);
      setServiceError(
        serviceUnavailableOverride
          ? 'Live Gharaunda directory sync is unavailable. Showing locally bundled official references and awaiting-verification state records.'
          : ''
      );
      setLoading(Boolean(loadingOverride));
      return;
    }
    setLoading(true);
    setServiceError('');
    try {
      const next = await loadDirectorySnapshot();
      if (!Array.isArray(next) || next.length === 0) {
        throw new Error('Directory snapshot returned no records.');
      }
      setRecords(next);
      setLiveAnnouncement('Gharaunda directory records loaded.');
    } catch {
      setRecords(GHARAUNDA_DIRECTORY_RECORDS);
      setServiceError(
        'Live Gharaunda directory sync is unavailable. Showing locally bundled official references and awaiting-verification state records.'
      );
      setLiveAnnouncement('Live Gharaunda directory sync unavailable; fallback records shown.');
    } finally {
      setLoading(false);
    }
  }, [loadDirectorySnapshot, loadingOverride, serviceUnavailableOverride]);

  useEffect(() => {
    if (!loadDirectorySnapshot) return undefined;
    let active = true;
    (async () => {
      if (!active) return;
      await syncSnapshot();
    })();
    return () => {
      active = false;
    };
  }, [loadDirectorySnapshot, syncSnapshot]);

  const evaluatedRulesResult = useMemo(
    () =>
      filterGharaundaRules(
        GHARAUNDA_SCHEME_RULES,
        { category: activeRuleCategory, query: searchQuery },
        evaluationDate
      ),
    [activeRuleCategory, searchQuery, evaluationDate]
  );

  const filteredDirectory = useMemo(
    () =>
      filterGharaundaListings(
        records,
        {
          query: searchQuery,
          jurisdictionType,
          status: statusFilter,
          registrationTier: tierFilter,
          jurisdictionCode: stateFilter,
        },
        evaluationDate
      ),
    [records, searchQuery, jurisdictionType, statusFilter, tierFilter, stateFilter, evaluationDate]
  );

  const readinessResult = useMemo(
    () =>
      evaluateGharaundaAdmissionReadiness({
        jurisdictionCode: prepJurisdiction,
        ageBand,
        disabilityCategory,
        incomeTier,
        hasUdidAndAadhaar,
        hasLegalGuardianship,
      }),
    [
      prepJurisdiction,
      ageBand,
      disabilityCategory,
      incomeTier,
      hasUdidAndAadhaar,
      hasLegalGuardianship,
    ]
  );

  const combinedListingReports = useMemo(() => {
    const persisted = Array.isArray(localState.listingReports) ? localState.listingReports : [];
    const seen = new Set(persisted.map((item) => item.id));
    return [...persisted, ...sessionReports.filter((item) => !seen.has(item.id))];
  }, [localState.listingReports, sessionReports]);

  const handleSearchChange = (value) => {
    if (hasForbiddenPersonalData(value)) {
      setValidationAlert(
        'Search blocked: Please do not enter Aadhaar, PAN, UDID numbers, phone numbers, emails, or personal identifiers.'
      );
      return;
    }
    setValidationAlert('');
    setSearchQuery(value);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setJurisdictionType('all');
    setStatusFilter('all');
    setTierFilter('all');
    setStateFilter('all');
    setActiveRuleCategory('all');
    setValidationAlert('');
    setShareFeedback('');
    setSearchParams({}, { replace: true });
    setLiveAnnouncement('All Gharaunda guide filters reset.');
  };

  const handleCopyShareUrl = async () => {
    const { urlPath, omitted } = buildShareableGharaundaPath('/gharaunda-guide', {
      q: searchQuery,
      type: jurisdictionType,
      status: statusFilter,
      tier: tierFilter,
      state: stateFilter,
      cat: activeRuleCategory,
      privateNotes: noteInput,
      ageBand,
    });
    const safeEvent = buildSafeGharaundaAnalyticsEvent('gharaunda_share_filter', {
      jurisdictionType,
      statusFilter,
      tierFilter,
      stateFilter,
      privateNotes: noteInput,
    });
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const copyOutcome = await copyLinkToClipboard(`${origin}${urlPath}`);
    const omittedSuffix = omitted.length
      ? ' (private notes & personal readiness answers excluded)'
      : '';
    setShareFeedback(
      copyOutcome === 'copied'
        ? `Copied shareable filter link: ${urlPath}${omittedSuffix}`
        : `Shareable filter URL ready: ${urlPath}${omittedSuffix}`
    );
    setLiveAnnouncement(`Shareable filter link prepared for ${safeEvent.event}.`);
  };

  const handleToggleConsent = (checked) => {
    try {
      const next = setGharaundaStorageConsent(checked);
      if (checked) {
        let updated = next;
        if (Object.keys(localState.checklistProgress || {}).length > 0) {
          updated = saveGharaundaChecklist(localState.checklistProgress);
        }
        setLocalState(updated);
        setNoteMessage(
          'Local storage consent enabled. Checklist, private family notes, and listing reports will save strictly in this browser.'
        );
      } else {
        setLocalState(next);
        setNoteInput('');
        setAdmissionStage('not_started');
        setExportPreview(null);
        setNoteMessage('Storage consent withdrawn and all local Gharaunda data deleted.');
      }
      setNoteError('');
      setLiveAnnouncement(
        checked ? 'Local storage consent granted.' : 'Local storage consent withdrawn and data cleared.'
      );
    } catch (err) {
      setNoteError(err.message || 'Unable to update local storage consent.');
    }
  };

  const handleToggleChecklist = (id) => {
    const nextChecklist = {
      ...(localState.checklistProgress || {}),
      [id]: !localState.checklistProgress?.[id],
    };
    setLocalState((prev) => ({ ...prev, checklistProgress: nextChecklist }));
    if (!localState.consentGranted) {
      setNoteMessage(
        'Checklist updated for this session only. Enable storage consent below to save on this device.'
      );
      return;
    }
    try {
      const saved = saveGharaundaChecklist(nextChecklist);
      setLocalState(saved);
      setNoteError('');
      setLiveAnnouncement('Checklist progress saved locally.');
    } catch (err) {
      setNoteError(err.message || 'Unable to save checklist progress.');
    }
  };

  const handleSelectNotesJurisdiction = (code) => {
    setNotesJurisdiction(code);
    const existing = localState.privateNotes?.[code];
    setNoteInput(existing?.noteText || '');
    setAdmissionStage(existing?.admissionStage || 'not_started');
    setNoteError('');
    setNoteMessage('');
  };

  const handleSaveNote = (event) => {
    event.preventDefault();
    if (!localState.consentGranted) {
      setNoteError('Enable local browser storage consent before saving private family notes.');
      setNoteMessage('');
      return;
    }
    try {
      const saved = saveGharaundaPrivateNote(notesJurisdiction, {
        admissionStage,
        noteText: noteInput,
      });
      setLocalState(saved);
      setNoteError('');
      setNoteMessage(`Saved local family/guardian note for ${notesJurisdiction} (browser-only).`);
      setLiveAnnouncement(`Private note saved locally for ${notesJurisdiction}.`);
    } catch (err) {
      setNoteError(err.message || 'Unable to save local note.');
      setNoteMessage('');
    }
  };

  const handleDeleteNote = () => {
    try {
      const updated = deleteGharaundaPrivateNote(notesJurisdiction);
      setLocalState(updated);
      setNoteInput('');
      setAdmissionStage('not_started');
      setNoteError('');
      setNoteMessage(`Deleted local note for ${notesJurisdiction}.`);
      setLiveAnnouncement(`Deleted local note for ${notesJurisdiction}.`);
    } catch (err) {
      setNoteError(err.message || 'Unable to delete local note.');
    }
  };

  const handleDeleteAllData = () => {
    deleteAllGharaundaLocalData();
    setLocalState({
      consentGranted: false,
      checklistProgress: {},
      privateNotes: {},
      listingReports: [],
      updatedAt: '',
    });
    setSessionReports([]);
    setNoteInput('');
    setAdmissionStage('not_started');
    setExportPreview(null);
    setNoteError('');
    setNoteMessage('All saved Gharaunda checklist progress, private notes, and listing reports deleted.');
    setLiveAnnouncement('All local Gharaunda data cleared.');
  };

  const handleExportLocalData = () => {
    const payload = exportGharaundaLocalData(undefined, {
      ...localState,
      listingReports: combinedListingReports,
    });
    setExportPreview(payload);
    setNoteMessage('Exported JSON preview below (stored only in your browser).');
    setLiveAnnouncement('Local Gharaunda data exported to preview.');
  };

  const handleSubmitReport = async (event) => {
    event.preventDefault();
    setReportFeedback('');
    const targetRecord = records.find((r) => r.id === reportListingId);
    const validation = validateListingReportSubmission(
      {
        listingId: reportListingId,
        listingName: targetRecord?.jurisdictionName || reportListingId,
        jurisdictionCode: reportJurisdiction,
        reasonCategory: reportReason,
        summary: reportSummary,
        officialSourceUrl: reportSourceUrl,
        observedDate: reportObservedDate,
        sourceUnavailableConfirmed: reportSourceUnavailableConfirmed,
        website_trap: reportTrap,
      },
      evaluationDate
    );

    if (!validation.ok) {
      setReportErrors(validation.errors);
      return;
    }

    setReportErrors([]);
    setReportSubmitting(true);
    try {
      if (typeof onSubmitListingReport === 'function') {
        await onSubmitListingReport(validation.sanitizedReport);
      }

      if (localState.consentGranted) {
        const saved = saveGharaundaListingReport(validation.sanitizedReport);
        setLocalState(saved);
      } else {
        setSessionReports((prev) => [validation.sanitizedReport, ...prev]);
      }

      setReportSummary('');
      setReportSourceUrl('');
      setReportObservedDate('');
      setReportSourceUnavailableConfirmed(false);
      setReportFeedback(
        localState.consentGranted
          ? 'Listing report recorded locally with status "Awaiting Verification" for maintainer review.'
          : 'Listing report recorded for this session with status "Awaiting Verification". Enable storage consent below to keep it across reloads.'
      );
      setLiveAnnouncement('Outdated or inaccessible listing report recorded for review.');
    } catch {
      setReportErrors([
        'Could not submit the listing report right now. Your description was kept in the form so you can retry.',
      ]);
    } finally {
      setReportSubmitting(false);
    }
  };

  const handleDeleteReport = (reportId) => {
    setSessionReports((prev) => prev.filter((item) => item.id !== reportId));
    if (localState.consentGranted) {
      const updated = deleteGharaundaListingReport(reportId);
      setLocalState(updated);
    }
    setLiveAnnouncement('Listing report removed.');
  };

  const handleReadSummaryAloud = () => {
    if (a11y.isSpeaking) {
      a11y.stopSpeaking();
      return;
    }
    const text =
      'National Trust Gharaunda Group Home for Adults guide. Supports adults aged 18 and older with Autism, Cerebral Palsy, Intellectual Disability, or Multiple Disabilities. ' +
      'Standard capacity is 20 adults, maximum 26, with a 1 to 1 ratio between BPL or LIG funded seats and Above-LIG paid seats. ' +
      'Listing a centre does not guarantee a vacancy; always confirm Registered Organisation status on thenationaltrust.gov.in and schedule an Individual Assessment Test.';
    a11y.speakText(text);
  };

  const showLanguageFallback = !isServiceContentTranslated(language);

  const renderListingCard = (record, evaluation) => {
    const safeUrl = safeHttpUrl(record.officialSourceUrl);
    const tierClass = evaluation.isOfficialRegisteredCentre
      ? 'gg-card--official'
      : 'gg-card--unverified';

    return (
      <article key={record.id} className={`gg-card ${tierClass}`} aria-labelledby={`dir-${record.id}`}>
        <div className="gg-card-header">
          <h4 id={`dir-${record.id}`} style={{ margin: 0 }}>
            {record.jurisdictionName} ({record.jurisdictionCode})
          </h4>
          <div className="gg-badge-row">
            <span
              className={`gg-badge ${
                evaluation.isOfficialRegisteredCentre ? 'gg-badge--official' : 'gg-badge--unverified'
              }`}
            >
              {evaluation.registrationTierLabel}
            </span>
            <span className={`gg-badge gg-badge--${evaluation.displayStatus}`}>
              {evaluation.statusLabel}
              {evaluation.isStale ? ' (Stale)' : ''}
            </span>
          </div>
        </div>

        <p style={{ margin: 0 }}>{record.plainLanguageSummary}</p>

        {evaluation.transparencyNotice && (
          <p className="gg-muted" style={{ margin: 0 }}>
            <strong>Transparency Status:</strong> {evaluation.transparencyNotice}
          </p>
        )}

        {evaluation.detailsVisible && evaluation.isOfficialRegisteredCentre ? (
          <>
            {record.capacityDisclosure && (
              <p style={{ margin: 0 }}>
                <strong>Capacity &amp; Vacancy Rule:</strong> {record.capacityDisclosure}
              </p>
            )}
            {record.feesDisclosure && (
              <p style={{ margin: 0 }}>
                <strong>Published Cost / Fee Rule:</strong> {record.feesDisclosure}
              </p>
            )}
            {record.accessibilitySummary && (
              <p style={{ margin: 0 }}>
                <strong>Accessibility Notes:</strong> {record.accessibilitySummary}
              </p>
            )}
            {Array.isArray(record.facilities) && record.facilities.length > 0 && (
              <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
                {record.facilities.map((fac) => (
                  <li key={fac.id}>
                    <strong>{fac.name}</strong> — {fac.capacityText}
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <p className="gg-muted" style={{ margin: 0 }}>
            Local centre contacts, vacancies, and fee schedules are withheld until verified against an
            active National Trust Registered Organisation record.
          </p>
        )}

        <ul className="gg-meta-list gg-muted">
          <li>
            <strong>Issuing Authority:</strong> {record.issuingAuthority}
          </li>
          <li>
            <strong>Grievance &amp; Verification Route:</strong> {record.grievanceChannel}
          </li>
          <li>
            <strong>Publication / Basis:</strong>{' '}
            {record.publicationDate || record.effectiveDate || record.publicationBasis}
          </li>
          <li>
            <strong>Last Verified:</strong> {record.lastVerifiedDate}
          </li>
          <li>
            <strong>Official Portal:</strong>{' '}
            {safeUrl ? (
              <a href={safeUrl} target="_blank" rel="noopener noreferrer">
                {safeUrl}{' '}
                <ExternalLink size={14} aria-hidden="true" style={{ verticalAlign: 'middle' }} />
              </a>
            ) : (
              'Unavailable'
            )}
          </li>
        </ul>
      </article>
    );
  };

  return (
    <main
      className="gharaunda-guide-page section"
      aria-label={t('gharaundaGuide.title', 'National Trust Gharaunda Group-Home Availability and Admission Guide')}
    >
      <div className="container">
        <nav className="gg-skip-links" aria-label="Quick section links">
          <a className="gg-skip-link" href="#gg-rules">
            Scheme Rules &amp; Eligibility
          </a>
          <a className="gg-skip-link" href="#gg-costs">
            Published Costs
          </a>
          <a className="gg-skip-link" href="#gg-directory">
            Centres &amp; Unverified Listings
          </a>
          <a className="gg-skip-link" href="#gg-admission">
            Admission &amp; Docs
          </a>
          <a className="gg-skip-link" href="#gg-report">
            Report Listing
          </a>
          <a className="gg-skip-link" href="#gg-notes">
            Private Notes
          </a>
        </nav>

        <StandardPageHeader
          eyebrow={t('gharaundaGuide.eyebrow', 'National Trust Act, 1999 • Lifelong Adult Care')}
          eyebrowIcon={<Building2 size={15} />}
          badgeText={t('gharaundaGuide.badge', 'Source-Verified • Privacy-First')}
          badgeType="accent"
          title={t(
            'gharaundaGuide.title',
            'National Trust Gharaunda Group-Home Availability & Admission Guide'
          )}
          subtitle={t(
            'gharaundaGuide.subtitle',
            'Understand adult group-home eligibility (18+), support standards, Individual Assessment, family/guardian documents, published grant norms, vacancy confirmation, and official vs unverified centres.'
          )}
        >
          <div className="gg-toolbar" role="toolbar" aria-label="Reading and accessibility tools">
            <button
              type="button"
              className="gg-btn"
              aria-pressed={isPlainLanguage}
              onClick={togglePlainLanguage}
            >
              <Type size={16} aria-hidden="true" />
              {isPlainLanguage ? 'Plain Language: On' : 'Plain Language: Off'}
            </button>
            <button
              type="button"
              className="gg-btn"
              aria-pressed={a11y.isHighContrast}
              onClick={a11y.toggleHighContrast}
            >
              <Eye size={16} aria-hidden="true" />
              {a11y.isHighContrast ? 'High Contrast: On' : 'High Contrast'}
            </button>
            <button type="button" className="gg-btn" onClick={a11y.cycleFontSize}>
              Text Size: {a11y.fontSizeScale}
            </button>
            <button
              type="button"
              className="gg-btn"
              aria-pressed={a11y.isSpeaking}
              onClick={handleReadSummaryAloud}
            >
              {a11y.isSpeaking ? (
                <>
                  <VolumeX size={16} aria-hidden="true" /> Stop Reading
                </>
              ) : (
                <>
                  <Volume2 size={16} aria-hidden="true" /> Read Summary
                </>
              )}
            </button>
          </div>
        </StandardPageHeader>

        {showLanguageFallback && (
          <div className="gg-banner gg-banner--info" role="note">
            <UntranslatedBadge />
            <p className="gg-muted" style={{ marginTop: '0.4rem', marginBottom: 0 }}>
              {FALLBACK_NOTE}
            </p>
          </div>
        )}

        <div className="gg-banner gg-banner--warning" role="region" aria-label="Vacancy disclaimer">
          <div style={{ display: 'flex', gap: '0.65rem', alignItems: 'flex-start' }}>
            <AlertTriangle size={20} aria-hidden="true" style={{ flexShrink: 0, marginTop: '0.15rem' }} />
            <p style={{ margin: 0 }}>{NO_VACANCY_GUARANTEE_DISCLAIMER}</p>
          </div>
        </div>

        {isOffline && (
          <div className="gg-banner gg-banner--warning" role="status">
            <div style={{ display: 'flex', gap: '0.65rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <WifiOff size={20} aria-hidden="true" />
              <span>
                {t(
                  'gharaundaGuide.offlineNotice',
                  'You are offline. Bundled Gharaunda scheme rules, checklist, and consent-gated browser notes remain available; live RO confirmation requires connectivity.'
                )}
              </span>
            </div>
          </div>
        )}

        {serviceError && (
          <ErrorState
            title="Directory Sync Unavailable"
            message={serviceError}
            onRetry={loadDirectorySnapshot ? syncSnapshot : () => setServiceError('')}
            retryLabel={t('gharaundaGuide.retrySync', 'Retry Sync')}
          />
        )}

        <div className="gg-sr-only" role="status" aria-live="polite">
          {liveAnnouncement}
        </div>

        {/* 1. Scheme Rules & Statutory Provenance */}
        <section id="gg-rules" className="gg-panel" aria-labelledby="gg-rules-heading">
          <h2 id="gg-rules-heading">
            {t('gharaundaGuide.rulesHeading', '1. Official Gharaunda Rules, Eligibility & Vacancy Norms')}
          </h2>
          <p className="gg-muted">
            {t(
              'gharaundaGuide.rulesSubheading',
              'Every factual claim shows its issuing authority, official source URL, publication basis, last-verified date, and verification status.'
            )}
          </p>

          <div className="gg-tabs" role="tablist" aria-label="Gharaunda rule categories">
            <button
              type="button"
              role="tab"
              aria-selected={activeRuleCategory === 'all'}
              className="gg-tab"
              onClick={() => setActiveRuleCategory('all')}
            >
              {t('gharaundaGuide.allTopics', 'All Topics')}
            </button>
            {GHARAUNDA_RULE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={activeRuleCategory === cat.id}
                className="gg-tab"
                onClick={() => setActiveRuleCategory(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {evaluatedRulesResult.validationError ? (
            <div className="gg-banner gg-banner--error" role="alert">
              {evaluatedRulesResult.validationError}
            </div>
          ) : (
            <div className="gg-card-grid">
              {evaluatedRulesResult.items.map(({ rule, evaluation }) => {
                const localized = getLocalizedGharaundaContent(rule, language);
                const safeUrl = safeHttpUrl(rule.officialSourceUrl);
                return (
                  <article key={rule.id} className="gg-card" aria-labelledby={`rule-${rule.id}`}>
                    <div className="gg-card-header">
                      <h3 id={`rule-${rule.id}`} style={{ margin: 0 }}>
                        {isPlainLanguage ? localized.plainTitle : localized.title}
                      </h3>
                      <span className={`gg-badge gg-badge--${evaluation.displayStatus}`}>
                        {evaluation.statusLabel}
                        {evaluation.isStale ? ' (Stale)' : ''}
                      </span>
                    </div>

                    {localized.isFallback && language !== 'en' && (
                      <p className="gg-muted" style={{ margin: 0, fontSize: '0.88rem' }}>
                        {localized.fallbackNotice}
                      </p>
                    )}

                    {evaluation.detailsVisible ? (
                      <>
                        <p style={{ margin: 0 }}>
                          {isPlainLanguage ? localized.plainLanguageSummary : rule.summary}
                        </p>
                        <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
                          {rule.details.map((point) => (
                            <li key={point}>{point}</li>
                          ))}
                        </ul>
                      </>
                    ) : (
                      <p className="gg-muted" style={{ margin: 0 }}>
                        {evaluation.transparencyNotice}
                      </p>
                    )}

                    <ul className="gg-meta-list gg-muted">
                      <li>
                        <strong>Issuing Authority:</strong> {rule.issuingAuthority}
                      </li>
                      <li>
                        <strong>Jurisdiction:</strong> {rule.jurisdictionName} ({rule.jurisdictionCode})
                      </li>
                      <li>
                        <strong>Publication / Effective Date:</strong>{' '}
                        {rule.publicationDate || rule.effectiveDate || rule.publicationBasis}
                      </li>
                      <li>
                        <strong>Last Verified:</strong> {rule.lastVerifiedDate}
                      </li>
                      <li>
                        <strong>Official Source:</strong>{' '}
                        {safeUrl ? (
                          <a href={safeUrl} target="_blank" rel="noopener noreferrer">
                            {safeUrl}{' '}
                            <ExternalLink size={14} aria-hidden="true" style={{ verticalAlign: 'middle' }} />
                          </a>
                        ) : (
                          'Unavailable'
                        )}
                      </li>
                    </ul>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* 2. Published Costs & Funding Norms */}
        <section id="gg-costs" className="gg-panel" aria-labelledby="gg-costs-heading">
          <h2 id="gg-costs-heading">
            {t('gharaundaGuide.costsHeading', '2. Published Costs, Grant Norms & Above-LIG Paid Seats')}
          </h2>
          <p className="gg-muted">
            National Trust publishes grant-in-aid norms payable to Registered Organisations for
            eligible BPL/LIG seats. Above-LIG monthly fees are NOT fixed centrally and must be
            agreed in writing with the Registered Organisation.
          </p>

          <div className="gg-table-wrap">
            <table className="gg-table">
              <thead>
                <tr>
                  <th scope="col">Cost / Grant Component</th>
                  <th scope="col">Applicable Category</th>
                  <th scope="col">Published Norm / Status</th>
                  <th scope="col">Basis &amp; Verification Caveat</th>
                </tr>
              </thead>
              <tbody>
                {GHARAUNDA_COST_SCHEDULE.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.component}</strong>
                    </td>
                    <td>{row.applicableTier}</td>
                    <td>{row.publishedAmount}</td>
                    <td>
                      <div>{row.basis}</div>
                      <div className="gg-muted" style={{ fontSize: '0.88rem', marginTop: '0.25rem' }}>
                        {row.caveat}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 3. Official Registered Centres vs Unverified Organisations Directory */}
        <section id="gg-directory" className="gg-panel" aria-labelledby="gg-directory-heading">
          <h2 id="gg-directory-heading">
            {t(
              'gharaundaGuide.directoryHeading',
              '3. Directory: Official Registered Centres vs Unverified Organisations'
            )}
          </h2>
          <p className="gg-muted">
            {t(
              'gharaundaGuide.directorySubheading',
              'Official National Trust Registered Centre references are strictly separated from unverified organisations and unconfirmed State/UT rosters.'
            )}
          </p>

          <div className="gg-filter-grid">
            <label className="gg-field" htmlFor="gg-search-input">
              <span>{t('gharaundaGuide.searchLabel', 'Search state, centre type, or keyword')}</span>
              <input
                id="gg-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="e.g., Kerala, LLC, Samarth-cum-Gharaunda"
              />
            </label>

            <label className="gg-field" htmlFor="gg-state-filter">
              <span>{t('gharaundaGuide.stateFilterLabel', 'State / UT / Central')}</span>
              <select
                id="gg-state-filter"
                value={stateFilter}
                onChange={(e) => setStateFilter(e.target.value)}
              >
                <option value="all">All Jurisdictions (Central + 36 States/UTs)</option>
                <option value="IN-CENTRAL">IN-CENTRAL — All India</option>
                {INDIA_STATES_AND_UTS.map((place) => (
                  <option key={place.code} value={place.code}>
                    {place.code} — {place.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="gg-field" htmlFor="gg-type-filter">
              <span>{t('gharaundaGuide.typeFilterLabel', 'Jurisdiction Type')}</span>
              <select
                id="gg-type-filter"
                value={jurisdictionType}
                onChange={(e) => setJurisdictionType(e.target.value)}
              >
                <option value="all">All Types</option>
                <option value="central_reference">Central Statutory References</option>
                <option value="state">States</option>
                <option value="ut">Union Territories</option>
              </select>
            </label>

            <label className="gg-field" htmlFor="gg-tier-filter">
              <span>{t('gharaundaGuide.tierFilterLabel', 'Verification Tier')}</span>
              <select
                id="gg-tier-filter"
                value={tierFilter}
                onChange={(e) => setTierFilter(e.target.value)}
              >
                <option value="all">All Tiers (Separated Below)</option>
                <option value={GHARAUNDA_REGISTRATION_TIERS.OFFICIAL_REGISTERED_CENTRE}>
                  Official Registered Centres Only
                </option>
                <option value={GHARAUNDA_REGISTRATION_TIERS.UNVERIFIED_ORGANISATION}>
                  Unverified / Awaiting Verification Only
                </option>
              </select>
            </label>

            <label className="gg-field" htmlFor="gg-status-filter">
              <span>{t('gharaundaGuide.statusFilterLabel', 'Record Status')}</span>
              <select
                id="gg-status-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Statuses</option>
                {Object.values(GHARAUNDA_STATUSES).map((st) => (
                  <option key={st} value={st}>
                    {STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {validationAlert && (
            <div className="gg-banner gg-banner--error" role="alert">
              {validationAlert}
            </div>
          )}

          <div className="gg-actions-row">
            <button type="button" className="gg-btn" onClick={handleResetFilters}>
              {t('gharaundaGuide.resetFilters', 'Reset Filters')}
            </button>
            <button type="button" className="gg-btn" onClick={handleCopyShareUrl}>
              <Share2 size={16} aria-hidden="true" />
              {t('gharaundaGuide.copyShareLink', 'Copy Shareable Filter Link')}
            </button>
            {loadDirectorySnapshot && (
              <button type="button" className="gg-btn" onClick={syncSnapshot}>
                <RefreshCw size={16} aria-hidden="true" />
                Refresh Directory
              </button>
            )}
          </div>

          {shareFeedback && (
            <p className="gg-muted" role="status" style={{ marginTop: '0.65rem' }}>
              {shareFeedback}
            </p>
          )}

          {loading ? (
            <LoadingState
              title="Loading Gharaunda directory"
              message="Checking official National Trust references and state verification records..."
            />
          ) : filteredDirectory.allItems.length === 0 ? (
            <EmptyState
              title="No matching Gharaunda listings"
              message="No verified centre references or unverified state records match your current filters."
              actionLabel="Reset Filters"
              onAction={handleResetFilters}
            />
          ) : (
            <>
              <div className="gg-tier-group" aria-labelledby="gg-official-tier-heading">
                <h3 id="gg-official-tier-heading" style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
                  <ShieldCheck size={19} aria-hidden="true" />
                  Official Registered Centre References ({filteredDirectory.officialCentres.length})
                </h3>
                {filteredDirectory.officialCentres.length === 0 ? (
                  <p className="gg-muted">
                    No active official registered centre references match this filter. Check the
                    official National Trust portal (`thenationaltrust.gov.in`) directly.
                  </p>
                ) : (
                  <div className="gg-card-grid">
                    {filteredDirectory.officialCentres.map(({ record, evaluation }) =>
                      renderListingCard(record, evaluation)
                    )}
                  </div>
                )}
              </div>

              <div className="gg-tier-group" aria-labelledby="gg-unverified-tier-heading">
                <h3 id="gg-unverified-tier-heading" style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
                  <ShieldAlert size={19} aria-hidden="true" />
                  Unverified Organisations &amp; Unconfirmed State Rosters (
                  {filteredDirectory.unverifiedOrganisations.length})
                </h3>
                <p className="gg-muted">
                  These entries are NOT confirmed as active National Trust Registered Organisations
                  with live vacancies. Never share original UDID/Aadhaar cards or pay advance deposits
                  before checking `thenationaltrust.gov.in` and NGO-Darpan.
                </p>
                {filteredDirectory.unverifiedOrganisations.length === 0 ? (
                  <p className="gg-muted">No unverified listings in the current filter view.</p>
                ) : (
                  <div className="gg-card-grid">
                    {filteredDirectory.unverifiedOrganisations.map(({ record, evaluation }) =>
                      renderListingCard(record, evaluation)
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </section>

        {/* 4. Admission Journey, Documentation & Readiness Helper */}
        <section id="gg-admission" className="gg-panel" aria-labelledby="gg-admission-heading">
          <h2 id="gg-admission-heading">
            <ClipboardCheck
              size={20}
              aria-hidden="true"
              style={{ verticalAlign: 'text-bottom', marginRight: '0.4rem' }}
            />
            {t('gharaundaGuide.admissionHeading', '4. Admission Journey, Documents & Readiness Check')}
          </h2>
          <p className="gg-muted">
            {t(
              'gharaundaGuide.admissionSubheading',
              'Use this non-identifying checklist during RO verification, vacancy confirmation, and the Individual PwD Assessment Test.'
            )}
          </p>

          <ul className="gg-checklist">
            {GHARAUNDA_ADMISSION_STEPS.map((item) => (
              <li key={item.id} className="gg-checklist-item">
                <input
                  id={item.id}
                  type="checkbox"
                  checked={Boolean(localState.checklistProgress?.[item.id])}
                  onChange={() => handleToggleChecklist(item.id)}
                />
                <label htmlFor={item.id}>
                  <strong>
                    Step {item.step}: {item.title}
                  </strong>
                  <div className="gg-muted">{item.description}</div>
                </label>
              </li>
            ))}
          </ul>

          <h3 style={{ marginTop: '1.5rem' }}>Family &amp; Legal Guardian Document Checklist</h3>
          <div className="gg-card-grid">
            {GHARAUNDA_DOCUMENT_CHECKLIST.map((doc) => (
              <article key={doc.id} className="gg-card">
                <div className="gg-card-header">
                  <strong>{doc.title}</strong>
                  <span className="gg-badge gg-badge--unavailable">{doc.group}</span>
                </div>
                <p className="gg-muted" style={{ margin: 0 }}>
                  {doc.note}
                </p>
              </article>
            ))}
          </div>

          <h3 style={{ marginTop: '1.5rem' }}>
            {t('gharaundaGuide.preparednessHeading', 'Adult Admission Readiness Check (No Personal Data)')}
          </h3>
          <div className="gg-filter-grid">
            <label className="gg-field" htmlFor="gg-prep-jurisdiction">
              <span>Jurisdiction</span>
              <select
                id="gg-prep-jurisdiction"
                value={prepJurisdiction}
                onChange={(e) => setPrepJurisdiction(e.target.value)}
              >
                <option value="IN-CENTRAL">IN-CENTRAL — All India</option>
                {INDIA_STATES_AND_UTS.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="gg-field" htmlFor="gg-prep-age">
              <span>Applicant Age Group</span>
              <select
                id="gg-prep-age"
                value={ageBand}
                onChange={(e) => setAgeBand(e.target.value)}
              >
                <option value="18_plus">Adult (18 years or older)</option>
                <option value="under_18">Under 18 years</option>
                <option value="unsure">Unsure / Checking DOB proof</option>
              </select>
            </label>

            <label className="gg-field" htmlFor="gg-prep-disability">
              <span>Disability Category</span>
              <select
                id="gg-prep-disability"
                value={disabilityCategory}
                onChange={(e) => setDisabilityCategory(e.target.value)}
              >
                <option value="autism">Autism Spectrum Disorder</option>
                <option value="cerebral_palsy">Cerebral Palsy</option>
                <option value="intellectual_disability">Intellectual Disability (National Trust Act)</option>
                <option value="multiple_disabilities">Multiple Disabilities (National Trust Act)</option>
                <option value="other_rpwd">Other RPwD Act 2016 Disability Only</option>
                <option value="unsure">Unsure</option>
              </select>
            </label>

            <label className="gg-field" htmlFor="gg-prep-income">
              <span>Financial / Priority Bracket</span>
              <select
                id="gg-prep-income"
                value={incomeTier}
                onChange={(e) => setIncomeTier(e.target.value)}
              >
                <option value="bpl_lig">BPL / LIG Family</option>
                <option value="orphan_crisis">Orphan / Abandoned / Family in Crisis</option>
                <option value="above_lig">Above-LIG (Paid Seat)</option>
                <option value="unsure">Unsure</option>
              </select>
            </label>

            <label className="gg-field" htmlFor="gg-prep-udid">
              <span>Valid UDID / Disability Certificate &amp; Aadhaar?</span>
              <select
                id="gg-prep-udid"
                value={hasUdidAndAadhaar}
                onChange={(e) => setHasUdidAndAadhaar(e.target.value)}
              >
                <option value="yes">Yes</option>
                <option value="no">No / In progress</option>
                <option value="unsure">Unsure</option>
              </select>
            </label>

            <label className="gg-field" htmlFor="gg-prep-guardianship">
              <span>District LLC Legal Guardianship Certificate?</span>
              <select
                id="gg-prep-guardianship"
                value={hasLegalGuardianship}
                onChange={(e) => setHasLegalGuardianship(e.target.value)}
              >
                <option value="unsure">Unsure</option>
                <option value="yes">Yes (LLC Form C/D issued)</option>
                <option value="no">No / Need to apply</option>
                <option value="not_applicable">Natural parents acting directly (verify with RO)</option>
              </select>
            </label>
          </div>

          <div className="gg-banner gg-banner--info" style={{ marginTop: '1rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <CheckCircle2 size={18} aria-hidden="true" />
              <strong>{readinessResult.headline}</strong>
            </div>
            <p style={{ marginTop: '0.45rem' }}>{readinessResult.summary}</p>
            <p style={{ marginBottom: '0.25rem' }}>
              <strong>Documents to prepare:</strong>
            </p>
            <ul style={{ marginTop: 0 }}>
              {readinessResult.documents.map((doc) => (
                <li key={doc}>{doc}</li>
              ))}
            </ul>
            <p style={{ marginBottom: '0.25rem' }}>
              <strong>Next verification steps:</strong>
            </p>
            <ul style={{ marginTop: 0 }}>
              {readinessResult.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ul>
            <div className="gg-actions-row">
              <Link className="gg-btn" to="/samarth-navigator">
                Open Samarth Respite &amp; Under-18 Guide
              </Link>
              <Link className="gg-btn" to="/niramaya-guide">
                Open Niramaya Health Insurance Guide
              </Link>
            </div>
          </div>
        </section>

        {/* 5. Report Outdated or Inaccessible Listings */}
        <section id="gg-report" className="gg-panel" aria-labelledby="gg-report-heading">
          <h2 id="gg-report-heading" style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
            <Flag size={20} aria-hidden="true" />
            {t('gharaundaGuide.reportHeading', '5. Report an Outdated or Inaccessible Listing')}
          </h2>
          <p className="gg-muted">
            Flag broken government links, closed or unverified centres, misleading vacancy/fee
            claims, or physical/sensory accessibility barriers. Reports stay in an awaiting-verification
            queue and never contain Aadhaar, UDID numbers, or resident details.
          </p>

          <form onSubmit={handleSubmitReport}>
            <div className="gg-filter-grid">
              <label className="gg-field" htmlFor="gg-rep-listing">
                <span>Target Listing or State Record</span>
                <select
                  id="gg-rep-listing"
                  value={reportListingId}
                  onChange={(e) => setReportListingId(e.target.value)}
                >
                  {records.map((rec) => (
                    <option key={rec.id} value={rec.id}>
                      {rec.jurisdictionCode} — {rec.jurisdictionName}
                    </option>
                  ))}
                </select>
              </label>

              <label className="gg-field" htmlFor="gg-rep-jurisdiction">
                <span>Jurisdiction</span>
                <select
                  id="gg-rep-jurisdiction"
                  value={reportJurisdiction}
                  onChange={(e) => setReportJurisdiction(e.target.value)}
                >
                  <option value="IN-CENTRAL">IN-CENTRAL — All India</option>
                  {INDIA_STATES_AND_UTS.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.code} — {p.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="gg-field" htmlFor="gg-rep-reason">
                <span>Issue Type</span>
                <select
                  id="gg-rep-reason"
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                >
                  {GHARAUNDA_REPORT_REASONS.map((reason) => (
                    <option key={reason.id} value={reason.id}>
                      {reason.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="gg-field" htmlFor="gg-rep-date">
                <span>Observation or Notice Date</span>
                <input
                  id="gg-rep-date"
                  type="date"
                  value={reportObservedDate}
                  onChange={(e) => setReportObservedDate(e.target.value)}
                />
              </label>

              <label className="gg-field" htmlFor="gg-rep-url">
                <span>Official Source URL (.gov.in / .nic.in, if published)</span>
                <input
                  id="gg-rep-url"
                  type="url"
                  value={reportSourceUrl}
                  onChange={(e) => setReportSourceUrl(e.target.value)}
                  placeholder="https://thenationaltrust.gov.in/..."
                />
              </label>
            </div>

            <label className="gg-consent-label" htmlFor="gg-rep-no-url">
              <input
                id="gg-rep-no-url"
                type="checkbox"
                checked={reportSourceUnavailableConfirmed}
                onChange={(e) => setReportSourceUnavailableConfirmed(e.target.checked)}
              />
              <span>
                Confirm no updated public official URL is published yet (e.g., reporting a physical
                accessibility barrier or broken portal page)
              </span>
            </label>

            <label className="gg-field" htmlFor="gg-rep-summary" style={{ marginTop: '0.85rem' }}>
              <span>What is outdated, unverified, or inaccessible? (No personal identifiers)</span>
              <textarea
                id="gg-rep-summary"
                value={reportSummary}
                onChange={(e) => setReportSummary(e.target.value)}
                placeholder="e.g., Portal directory link returned 404 or centre entrance lacks ramp access."
              />
            </label>

            <label className="gg-honeypot" aria-hidden="true" htmlFor="gg-rep-trap">
              Leave empty
              <input
                id="gg-rep-trap"
                tabIndex={-1}
                autoComplete="off"
                value={reportTrap}
                onChange={(e) => setReportTrap(e.target.value)}
              />
            </label>

            {reportErrors.length > 0 && (
              <div className="gg-banner gg-banner--error" role="alert">
                <strong>Please fix the following before submitting:</strong>
                <ul style={{ margin: '0.35rem 0 0 1.2rem' }}>
                  {reportErrors.map((err) => (
                    <li key={err}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            {reportFeedback && (
              <div className="gg-banner gg-banner--success" role="status">
                {reportFeedback}
              </div>
            )}

            <div className="gg-actions-row">
              <button type="submit" className="gg-btn gg-btn--primary" disabled={reportSubmitting}>
                {reportSubmitting ? 'Submitting Report…' : 'Submit Listing Report'}
              </button>
            </div>
          </form>

          {combinedListingReports.length > 0 && (
            <div style={{ marginTop: '1.25rem' }}>
              <h3>Submitted Listing Reports Queue ({combinedListingReports.length})</h3>
              <div className="gg-card-grid">
                {combinedListingReports.map((rep) => (
                  <article key={rep.id} className="gg-card">
                    <div className="gg-card-header">
                      <strong>
                        {rep.jurisdictionCode} — {rep.listingName}
                      </strong>
                      <span className="gg-badge gg-badge--awaiting_verification">
                        {STATUS_LABELS[rep.status] || 'Awaiting Verification'}
                      </span>
                    </div>
                    <p style={{ margin: 0 }}>
                      <strong>Reason:</strong> {REPORT_REASON_MAP[rep.reasonCategory] || rep.reasonCategory}
                    </p>
                    <p style={{ margin: 0 }}>{rep.summary}</p>
                    <p className="gg-muted" style={{ margin: 0, fontSize: '0.88rem' }}>
                      Observed: {rep.observedDate} · Source:{' '}
                      {rep.officialSourceUrl || 'No public circular URL published yet'}
                    </p>
                    <div className="gg-actions-row" style={{ marginTop: '0.35rem' }}>
                      <button
                        type="button"
                        className="gg-btn gg-btn--danger"
                        onClick={() => handleDeleteReport(rep.id)}
                      >
                        <Trash2 size={15} aria-hidden="true" /> Delete Report
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 6. Private Family / Guardian Notes (Consent-Gated, Browser-Only) */}
        <section id="gg-notes" className="gg-panel" aria-labelledby="gg-notes-heading">
          <h2 id="gg-notes-heading">
            {t('gharaundaGuide.notesHeading', '6. Private Family / Guardian Notes (Browser-Only)')}
          </h2>
          <p className="gg-muted">
            Private admission notes are stored only with your explicit opt-in consent in this
            browser&apos;s localStorage. They are never added to shareable URLs, analytics, or
            listing reports. Do not enter Aadhaar, PAN, UDID numbers, phone numbers, or emails.
          </p>

          <label className="gg-consent-label" htmlFor="gg-storage-consent">
            <input
              id="gg-storage-consent"
              type="checkbox"
              checked={localState.consentGranted}
              onChange={(e) => handleToggleConsent(e.target.checked)}
            />
            <span>
              I consent to storing my non-PII Gharaunda checklist progress, private enquiry notes, and
              listing report drafts locally in this browser (unchecking deletes all saved local data).
            </span>
          </label>

          <form onSubmit={handleSaveNote} style={{ marginTop: '1rem' }}>
            <div className="gg-filter-grid">
              <label className="gg-field" htmlFor="gg-note-jurisdiction">
                <span>Jurisdiction for Note</span>
                <select
                  id="gg-note-jurisdiction"
                  value={notesJurisdiction}
                  onChange={(e) => handleSelectNotesJurisdiction(e.target.value)}
                >
                  <option value="IN-CENTRAL">IN-CENTRAL — All India</option>
                  {INDIA_STATES_AND_UTS.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.code} — {p.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="gg-field" htmlFor="gg-note-stage">
                <span>Admission Preparation Stage</span>
                <select
                  id="gg-note-stage"
                  value={admissionStage}
                  onChange={(e) => setAdmissionStage(e.target.value)}
                >
                  {GHARAUNDA_ADMISSION_STAGES.map((st) => (
                    <option key={st} value={st}>
                      {STAGE_LABELS[st]}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="gg-field" htmlFor="gg-note-text" style={{ marginTop: '1rem' }}>
              <span>Private Family / Guardian Enquiry Note (no personal identifiers)</span>
              <textarea
                id="gg-note-text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="e.g., Confirm 10-year lease verification and ask about Therapist assessment slot."
              />
            </label>

            {noteError && (
              <div className="gg-banner gg-banner--error" role="alert">
                {noteError}
              </div>
            )}

            {noteMessage && (
              <div className="gg-banner gg-banner--info" role="status">
                {noteMessage}
              </div>
            )}

            <div className="gg-actions-row">
              <button type="submit" className="gg-btn gg-btn--primary">
                Save Local Note
              </button>
              <button type="button" className="gg-btn" onClick={handleExportLocalData}>
                <Download size={16} aria-hidden="true" />
                Export Local Data (JSON)
              </button>
              <button type="button" className="gg-btn gg-btn--danger" onClick={handleDeleteNote}>
                <Trash2 size={16} aria-hidden="true" />
                Delete State Note
              </button>
              <button type="button" className="gg-btn gg-btn--danger" onClick={handleDeleteAllData}>
                <Trash2 size={16} aria-hidden="true" />
                Delete All Data
              </button>
            </div>
          </form>

          {exportPreview && (
            <pre className="gg-export-pre" aria-label="Exported local Gharaunda data JSON">
              {exportPreview}
            </pre>
          )}
        </section>
      </div>
    </main>
  );
}
