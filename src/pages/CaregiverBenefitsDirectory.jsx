import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  HeartHandshake,
  RefreshCw,
  Scale,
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
  CAREGIVER_BENEFITS_RECORDS,
  DIRECTORY_STATUSES,
  INDIA_STATES_AND_UTS,
  MAX_COMPARE_JURISDICTIONS,
  NO_GUARANTEE_DISCLAIMER,
  STATUS_LABELS,
  SUPPORT_CATEGORIES,
  buildSafeAnalyticsEvent,
  buildShareableDirectoryPath,
  compareCaregiverBenefits,
  deleteAllPrivateNotes,
  deletePrivateNote,
  evaluateCaregiverPreparedness,
  exportPrivateNotes,
  filterCaregiverBenefitRecords,
  hasForbiddenPersonalData,
  readPrivateNotes,
  savePrivateNote,
} from '../services/caregiverBenefitsDirectoryService';
import './CaregiverBenefitsDirectory.css';

const DEFAULT_COMPARE_CODES = ['DL', 'KL'];

export default function CaregiverBenefitsDirectory({ loadDirectorySnapshot } = {}) {
  const { t, language, isPlainLanguage } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const [records, setRecords] = useState(() => CAREGIVER_BENEFITS_RECORDS);
  const [loading, setLoading] = useState(Boolean(loadDirectorySnapshot));
  const [serviceError, setServiceError] = useState('');
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine === false : false
  );

  // Filters initialized safely from URL params (never reads private notes from URL)
  const [searchQuery, setSearchQuery] = useState(() => {
    const raw = searchParams.get('q') || '';
    return hasForbiddenPersonalData(raw) ? '' : raw;
  });
  const [jurisdictionType, setJurisdictionType] = useState(() => searchParams.get('type') || 'all');
  const [statusFilter, setStatusFilter] = useState(() => searchParams.get('status') || 'all');
  const [supportCategory, setSupportCategory] = useState(() => searchParams.get('cat') || 'all');
  const [compareCodes, setCompareCodes] = useState(() => {
    const fromUrl = (searchParams.get('compare') || '')
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter((code) => INDIA_STATES_AND_UTS.some((p) => p.code === code));
    return fromUrl.length ? fromUrl.slice(0, MAX_COMPARE_JURISDICTIONS) : DEFAULT_COMPARE_CODES;
  });

  const [validationAlert, setValidationAlert] = useState('');
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [shareFeedback, setShareFeedback] = useState('');

  // Indicative preparedness check (coarse non-PII answers only)
  const [prepJurisdiction, setPrepJurisdiction] = useState('DL');
  const [hasBenchmarkDisability, setHasBenchmarkDisability] = useState('yes');
  const [hasHighSupportAssessment, setHasHighSupportAssessment] = useState('unsure');
  const [incomeBand, setIncomeBand] = useState('unsure');
  const [residencySatisfied, setResidencySatisfied] = useState('yes');

  // Local private notes state
  const [notesJurisdiction, setNotesJurisdiction] = useState('DL');
  const [savedNotes, setSavedNotes] = useState(() => readPrivateNotes());
  const [noteInput, setNoteInput] = useState(() => readPrivateNotes().DL?.noteText || '');
  const [noteStatus, setNoteStatus] = useState(() => readPrivateNotes().DL?.applicationStatus || 'not_started');
  const [noteError, setNoteError] = useState('');
  const [noteMessage, setNoteMessage] = useState('');
  const [exportPreview, setExportPreview] = useState(null);

  const syncSnapshot = useCallback(async () => {
    if (!loadDirectorySnapshot) {
      setRecords(CAREGIVER_BENEFITS_RECORDS);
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
      setLiveAnnouncement('Caregiver benefit directory loaded.');
    } catch {
      setRecords(CAREGIVER_BENEFITS_RECORDS);
      setServiceError(
        'Live directory sync is temporarily unavailable. Showing locally bundled verified & unverified records.'
      );
      setLiveAnnouncement('Live directory sync unavailable; fallback records shown.');
    } finally {
      setLoading(false);
    }
  }, [loadDirectorySnapshot]);

  useEffect(() => {
    if (!loadDirectorySnapshot) return undefined;
    let active = true;

    async function loadInitial() {
      try {
        const next = await loadDirectorySnapshot();
        if (!active) return;
        if (!Array.isArray(next) || next.length === 0) {
          throw new Error('Directory snapshot returned no records.');
        }
        setRecords(next);
        setServiceError('');
        setLiveAnnouncement('Caregiver benefit directory loaded.');
      } catch {
        if (!active) return;
        setRecords(CAREGIVER_BENEFITS_RECORDS);
        setServiceError(
          'Live directory sync is temporarily unavailable. Showing locally bundled verified & unverified records.'
        );
        setLiveAnnouncement('Live directory sync unavailable; fallback records shown.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadInitial();
    return () => {
      active = false;
    };
  }, [loadDirectorySnapshot]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleSelectNotesJurisdiction = (code) => {
    setNotesJurisdiction(code);
    const existing = savedNotes[code];
    setNoteInput(existing?.noteText || '');
    setNoteStatus(existing?.applicationStatus || 'not_started');
    setNoteError('');
    setNoteMessage('');
  };

  const handleSearchChange = (value) => {
    if (hasForbiddenPersonalData(value)) {
      setValidationAlert(
        'Personal identifiers (Aadhaar, PAN, phone, email, OTP, or bank account numbers) cannot be entered into directory search or shareable links.'
      );
      return;
    }
    setValidationAlert('');
    setSearchQuery(value);
  };

  const handleToggleCompare = (code) => {
    setValidationAlert('');
    setCompareCodes((prev) => {
      if (prev.includes(code)) {
        const next = prev.filter((item) => item !== code);
        setLiveAnnouncement(`Removed ${code} from state comparison.`);
        return next;
      }
      if (prev.length >= MAX_COMPARE_JURISDICTIONS) {
        setValidationAlert(`You can compare up to ${MAX_COMPARE_JURISDICTIONS} States/UTs at once. Remove one first.`);
        return prev;
      }
      setLiveAnnouncement(`Added ${code} to state comparison.`);
      buildSafeAnalyticsEvent('compare_toggle', { jurisdictionCode: code });
      return [...prev, code];
    });
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setJurisdictionType('all');
    setStatusFilter('all');
    setSupportCategory('all');
    setValidationAlert('');
    setSearchParams({}, { replace: true });
    setLiveAnnouncement('All directory filters reset.');
  };

  const handleCopyShareLink = async () => {
    const sharePath = buildShareableDirectoryPath('/caregiver-benefits', {
      q: searchQuery,
      type: jurisdictionType,
      status: statusFilter,
      cat: supportCategory,
      compare: compareCodes,
    });
    const fullUrl = typeof window !== 'undefined' ? `${window.location.origin}${sharePath}` : sharePath;
    setSearchParams(new URLSearchParams(sharePath.split('?')[1] || ''), { replace: true });

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullUrl);
      }
      setShareFeedback(`Shareable filter URL ready (private notes excluded): ${sharePath}`);
    } catch {
      setShareFeedback(`Shareable filter URL ready (private notes excluded): ${sharePath}`);
    }
  };

  const filteredRecords = useMemo(
    () =>
      filterCaregiverBenefitRecords(
        {
          jurisdictionType,
          status: statusFilter,
          supportCategory,
          searchQuery,
        },
        new Date(),
        records
      ),
    [jurisdictionType, statusFilter, supportCategory, searchQuery, records]
  );

  const comparisonRows = useMemo(
    () => compareCaregiverBenefits(compareCodes, new Date(), records),
    [compareCodes, records]
  );

  const preparednessResult = useMemo(
    () =>
      evaluateCaregiverPreparedness(
        {
          jurisdictionCode: prepJurisdiction,
          hasBenchmarkDisability,
          hasHighSupportAssessment,
          incomeBand,
          residencySatisfied,
        },
        new Date(),
        records
      ),
    [prepJurisdiction, hasBenchmarkDisability, hasHighSupportAssessment, incomeBand, residencySatisfied, records]
  );

  const summaryCounts = useMemo(() => {
    const stateOnly = records
      .filter((r) => r.jurisdictionType === 'state' || r.jurisdictionType === 'ut')
      .map((r) => filterCaregiverBenefitRecords({ jurisdictionCode: r.jurisdictionCode }, new Date(), [r])[0]);

    return {
      totalStatesAndUts: stateOnly.length,
      active: stateOnly.filter((r) => r?.displayStatus === DIRECTORY_STATUSES.ACTIVE).length,
      unavailable: stateOnly.filter((r) => r?.displayStatus === DIRECTORY_STATUSES.UNAVAILABLE).length,
      awaiting: stateOnly.filter((r) => r?.displayStatus === DIRECTORY_STATUSES.AWAITING_VERIFICATION).length,
    };
  }, [records]);

  const handleSavePrivateNote = (event) => {
    event.preventDefault();
    setNoteError('');
    setNoteMessage('');
    try {
      savePrivateNote(notesJurisdiction, {
        noteText: noteInput,
        applicationStatus: noteStatus,
      });
      setSavedNotes(readPrivateNotes());
      setNoteMessage(`Private note saved locally for ${notesJurisdiction}. It is never shared in URLs or analytics.`);
    } catch (err) {
      setNoteError(err.message);
    }
  };

  const handleExportNotes = () => {
    const payload = exportPrivateNotes();
    setExportPreview(payload);
    setNoteMessage(`Prepared private JSON export (${payload.noteCount} jurisdiction note(s)).`);
  };

  const handleDeleteNote = () => {
    setNoteError('');
    try {
      deletePrivateNote(notesJurisdiction);
      const next = readPrivateNotes();
      setSavedNotes(next);
      setNoteInput('');
      setNoteStatus('not_started');
      setExportPreview(null);
      setNoteMessage(`Deleted local note for ${notesJurisdiction}.`);
    } catch (err) {
      setNoteError(err.message);
    }
  };

  const handleDeleteAllNotes = () => {
    setNoteError('');
    try {
      deleteAllPrivateNotes();
      setSavedNotes({});
      setNoteInput('');
      setNoteStatus('not_started');
      setExportPreview(null);
      setNoteMessage('Deleted all locally stored caregiver notes from this browser.');
    } catch (err) {
      setNoteError(err.message);
    }
  };

  return (
    <div className="caregiver-benefits-page section">
      <div className="container">
        <StandardPageHeader
          eyebrow={t('caregiverBenefits.eyebrow', 'Disability & High-Support Welfare')}
          eyebrowIcon={<HeartHandshake size={16} />}
          badgeText={t('caregiverBenefits.badge', 'State-by-State Evidence')}
          badgeType="accent"
          title={t('caregiverBenefits.title', 'State-Wise Caregiver & Personal Assistance Benefit Directory')}
          subtitle={t(
            'caregiverBenefits.subtitle',
            'Compare verified state and UT caregiver allowances, attendant support, and high-support financial assistance from official orders without assuming a universal national allowance.'
          )}
        />

        {!isServiceContentTranslated(language) && (
          <div className="cb-banner cb-banner--info" role="note">
            <UntranslatedBadge />
            <p className="cb-muted" style={{ margin: 0 }}>
              {FALLBACK_NOTE}
            </p>
          </div>
        )}

        <div className="cb-banner cb-banner--info" role="note">
          <strong>{t('caregiverBenefits.noUniversalHeading', 'Important Reality Check:')}</strong>{' '}
          {NO_GUARANTEE_DISCLAIMER}
        </div>

        {isOffline && (
          <div className="cb-banner cb-banner--warning" role="status" aria-live="polite">
            <WifiOff size={16} aria-hidden="true" style={{ verticalAlign: 'text-bottom', marginRight: '0.4rem' }} />
            <strong>Offline mode:</strong> Displaying bundled verified and awaiting-verification records. Your private notes remain saved locally in this browser.
          </div>
        )}

        {serviceError && (
          <div className="cb-banner cb-banner--error" role="alert" aria-live="assertive">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>
                <AlertTriangle size={16} aria-hidden="true" style={{ verticalAlign: 'text-bottom', marginRight: '0.4rem' }} />
                {serviceError}
              </span>
              <button type="button" className="cb-btn" onClick={syncSnapshot}>
                <RefreshCw size={15} aria-hidden="true" />
                <span>Retry Sync</span>
              </button>
            </div>
            <p style={{ margin: '0.5rem 0 0', fontSize: '0.9rem' }}>
              Recovery links:{' '}
              <a className="cb-external-link" href="https://depwd.gov.in/" target="_blank" rel="noreferrer">
                DEPwD <ExternalLink size={13} aria-hidden="true" />
              </a>{' '}
              ·{' '}
              <a className="cb-external-link" href="https://www.swavlambancard.gov.in/" target="_blank" rel="noreferrer">
                Swavlamban UDID <ExternalLink size={13} aria-hidden="true" />
              </a>{' '}
              ·{' '}
              <a className="cb-external-link" href="https://www.myscheme.gov.in/" target="_blank" rel="noreferrer">
                myScheme <ExternalLink size={13} aria-hidden="true" />
              </a>
            </p>
          </div>
        )}

        {validationAlert && (
          <div className="cb-banner cb-banner--error" role="alert" aria-live="assertive">
            <ShieldAlert size={16} aria-hidden="true" style={{ verticalAlign: 'text-bottom', marginRight: '0.4rem' }} />
            {validationAlert}
          </div>
        )}

        <div className="cb-summary-chips" aria-label="Verification coverage summary">
          <span className="cb-summary-chip">States &amp; UTs tracked: {summaryCounts.totalStatesAndUts}</span>
          <span className="cb-summary-chip">Verified Active Schemes: {summaryCounts.active}</span>
          <span className="cb-summary-chip">Unavailable (No Dedicated Order): {summaryCounts.unavailable}</span>
          <span className="cb-summary-chip">Awaiting Verification: {summaryCounts.awaiting}</span>
        </div>

        {/* FILTER & SEARCH PANEL */}
        <section className="cb-panel" aria-labelledby="cb-filter-heading">
          <h2 id="cb-filter-heading">{t('caregiverBenefits.filterHeading', 'Filter by State, UT, or Verification Status')}</h2>
          <p className="cb-muted">
            Select a State or Union Territory to inspect official orders, evidence links, and last-verified dates. Missing jurisdictions are marked transparently as awaiting verification.
          </p>
          <div className="cb-filter-grid">
            <label className="cb-field" htmlFor="cb-search-input">
              <span>{t('caregiverBenefits.searchLabel', 'Search State, UT, or Scheme')}</span>
              <input
                id="cb-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="e.g., Kerala, Delhi, Aswasakiranam..."
              />
            </label>

            <label className="cb-field" htmlFor="cb-type-select">
              <span>{t('caregiverBenefits.jurisdictionTypeLabel', 'Jurisdiction Type')}</span>
              <select
                id="cb-type-select"
                value={jurisdictionType}
                onChange={(e) => setJurisdictionType(e.target.value)}
              >
                <option value="all">All (Central Reference, States &amp; UTs)</option>
                <option value="central_reference">Central / Statutory Reference Only</option>
                <option value="state">States (28)</option>
                <option value="ut">Union Territories (8)</option>
              </select>
            </label>

            <label className="cb-field" htmlFor="cb-status-select">
              <span>{t('caregiverBenefits.statusLabel', 'Verification Status')}</span>
              <select
                id="cb-status-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Statuses</option>
                {Object.entries(STATUS_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </label>

            <label className="cb-field" htmlFor="cb-category-select">
              <span>{t('caregiverBenefits.categoryLabel', 'Support Type')}</span>
              <select
                id="cb-category-select"
                value={supportCategory}
                onChange={(e) => setSupportCategory(e.target.value)}
              >
                <option value="all">All Support Categories</option>
                {SUPPORT_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.label}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="cb-actions-row">
            <button type="button" className="cb-btn" onClick={handleResetFilters}>
              {t('caregiverBenefits.resetFilters', 'Reset Filters')}
            </button>
            <button type="button" className="cb-btn" onClick={handleCopyShareLink}>
              <Share2 size={15} aria-hidden="true" />
              <span>{t('caregiverBenefits.copyShareLink', 'Copy Shareable Filter Link')}</span>
            </button>
            {loadDirectorySnapshot && (
              <button type="button" className="cb-btn" onClick={syncSnapshot}>
                <RefreshCw size={15} aria-hidden="true" />
                <span>Refresh Directory</span>
              </button>
            )}
          </div>
          {shareFeedback && (
            <p role="status" aria-live="polite" className="cb-muted" style={{ marginTop: '0.65rem' }}>
              {shareFeedback}
            </p>
          )}
        </section>

        {/* STATE COMPARISON MATRIX */}
        <section className="cb-panel" aria-labelledby="cb-compare-heading">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.75rem', alignItems: 'center' }}>
            <div>
              <h2 id="cb-compare-heading">
                <Scale size={18} aria-hidden="true" style={{ verticalAlign: 'text-bottom', marginRight: '0.4rem' }} />
                {t('caregiverBenefits.compareHeading', 'Side-by-Side State / UT Comparison')}
              </h2>
              <p className="cb-muted" style={{ margin: 0 }}>
                Comparing {comparisonRows.length} of up to {MAX_COMPARE_JURISDICTIONS} selected jurisdictions. Toggle &ldquo;Compare&rdquo; on any card below.
              </p>
            </div>
            {comparisonRows.length > 0 && (
              <button type="button" className="cb-btn" onClick={() => setCompareCodes([])}>
                Clear Comparison
              </button>
            )}
          </div>

          {comparisonRows.length === 0 ? (
            <p className="cb-muted" role="status" style={{ marginTop: '0.75rem' }}>
              No States or UTs selected for comparison. Use &ldquo;Add to Compare&rdquo; on any card below to compare target groups, assessments, income rules, amounts, and appeal routes.
            </p>
          ) : (
            <div className="cb-table-wrap" tabIndex={0} role="region" aria-label="State and Union Territory caregiver benefit comparison table">
              <table className="cb-table">
                <caption>Comparison of official caregiver and high-support benefit rules across selected jurisdictions</caption>
                <thead>
                  <tr>
                    <th scope="col">Dimension</th>
                    {comparisonRows.map((col) => (
                      <th scope="col" key={col.jurisdictionCode}>
                        {col.jurisdictionName} ({col.jurisdictionCode})
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Status</th>
                    {comparisonRows.map((col) => (
                      <td key={col.jurisdictionCode}>
                        <span className={`cb-status-badge cb-status-badge--${col.displayStatus}`}>
                          {col.statusLabel}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Scheme / Order</th>
                    {comparisonRows.map((col) => <td key={col.jurisdictionCode}>{col.schemeName}</td>)}
                  </tr>
                  <tr>
                    <th scope="row">Target Group</th>
                    {comparisonRows.map((col) => <td key={col.jurisdictionCode}>{col.targetGroup}</td>)}
                  </tr>
                  <tr>
                    <th scope="row">Assessment</th>
                    {comparisonRows.map((col) => <td key={col.jurisdictionCode}>{col.assessmentRequirement}</td>)}
                  </tr>
                  <tr>
                    <th scope="row">Income Rules</th>
                    {comparisonRows.map((col) => <td key={col.jurisdictionCode}>{col.incomeRules}</td>)}
                  </tr>
                  <tr>
                    <th scope="row">Benefit Form</th>
                    {comparisonRows.map((col) => <td key={col.jurisdictionCode}>{col.benefitForm}</td>)}
                  </tr>
                  <tr>
                    <th scope="row">Application Authority</th>
                    {comparisonRows.map((col) => <td key={col.jurisdictionCode}>{col.applicationAuthority}</td>)}
                  </tr>
                  <tr>
                    <th scope="row">Renewal Route</th>
                    {comparisonRows.map((col) => <td key={col.jurisdictionCode}>{col.renewalRoute}</td>)}
                  </tr>
                  <tr>
                    <th scope="row">Appeal Route</th>
                    {comparisonRows.map((col) => <td key={col.jurisdictionCode}>{col.appealRoute}</td>)}
                  </tr>
                  <tr>
                    <th scope="row">Evidence &amp; Last Verified</th>
                    {comparisonRows.map((col) => (
                      <td key={col.jurisdictionCode}>
                        <div>{col.issuingAuthority}</div>
                        <div>Verified: {col.lastVerifiedDate}</div>
                        <a className="cb-external-link" href={col.officialSourceUrl} target="_blank" rel="noreferrer">
                          Official source <ExternalLink size={13} aria-hidden="true" />
                        </a>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* DIRECTORY RESULTS */}
        <section className="cb-panel" aria-labelledby="cb-results-heading">
          <h2 id="cb-results-heading">
            {t('caregiverBenefits.directoryHeading', 'Jurisdiction Benefit Records')} ({filteredRecords.length})
          </h2>

          {loading ? (
            <div role="status" aria-live="polite" aria-busy="true" className="cb-banner">
              Loading state-wise caregiver and personal assistance benefit records...
            </div>
          ) : filteredRecords.length === 0 ? (
            <div role="status" aria-live="polite" className="cb-banner">
              <p style={{ marginTop: 0 }}>
                No directory records match your current search or filter settings. Zero matches here does not mean support is unavailable in your district.
              </p>
              <button type="button" className="cb-btn cb-btn--primary" onClick={handleResetFilters}>
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="cb-cards-grid">
              {filteredRecords.map((rec) => {
                const isCompared = compareCodes.includes(rec.jurisdictionCode);
                return (
                  <article key={rec.id} className="cb-card" aria-labelledby={`card-title-${rec.id}`}>
                    <div className="cb-card-header">
                      <div>
                        <p className="cb-muted" style={{ margin: 0, fontSize: '0.85rem', fontWeight: 700 }}>
                          {rec.jurisdictionName} ({rec.jurisdictionCode})
                        </p>
                        <h3 id={`card-title-${rec.id}`} style={{ margin: '0.2rem 0 0' }}>
                          {rec.schemeName}
                        </h3>
                      </div>
                      <span className={`cb-status-badge cb-status-badge--${rec.displayStatus}`}>
                        {rec.displayStatus === DIRECTORY_STATUSES.ACTIVE ? (
                          <CheckCircle2 size={14} aria-hidden="true" />
                        ) : (
                          <ShieldAlert size={14} aria-hidden="true" />
                        )}
                        <span>{rec.statusLabel}</span>
                      </span>
                    </div>

                    <div className="cb-plain-box">
                      <strong>{isPlainLanguage ? 'Plain-language guide:' : 'Summary:'}</strong>{' '}
                      {rec.plainLanguageSummary}
                    </div>

                    {rec.isStale && (
                      <div className="cb-banner cb-banner--warning" role="status">
                        Verification date ({rec.lastVerifiedDate}) exceeds freshness window. Rules are withheld until re-verified against current official orders.
                      </div>
                    )}

                    <dl className="cb-dl">
                      <div className="cb-dl-row">
                        <dt>Issuing Authority</dt>
                        <dd>{rec.issuingAuthority}</dd>
                      </div>
                      <div className="cb-dl-row">
                        <dt>Official Source</dt>
                        <dd>
                          <a className="cb-external-link" href={rec.officialSourceUrl} target="_blank" rel="noreferrer">
                            {rec.officialSourceUrl} <ExternalLink size={13} aria-hidden="true" />
                          </a>
                        </dd>
                      </div>
                      <div className="cb-dl-row">
                        <dt>Publication / Effective Date</dt>
                        <dd>
                          {rec.publicationDate || rec.publicationBasis || 'Unavailable'}
                          {rec.effectiveDate ? ` (Effective: ${rec.effectiveDate})` : ''}
                        </dd>
                      </div>
                      <div className="cb-dl-row">
                        <dt>Last Verified</dt>
                        <dd>{rec.lastVerifiedDate || 'Not verified yet'}</dd>
                      </div>

                      {rec.rulesVisible ? (
                        <>
                          <div className="cb-dl-row">
                            <dt>Target Group</dt>
                            <dd>{rec.targetGroup || 'Not stated on checked official source'}</dd>
                          </div>
                          <div className="cb-dl-row">
                            <dt>Assessment</dt>
                            <dd>{rec.assessmentRequirement || 'Not stated on checked official source'}</dd>
                          </div>
                          <div className="cb-dl-row">
                            <dt>Income Rules</dt>
                            <dd>{rec.incomeRules || 'Not stated on checked official source'}</dd>
                          </div>
                          <div className="cb-dl-row">
                            <dt>Benefit Form</dt>
                            <dd>{rec.benefitForm || 'Not stated on checked official source'}</dd>
                          </div>
                          <div className="cb-dl-row">
                            <dt>Application Authority</dt>
                            <dd>{rec.applicationAuthority || 'Not stated on checked official source'}</dd>
                          </div>
                          <div className="cb-dl-row">
                            <dt>Renewal Route</dt>
                            <dd>{rec.renewalRoute || 'Not stated on checked official source'}</dd>
                          </div>
                          <div className="cb-dl-row">
                            <dt>Appeal Route</dt>
                            <dd>{rec.appealRoute || 'Not stated on checked official source'}</dd>
                          </div>
                        </>
                      ) : (
                        <div className="cb-dl-row">
                          <dt>Scheme Rules</dt>
                          <dd>
                            Unavailable / awaiting verification. No eligibility, benefit amount, or deadline is inferred.
                          </dd>
                        </div>
                      )}
                    </dl>

                    <div className="cb-actions-row">
                      {rec.jurisdictionCode !== 'IN-CENTRAL' && (
                        <button
                          type="button"
                          className="cb-btn"
                          aria-pressed={isCompared}
                          onClick={() => handleToggleCompare(rec.jurisdictionCode)}
                        >
                          {isCompared ? `Comparing ${rec.jurisdictionCode}` : `Add ${rec.jurisdictionCode} to Compare`}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* NON-BINDING PREPAREDNESS CHECK */}
        <section className="cb-panel" aria-labelledby="cb-prep-heading">
          <h2 id="cb-prep-heading">{t('caregiverBenefits.prepHeading', 'Indicative Preparedness Check (No Personal Data)')}</h2>
          <p className="cb-muted">
            Answer coarse yes/no/unsure prompts to see which official documents and authorities to check in your State/UT. No medical diagnosis or guarantee of approval is made.
          </p>
          <div className="cb-filter-grid">
            <label className="cb-field" htmlFor="prep-jurisdiction">
              <span>State / Union Territory</span>
              <select id="prep-jurisdiction" value={prepJurisdiction} onChange={(e) => setPrepJurisdiction(e.target.value)}>
                {INDIA_STATES_AND_UTS.map((p) => (
                  <option key={p.code} value={p.code}>{p.name} ({p.code})</option>
                ))}
              </select>
            </label>
            <label className="cb-field" htmlFor="prep-benchmark">
              <span>Benchmark disability (40%+) or bedridden status</span>
              <select id="prep-benchmark" value={hasBenchmarkDisability} onChange={(e) => setHasBenchmarkDisability(e.target.value)}>
                <option value="yes">Yes</option>
                <option value="no">No</option>
                <option value="unsure">Unsure</option>
              </select>
            </label>
            <label className="cb-field" htmlFor="prep-highsupport">
              <span>High-support assessment completed</span>
              <select id="prep-highsupport" value={hasHighSupportAssessment} onChange={(e) => setHasHighSupportAssessment(e.target.value)}>
                <option value="yes">Yes</option>
                <option value="no">No</option>
                <option value="unsure">Unsure</option>
              </select>
            </label>
            <label className="cb-field" htmlFor="prep-income">
              <span>Household income / BPL band</span>
              <select id="prep-income" value={incomeBand} onChange={(e) => setIncomeBand(e.target.value)}>
                <option value="bpl">BPL category</option>
                <option value="under_1l">Annual income up to ₹1 lakh</option>
                <option value="under_8l">Annual income under ₹8 lakh</option>
                <option value="above">Above ₹8 lakh</option>
                <option value="unsure">Unsure</option>
              </select>
            </label>
            <label className="cb-field" htmlFor="prep-residency">
              <span>State residency requirement met</span>
              <select id="prep-residency" value={residencySatisfied} onChange={(e) => setResidencySatisfied(e.target.value)}>
                <option value="yes">Yes</option>
                <option value="no">No</option>
                <option value="unsure">Unsure</option>
              </select>
            </label>
          </div>

          {preparednessResult.ok && (
            <div className="cb-banner cb-banner--info" role="status" aria-live="polite" style={{ marginTop: '1rem' }}>
              <h3 style={{ marginTop: 0 }}>{preparednessResult.headline}</h3>
              <ul>
                {preparednessResult.steps.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ul>
              <p style={{ marginBottom: 0, fontSize: '0.88rem' }}>{preparednessResult.disclaimer}</p>
            </div>
          )}
        </section>

        {/* LOCAL PRIVATE CAREGIVER NOTES WITH EXPORT & DELETE */}
        <section className="cb-panel" aria-labelledby="cb-notes-heading">
          <h2 id="cb-notes-heading">{t('caregiverBenefits.notesHeading', 'Private Application Notes (Device-Only)')}</h2>
          <p className="cb-muted">
            Notes are stored only in this browser&apos;s local storage. They are never sent to servers, public maps, analytics, or shareable links. Never enter Aadhaar, PAN, phone numbers, emails, OTPs, or bank account numbers.
          </p>

          <form onSubmit={handleSavePrivateNote}>
            <div className="cb-filter-grid">
              <label className="cb-field" htmlFor="notes-jurisdiction">
                <span>Jurisdiction for private note</span>
                <select
                  id="notes-jurisdiction"
                  value={notesJurisdiction}
                  onChange={(e) => handleSelectNotesJurisdiction(e.target.value)}
                >
                  {INDIA_STATES_AND_UTS.map((p) => (
                    <option key={p.code} value={p.code}>{p.name} ({p.code})</option>
                  ))}
                </select>
              </label>

              <label className="cb-field" htmlFor="notes-app-status">
                <span>Application stage</span>
                <select
                  id="notes-app-status"
                  value={noteStatus}
                  onChange={(e) => setNoteStatus(e.target.value)}
                >
                  <option value="not_started">Not started</option>
                  <option value="gathering_certificates">Gathering UDID / medical board records</option>
                  <option value="submitted">Submitted to authority</option>
                  <option value="appeal_or_renewal">Renewal / appeal follow-up</option>
                </select>
              </label>
            </div>

            <label className="cb-field" htmlFor="notes-textarea" style={{ marginTop: '1rem' }}>
              <span>Private caregiver checklist note (no Aadhaar, phone, email, or bank numbers)</span>
              <textarea
                id="notes-textarea"
                maxLength={1000}
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Example: Check District Social Welfare Officer assessment board schedule on Monday."
              />
            </label>

            <div className="cb-actions-row">
              <button type="submit" className="cb-btn cb-btn--primary">
                Save Private Note
              </button>
              <button type="button" className="cb-btn" onClick={handleExportNotes}>
                <Download size={15} aria-hidden="true" />
                <span>Export Private Notes (JSON)</span>
              </button>
              <button type="button" className="cb-btn cb-btn--danger" onClick={handleDeleteNote}>
                <Trash2 size={15} aria-hidden="true" />
                <span>Delete State Note</span>
              </button>
              <button type="button" className="cb-btn cb-btn--danger" onClick={handleDeleteAllNotes}>
                <Trash2 size={15} aria-hidden="true" />
                <span>Delete All Notes</span>
              </button>
            </div>
          </form>

          {noteError && (
            <div className="cb-banner cb-banner--error" role="alert" aria-live="assertive">
              {noteError}
            </div>
          )}
          {noteMessage && (
            <div className="cb-banner cb-banner--info" role="status" aria-live="polite">
              {noteMessage}
            </div>
          )}

          {exportPreview && (
            <pre
              aria-label="Exported private notes JSON preview"
              style={{
                marginTop: '1rem',
                padding: '1rem',
                overflowX: 'auto',
                borderRadius: '0.5rem',
                background: 'var(--bg-main, #0f172a)',
                color: 'var(--text-primary, #f8fafc)',
                border: '1px solid var(--border-main, #cbd5e1)',
              }}
            >
              {JSON.stringify(exportPreview, null, 2)}
            </pre>
          )}
        </section>

        <p className="sr-only" role="status" aria-live="polite">
          {liveAnnouncement}
        </p>
      </div>
    </div>
  );
}
