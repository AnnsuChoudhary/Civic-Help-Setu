import GharaundaDirectory from '../components/gharaunda/GharaundaDirectory';
import GuardianshipPlanner from '../components/guardianship/GuardianshipPlanner';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Download,
  ExternalLink,
  Home,
  RefreshCw,
  Share2,
  ShieldAlert,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import StandardPageHeader from '../components/common/StandardPageHeader';
import UntranslatedBadge from '../components/common/UntranslatedBadge';
import { useLanguage } from '../context/LanguageContext';
import { FALLBACK_NOTE, isServiceContentTranslated } from '../utils/translationCoverage';
import {
  INDIA_STATES_AND_UTS,
  NO_VACANCY_GUARANTEE_DISCLAIMER,
  SAMARTH_ENQUIRY_CHECKLIST,
  SAMARTH_FACILITY_RECORDS,
  SAMARTH_RULE_CATEGORIES,
  SAMARTH_SCHEME_RULES,
  SAMARTH_STATUSES,
  STATUS_LABELS,
  buildSafeSamarthAnalyticsEvent,
  buildShareableSamarthPath,
  deleteAllPrivateCareNotes,
  deletePrivateCareNote,
  evaluateSamarthPreparedness,
  exportPrivateCareNotes,
  filterSamarthRecords,
  filterSamarthRules,
  hasForbiddenPersonalData,
  readPrivateCareNotes,
  savePrivateCareNote,
} from '../services/samarthNavigatorService';
import './SamarthNavigatorPage.css';

