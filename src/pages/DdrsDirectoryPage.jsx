import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileWarning,
  HeartHandshake,
  Languages,
  Loader2,
  RefreshCw,
  RotateCcw,
  Scale,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  WifiOff,
} from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import { LanguageContext } from '../context/LanguageContext';
import { useAccessibility } from '../context/AccessibilityContext';
import { useNetwork } from '../context/NetworkContext';
import {
  DDRS_CORRECTION_REASONS,
  DDRS_DIRECTORY_RECORDS,
  DDRS_OFFICIAL_PORTALS,
  DDRS_SCHEME_RULES,
  DDRS_SERVICE_CATEGORIES,
  DDRS_STATUSES,
} from '../data/ddrsDirectoryData.js';
import {
  DDRS_SUPPORTED_LOCALES,
  getDdrsTranslationCoverage,
  getLocalizedDdrsRecordField,
  resolveDdrsMessage,
} from '../data/ddrsDirectoryMessages.js';
import {
  MAX_NOTE_LENGTH,
  PRIVATE_NOTES_BOUNDARY_NOTE,
  buildDdrsCorrectionRequest,
  buildSafeDdrsAnalyticsEvent,
  buildSafeDdrsShareUrl,
  checkDdrsPrivacyBoundary,
  evaluateDdrsEligibilityAndAccess,
  filterDdrsRecords,
  getDdrsJurisdictionOptions,
  getDdrsSchemeRules,
  parseDdrsShareParams,
} from '../services/ddrsDirectoryService.js';
import {
  DDRS_ENQUIRY_STATUSES,
  DDRS_PREP_CHECKLIST_ITEMS,
  deleteAllDdrsLocalData,
  deleteDdrsEnquiryNote,
  exportDdrsNotesPayload,
  readDdrsLocalData,
  saveDdrsEnquiryNote,
  setDdrsStorageConsent,
} from '../services/ddrsDirectoryStorage.js';
import { copyLinkToClipboard } from '../services/directoryShareLinkService.js';
import { safeHttpUrl } from '../utils/safeContent.js';
import './DdrsDirectoryPage.css';

const ENTITY_FILTER_OPTIONS = Object.freeze([
  { id: 'all', label: 'All records' },
  { id: 'ddrs_funded_ngo', label: 'DDRS-Funded NGOs (Not Govt Offices)' },
  { id: 'government_office_or_ddrc', label: 'Government / Verification Desks' },
  { id: 'statutory_grievance_body', label: 'Statutory Grievance Bodies' },
  { id: 'scheme_rule', label: 'Guideline Notices' },
]);

const CORRECTION_REASON_LABELS = Object.freeze({
  operational_status_change: 'Operational status changed (active / paused / closed)',
  organisation_name_or_address: 'Organisation name or address correction',
  service_category_mismatch: 'DDRS project / service category mismatch',
  district_or_jurisdiction_error: 'State or district jurisdiction mismatch',
  grant_period_or_instalment_duplicate: 'Grant period or duplicate instalment entry',
  broken_or_superseded_source_url: 'Broken or superseded official source link',
});

const ENQUIRY_STATUS_LABELS = Object.freeze({
  not_contacted: 'Not contacted yet',
  verifying_with_district_office: 'Verifying current sanction with District Welfare Office',
  contacted_centre_directly: 'Contacted NGO centre directly',
  awaiting_intake_response: 'Awaiting centre response on timings / intake',
});

const LOCALE_LABELS = Object.freeze({
  en: 'English',
  hi: 'हिन्दी (Hindi)',
  bn: 'বাংলা (Bengali)',
  ta: 'தமிழ் (Tamil)',
});