export default function SamarthNavigatorPage({
  loadDirectorySnapshot,
  initialOffline,
  nowDate,
} = {}) {
  const { t, language } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const [records, setRecords] = useState(() => SAMARTH_FACILITY_RECORDS);
  const [loading, setLoading] = useState(Boolean(loadDirectorySnapshot));
  const [serviceError, setServiceError] = useState('');
  const [isOffline, setIsOffline] = useState(() => {
    if (typeof initialOffline === 'boolean') return initialOffline;
    return typeof navigator !== 'undefined' ? navigator.onLine === false : false;
  });

  // Filters initialized safely from URL params (never reads private notes)
  const [searchQuery, setSearchQuery] = useState(() => {
    const raw = searchParams.get('q') || '';
    return hasForbiddenPersonalData(raw) ? '' : raw;
  });
  const [jurisdictionType, setJurisdictionType] = useState(() => searchParams.get('type') || 'all');
  const [statusFilter, setStatusFilter] = useState(() => searchParams.get('status') || 'all');
  const [stateFilter, setStateFilter] = useState(() => searchParams.get('state') || 'all');
  const [activeRuleCategory, setActiveRuleCategory] = useState(
    () => searchParams.get('cat') || 'all'
  );

  const [validationAlert, setValidationAlert] = useState('');
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [shareFeedback, setShareFeedback] = useState('');

  // Interactive enquiry checklist state (non-PII local UI state)
  const [checkedSteps, setCheckedSteps] = useState({});

  // Indicative preparedness inputs (coarse non-PII selections only)
  const [prepJurisdiction, setPrepJurisdiction] = useState('IN-CENTRAL');
  const [disabilityCovered, setDisabilityCovered] = useState('yes');
  const [economicCategory, setEconomicCategory] = useState('bpl_lig');
  const [careType, setCareType] = useState('respite_short_term');
  const [hasUdidOrCert, setHasUdidOrCert] = useState('yes');
  const [needsLegalGuardianship, setNeedsLegalGuardianship] = useState('unsure');

  // Local private family/care notes state
  const [notesJurisdiction, setNotesJurisdiction] = useState('IN-CENTRAL');
  const [savedNotes, setSavedNotes] = useState(() => readPrivateCareNotes());
  const [noteInput, setNoteInput] = useState(
    () => readPrivateCareNotes()['IN-CENTRAL']?.noteText || ''
  );
  const [enquiryStage, setEnquiryStage] = useState(
    () => readPrivateCareNotes()['IN-CENTRAL']?.enquiryStage || 'not_started'
  );
  const [noteError, setNoteError] = useState('');
  const [noteMessage, setNoteMessage] = useState('');
  const [exportPreview, setExportPreview] = useState(null);

  const evaluationDate = useMemo(() => nowDate || new Date(), [nowDate]);

  const syncSnapshot = useCallback(async () => {
    if (!loadDirectorySnapshot) {
      setRecords(SAMARTH_FACILITY_RECORDS);
      setServiceError('');
      setLoading(false);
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
      setLiveAnnouncement('Samarth directory records loaded.');
    } catch {
      setRecords(SAMARTH_FACILITY_RECORDS);
      setServiceError(
        'Live directory sync is unavailable. Showing locally bundled verified and awaiting-verification records.'
      );
      setLiveAnnouncement('Live directory sync unavailable; fallback records shown.');
    } finally {
      setLoading(false);
    }
  }, [loadDirectorySnapshot]);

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

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleOnline = () => {
      setIsOffline(false);
      setLiveAnnouncement('Connection restored.');
    };
    const handleOffline = () => {
      setIsOffline(true);
      setLiveAnnouncement('Offline mode active. Bundled Samarth scheme rules and local notes remain available.');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const evaluatedRules = useMemo(
    () => filterSamarthRules(SAMARTH_SCHEME_RULES, activeRuleCategory, evaluationDate),
    [activeRuleCategory, evaluationDate]
  );

  const filteredDirectory = useMemo(
    () =>
      filterSamarthRecords(
        records,
        {
          query: searchQuery,
          jurisdictionType,
          status: statusFilter,
          jurisdictionCode: stateFilter,
        },
        evaluationDate
      ),
    [records, searchQuery, jurisdictionType, statusFilter, stateFilter, evaluationDate]
  );

  const preparednessResult = useMemo(
    () =>
      evaluateSamarthPreparedness({
        jurisdictionCode: prepJurisdiction,
        disabilityCovered,
        economicCategory,
        careType,
        hasUdidOrCert,
        needsLegalGuardianship,
      }),
    [
      prepJurisdiction,
      disabilityCovered,
      economicCategory,
      careType,
      hasUdidOrCert,
      needsLegalGuardianship,
    ]
  );

  const handleSearchChange = (value) => {
    if (hasForbiddenPersonalData(value)) {
      setValidationAlert(
        'Search blocked: Please do not enter Aadhaar, PAN, phone numbers, emails, or ID numbers.'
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
    setStateFilter('all');
    setActiveRuleCategory('all');
    setValidationAlert('');
    setSearchParams({}, { replace: true });
    setLiveAnnouncement('All Samarth navigator filters reset.');
  };

  const handleCopyShareUrl = async () => {
    const { urlPath } = buildShareableSamarthPath('/samarth-navigator', {
      q: searchQuery,
      type: jurisdictionType,
      status: statusFilter,
      state: stateFilter,
      cat: activeRuleCategory,
    });
    const safeEvent = buildSafeSamarthAnalyticsEvent('samarth_share_filter', {
      jurisdictionType,
      statusFilter,
      stateFilter,
    });
    setShareFeedback(`Shareable filter URL ready (private notes excluded): ${urlPath}`);
    setLiveAnnouncement(`Shareable filter link prepared for ${safeEvent.event}.`);
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(`${window.location.origin}${urlPath}`);
      } catch {
        // Fallback text shown in shareFeedback
      }
    }
  };

  const handleToggleChecklist = (id) => {
    setCheckedSteps((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSelectNotesJurisdiction = (code) => {
    setExportPreview(null);
    setNotesJurisdiction(code);
    const existing = savedNotes[code];
    setNoteInput(existing?.noteText || '');
    setEnquiryStage(existing?.enquiryStage || 'not_started');
    setNoteError('');
    setNoteMessage('');
  };

  const handleSaveNote = (event) => {
    event.preventDefault();
    const res = savePrivateCareNote(notesJurisdiction, {
      enquiryStage,
      noteText: noteInput,
    });
    if (!res.ok) {
      setNoteError(res.error);
      setNoteMessage('');
      return;
    }
    setExportPreview(null);
    setSavedNotes(res.notes);
    setNoteError('');
    setNoteMessage(`Saved local enquiry note for ${notesJurisdiction} (browser-only).`);
    setLiveAnnouncement(`Private care note saved locally for ${notesJurisdiction}.`);
  };

  const handleDeleteNote = () => {
    const res = deletePrivateCareNote(notesJurisdiction);
    if (!res.ok) {
      setNoteMessage('');
      setNoteError('Deletion failed. Check browser storage permissions and retry.');
      return;
    } else {
      setExportPreview(null);
      setSavedNotes(res.notes);
      setNoteInput('');
      setEnquiryStage('not_started');
      setNoteError('');
      setNoteMessage(`Deleted local note for ${notesJurisdiction}.`);
      setLiveAnnouncement(`Deleted local note for ${notesJurisdiction}.`);
    }
  };

  const handleDeleteAllNotes = () => {
    const res = deleteAllPrivateCareNotes();
    if (!res.ok) {
      setNoteMessage('');
      setNoteError('Deletion failed. Check browser storage permissions and retry.');
      return;
    } else {
      setSavedNotes({});
      setNoteInput('');
      setEnquiryStage('not_started');
      setExportPreview(null);
      setNoteError('');
      setNoteMessage('All local family/care notes cleared from this browser.');
      setLiveAnnouncement('All local family/care notes cleared.');
    }
  };

  const handleExportNotes = () => {
    const payload = exportPrivateCareNotes();
    setExportPreview(JSON.stringify(payload, null, 2));
    setNoteMessage('Exported local notes JSON preview below (stored only in your browser).');
  };

  const showLanguageFallback = !isServiceContentTranslated(language);

  return (
    <div className="samarth-navigator-page section">
      <div className="container">
        <StandardPageHeader
          icon={Home}
          title={t(
            'samarthNavigator.title',
            'National Trust Samarth Residential & Respite-Care Navigator'
          )}
          subtitle={t(
            'samarthNavigator.subtitle',
            'Official scheme rules, centre capacity & safety standards, jurisdiction directory, enquiry checklist, and privacy-safe family notes.'
          )}
          badge={t('samarthNavigator.badge', 'Statutory Scheme Guide')}
        />

        <p><a href="#gharaunda">Explore Gharaunda group homes and admission steps</a></p>

        {showLanguageFallback && (
          <div className="sn-banner sn-banner--info" role="note">
            <UntranslatedBadge />
            <p className="sn-muted" style={{ marginTop: '0.4rem', marginBottom: 0 }}>
              {FALLBACK_NOTE}
            </p>
          </div>
        )}

        <div className="sn-banner sn-banner--warning" role="region" aria-label="Vacancy disclaimer">
          <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'flex-start' }}>
            <AlertTriangle size={20} aria-hidden="true" style={{ flexShrink: 0, marginTop: '0.15rem' }} />
            <p style={{ margin: 0 }}>{NO_VACANCY_GUARANTEE_DISCLAIMER}</p>
          </div>
        </div>

        {isOffline && (
          <div className="sn-banner sn-banner--warning" role="status">
            <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
              <WifiOff size={20} aria-hidden="true" />
              <span>
                {t(
                  'samarthNavigator.offlineNotice',
                  'You are offline. Bundled Samarth scheme rules, checklist, and local browser notes remain available.'
                )}
              </span>
            </div>
          </div>
        )}

        {serviceError && (
          <div className="sn-banner sn-banner--error" role="alert">
            <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <ShieldAlert size={20} aria-hidden="true" />
              <span>{serviceError}</span>
              <button type="button" className="sn-btn" onClick={syncSnapshot}>
                <RefreshCw size={16} aria-hidden="true" />
                {t('samarthNavigator.retrySync', 'Retry Sync')}
              </button>
            </div>
          </div>
        )}

        <div className="sn-sr-only" role="status" aria-live="polite">
          {liveAnnouncement}
        </div>

        <GuardianshipPlanner language={language} offline={isOffline} />

        {/* 1. Scheme Guide */}
        <section className="sn-panel" aria-labelledby="samarth-rules-heading">
          <h2 id="samarth-rules-heading">
            {t('samarthNavigator.rulesHeading', '1. Official Samarth Scheme Rules & Disclosures')}
          </h2>
          <p className="sn-muted">
            {t(
              'samarthNavigator.rulesSubheading',
              'Every rule below displays its issuing authority, official source URL, publication/effective basis, and last-verified date.'
            )}
          </p>

          <div className="sn-tabs" role="group" aria-label="Scheme rule categories">
            <button
              type="button"
              aria-pressed={activeRuleCategory === 'all'}
              className="sn-tab"
              onClick={() => setActiveRuleCategory('all')}
            >
              {t('samarthNavigator.allTopics', 'All Topics')}
            </button>
            {SAMARTH_RULE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                aria-pressed={activeRuleCategory === cat.id}
                className="sn-tab"
                onClick={() => setActiveRuleCategory(cat.id)}
              >
                {t('samarthNavigator.categories.' + cat.id, cat.label)}
              </button>
            ))}
          </div>

          <div className="sn-card-grid">
            {evaluatedRules.map(({ rule, evaluation }) => (
              <article key={rule.id} className="sn-card" aria-labelledby={`rule-${rule.id}`}>
                <div className="sn-card-header">
                  <h3 id={`rule-${rule.id}`} style={{ margin: 0 }}>
                    {t('samarthNavigator.' + rule.category + '.title', rule.title)}
                  </h3>
                  <span className={`sn-badge sn-badge--${evaluation.displayStatus}`}>
                    {rule.historical && evaluation.detailsVisible
                      ? 'Historical guidance · current terms unverified'
                      : evaluation.statusLabel}
                    {evaluation.isStale ? ' (Stale)' : ''}
                  </span>
                </div>

                {evaluation.detailsVisible ? (
                  <>
                    <p style={{ margin: 0 }}>{t('samarthNavigator.' + rule.category + '.summary', rule.plainLanguageSummary)}</p>
                    <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
                      {rule.details.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="sn-muted" style={{ margin: 0 }}>
                    Awaiting verification: this rule is withheld because its source could not be
                    verified within the 90-day freshness window.
                  </p>
                )}

                <ul className="sn-meta-list sn-muted">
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
                    <a href={rule.officialSourceUrl} target="_blank" rel="noopener noreferrer">
                      Open source for {rule.title}{' '}
                      <ExternalLink size={14} aria-hidden="true" style={{ verticalAlign: 'middle' }} />
                    </a>
                  </li>
                  {rule.secondarySourceUrl && <li><a href={rule.secondarySourceUrl} rel="noreferrer" target="_blank">2021 evaluation, section 2.4.3</a></li>}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <GharaundaDirectory language={language} offline={isOffline} />

        {/* 2. Jurisdiction & Facility Directory */}
        <section className="sn-panel" aria-labelledby="samarth-directory-heading">
          <h2 id="samarth-directory-heading">
            {t('samarthNavigator.directoryHeading', '2. Jurisdiction & Facility Directory')}
          </h2>
          <p className="sn-muted">
            {t(
              'samarthNavigator.directorySubheading',
              'Filter by State/UT or verification status. Unverified state centre rosters are shown transparently as Awaiting Verification.'
            )}
          </p>

          <div className="sn-filter-grid">
            <label className="sn-field">
              <span>{t('samarthNavigator.searchLabel', 'Search state, district, organisation or authority')}</span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="e.g., Kerala, National Trust, respite"
                aria-label="Search Samarth directory"
              />
            </label>

            <label className="sn-field">
              <span>{t('samarthNavigator.stateFilterLabel', 'State / UT / Central')}</span>
              <select
                value={stateFilter}
                onChange={(e) => setStateFilter(e.target.value)}
                aria-label="Filter by State or UT"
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

            <label className="sn-field">
              <span>{t('samarthNavigator.typeFilterLabel', 'Jurisdiction Type')}</span>
              <select
                value={jurisdictionType}
                onChange={(e) => setJurisdictionType(e.target.value)}
                aria-label="Filter by jurisdiction type"
              >
                <option value="all">All Types</option>
                <option value="central_reference">Central Statutory Directory</option>
                <option value="state">States</option>
                <option value="ut">Union Territories</option>
              </select>
            </label>

            <label className="sn-field">
              <span>{t('samarthNavigator.statusFilterLabel', 'Verification Status')}</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by verification status"
              >
                <option value="all">All Statuses</option>
                {Object.values(SAMARTH_STATUSES).map((st) => (
                  <option key={st} value={st}>
                    {STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {validationAlert && (
            <div className="sn-banner sn-banner--error" role="alert">
              {validationAlert}
            </div>
          )}

          <div className="sn-actions-row">
            <button type="button" className="sn-btn" onClick={handleResetFilters}>
              {t('samarthNavigator.resetFilters', 'Reset Filters')}
            </button>
            <button type="button" className="sn-btn" onClick={handleCopyShareUrl}>
              <Share2 size={16} aria-hidden="true" />
              {t('samarthNavigator.copyShareLink', 'Copy Shareable Filter Link')}
            </button>
          </div>

          {shareFeedback && (
            <p className="sn-muted" role="status" style={{ marginTop: '0.65rem' }}>
              {shareFeedback}
            </p>
          )}

          {loading ? (
            <div className="sn-banner sn-banner--info" role="status">
              Loading Samarth facility directory…
            </div>
          ) : filteredDirectory.items.length === 0 ? (
            <div className="sn-banner sn-banner--info" role="status">
              <p style={{ margin: 0 }}>
                No matching jurisdiction records found for your current filters.
              </p>
              <button
                type="button"
                className="sn-btn"
                style={{ marginTop: '0.75rem' }}
                onClick={handleResetFilters}
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="sn-card-grid">
              {filteredDirectory.items.map(({ record, evaluation }) => (
                <article
                  key={record.id}
                  className="sn-card"
                  aria-labelledby={`fac-${record.id}`}
                >
                  <div className="sn-card-header">
                    <h3 id={`fac-${record.id}`} style={{ margin: 0 }}>
                      {record.jurisdictionName} ({record.jurisdictionCode})
                    </h3>
                    <span className={`sn-badge sn-badge--${evaluation.displayStatus}`}>
                      {evaluation.statusLabel}
                      {evaluation.isStale ? ' (Stale)' : ''}
                    </span>
                  </div>

                  <p style={{ margin: 0 }}>
                    {evaluation.provenanceValid ? record.plainLanguageSummary : 'Source unavailable or stale. Recheck the official directory.'}
                  </p>

                  {evaluation.provenanceValid && record.facilities?.length > 0 && (
                    <>
                      <strong>{t('samarthNavigator.roster', 'Listed in an undated roster. Confirm before visiting.')}</strong>
                      <ul>
                        {record.facilities.map(fac => (
                          <li key={fac.id}>{fac.district} — {fac.name}</li>
                        ))}
                      </ul>
                    </>
                  )}

                  <ul className="sn-meta-list sn-muted">
                    <li>
                      <strong>Issuing Authority:</strong> {record.issuingAuthority}
                    </li>
                    <li>
                      <strong>Publication:</strong> {record.publicationDate || record.publicationBasis}
                    </li>
                    <li>
                      <strong>Last Verified:</strong> {record.lastVerifiedDate}
                    </li>
                    <li>
                      <strong>Official Portal:</strong>{' '}
                      {evaluation.provenanceValid ? <a href={record.officialSourceUrl} target="_blank" rel="noopener noreferrer">
                        {record.jurisdictionType === 'central_reference' ? 'Registered centres directory' : 'Samarth roster (PDF)'}{' '}
                        <ExternalLink size={14} aria-hidden="true" style={{ verticalAlign: 'middle' }} />
                      </a> : 'Awaiting verification'}
                    </li>
                  </ul>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* 3. Enquiry Checklist & Indicative Preparedness Helper */}
        <section className="sn-panel" aria-labelledby="samarth-checklist-heading">
          <h2 id="samarth-checklist-heading">
            <ClipboardCheck size={20} aria-hidden="true" style={{ verticalAlign: 'text-bottom', marginRight: '0.4rem' }} />
            {t('samarthNavigator.checklistHeading', '3. Enquiry Checklist & Preparedness Guide')}
          </h2>
          <p className="sn-muted">
            {t(
              'samarthNavigator.checklistSubheading',
              'Use this non-identifying checklist before visiting or calling a Registered Organisation running a Samarth Centre.'
            )}
          </p>

          <ul className="sn-checklist">
            {SAMARTH_ENQUIRY_CHECKLIST.map((item) => (
              <li key={item.id} className="sn-checklist-item">
                <input
                  id={item.id}
                  type="checkbox"
                  checked={Boolean(checkedSteps[item.id])}
                  onChange={() => handleToggleChecklist(item.id)}
                />
                <label htmlFor={item.id}>
                  <strong>
                    Step {item.step}: {item.title}
                  </strong>
                  <div className="sn-muted">{item.description}</div>
                </label>
              </li>
            ))}
          </ul>

          <h3 style={{ marginTop: '1.5rem' }}>
            {t('samarthNavigator.preparednessHeading', 'Indicative Preparedness Check (No Personal Data)')}
          </h3>
          <div className="sn-filter-grid">
            <label className="sn-field">
              <span>Jurisdiction</span>
              <select
                value={prepJurisdiction}
                onChange={(e) => setPrepJurisdiction(e.target.value)}
              >
                <option value="IN-CENTRAL">All India (Central Reference)</option>
                {INDIA_STATES_AND_UTS.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="sn-field">
              <span>National Trust Act Disability (Autism / CP / ID / Multiple)?</span>
              <select
                value={disabilityCovered}
                onChange={(e) => setDisabilityCovered(e.target.value)}
              >
                <option value="yes">Yes</option>
                <option value="unsure">Unsure</option>
                <option value="no">No</option>
              </select>
            </label>

            <label className="sn-field">
              <span>Economic / Priority Category</span>
              <select
                value={economicCategory}
                onChange={(e) => setEconomicCategory(e.target.value)}
              >
                <option value="bpl_lig">BPL / LIG Family</option>
                <option value="orphan_crisis">Orphan / Abandoned / Family in Crisis</option>
                <option value="above_lig">Above-LIG (Paid Seat)</option>
                <option value="unsure">Unsure</option>
              </select>
            </label>

            <label className="sn-field">
              <span>Care Type Needed</span>
              <select value={careType} onChange={(e) => setCareType(e.target.value)}>
                <option value="respite_short_term">Temporary Respite Care</option>
                <option value="residential_long_term">Long-Term Group Home / Samarth-cum-Gharaunda</option>
                <option value="unsure">Unsure</option>
              </select>
            </label>

            <label className="sn-field">
              <span>Valid Disability Certificate / UDID Available?</span>
              <select value={hasUdidOrCert} onChange={(e) => setHasUdidOrCert(e.target.value)}>
                <option value="yes">Yes</option>
                <option value="no">No</option>
                <option value="unsure">Unsure</option>
              </select>
            </label>

            <label className="sn-field">
              <span>Legal Guardianship (LLC) Needed?</span>
              <select
                value={needsLegalGuardianship}
                onChange={(e) => setNeedsLegalGuardianship(e.target.value)}
              >
                <option value="unsure">Unsure</option>
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
            </label>
          </div>

          <div className="sn-banner sn-banner--info" style={{ marginTop: '1rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <CheckCircle2 size={18} aria-hidden="true" />
              <strong>{preparednessResult.headline}</strong>
            </div>
            <p style={{ marginTop: '0.45rem' }}>{preparednessResult.summary}</p>
            <p style={{ marginBottom: '0.25rem' }}>
              <strong>Ask which documents apply before sharing anything:</strong>
            </p>
            <ul style={{ marginTop: 0 }}>
              {preparednessResult.documents.map((doc) => (
                <li key={doc}>{doc}</li>
              ))}
            </ul>
            <p style={{ marginBottom: '0.25rem' }}>
              <strong>Recommended next steps:</strong>
            </p>
            <ul style={{ marginTop: 0, marginBottom: '0.5rem' }}>
              {preparednessResult.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ul>
          </div>
        </section>

        <p><a href="#llc-planner">Plan a National Trust guardianship application</a></p>

        {/* 4. Private Family / Care Notes (Local-Only) */}
        <section className="sn-panel" aria-labelledby="samarth-notes-heading">
          <h2 id="samarth-notes-heading">
            {t('samarthNavigator.notesHeading', '4. Private Family / Care Enquiry Notes (Browser-Only)')}
          </h2>
          <p className="sn-muted">
            Avoid shared devices. Notes are unencrypted and remain until deleted. Stored strictly in your browser&apos;s localStorage. Never sent to analytics, public
            maps, or shareable URLs. Do not enter Aadhaar, PAN, phone numbers, emails, or medical
            record IDs.
          </p>

          <form onSubmit={handleSaveNote}>
            <div className="sn-filter-grid">
              <label className="sn-field">
                <span>Jurisdiction for Note</span>
                <select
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

              <label className="sn-field">
                <span>Enquiry Stage</span>
                <select
                  value={enquiryStage}
                  onChange={(e) => setEnquiryStage(e.target.value)}
                >
                  <option value="not_started">Not Started</option>
                  <option value="checking_ro_list">Checking Registered Organisation List</option>
                  <option value="documents_ready">Documents Prepared</option>
                  <option value="assessment_scheduled">Assessment Scheduled</option>
                </select>
              </label>
            </div>

            <label className="sn-field" style={{ marginTop: '1rem' }}>
              <span>Private Care / Enquiry Note (no personal identifiers)</span>
              <textarea
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="e.g., Ask centre about respite duration and written fee schedule."
              />
            </label>

            {noteError && (
              <div className="sn-banner sn-banner--error" role="alert">
                {noteError}
              </div>
            )}

            {noteMessage && (
              <div className="sn-banner sn-banner--info" role="status">
                {noteMessage}
              </div>
            )}

            <div className="sn-actions-row">
              <button type="submit" className="sn-btn sn-btn--primary">
                Save Local Note
              </button>
              <button type="button" className="sn-btn" onClick={handleExportNotes}>
                <Download size={16} aria-hidden="true" />
                Export Notes (JSON)
              </button>
              <button type="button" className="sn-btn sn-btn--danger" onClick={handleDeleteNote}>
                <Trash2 size={16} aria-hidden="true" />
                Delete State Note
              </button>
              <button type="button" className="sn-btn sn-btn--danger" onClick={handleDeleteAllNotes}>
                <Trash2 size={16} aria-hidden="true" />
                Delete All Notes
              </button>
            </div>
          </form>

          {exportPreview && (
            <pre
              aria-label="Exported local notes JSON"
              style={{
                marginTop: '1rem',
                padding: '0.85rem',
                borderRadius: '0.5rem',
                background: 'var(--bg-main, #f8fafc)',
                border: '1px solid var(--border-main, #cbd5e1)',
                overflowX: 'auto',
                fontSize: '0.9rem',
              }}
            >
              {exportPreview}
            </pre>
          )}
        </section>
      </div>
    </div>
  );
}