function downloadJsonOrText(filename, content, mimeType = 'application/json;charset=utf-8') {
  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export default function DdrsDirectoryPage({
  loadRecords = null,
  initialRecords = DDRS_DIRECTORY_RECORDS,
  initialDirectoryState,
  referenceDate,
  offlineOverride,
} = {}) {
  const langCtx = useContext(LanguageContext);
  const [localLang, setLocalLang] = useState(langCtx?.language || 'en');
  const activeLang = langCtx?.language || localLang;
  const [localPlainMode, setLocalPlainMode] = useState(Boolean(langCtx?.isPlainLanguage));
  const isPlainLanguage =
    typeof langCtx?.isPlainLanguage === 'boolean' ? langCtx.isPlainLanguage : localPlainMode;

  useAccessibility();
  const network = useNetwork();

  const [browserOffline, setBrowserOffline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine === false : false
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

  const isOffline =
    typeof offlineOverride === 'boolean'
      ? offlineOverride
      : network
        ? !network.isOnline
        : browserOffline;

  const [searchParams, setSearchParams] = useSearchParams();
  const initialFromUrl = useMemo(() => parseDdrsShareParams(searchParams), [searchParams]);

  const [directoryState, setDirectoryState] = useState(() => {
    if (initialDirectoryState) return initialDirectoryState;
    return loadRecords ? 'loading' : 'ready';
  });
  const [records, setRecords] = useState(() =>
    (initialDirectoryState || (loadRecords ? 'loading' : 'ready')) === 'ready' ? initialRecords : []
  );
  const [loadError, setLoadError] = useState('');
  const [announcement, setAnnouncement] = useState('');

  const [filters, setFilters] = useState(() => ({
    entityType: initialFromUrl.entityType,
    state: initialFromUrl.state,
    district: initialFromUrl.district,
    category: initialFromUrl.category,
    status: initialFromUrl.status,
    hideStale: initialFromUrl.hideStale,
    query: initialFromUrl.query,
    includeNational: true,
  }));
  const [searchPrivacyAlert, setSearchPrivacyAlert] = useState(
    initialFromUrl.queryBlockedForPrivacy
      ? 'Text resembling personal identifiers was removed from the URL search parameter for privacy.'
      : ''
  );
  const [shareFeedback, setShareFeedback] = useState('');

  // Eligibility / access readiness check (non-PII coarse choices)
  const [readinessRole, setReadinessRole] = useState('beneficiary_family');
  const [hasUdid, setHasUdid] = useState('unsure');
  const [ngoEntityType, setNgoEntityType] = useState('society_trust_section8');
  const [hasNgoDarpanId, setHasNgoDarpanId] = useState('unsure');

  // Local consent-gated private enquiry notes state
  const [localStore, setLocalStore] = useState(() => {
    try {
      return readDdrsLocalData();
    } catch {
      return { schemaVersion: 1, consentGranted: false, consentUpdatedAt: '', notes: {} };
    }
  });
  const [selectedNoteRecordId, setSelectedNoteRecordId] = useState(
    () => initialRecords[0]?.id || ''
  );
  const effectiveNoteRecordId = useMemo(
    () =>
      records.some((r) => r.id === selectedNoteRecordId)
        ? selectedNoteRecordId
        : records[0]?.id || '',
    [records, selectedNoteRecordId]
  );
  const [draftNoteText, setDraftNoteText] = useState(
    () => localStore.notes?.[initialRecords[0]?.id]?.note || ''
  );
  const [draftEnquiryStatus, setDraftEnquiryStatus] = useState(
    () => localStore.notes?.[initialRecords[0]?.id]?.enquiryStatus || 'not_contacted'
  );
  const [draftChecklist, setDraftChecklist] = useState(
    () => localStore.notes?.[initialRecords[0]?.id]?.completedChecklist || {}
  );
  const [noteError, setNoteError] = useState('');
  const [noteFeedback, setNoteFeedback] = useState('');
  const [exportedNotesJson, setExportedNotesJson] = useState('');

  // Source-backed correction request form state
  const [correctionForm, setCorrectionForm] = useState({
    recordId: initialRecords[0]?.id || '',
    reason: DDRS_CORRECTION_REASONS[0],
    officialSourceUrl: '',
    sourceDate: '',
    proposedChange: '',
  });
  const effectiveCorrectionRecordId = useMemo(
    () =>
      records.some((r) => r.id === correctionForm.recordId)
        ? correctionForm.recordId
        : records[0]?.id || '',
    [records, correctionForm.recordId]
  );
  const [correctionErrors, setCorrectionErrors] = useState({});
  const [correctionRequestDraft, setCorrectionRequestDraft] = useState(null);
  const [correctionFeedback, setCorrectionFeedback] = useState('');

  const resultsRegionRef = useRef(null);
  const shouldFocusResultsRef = useRef(false);
  const notesHeadingRef = useRef(null);
  const correctionHeadingRef = useRef(null);

  const [evalDate] = useState(() => referenceDate || '2026-12-23');

  const msg = useCallback(
    (key, fallback = '') => resolveDdrsMessage(activeLang, key, fallback).text,
    [activeLang]
  );
  const translationCoverage = useMemo(
    () => getDdrsTranslationCoverage(activeLang),
    [activeLang]
  );

  useEffect(() => {
    document.title = `${msg('page.title')} | Civic Help Setu`;
  }, [msg]);

  useEffect(() => {
    if (directoryState === 'ready' && shouldFocusResultsRef.current) {
      shouldFocusResultsRef.current = false;
      resultsRegionRef.current?.focus();
    }
  }, [directoryState]);

  const fetchRecords = useCallback(async () => {
    if (!loadRecords) return;
    setDirectoryState('loading');
    setLoadError('');
    try {
      const next = await loadRecords();
      setRecords(Array.isArray(next) ? next : []);
      setDirectoryState('ready');
      setAnnouncement('DDRS directory loaded.');
    } catch {
      setDirectoryState('error');
      setLoadError(msg('state.unavailable'));
      setAnnouncement('DDRS directory service unavailable.');
    }
  }, [loadRecords, msg]);

  useEffect(() => {
    if (!loadRecords || initialDirectoryState === 'error' || initialDirectoryState === 'ready') {
      return undefined;
    }
    let active = true;
    async function init() {
      try {
        const next = await loadRecords();
        if (!active) return;
        setRecords(Array.isArray(next) ? next : []);
        setDirectoryState('ready');
        setAnnouncement('DDRS directory loaded.');
      } catch {
        if (!active) return;
        setDirectoryState('error');
        setLoadError(msg('state.unavailable'));
        setAnnouncement('DDRS directory service unavailable.');
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [loadRecords, initialDirectoryState, msg]);

  const handleLanguageChange = (nextLang) => {
    if (langCtx?.setLanguage) {
      langCtx.setLanguage(nextLang);
    }
    setLocalLang(nextLang);
    setAnnouncement(`Language changed to ${LOCALE_LABELS[nextLang] || nextLang}.`);
  };

  const handleTogglePlainLanguage = () => {
    if (langCtx?.togglePlainLanguage) {
      langCtx.togglePlainLanguage();
    } else {
      setLocalPlainMode((prev) => !prev);
    }
  };

  const jurisdictionOptions = useMemo(
    () => getDdrsJurisdictionOptions(records, filters.state),
    [records, filters.state]
  );

  const filteredRecords = useMemo(
    () => filterDdrsRecords(records, filters, evalDate),
    [records, filters, evalDate]
  );

  const schemeRules = useMemo(
    () => getDdrsSchemeRules('all', DDRS_SCHEME_RULES, evalDate),
    [evalDate]
  );

  const complaintRules = useMemo(
    () => schemeRules.filter((r) => r.topic === 'complaint_routes'),
    [schemeRules]
  );

  const handleFilterChange = (field, value) => {
    if (field === 'query') {
      const privacy = checkDdrsPrivacyBoundary(value);
      if (privacy.blocked) {
        setSearchPrivacyAlert(
          `Blocked sensitive search input (${privacy.reasons.join(', ')}). Search only by NGO name, district, or project category.`
        );
        return;
      }
      setSearchPrivacyAlert('');
    }

    const nextFilters = { ...filters, [field]: value };
    if (field === 'state') {
      nextFilters.district = 'All';
    }
    setFilters(nextFilters);
    const { path } = buildSafeDdrsShareUrl('', nextFilters);
    const queryPart = path.includes('?') ? path.split('?')[1] : '';
    setSearchParams(new URLSearchParams(queryPart), { replace: true });
    buildSafeDdrsAnalyticsEvent(nextFilters);
  };

  const handleResetFilters = () => {
    const clean = {
      entityType: 'all',
      state: 'All',
      district: 'All',
      category: 'all',
      status: 'all',
      hideStale: false,
      query: '',
      includeNational: true,
    };
    setFilters(clean);
    setSearchPrivacyAlert('');
    setShareFeedback('');
    setSearchParams(new URLSearchParams(), { replace: true });
    setAnnouncement('All DDRS directory filters cleared.');
    resultsRegionRef.current?.focus();
  };

  const handleShareLink = async () => {
    const hasNotes = Object.keys(localStore.notes || {}).length > 0;
    const { path, omitted } = buildSafeDdrsShareUrl('/ddrs-directory', {
      ...filters,
      hasPrivateNotes: hasNotes,
      hasPersonalReadinessAnswers: true,
    });
    const fullUrl =
      typeof window !== 'undefined' && window.location?.origin
        ? `${window.location.origin}${path}`
        : path;
    const copyResult = await copyLinkToClipboard(fullUrl);
    const omittedText = omitted.length
      ? ` Excluded from link for privacy: ${omitted.join(', ')}.`
      : '';
    setShareFeedback(
      copyResult === 'copied'
        ? `Safe filter link copied (${path}).${omittedText}`
        : `Safe filter link ready: ${fullUrl}.${omittedText}`
    );
  };

  const handleSelectRecordForNotes = (recordId) => {
    setSelectedNoteRecordId(recordId);
    const existing = localStore.notes?.[recordId];
    setDraftNoteText(existing?.note || '');
    setDraftEnquiryStatus(existing?.enquiryStatus || 'not_contacted');
    setDraftChecklist(existing?.completedChecklist || {});
    setNoteError('');
    setNoteFeedback('');
    requestAnimationFrame(() => notesHeadingRef.current?.focus());
  };

  const handleSelectRecordForCorrection = (recordId) => {
    setCorrectionForm((prev) => ({ ...prev, recordId }));
    setCorrectionErrors({});
    setCorrectionFeedback('');
    requestAnimationFrame(() => correctionHeadingRef.current?.focus());
  };

  const handleToggleStorageConsent = (granted) => {
    try {
      const next = setDdrsStorageConsent(granted);
      setLocalStore(next);
      setNoteError('');
      if (!granted) {
        setDraftNoteText('');
        setDraftChecklist({});
        setExportedNotesJson('');
        setNoteFeedback('Browser-local storage consent withdrawn and all saved notes purged.');
      } else {
        setNoteFeedback('Browser-local storage consent enabled on this device.');
      }
    } catch (err) {
      setNoteError(err.message);
    }
  };

  const handleSavePrivateNote = (event) => {
    event.preventDefault();
    setNoteError('');
    setNoteFeedback('');
    try {
      const next = saveDdrsEnquiryNote(
        effectiveNoteRecordId,
        {
          enquiryStatus: draftEnquiryStatus,
          note: draftNoteText,
          completedChecklist: draftChecklist,
        },
        undefined,
        { allowImplicitConsent: false }
      );
      setLocalStore(next);
      setNoteFeedback('Private enquiry note saved locally in this browser only.');
      setAnnouncement('Private enquiry note saved locally.');
    } catch (err) {
      setNoteError(err.message);
    }
  };

  const handleDeleteEntryNote = () => {
    setNoteError('');
    setNoteFeedback('');
    try {
      const next = deleteDdrsEnquiryNote(effectiveNoteRecordId);
      setLocalStore(next);
      setDraftNoteText('');
      setDraftEnquiryStatus('not_contacted');
      setDraftChecklist({});
      setNoteFeedback('Deleted private enquiry note for this record.');
    } catch (err) {
      setNoteError(err.message);
    }
  };

  const handleDeleteAllNotes = () => {
    setNoteError('');
    setNoteFeedback('');
    try {
      const next = deleteAllDdrsLocalData();
      setLocalStore(next);
      setDraftNoteText('');
      setDraftEnquiryStatus('not_contacted');
      setDraftChecklist({});
      setExportedNotesJson('');
      setNoteFeedback('All saved DDRS enquiry notes deleted from this device.');
    } catch (err) {
      setNoteError(err.message);
    }
  };

  const handleExportNotes = () => {
    try {
      const payload = exportDdrsNotesPayload();
      const serialized = JSON.stringify(payload, null, 2);
      setExportedNotesJson(serialized);
      downloadJsonOrText('ddrs-private-enquiry-notes.json', serialized);
      setNoteFeedback('Exported browser-local enquiry notes as JSON.');
    } catch (err) {
      setNoteError(err.message);
    }
  };

  const handleCorrectionSubmit = (event) => {
    event.preventDefault();
    setCorrectionFeedback('');
    const targetRecord =
      records.find((r) => r.id === effectiveCorrectionRecordId) || records[0];
    const result = buildDdrsCorrectionRequest(targetRecord, correctionForm);
    if (!result.ok) {
      setCorrectionErrors(result.errors);
      setCorrectionRequestDraft(null);
      return;
    }
    setCorrectionErrors({});
    setCorrectionRequestDraft(result.request);
    setCorrectionFeedback(
      'Source-backed correction request validated. Official directory records remain unchanged until maintainer verification.'
    );
  };

  const handleDownloadCorrectionText = () => {
    if (!correctionRequestDraft) return;
    const body = [
      'DDRS Service Provider Directory — Source-Backed Correction Request',
      `Record ID: ${correctionRequestDraft.recordId}`,
      `Organisation / Entry: ${correctionRequestDraft.organisationName}`,
      `Jurisdiction: ${correctionRequestDraft.jurisdiction}`,
      `Reason: ${CORRECTION_REASON_LABELS[correctionRequestDraft.reason] || correctionRequestDraft.reason}`,
      `Official Source URL: ${correctionRequestDraft.officialSourceUrl}`,
      `Official Source Date: ${correctionRequestDraft.sourceDate}`,
      `Status: ${correctionRequestDraft.status}`,
      '',
      'Proposed Factual Correction:',
      correctionRequestDraft.proposedChange,
    ].join('\n');
    downloadJsonOrText(
      `ddrs-correction-${correctionRequestDraft.recordId}.txt`,
      body,
      'text/plain;charset=utf-8'
    );
  };

  const getCategoryLabel = (catId) => {
    const cat = DDRS_SERVICE_CATEGORIES.find((c) => c.id === catId);
    if (!cat) return catId;
    return isPlainLanguage ? cat.plainLanguageLabel : cat.label;
  };

  return (
    <div className="ddrs-directory-page section">
      <div className="container">
        <nav className="ddrs-skip-nav" aria-label="Section shortcuts">
          <a href="#ddrs-filters">Jump to filters</a>
          <a href="#ddrs-directory-results">Jump to directory records</a>
          <a href="#ddrs-scheme-overview">Scheme &amp; categories</a>
          <a href="#ddrs-referral-complaints">Referral &amp; complaint routes</a>
          <a href="#ddrs-private-notes">Private enquiry notes</a>
          <a href="#ddrs-correction-requests">Request a correction</a>
        </nav>

        <StandardPageHeader
          eyebrow={msg('page.eyebrow')}
          eyebrowIcon={<HeartHandshake size={16} />}
          badgeText="DEPwD Guidelines · w.e.f. 2024-10-01"
          badgeType="accent"
          title={msg('page.title')}
          subtitle={msg('page.subtitle')}
        />

        <div className="ddrs-toolbar">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center' }}>
            <label htmlFor="ddrs-lang-select" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600 }}>
              <Languages size={16} aria-hidden="true" />
              <span>Language</span>
            </label>
            <select
              id="ddrs-lang-select"
              aria-label="Directory language"
              value={activeLang}
              onChange={(e) => handleLanguageChange(e.target.value)}
              style={{ minHeight: 44, padding: '0.45rem 0.7rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-main)', background: 'var(--bg-main)', color: 'var(--text-primary)' }}
            >
              {DDRS_SUPPORTED_LOCALES.map((code) => (
                <option key={code} value={code}>
                  {LOCALE_LABELS[code]}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="ddrs-btn"
              aria-pressed={isPlainLanguage}
              onClick={handleTogglePlainLanguage}
            >
              {msg('filters.plainLanguage')}
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <Link className="ddrs-btn" to="/early-intervention-directory">
              Early intervention &amp; DEICs
            </Link>
            <Link className="ddrs-btn" to="/disability-grievance-navigator">
              State Commissioners
            </Link>
            <Link className="ddrs-btn" to="/office-directory">
              Govt office accessibility
            </Link>
          </div>
        </div>

        {activeLang !== 'en' && (
          <div className="ddrs-banner ddrs-banner--fallback" role="status">
            <AlertTriangle size={18} aria-hidden="true" />
            <div>
              <strong>English fallback notice ({translationCoverage.percent}% UI translated):</strong>{' '}
              <span>{msg('notice.translationFallback')}</span>
            </div>
          </div>
        )}

        {isOffline && (
          <div className="ddrs-banner ddrs-banner--offline" role="status">
            <WifiOff size={18} aria-hidden="true" />
            <div>
              <strong>Offline mode:</strong> <span>{msg('state.offline')}</span>
            </div>
          </div>
        )}

        <aside className="ddrs-notice-grid" aria-label="Important scheme and privacy notices">
          <div className="ddrs-notice-card">
            <h2>{msg('notice.distinctionTitle')}</h2>
            <p>{msg('notice.distinctionBody')}</p>
          </div>
          <div className="ddrs-notice-card ddrs-notice-card--warning">
            <h2>{msg('notice.nonGuaranteeTitle')}</h2>
            <p>{msg('notice.nonGuaranteeBody')}</p>
          </div>
          <div className="ddrs-notice-card ddrs-notice-card--privacy">
            <h2>{msg('notice.privacyTitle')}</h2>
            <p>{msg('notice.privacyBody')}</p>
          </div>
        </aside>

        {directoryState === 'loading' && (
          <section className="ddrs-panel" aria-busy="true" aria-live="polite">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <Loader2 size={20} aria-hidden="true" />
              <span>{msg('state.loading')}</span>
            </div>
          </section>
        )}

        {directoryState === 'error' && (
          <section className="ddrs-panel ddrs-banner--error" role="alert">
            <h2>Directory service temporarily unavailable</h2>
            <p>{loadError || msg('state.unavailable')}</p>
            <div className="ddrs-actions-row">
              <button
                type="button"
                className="ddrs-btn ddrs-btn--primary"
                onClick={() => {
                  shouldFocusResultsRef.current = true;
                  fetchRecords();
                }}
              >
                <RefreshCw size={16} aria-hidden="true" />
                <span>{msg('state.retry')}</span>
              </button>
              <a
                className="ddrs-btn"
                href="https://depwd.gov.in/en/ddrs/"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>DEPwD DDRS Portal</span>
                <ExternalLink size={15} aria-hidden="true" />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
              <a
                className="ddrs-btn"
                href="https://grants.depwd.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>e-Anudaan Portal</span>
                <ExternalLink size={15} aria-hidden="true" />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </div>
          </section>
        )}

        {directoryState === 'ready' && (
          <>
            <section id="ddrs-filters" className="ddrs-panel" aria-labelledby="ddrs-filters-heading">
              <h2 id="ddrs-filters-heading">{msg('filters.heading')}</h2>

              <div className="ddrs-tabs" role="group" aria-label={msg('filters.entityType')}>
                {ENTITY_FILTER_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className="ddrs-btn"
                    aria-pressed={filters.entityType === opt.id}
                    onClick={() => handleFilterChange('entityType', opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="ddrs-filter-grid">
                <label className="ddrs-field">
                  <span>{msg('filters.state')}</span>
                  <select
                    aria-label={msg('filters.state')}
                    value={filters.state}
                    onChange={(e) => handleFilterChange('state', e.target.value)}
                  >
                    <option value="All">All States &amp; Union Territories</option>
                    {jurisdictionOptions.states.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="ddrs-field">
                  <span>{msg('filters.district')}</span>
                  <select
                    aria-label={msg('filters.district')}
                    value={filters.district}
                    disabled={filters.state === 'All' || jurisdictionOptions.districts.length === 0}
                    onChange={(e) => handleFilterChange('district', e.target.value)}
                  >
                    <option value="All">
                      {filters.state === 'All'
                        ? 'Select a state first'
                        : jurisdictionOptions.districts.length === 0
                          ? 'No district entries in current snapshot'
                          : 'All districts in selected state'}
                    </option>
                    {jurisdictionOptions.districts.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="ddrs-field">
                  <span>{msg('filters.category')}</span>
                  <select
                    aria-label={msg('filters.category')}
                    value={filters.category}
                    onChange={(e) => handleFilterChange('category', e.target.value)}
                  >
                    <option value="all">All 8 DDRS service categories</option>
                    {DDRS_SERVICE_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="ddrs-field">
                  <span>{msg('filters.status')}</span>
                  <select
                    aria-label={msg('filters.status')}
                    value={filters.status}
                    onChange={(e) => handleFilterChange('status', e.target.value)}
                  >
                    <option value="all">All verification statuses</option>
                    {DDRS_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {msg(`status.${st}`)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="ddrs-field">
                  <span>{msg('filters.search')}</span>
                  <input
                    type="search"
                    aria-label={msg('filters.search')}
                    value={filters.query}
                    maxLength={100}
                    onChange={(e) => handleFilterChange('query', e.target.value)}
                    placeholder="e.g., Subarnapur, Halfway Home, NRDC"
                  />
                </label>
              </div>

              {searchPrivacyAlert && (
                <p role="alert" className="ddrs-error-text">
                  {searchPrivacyAlert}
                </p>
              )}

              <div className="ddrs-actions-row">
                <label className="ddrs-checkbox-label">
                  <input
                    type="checkbox"
                    checked={filters.hideStale}
                    onChange={(e) => handleFilterChange('hideStale', e.target.checked)}
                  />
                  <span>{msg('filters.hideStale')}</span>
                </label>

                <button type="button" className="ddrs-btn" onClick={handleResetFilters}>
                  <RotateCcw size={16} aria-hidden="true" />
                  <span>{msg('filters.reset')}</span>
                </button>

                <button type="button" className="ddrs-btn" onClick={handleShareLink}>
                  <Share2 size={16} aria-hidden="true" />
                  <span>{msg('filters.share')}</span>
                </button>
              </div>

              {shareFeedback && (
                <p className="ddrs-status-text" role="status" aria-live="polite">
                  {shareFeedback}
                </p>
              )}
            </section>

            <section
              id="ddrs-directory-results"
              ref={resultsRegionRef}
              tabIndex={-1}
              className="ddrs-panel"
              aria-labelledby="ddrs-results-heading"
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.5rem' }}>
                <h2 id="ddrs-results-heading">Verified &amp; Tracked DDRS Directory Entries</h2>
                <p aria-live="polite" style={{ margin: 0, fontWeight: 600 }}>
                  Showing {filteredRecords.length} of {records.length} record{records.length === 1 ? '' : 's'}
                </p>
              </div>

              {filteredRecords.length === 0 ? (
                <div className="ddrs-info-box" role="status">
                  <strong>{msg('state.empty')}</strong>
                  <p style={{ margin: '0.45rem 0' }}>{msg('state.emptyGuidance')}</p>
                  <div className="ddrs-actions-row">
                    <button type="button" className="ddrs-btn ddrs-btn--primary" onClick={handleResetFilters}>
                      {msg('filters.reset')}
                    </button>
                    <a
                      className="ddrs-btn"
                      href="https://depwd.gov.in/en/ddrs/"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>Verify on DEPwD DDRS</span>
                      <ExternalLink size={15} aria-hidden="true" />
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </div>
                </div>
              ) : (
                <div className="ddrs-cards">
                  {filteredRecords.map((entry) => {
                    const { verification } = entry;
                    const localizedTitle = getLocalizedDdrsRecordField(entry, 'projectTitle', activeLang);
                    const localizedSummary = getLocalizedDdrsRecordField(entry, 'plainLanguageSummary', activeLang);
                    const readiness = evaluateDdrsEligibilityAndAccess(
                      entry,
                      {
                        role: readinessRole,
                        state: filters.state,
                        hasUdid,
                        ngoEntityType,
                        hasNgoDarpanId,
                      },
                      evalDate
                    );
                    const sourceUrl = safeHttpUrl(entry.officialSourceUrl);

                    return (
                      <article
                        key={entry.id}
                        data-testid={`ddrs-card-${entry.id}`}
                        className="ddrs-card"
                        aria-labelledby={`ddrs-title-${entry.id}`}
                      >
                        <div className="ddrs-badges">
                          <span
                            className={`ddrs-badge ${
                              entry.isGovernmentOffice ? 'ddrs-badge--govt' : 'ddrs-badge--ngo'
                            }`}
                          >
                            <Building2 size={14} aria-hidden="true" />
                            <span>{msg(`entity.${entry.entityType}`)}</span>
                          </span>

                          <span className={`ddrs-badge ddrs-badge--${verification.effectiveStatus}`}>
                            {verification.effectiveStatus === 'active' && !verification.isStale ? (
                              <ShieldCheck size={14} aria-hidden="true" />
                            ) : (
                              <ShieldAlert size={14} aria-hidden="true" />
                            )}
                            <span>{msg(`status.${verification.effectiveStatus}`)}</span>
                          </span>

                          {verification.isStale && (
                            <span className="ddrs-badge ddrs-badge--stale">{msg('status.stale')}</span>
                          )}

                          {!entry.isGovernmentOffice && (
                            <span className="ddrs-badge ddrs-badge--neutral">
                              No seat or quality guarantee
                            </span>
                          )}
                        </div>

                        <h3 id={`ddrs-title-${entry.id}`} style={{ margin: '0 0 0.25rem' }}>
                          {entry.organisationName}
                        </h3>
                        <p style={{ margin: '0 0 0.45rem', fontWeight: 600 }}>
                          {localizedTitle.text}
                          {localizedTitle.isFallback && (
                            <span className="ddrs-field-hint"> (Shown in English — official translation unavailable)</span>
                          )}
                        </p>
                        <p style={{ margin: '0 0 0.65rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                          {localizedSummary.text}
                        </p>

                        <dl className="ddrs-meta-grid">
                          <div>
                            <dt>Jurisdiction</dt>
                            <dd>{entry.jurisdictionLabel}</dd>
                          </div>
                          <div>
                            <dt>Issuing authority</dt>
                            <dd>{entry.issuingAuthority}</dd>
                          </div>
                          <div>
                            <dt>Official source URL</dt>
                            <dd>
                              {sourceUrl ? (
                                <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
                                  <span>{sourceUrl}</span>
                                  <ExternalLink size={14} aria-hidden="true" />
                                  <span className="sr-only"> (opens in a new tab)</span>
                                </a>
                              ) : (
                                'Unavailable'
                              )}
                            </dd>
                          </div>
                          <div>
                            <dt>Grant / reference period</dt>
                            <dd>
                              {entry.fundingPeriod || 'Unavailable'}
                              {entry.registerReference
                                ? ` · Row ${entry.registerReference.row}, Page ${entry.registerReference.page}`
                                : ''}
                            </dd>
                          </div>
                          <div>
                            <dt>Publication date</dt>
                            <dd>{entry.publicationDate || 'Not printed in linked source'}</dd>
                          </div>
                          <div>
                            <dt>Effective date</dt>
                            <dd>{entry.effectiveDate || 'Not stated separately'}</dd>
                          </div>
                          <div>
                            <dt>Last verified date</dt>
                            <dd>{entry.lastVerifiedDate || 'Not verified yet'}</dd>
                          </div>
                        </dl>

                        <div className="ddrs-info-box">
                          <p style={{ margin: '0 0 0.4rem' }}>
                            <strong>Verification status detail:</strong> {verification.transparencyMessage}
                          </p>
                          <p style={{ margin: '0 0 0.4rem' }}>
                            <strong>DDRS service categories:</strong>{' '}
                            {entry.serviceCategories.map(getCategoryLabel).join('; ')}
                          </p>
                          <p style={{ margin: '0 0 0.4rem' }}>
                            <strong>Beneficiary access &amp; referral:</strong>{' '}
                            {entry.beneficiaryAccess?.referralSummary || 'Confirm with District Welfare Office.'}
                          </p>
                          <p style={{ margin: '0 0 0.4rem' }}>
                            <strong>Published contact / timings:</strong>{' '}
                            {entry.beneficiaryAccess?.contactPhone || 'Unpublished in official grant register — confirm locally'}{' '}
                            {entry.beneficiaryAccess?.timings ? `· ${entry.beneficiaryAccess.timings}` : ''}
                          </p>
                          <p style={{ margin: '0 0 0.4rem' }}>
                            <strong>Live seat vacancies:</strong>{' '}
                            {entry.beneficiaryAccess?.vacancies ?? 'Unavailable — never inferred or guaranteed'}
                          </p>
                          <p style={{ margin: 0 }}>
                            <strong>Readiness check ({readinessRole === 'ngo_applicant' ? 'NGO' : 'Beneficiary'}):</strong>{' '}
                            {readiness.summary}
                          </p>
                        </div>

                        <div className="ddrs-actions-row">
                          <button
                            type="button"
                            className="ddrs-btn"
                            onClick={() => handleSelectRecordForNotes(entry.id)}
                          >
                            Prepare private enquiry note
                          </button>
                          <button
                            type="button"
                            className="ddrs-btn"
                            onClick={() => handleSelectRecordForCorrection(entry.id)}
                          >
                            <FileWarning size={16} aria-hidden="true" />
                            <span>Request correction</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            <section id="ddrs-eligibility-checker" className="ddrs-panel" aria-labelledby="ddrs-eligibility-heading">
              <h2 id="ddrs-eligibility-heading">{msg('eligibility.heading')}</h2>
              <p className="ddrs-field-hint">{msg('eligibility.disclaimer')}</p>

              <div className="ddrs-filter-grid">
                <label className="ddrs-field">
                  <span>I am checking as</span>
                  <select
                    aria-label="Readiness check role"
                    value={readinessRole}
                    onChange={(e) => setReadinessRole(e.target.value)}
                  >
                    <option value="beneficiary_family">Beneficiary / family looking for services</option>
                    <option value="ngo_applicant">NGO / Voluntary Organisation applying for DDRS grant</option>
                  </select>
                </label>

                {readinessRole === 'beneficiary_family' ? (
                  <label className="ddrs-field">
                    <span>UDID card or UDID enrolment ID</span>
                    <select
                      aria-label="UDID readiness status"
                      value={hasUdid}
                      onChange={(e) => setHasUdid(e.target.value)}
                    >
                      <option value="unsure">Not sure / checking rules</option>
                      <option value="yes">Yes — valid UDID card available</option>
                      <option value="enrolment_id">UDID enrolment slip available</option>
                      <option value="no">No UDID card or enrolment yet</option>
                    </select>
                  </label>
                ) : (
                  <>
                    <label className="ddrs-field">
                      <span>Organisation legal type</span>
                      <select
                        aria-label="NGO entity type"
                        value={ngoEntityType}
                        onChange={(e) => setNgoEntityType(e.target.value)}
                      >
                        <option value="society_trust_section8">Registered Society / Public Trust / Section 8 Company</option>
                        <option value="individual_or_for_profit">Individual or for-profit business</option>
                      </select>
                    </label>
                    <label className="ddrs-field">
                      <span>NITI Aayog NGO-Darpan Unique ID</span>
                      <select
                        aria-label="NGO-Darpan status"
                        value={hasNgoDarpanId}
                        onChange={(e) => setHasNgoDarpanId(e.target.value)}
                      >
                        <option value="unsure">Checking requirements</option>
                        <option value="yes">Yes — registered on NGO-Darpan</option>
                        <option value="no">No NGO-Darpan ID yet</option>
                      </select>
                    </label>
                  </>
                )}
              </div>

              <div className="ddrs-info-box" role="status">
                <strong>Readiness guidance:</strong>{' '}
                {
                  evaluateDdrsEligibilityAndAccess(
                    filteredRecords[0] || records[0],
                    {
                      role: readinessRole,
                      state: filters.state,
                      hasUdid,
                      ngoEntityType,
                      hasNgoDarpanId,
                    },
                    evalDate
                  ).summary
                }
              </div>
            </section>

            <section id="ddrs-scheme-overview" className="ddrs-panel" aria-labelledby="ddrs-overview-heading">
              <h2 id="ddrs-overview-heading">DDRS Scheme Purpose, 8 Service Categories &amp; Official Rules</h2>
              <p className="ddrs-field-hint">
                Every factual scheme rule below stores its issuing authority, official source link, publication/effective dates, jurisdiction, and verification date.
              </p>

              <div className="ddrs-categories-grid">
                {DDRS_SERVICE_CATEGORIES.map((cat) => (
                  <div key={cat.id} className="ddrs-category-card">
                    <h3>{cat.label}</h3>
                    <p>{cat.plainLanguageLabel}</p>
                    <p>
                      <strong>Home / CBR option:</strong> {cat.includesHomeOrCbr ? 'Listed in guidelines' : 'Centre-based focus'}
                    </p>
                    <button
                      type="button"
                      className="ddrs-btn"
                      onClick={() => handleFilterChange('category', cat.id)}
                    >
                      Filter directory by category
                    </button>
                  </div>
                ))}
              </div>

              <div className="ddrs-cards">
                {schemeRules.map((rule) => (
                  <article key={rule.id} className="ddrs-card">
                    <div className="ddrs-badges">
                      <span className={`ddrs-badge ddrs-badge--${rule.verification.effectiveStatus}`}>
                        {msg(`status.${rule.verification.effectiveStatus}`)}
                      </span>
                      <span className="ddrs-badge ddrs-badge--neutral">{rule.jurisdictionLabel}</span>
                    </div>
                    <h3 style={{ margin: '0 0 0.35rem' }}>{rule.title}</h3>
                    <p style={{ margin: '0 0 0.6rem', lineHeight: 1.55 }}>
                      {isPlainLanguage ? rule.plainLanguage : rule.summary}
                    </p>
                    <dl className="ddrs-meta-grid">
                      <div>
                        <dt>Issuing authority</dt>
                        <dd>{rule.issuingAuthority}</dd>
                      </div>
                      <div>
                        <dt>Official source</dt>
                        <dd>
                          {rule.officialSourceUrl ? (
                            <a href={rule.officialSourceUrl} target="_blank" rel="noopener noreferrer">
                              <span>{rule.officialSourceUrl}</span>
                              <ExternalLink size={14} aria-hidden="true" />
                              <span className="sr-only"> (opens in a new tab)</span>
                            </a>
                          ) : (
                            'Unavailable'
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt>Publication / effective date</dt>
                        <dd>
                          Pub: {rule.publicationDate || 'Not printed'} · Eff: {rule.effectiveDate || 'Not stated'}
                        </dd>
                      </div>
                      <div>
                        <dt>Last verified date</dt>
                        <dd>{rule.lastVerifiedDate}</dd>
                      </div>
                    </dl>
                  </article>
                ))}
              </div>
            </section>

            <section id="ddrs-referral-complaints" className="ddrs-panel" aria-labelledby="ddrs-grievance-heading">
              <h2 id="ddrs-grievance-heading">Referral Pathways, Official Portals &amp; Complaint Routes</h2>
              <p className="ddrs-field-hint">
                Because DDRS-funded NGOs are private entities receiving grant aid, choose the statutory or departmental channel that fits your concern. Call <strong>112</strong> (Emergency) or <strong>1098</strong> (Childline) for immediate personal or child safety emergencies.
              </p>

              <div className="ddrs-cards">
                {complaintRules.map((rule) => (
                  <article key={`complaint-${rule.id}`} className="ddrs-card">
                    <div className="ddrs-badges">
                      <span className="ddrs-badge ddrs-badge--govt">
                        <Scale size={14} aria-hidden="true" />
                        <span>Official Grievance Channel</span>
                      </span>
                      <span className="ddrs-badge ddrs-badge--active">
                        Verified {rule.lastVerifiedDate}
                      </span>
                    </div>
                    <h3 style={{ margin: '0 0 0.35rem' }}>{rule.title}</h3>
                    <p style={{ margin: '0 0 0.5rem', lineHeight: 1.55 }}>
                      {isPlainLanguage ? rule.plainLanguage : rule.summary}
                    </p>
                    <p style={{ margin: 0 }}>
                      <strong>Official portal:</strong>{' '}
                      <a href={rule.officialSourceUrl} target="_blank" rel="noopener noreferrer">
                        <span>{rule.officialSourceUrl}</span>
                        <ExternalLink size={14} aria-hidden="true" />
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    </p>
                  </article>
                ))}
              </div>

              <h3 style={{ marginTop: '1.25rem' }}>Official Verification Portals</h3>
              <ul>
                {DDRS_OFFICIAL_PORTALS.map((portal) => (
                  <li key={portal.id} style={{ marginBottom: '0.45rem' }}>
                    <a href={portal.url} target="_blank" rel="noopener noreferrer">
                      <strong>{portal.name}</strong>
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>{' '}
                    — {portal.scope}
                  </li>
                ))}
              </ul>
            </section>

            <section id="ddrs-private-notes" className="ddrs-panel" aria-labelledby="ddrs-notes-heading">
              <h2 id="ddrs-notes-heading" ref={notesHeadingRef} tabIndex={-1}>
                {msg('notes.heading')}
              </h2>
              <p className="ddrs-field-hint">{PRIVATE_NOTES_BOUNDARY_NOTE}</p>

              <div className="ddrs-actions-row">
                <label className="ddrs-checkbox-label">
                  <input
                    type="checkbox"
                    checked={Boolean(localStore.consentGranted)}
                    onChange={(e) => handleToggleStorageConsent(e.target.checked)}
                  />
                  <span>I consent to saving non-PII enquiry notes in this browser only</span>
                </label>
              </div>

              <form onSubmit={handleSavePrivateNote} noValidate>
                <div className="ddrs-filter-grid">
                  <label className="ddrs-field">
                    <span>Selected DDRS record</span>
                    <select
                      aria-label="Selected DDRS record for private notes"
                      value={effectiveNoteRecordId}
                      onChange={(e) => handleSelectRecordForNotes(e.target.value)}
                    >
                      {records.map((rec) => (
                        <option key={rec.id} value={rec.id}>
                          {rec.organisationName} — {rec.projectTitle}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="ddrs-field">
                    <span>Enquiry progress</span>
                    <select
                      aria-label="Enquiry progress status"
                      value={draftEnquiryStatus}
                      onChange={(e) => setDraftEnquiryStatus(e.target.value)}
                    >
                      {DDRS_ENQUIRY_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {ENQUIRY_STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <fieldset style={{ border: 'none', padding: 0, margin: '0.9rem 0 0' }}>
                  <legend style={{ fontWeight: 700 }}>Pre-visit verification checklist</legend>
                  <div className="ddrs-checklist">
                    {DDRS_PREP_CHECKLIST_ITEMS.map((item) => (
                      <label key={item.id} className="ddrs-checkbox-label">
                        <input
                          type="checkbox"
                          checked={draftChecklist[item.id] === true}
                          onChange={(e) =>
                            setDraftChecklist((prev) => ({
                              ...prev,
                              [item.id]: e.target.checked,
                            }))
                          }
                        />
                        <span>{item.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <label className="ddrs-field">
                  <span>Private enquiry note (zero personal or medical data)</span>
                  <textarea
                    value={draftNoteText}
                    maxLength={MAX_NOTE_LENGTH}
                    aria-invalid={noteError ? 'true' : undefined}
                    aria-describedby={noteError ? 'ddrs-note-error' : 'ddrs-note-hint'}
                    onChange={(e) => setDraftNoteText(e.target.value)}
                    placeholder="Example: Ask District Welfare Office whether current-year e-Anudaan inspection was submitted."
                  />
                  <span id="ddrs-note-hint" className="ddrs-field-hint">
                    {draftNoteText.length}/{MAX_NOTE_LENGTH} characters. Kept off URLs, public maps, and analytics.
                  </span>
                </label>

                {noteError && (
                  <p id="ddrs-note-error" role="alert" className="ddrs-error-text">
                    {noteError}
                  </p>
                )}
                {noteFeedback && (
                  <p className="ddrs-status-text" role="status" aria-live="polite">
                    <CheckCircle2 size={15} aria-hidden="true" /> {noteFeedback}
                  </p>
                )}

                <div className="ddrs-actions-row">
                  <button type="submit" className="ddrs-btn ddrs-btn--primary">
                    Save private note locally
                  </button>
                  <button type="button" className="ddrs-btn" onClick={handleExportNotes}>
                    <Download size={16} aria-hidden="true" />
                    <span>{msg('notes.exportJson')}</span>
                  </button>
                  <button
                    type="button"
                    className="ddrs-btn ddrs-btn--danger"
                    onClick={handleDeleteEntryNote}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                    <span>{msg('notes.deleteEntry')}</span>
                  </button>
                  <button
                    type="button"
                    className="ddrs-btn ddrs-btn--danger"
                    onClick={handleDeleteAllNotes}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                    <span>{msg('notes.deleteAll')}</span>
                  </button>
                </div>
              </form>

              {exportedNotesJson && (
                <div style={{ marginTop: '1rem' }}>
                  <h3>Exported JSON (browser-local notes)</h3>
                  <pre className="ddrs-pre">{exportedNotesJson}</pre>
                </div>
              )}
            </section>

            <section
              id="ddrs-correction-requests"
              className="ddrs-panel"
              aria-labelledby="ddrs-corrections-heading"
            >
              <h2 id="ddrs-corrections-heading" ref={correctionHeadingRef} tabIndex={-1}>
                {msg('corrections.heading')}
              </h2>
              <p className="ddrs-field-hint">
                Correction requests require an official HTTPS source link and source date, and never modify published records automatically or store personal details.
              </p>

              <form onSubmit={handleCorrectionSubmit} noValidate>
                <div className="ddrs-filter-grid">
                  <label className="ddrs-field">
                    <span>Directory entry</span>
                    <select
                      aria-label="Directory entry to correct"
                      value={effectiveCorrectionRecordId}
                      onChange={(e) =>
                        setCorrectionForm((prev) => ({ ...prev, recordId: e.target.value }))
                      }
                    >
                      {records.map((rec) => (
                        <option key={rec.id} value={rec.id}>
                          {rec.organisationName} — {rec.projectTitle}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="ddrs-field">
                    <span>Correction reason</span>
                    <select
                      aria-label="Correction reason"
                      value={correctionForm.reason}
                      onChange={(e) =>
                        setCorrectionForm((prev) => ({ ...prev, reason: e.target.value }))
                      }
                    >
                      {DDRS_CORRECTION_REASONS.map((reason) => (
                        <option key={reason} value={reason}>
                          {CORRECTION_REASON_LABELS[reason]}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="ddrs-field">
                    <span>Official HTTPS source URL (required)</span>
                    <input
                      type="url"
                      value={correctionForm.officialSourceUrl}
                      aria-invalid={correctionErrors.officialSourceUrl ? 'true' : undefined}
                      aria-describedby={
                        correctionErrors.officialSourceUrl ? 'ddrs-corr-url-err' : undefined
                      }
                      onChange={(e) =>
                        setCorrectionForm((prev) => ({
                          ...prev,
                          officialSourceUrl: e.target.value,
                        }))
                      }
                      placeholder="https://depwd.gov.in/en/ddrs/"
                    />
                    {correctionErrors.officialSourceUrl && (
                      <span id="ddrs-corr-url-err" role="alert" className="ddrs-error-text">
                        {correctionErrors.officialSourceUrl}
                      </span>
                    )}
                  </label>

                  <label className="ddrs-field">
                    <span>Official source date (required)</span>
                    <input
                      type="date"
                      value={correctionForm.sourceDate}
                      aria-invalid={correctionErrors.sourceDate ? 'true' : undefined}
                      aria-describedby={
                        correctionErrors.sourceDate ? 'ddrs-corr-date-err' : undefined
                      }
                      onChange={(e) =>
                        setCorrectionForm((prev) => ({ ...prev, sourceDate: e.target.value }))
                      }
                    />
                    {correctionErrors.sourceDate && (
                      <span id="ddrs-corr-date-err" role="alert" className="ddrs-error-text">
                        {correctionErrors.sourceDate}
                      </span>
                    )}
                  </label>
                </div>

                <label className="ddrs-field" style={{ marginTop: '0.85rem' }}>
                  <span>Proposed factual correction (no personal or medical details)</span>
                  <textarea
                    value={correctionForm.proposedChange}
                    aria-invalid={correctionErrors.proposedChange ? 'true' : undefined}
                    aria-describedby={
                      correctionErrors.proposedChange ? 'ddrs-corr-text-err' : undefined
                    }
                    onChange={(e) =>
                      setCorrectionForm((prev) => ({ ...prev, proposedChange: e.target.value }))
                    }
                    placeholder="Example: DEPwD 2024–25 grant statement published on 2025-07-10 shows project shifted to paused status."
                  />
                  {correctionErrors.proposedChange && (
                    <span id="ddrs-corr-text-err" role="alert" className="ddrs-error-text">
                      {correctionErrors.proposedChange}
                    </span>
                  )}
                </label>

                <div className="ddrs-actions-row">
                  <button type="submit" className="ddrs-btn ddrs-btn--primary">
                    Validate &amp; prepare correction request
                  </button>
                  {correctionRequestDraft && (
                    <>
                      <button
                        type="button"
                        className="ddrs-btn"
                        onClick={handleDownloadCorrectionText}
                      >
                        <Download size={16} aria-hidden="true" />
                        <span>Download request (.txt)</span>
                      </button>
                      <button
                        type="button"
                        className="ddrs-btn"
                        onClick={async () => {
                          const status = await copyLinkToClipboard(
                            JSON.stringify(correctionRequestDraft, null, 2)
                          );
                          setCorrectionFeedback(
                            status === 'copied'
                              ? 'Correction request JSON copied to clipboard.'
                              : 'Clipboard unavailable; use Download request (.txt).'
                          );
                        }}
                      >
                        <Copy size={16} aria-hidden="true" />
                        <span>Copy request JSON</span>
                      </button>
                      <button
                        type="button"
                        className="ddrs-btn ddrs-btn--danger"
                        onClick={() => {
                          setCorrectionRequestDraft(null);
                          setCorrectionFeedback('Correction request draft discarded.');
                        }}
                      >
                        Discard draft
                      </button>
                    </>
                  )}
                </div>
              </form>

              {correctionFeedback && (
                <p className="ddrs-status-text" role="status" aria-live="polite">
                  {correctionFeedback}
                </p>
              )}

              {correctionRequestDraft && (
                <div className="ddrs-info-box" role="status">
                  <strong>Validated correction request ({correctionRequestDraft.status}):</strong>{' '}
                  {correctionRequestDraft.organisationName} ({correctionRequestDraft.jurisdiction}) —{' '}
                  {correctionRequestDraft.officialSourceUrl} ({correctionRequestDraft.sourceDate})
                </div>
              )}
            </section>
          </>
        )}

        <p className="sr-only" role="status" aria-live="polite">
          {announcement}
        </p>
      </div>
    </div>
  );
}
