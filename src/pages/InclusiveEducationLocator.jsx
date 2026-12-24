import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  Download,
  ExternalLink,
  GraduationCap,
  MapPin,
  RefreshCw,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  WifiOff,
} from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { INDIAN_STATES_AND_UTS } from '../data/jurisdictions';
import {
  ACCESSIBILITY_FEATURES,
  AGE_GRADE_BANDS,
  COVERAGE_GAP_GUIDANCE,
  INCLUSIVE_EDUCATION_FACILITIES,
  INCLUSIVE_EDUCATION_SCHEME_RULES,
  LOCATOR_STATUS_LIST,
  PLAIN_LANGUAGE_GLOSSARY,
  SERVICE_CATEGORY_META,
} from '../data/inclusiveEducationLocatorData';
import {
  getLocatorLanguageStatus,
  translateLocatorMessage,
} from '../data/inclusiveEducationLocatorMessages';
import {
  ALLOWED_CORRECTION_TYPES,
  buildShareableLocatorUrl,
  evaluateEligibilityAndReferral,
  filterFacilities,
  getJurisdictionCoverageSummary,
  hasForbiddenChildOrPiiData,
  listFacilityDistricts,
  parseLocatorSearchParams,
  validateCorrectionSubmission,
} from '../services/inclusiveEducationLocatorService';
import {
  deleteAllPrepNotes,
  deletePrepNote,
  exportPrepNotesJson,
  PREP_CHECKLIST_ITEMS,
  readPrepNotesMap,
  savePrepNote,
} from '../services/inclusiveEducationLocatorStorage';
import { safeHttpUrl } from '../utils/safeContent';
import './InclusiveEducationLocator.css';

const ACCESSIBILITY_TEXT = {
  available: 'Recorded available',
  not_available: 'Recorded not available',
  unavailable: 'Unavailable / unverified',
};

const CATEGORY_LABEL_MAP = Object.fromEntries(
  SERVICE_CATEGORY_META.map((item) => [item.id, item.label])
);

const INITIAL_CORRECTION = {
  facilityId: 'coverage-gap',
  state: '',
  district: '',
  correctionType: 'coverage_gap',
  proposedChange: '',
  officialSourceUrl: '',
  sourceDate: '',
  sourceUnavailableConfirmed: false,
  website_trap: '',
};

function hasValidFacilityPayload(items) {
  return (
    Array.isArray(items) &&
    items.length > 0 &&
    items.every((item) => item && typeof item.id === 'string' && typeof item.name === 'string' && item.jurisdiction)
  );
}

function hasValidRulePayload(items) {
  return (
    Array.isArray(items) &&
    items.length > 0 &&
    items.every((item) => item && typeof item.id === 'string' && typeof item.title === 'string' && item.jurisdiction)
  );
}

export default function InclusiveEducationLocator({ fetchImpl, nowMs } = {}) {
  const { language, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const { isOnline: contextIsOnline } = useNetwork();
  const [searchParams, setSearchParams] = useSearchParams();

  const [initialFilters] = useState(() => parseLocatorSearchParams(searchParams));

  const [stateFilter, setStateFilter] = useState(initialFilters.state);
  const [districtFilter, setDistrictFilter] = useState(initialFilters.district);
  const [categoryFilter, setCategoryFilter] = useState(initialFilters.category);
  const [statusFilter, setStatusFilter] = useState(initialFilters.status);
  const [ageBandFilter, setAgeBandFilter] = useState(initialFilters.ageBand);
  const [queryFilter, setQueryFilter] = useState(initialFilters.query);
  const [requireWheelchair, setRequireWheelchair] = useState(initialFilters.requireWheelchair);

  const [viewMode, setViewMode] = useState('list');
  const [selectedFacilityId, setSelectedFacilityId] = useState('');
  const [piiQueryNotice, setPiiQueryNotice] = useState('');
  const [shareFeedback, setShareFeedback] = useState('');

  const [isOffline, setIsOffline] = useState(() => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
    return !contextIsOnline;
  });
  const [loading, setLoading] = useState(true);
  const [serviceError, setServiceError] = useState('');
  const [remoteFacilities, setRemoteFacilities] = useState(INCLUSIVE_EDUCATION_FACILITIES);
  const [remoteRules, setRemoteRules] = useState(INCLUSIVE_EDUCATION_SCHEME_RULES);

  const [notesMap, setNotesMap] = useState({});
  const [notesLoading, setNotesLoading] = useState(true);
  const [noteScopeId, setNoteScopeId] = useState('general-prep');
  const [noteDraft, setNoteDraft] = useState({ visitDate: '', completed: {}, notes: '' });
  const [noteError, setNoteError] = useState('');
  const [noteStatusMsg, setNoteStatusMsg] = useState('');
  const [exportedJson, setExportedJson] = useState('');

  const [correction, setCorrection] = useState(INITIAL_CORRECTION);
  const [correctionErrors, setCorrectionErrors] = useState([]);
  const [correctionStatus, setCorrectionStatus] = useState({ submitting: false, success: '', error: '' });

  const tr = useCallback((key) => translateLocatorMessage(language, key).text, [language]);
  const langStatus = useMemo(() => getLocatorLanguageStatus(language), [language]);

  const activeFilters = useMemo(
    () => ({
      state: stateFilter,
      district: districtFilter,
      category: categoryFilter,
      status: statusFilter,
      ageBand: ageBandFilter,
      query: queryFilter,
      requireWheelchair,
    }),
    [stateFilter, districtFilter, categoryFilter, statusFilter, ageBandFilter, queryFilter, requireWheelchair]
  );

  const syncUrlParams = useCallback(
    (nextFilters) => {
      const { path } = buildShareableLocatorUrl(
        { ...nextFilters, query: '', privateNotes: false },
        '',
        remoteFacilities
      );
      const queryPart = path.startsWith('?') ? path.slice(1) : '';
      setSearchParams(new URLSearchParams(queryPart), { replace: true });
    },
    [remoteFacilities, setSearchParams]
  );

  const fetchLocatorDirectory = useCallback(async () => {
    const offlineNow = typeof navigator !== 'undefined' && navigator.onLine === false;
    if (offlineNow) {
      return {
        offline: true,
        facilities: INCLUSIVE_EDUCATION_FACILITIES,
        rules: INCLUSIVE_EDUCATION_SCHEME_RULES,
        error: '',
      };
    }

    const doFetch = fetchImpl || (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null);
    if (!doFetch) {
      return {
        offline: false,
        facilities: INCLUSIVE_EDUCATION_FACILITIES,
        rules: INCLUSIVE_EDUCATION_SCHEME_RULES,
        error: '',
      };
    }

    try {
      const response = await doFetch('/api/inclusive-education-locator');
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      return {
        offline: false,
        facilities: hasValidFacilityPayload(data?.facilities)
          ? data.facilities
          : INCLUSIVE_EDUCATION_FACILITIES,
        rules: hasValidRulePayload(data?.schemeRules)
          ? data.schemeRules
          : INCLUSIVE_EDUCATION_SCHEME_RULES,
        error: '',
      };
    } catch {
      return {
        offline: false,
        facilities: INCLUSIVE_EDUCATION_FACILITIES,
        rules: INCLUSIVE_EDUCATION_SCHEME_RULES,
        error: tr('states.serviceUnavailable'),
      };
    }
  }, [fetchImpl, tr]);

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    setServiceError('');
    const result = await fetchLocatorDirectory();
    setIsOffline(result.offline);
    setRemoteFacilities(result.facilities);
    setRemoteRules(result.rules);
    setServiceError(result.error);
    setLoading(false);
  }, [fetchLocatorDirectory]);

  useEffect(() => {
    let active = true;
    fetchLocatorDirectory().then((result) => {
      if (!active) return;
      setIsOffline(result.offline);
      setRemoteFacilities(result.facilities);
      setRemoteRules(result.rules);
      setServiceError(result.error);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [fetchLocatorDirectory]);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => readPrepNotesMap())
      .then((loaded) => {
        if (!active) return;
        setNotesMap(loaded);
        if (loaded['general-prep']) setNoteDraft(loaded['general-prep']);
      })
      .catch((err) => {
        if (active) setNoteError(err.message);
      })
      .finally(() => {
        if (active) setNotesLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleOnline = () => {
      setIsOffline(false);
      loadDirectory();
    };
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [loadDirectory]);

  const districtOptions = useMemo(
    () => listFacilityDistricts(stateFilter === 'all' ? '' : stateFilter, remoteFacilities),
    [stateFilter, remoteFacilities]
  );

  const filteredFacilities = useMemo(
    () => filterFacilities(activeFilters, remoteFacilities, nowMs),
    [activeFilters, remoteFacilities, nowMs]
  );

  const schemeEvaluation = useMemo(
    () =>
      evaluateEligibilityAndReferral(
        {
          state: stateFilter,
          district: districtFilter,
          serviceCategory: categoryFilter,
          ageBand: ageBandFilter,
        },
        remoteRules,
        nowMs
      ),
    [stateFilter, districtFilter, categoryFilter, ageBandFilter, remoteRules, nowMs]
  );

  const coverageSummary = useMemo(
    () => getJurisdictionCoverageSummary(remoteFacilities, nowMs),
    [remoteFacilities, nowMs]
  );

  const handleStateChange = (nextState) => {
    setStateFilter(nextState);
    setDistrictFilter('all');
    setShareFeedback('');
    syncUrlParams({ ...activeFilters, state: nextState, district: 'all' });
  };

  const handleQueryChange = (value) => {
    if (hasForbiddenChildOrPiiData(value)) {
      setPiiQueryNotice(
        'Search blocked: do not enter child names, student/UDID numbers, clinical diagnoses, Aadhaar, phone numbers, or emails.'
      );
      return;
    }
    setPiiQueryNotice('');
    setShareFeedback('');
    setQueryFilter(value);
  };

  const handleResetFilters = () => {
    const reset = {
      state: 'all',
      district: 'all',
      category: 'all',
      status: 'all',
      ageBand: 'all',
      query: '',
      requireWheelchair: false,
    };
    setStateFilter('all');
    setDistrictFilter('all');
    setCategoryFilter('all');
    setStatusFilter('all');
    setAgeBandFilter('all');
    setQueryFilter('');
    setRequireWheelchair(false);
    setSelectedFacilityId('');
    setPiiQueryNotice('');
    setShareFeedback('');
    syncUrlParams(reset);
  };

  const handleCopyShareLink = async () => {
    const hasSavedNotes = Boolean(noteDraft.notes) || Object.keys(notesMap).length > 0;
    const { path, omitted } = buildShareableLocatorUrl(
      {
        ...activeFilters,
        privateNotes: hasSavedNotes,
      },
      '/inclusive-education-locator',
      remoteFacilities
    );
    const fullUrl =
      typeof window !== 'undefined' ? `${window.location.origin}${path}` : path;
    let statusText = `Shareable filter URL ready: ${path}`;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullUrl);
        statusText = `Copied filter-only link (${path}).`;
      }
    } catch {
      statusText = `Filter-only link ready: ${path}`;
    }
    if (omitted.length > 0) {
      statusText += ` Excluded for privacy: ${omitted.join('; ')}.`;
    }
    setShareFeedback(statusText);
  };

  const handleNoteScopeChange = (nextScopeId) => {
    setNoteScopeId(nextScopeId);
    setNoteDraft(notesMap[nextScopeId] || { visitDate: '', completed: {}, notes: '' });
    setExportedJson('');
    setNoteError('');
    setNoteStatusMsg('');
  };

  const handleSaveNotes = (event) => {
    event.preventDefault();
    setNoteError('');
    setNoteStatusMsg('');
    setExportedJson('');
    try {
      const saved = savePrepNote(noteScopeId, noteDraft);
      setNotesMap((prev) => ({ ...prev, [noteScopeId]: saved }));
      setNoteDraft(saved);
      setNoteStatusMsg('Private preparation notes saved locally on this device only.');
    } catch (err) {
      setNoteError(err.message);
    }
  };

  const handleDeleteNote = () => {
    setNoteError('');
    setExportedJson('');
    try {
      deletePrepNote(noteScopeId);
      setNotesMap((prev) => {
        const next = { ...prev };
        delete next[noteScopeId];
        return next;
      });
      setNoteDraft({ visitDate: '', completed: {}, notes: '' });
      setNoteStatusMsg('Deleted saved preparation note for this entry.');
    } catch (err) {
      setNoteError(err.message);
    }
  };

  const handleDeleteAllNotes = () => {
    setNoteError('');
    try {
      deleteAllPrepNotes();
      setNotesMap({});
      setNoteDraft({ visitDate: '', completed: {}, notes: '' });
      setExportedJson('');
      setNoteStatusMsg('All saved preparation notes deleted from this browser.');
    } catch (err) {
      setNoteError(err.message);
    }
  };

  const handleExportNotes = () => {
    setNoteError('');
    try {
      const json = exportPrepNotesJson();
      setExportedJson(json);
      setNoteStatusMsg('Exported device-only preparation notes JSON below.');
    } catch (err) {
      setNoteError(err.message);
    }
  };

  const handleSubmitCorrection = async (event) => {
    event.preventDefault();
    setCorrectionErrors([]);
    setCorrectionStatus({ submitting: true, success: '', error: '' });

    const errors = validateCorrectionSubmission(correction);
    if (errors.length > 0) {
      setCorrectionErrors(errors);
      setCorrectionStatus({ submitting: false, success: '', error: '' });
      return;
    }

    if (isOffline) {
      setCorrectionStatus({
        submitting: false,
        success: '',
        error: 'Cannot submit corrections while offline. Reconnect to send for administrator review.',
      });
      return;
    }

    const doFetch = fetchImpl || (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null);
    if (!doFetch) {
      setCorrectionStatus({
        submitting: false,
        success: '',
        error: 'Correction submission service is unavailable in this environment.',
      });
      return;
    }

    try {
      const response = await doFetch('/api/inclusive-education-locator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(correction),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message = Array.isArray(result.details) && result.details.length > 0
          ? result.details.join(' ')
          : result.error || 'Unable to submit correction right now.';
        throw new Error(message);
      }
      setCorrection(INITIAL_CORRECTION);
      setCorrectionStatus({
        submitting: false,
        success: 'Correction queued for human review. Listings will only update after official source verification.',
        error: '',
      });
    } catch (err) {
      setCorrectionStatus({
        submitting: false,
        success: '',
        error: err.message,
      });
    }
  };

  const statusLabel = (effectiveStatus) => tr(`status.${effectiveStatus}`);

  return (
    <div className="iel-page section">
      <div className="container">
        <StandardPageHeader
          eyebrow={tr('header.eyebrow')}
          eyebrowIcon={<GraduationCap size={16} aria-hidden="true" />}
          title={tr('header.title')}
          subtitle={tr('header.subtitle')}
          badgeText={tr('header.badge')}
          badgeType="accent"
        >
          <div className="iel-actions-row" style={{ justifyContent: 'center' }}>
            <button
              type="button"
              className="iel-btn"
              aria-pressed={isPlainLanguage}
              onClick={togglePlainLanguage}
            >
              <BookOpen size={16} aria-hidden="true" />
              <span>{isPlainLanguage ? tr('header.plainOn') : tr('header.plainOff')}</span>
            </button>
            <button
              type="button"
              className="iel-btn"
              onClick={handleCopyShareLink}
            >
              <Share2 size={16} aria-hidden="true" />
              <span>{tr('header.shareLink')}</span>
            </button>
          </div>
          {shareFeedback && (
            <p role="status" aria-live="polite" style={{ marginTop: '0.65rem', fontSize: '0.88rem' }}>
              {shareFeedback}
            </p>
          )}
        </StandardPageHeader>

        {/* Child Privacy & Non-Invention Guardrail Banner */}
        <div role="note" className="iel-banner iel-banner--privacy">
          <div>
            <strong>Child Privacy &amp; Verification Boundary:</strong> {tr('privacy.banner')}
          </div>
        </div>

        {/* Multilingual Fallback Notice */}
        {langStatus.usesFallback && (
          <div role="status" aria-live="polite" className="iel-banner iel-banner--warning">
            <span>{langStatus.fallbackBanner}</span>
          </div>
        )}

        {/* Offline Banner */}
        {isOffline && (
          <div role="status" aria-live="polite" className="iel-banner iel-banner--warning">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
              <WifiOff size={18} aria-hidden="true" />
              <span>{tr('states.offline')}</span>
            </span>
          </div>
        )}

        {/* Service Unavailable Banner with Recovery Guidance */}
        {serviceError && !isOffline && (
          <div role="alert" className="iel-banner iel-banner--error">
            <span>{serviceError}</span>
            <button type="button" className="iel-btn" onClick={loadDirectory}>
              <RefreshCw size={15} aria-hidden="true" />
              <span>{tr('states.retrySync')}</span>
            </button>
          </div>
        )}

        {/* Filters Section */}
        <section className="iel-panel" aria-labelledby="iel-filters-heading">
          <h2 id="iel-filters-heading">{tr('filters.heading')}</h2>
          <div className="iel-grid-filters">
            <div className="iel-field">
              <label htmlFor="iel-state">{tr('filters.state')}</label>
              <select
                id="iel-state"
                value={stateFilter}
                onChange={(e) => handleStateChange(e.target.value)}
              >
                <option value="all">{tr('filters.allStates')}</option>
                {INDIAN_STATES_AND_UTS.map((stateName) => (
                  <option key={stateName} value={stateName}>
                    {stateName}
                  </option>
                ))}
              </select>
            </div>

            <div className="iel-field">
              <label htmlFor="iel-district">{tr('filters.district')}</label>
              <select
                id="iel-district"
                value={districtFilter}
                onChange={(e) => {
                  const next = e.target.value;
                  setDistrictFilter(next);
                  setShareFeedback('');
                  syncUrlParams({ ...activeFilters, district: next });
                }}
              >
                <option value="all">{tr('filters.allDistricts')}</option>
                {districtOptions.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist}
                  </option>
                ))}
              </select>
            </div>

            <div className="iel-field">
              <label htmlFor="iel-category">{tr('filters.category')}</label>
              <select
                id="iel-category"
                value={categoryFilter}
                onChange={(e) => {
                  const next = e.target.value;
                  setCategoryFilter(next);
                  setShareFeedback('');
                  syncUrlParams({ ...activeFilters, category: next });
                }}
              >
                <option value="all">{tr('filters.allCategories')}</option>
                {SERVICE_CATEGORY_META.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="iel-field">
              <label htmlFor="iel-status">{tr('filters.status')}</label>
              <select
                id="iel-status"
                value={statusFilter}
                onChange={(e) => {
                  const next = e.target.value;
                  setStatusFilter(next);
                  setShareFeedback('');
                  syncUrlParams({ ...activeFilters, status: next });
                }}
              >
                <option value="all">{tr('filters.allStatuses')}</option>
                {LOCATOR_STATUS_LIST.map((st) => (
                  <option key={st} value={st}>
                    {statusLabel(st)}
                  </option>
                ))}
              </select>
            </div>

            <div className="iel-field">
              <label htmlFor="iel-age-band">{tr('filters.ageBand')}</label>
              <select
                id="iel-age-band"
                value={ageBandFilter}
                onChange={(e) => {
                  const next = e.target.value;
                  setAgeBandFilter(next);
                  setShareFeedback('');
                  syncUrlParams({ ...activeFilters, ageBand: next });
                }}
              >
                <option value="all">{tr('filters.allAges')}</option>
                {AGE_GRADE_BANDS.map((band) => (
                  <option key={band.id} value={band.id}>
                    {band.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="iel-field">
              <label htmlFor="iel-query">{tr('filters.search')}</label>
              <input
                id="iel-query"
                type="search"
                maxLength={100}
                value={queryFilter}
                onChange={(e) => handleQueryChange(e.target.value)}
                placeholder="e.g. NIEPID, Lucknow, BRC..."
              />
            </div>
          </div>

          {piiQueryNotice && (
            <p role="alert" className="iel-banner iel-banner--error">
              {piiQueryNotice}
            </p>
          )}

          <div className="iel-actions-row">
            <label className="iel-checkbox-label" htmlFor="iel-wheelchair-only">
              <input
                id="iel-wheelchair-only"
                type="checkbox"
                checked={requireWheelchair}
                onChange={(e) => {
                  const next = e.target.checked;
                  setRequireWheelchair(next);
                  setShareFeedback('');
                  syncUrlParams({ ...activeFilters, requireWheelchair: next });
                }}
              />
              <span>{tr('filters.wheelchairOnly')}</span>
            </label>

            <div role="group" aria-label="Result presentation mode" className="iel-actions-row" style={{ marginTop: 0 }}>
              <button
                type="button"
                className="iel-btn"
                aria-pressed={viewMode === 'list'}
                onClick={() => setViewMode('list')}
              >
                {tr('view.list')}
              </button>
              <button
                type="button"
                className="iel-btn"
                aria-pressed={viewMode === 'schematic'}
                onClick={() => setViewMode('schematic')}
              >
                <MapPin size={15} aria-hidden="true" />
                <span>{tr('view.schematic')}</span>
              </button>
            </div>

            <button type="button" className="iel-btn" onClick={handleResetFilters}>
              {tr('filters.reset')}
            </button>
          </div>
          {ageBandFilter !== 'all' && (
            <p role="status" className="iel-banner iel-banner--privacy" style={{ marginTop: '0.75rem' }}>
              {tr('filters.ageUnverifiedNote')}
            </p>
          )}
        </section>

        {/* Results Section (Loading / Empty / List / District Coverage View) */}
        <section className="iel-panel" aria-labelledby="iel-results-heading" aria-live="polite">
          <h2 id="iel-results-heading">
            {tr('results.heading')} ({filteredFacilities.length})
          </h2>

          {loading ? (
            <div role="status" aria-busy="true" className="iel-banner">
              <span>{tr('states.loading')}</span>
            </div>
          ) : filteredFacilities.length === 0 ? (
            <div role="status" className="iel-banner iel-banner--warning">
              <div>
                <strong>{tr('states.emptyTitle')}</strong>
                <p style={{ marginTop: '0.35rem' }}>{tr('states.emptyBody')}</p>
                <div className="iel-actions-row">
                  <button type="button" className="iel-btn iel-btn--primary" onClick={handleResetFilters}>
                    {tr('filters.reset')}
                  </button>
                  <a href="#iel-correction-heading" className="iel-btn">
                    {tr('states.reportMissing')}
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <>
              {viewMode === 'schematic' && (
                <div
                  className="iel-schematic-map"
                  role="group"
                  aria-label="District coverage view. Contains no personal notes or child records; full accessible details follow below."
                >
                  <div className="iel-coverage-grid">
                    {filteredFacilities.map((facility) => {
                      const labelDistrict = facility.jurisdiction.blockOrZone
                        ? `${facility.jurisdiction.district} · ${facility.jurisdiction.blockOrZone}`
                        : facility.jurisdiction.district;
                      return (
                        <button
                          key={facility.id}
                          type="button"
                          className="iel-schematic-pin"
                          aria-pressed={selectedFacilityId === facility.id}
                          aria-label={`${labelDistrict}, ${facility.jurisdiction.state}: ${statusLabel(facility.effectiveStatus)}`}
                          onClick={() => setSelectedFacilityId(facility.id)}
                        >
                          <span className="iel-pin-title">{labelDistrict}</span>
                          <span className="iel-pin-meta">
                            {facility.jurisdiction.state} · {statusLabel(facility.effectiveStatus)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="iel-coverage-caption">
                    District coverage view only (no private notes or student data). {coverageSummary.uncoveredStates.length} of {coverageSummary.totalStatesAndUts} States/UTs currently have no local entries.
                  </p>
                </div>
              )}

              <div className="iel-facility-grid">
                {filteredFacilities.map((facility) => {
                  const safeUrl = safeHttpUrl(facility.officialSourceUrl);
                  const safeDistrictUrl = safeHttpUrl(facility.districtSourceUrl);
                  const isHighlighted = selectedFacilityId === facility.id;
                  const operationalWithheld =
                    facility.freshness?.isStale ||
                    facility.effectiveStatus === 'expired' ||
                    facility.effectiveStatus === 'paused' ||
                    facility.effectiveStatus === 'unavailable';
                  return (
                    <article
                      key={facility.id}
                      data-testid="facility-card"
                      className="iel-card"
                      style={isHighlighted ? { borderColor: 'var(--accent-main)', borderWidth: '2px' } : undefined}
                    >
                      <div className="iel-card-header">
                        <div>
                          <span className={`iel-status-badge iel-status-badge--${facility.effectiveStatus}`}>
                            {facility.effectiveStatus === 'active' ? (
                              <ShieldCheck size={14} aria-hidden="true" />
                            ) : (
                              <ShieldAlert size={14} aria-hidden="true" />
                            )}
                            <span>{statusLabel(facility.effectiveStatus)}</span>
                          </span>
                          <h3 style={{ marginTop: '0.5rem', fontSize: '1.05rem' }}>{facility.name}</h3>
                          <p style={{ fontSize: '0.9rem', margin: 0 }}>
                            {facility.jurisdiction.district}, {facility.jurisdiction.state}
                            {facility.jurisdiction.blockOrZone ? ` · ${facility.jurisdiction.blockOrZone}` : ''}
                          </p>
                        </div>
                      </div>

                      {isPlainLanguage && facility.plainLanguageNote && (
                        <p style={{ fontSize: '0.9rem', margin: 0 }}>
                          <strong>Plain language:</strong> {facility.plainLanguageNote}
                        </p>
                      )}

                      <ul className="iel-chip-list" aria-label="Service categories">
                        {(facility.serviceCategories || []).map((catId) => (
                          <li key={catId} className="iel-chip">
                            {CATEGORY_LABEL_MAP[catId] || catId}
                          </li>
                        ))}
                      </ul>

                      <dl className="iel-meta-list">
                        <div>
                          <dt>{tr('card.ageGrade')}</dt>
                          <dd>{facility.ageGradeLabel || 'Unavailable'}</dd>
                        </div>
                        <div>
                          <dt>{tr('card.referralRoute')}</dt>
                          <dd>{facility.referralRoute}</dd>
                        </div>
                        <div>
                          <dt>{tr('card.operatingAuthority')}</dt>
                          <dd>{facility.operatingAuthority}</dd>
                        </div>
                        {facility.issuingAuthority && (
                          <div>
                            <dt>{tr('card.issuingAuthority')}</dt>
                            <dd>{facility.issuingAuthority}</dd>
                          </div>
                        )}
                        <div>
                          <dt>{tr('card.timings')}</dt>
                          <dd>
                            {operationalWithheld
                              ? tr('card.withheldOperational')
                              : facility.timings || 'Unavailable'}
                          </dd>
                        </div>
                        <div>
                          <dt>{tr('card.pubEffective')}</dt>
                          <dd>
                            Published: {facility.publicationDate || 'Not stated'} · Effective: {facility.effectiveDate || 'Not stated'}
                          </dd>
                        </div>
                        <div>
                          <dt>{tr('card.verificationDate')}</dt>
                          <dd>
                            {facility.verificationDate || 'Not verified'}
                            {facility.freshness?.isStale && ' (Stale / re-verification needed)'}
                          </dd>
                        </div>
                        <div>
                          <dt>{tr('card.officialSource')}</dt>
                          <dd>
                            {safeUrl ? (
                              <a href={safeUrl} target="_blank" rel="noopener noreferrer">
                                Open official portal <ExternalLink size={13} aria-hidden="true" />
                              </a>
                            ) : (
                              'Unavailable'
                            )}
                          </dd>
                        </div>
                        {safeDistrictUrl && (
                          <div>
                            <dt>{tr('card.districtSource')}</dt>
                            <dd>
                              <a href={safeDistrictUrl} target="_blank" rel="noopener noreferrer">
                                Open district directory reference <ExternalLink size={13} aria-hidden="true" />
                              </a>
                            </dd>
                          </div>
                        )}
                      </dl>

                      <div>
                        <h4 style={{ fontSize: '0.88rem', marginBottom: '0.35rem' }}>{tr('card.accessibilityHeading')}</h4>
                        <ul className="iel-a11y-list">
                          {ACCESSIBILITY_FEATURES.map((feat) => {
                            const val = facility.accessibility?.[feat.id] || 'unavailable';
                            return (
                              <li key={feat.id}>
                                <span>{feat.label}</span>
                                <strong>{ACCESSIBILITY_TEXT[val] || ACCESSIBILITY_TEXT.unavailable}</strong>
                              </li>
                            );
                          })}
                        </ul>
                      </div>

                      {Array.isArray(facility.coverageGaps) && facility.coverageGaps.length > 0 && (
                        <div className="iel-banner iel-banner--warning" style={{ marginTop: 0, fontSize: '0.85rem' }}>
                          <div>
                            <strong>Coverage Gaps &amp; Unverified Fields:</strong>
                            <ul style={{ margin: '0.3rem 0 0 1.1rem', padding: 0 }}>
                              {facility.coverageGaps.map((gapText, idx) => (
                                <li key={idx}>{gapText}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </section>

        {/* Jurisdiction-Aware Scheme Rules & Eligibility Guide */}
        <section className="iel-panel" aria-labelledby="iel-schemes-heading">
          <h2 id="iel-schemes-heading">
            {tr('schemes.heading')} ({schemeEvaluation.rules.length})
          </h2>
          <p role="note" style={{ marginBottom: '0.85rem' }}>
            {schemeEvaluation.nonGuaranteeNotice}
          </p>

          <div className="iel-facility-grid">
            {schemeEvaluation.rules.map((rule) => {
              const safeUrl = safeHttpUrl(rule.officialSourceUrl);
              const safeGazetteUrl = safeHttpUrl(rule.gazetteSourceUrl);
              const ruleJurisdictionLabel = rule.jurisdiction?.district
                ? `${rule.jurisdiction.district}, ${rule.jurisdiction.state}`
                : rule.jurisdiction?.state || 'All India';
              return (
                <article key={rule.id} className="iel-card" data-testid="scheme-rule-card">
                  <div>
                    <span className={`iel-status-badge iel-status-badge--${rule.effectiveStatus}`}>
                      {statusLabel(rule.effectiveStatus)}
                    </span>
                    <h3 style={{ marginTop: '0.5rem', fontSize: '1.02rem' }}>{rule.title}</h3>
                  </div>

                  <p style={{ margin: 0, fontSize: '0.92rem' }}>{rule.plainLanguageSummary}</p>

                  {rule.freshness?.isStale && (
                    <div role="status" className="iel-banner iel-banner--warning" style={{ marginTop: 0, fontSize: '0.85rem' }}>
                      <span>{tr('card.withheldOperational')}</span>
                    </div>
                  )}

                  <dl className="iel-meta-list">
                    <div>
                      <dt>Jurisdiction</dt>
                      <dd>{ruleJurisdictionLabel}</dd>
                    </div>
                    <div>
                      <dt>Issuing Authority</dt>
                      <dd>{rule.issuingAuthority}</dd>
                    </div>
                    <div>
                      <dt>{tr('card.ageGrade')}</dt>
                      <dd>{rule.ageGradeLabel}</dd>
                    </div>
                    <div>
                      <dt>{tr('card.referralRoute')}</dt>
                      <dd>{rule.referralRoute}</dd>
                    </div>
                    <div>
                      <dt>{tr('card.pubEffective')}</dt>
                      <dd>
                        Published: {rule.publicationDate || 'Not stated'} · Effective: {rule.effectiveDate || 'Not stated'}
                      </dd>
                    </div>
                    <div>
                      <dt>Last Verified Date</dt>
                      <dd>
                        {rule.lastVerifiedDate || 'Awaiting verification'}
                        {rule.freshness?.isStale && ' (Stale / re-verification needed)'}
                      </dd>
                    </div>
                    <div>
                      <dt>{tr('card.officialSource')}</dt>
                      <dd>
                        {safeUrl ? (
                          <a href={safeUrl} target="_blank" rel="noopener noreferrer">
                            Official rule source <ExternalLink size={13} aria-hidden="true" />
                          </a>
                        ) : (
                          'Unavailable'
                        )}
                        {safeGazetteUrl && (
                          <>
                            {' · '}
                            <a href={safeGazetteUrl} target="_blank" rel="noopener noreferrer">
                              Gazette notification <ExternalLink size={13} aria-hidden="true" />
                            </a>
                          </>
                        )}
                      </dd>
                    </div>
                  </dl>

                  {Array.isArray(rule.unavailableFields) && rule.unavailableFields.length > 0 && (
                    <p style={{ fontSize: '0.84rem', margin: 0 }}>
                      <strong>Unavailable / Not Inferred:</strong> {rule.unavailableFields.join(' ')}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        {/* Plain-Language Glossary & Coverage Gaps Overview */}
        <section className="iel-panel" aria-labelledby="iel-coverage-heading">
          <h2 id="iel-coverage-heading">{COVERAGE_GAP_GUIDANCE.title}</h2>
          <div className="iel-stat-grid">
            <div className="iel-stat-card">
              <strong>{coverageSummary.activeVerifiedCount}</strong>
              <span>Active verified entries</span>
            </div>
            <div className="iel-stat-card">
              <strong>{coverageSummary.awaitingVerificationCount}</strong>
              <span>Awaiting verification</span>
            </div>
            <div className="iel-stat-card">
              <strong>{coverageSummary.pausedCount}</strong>
              <span>Paused</span>
            </div>
            <div className="iel-stat-card">
              <strong>{coverageSummary.staleOrExpiredCount}</strong>
              <span>Expired (&gt;180 days)</span>
            </div>
            <div className="iel-stat-card">
              <strong>{coverageSummary.unavailableGapCount}</strong>
              <span>Unavailable gap markers</span>
            </div>
            <div className="iel-stat-card">
              <strong>{coverageSummary.uncoveredStates.length} / {coverageSummary.totalStatesAndUts}</strong>
              <span>States/UTs without local entries yet</span>
            </div>
          </div>

          <ul style={{ marginTop: '0.9rem', paddingLeft: '1.2rem' }}>
            {COVERAGE_GAP_GUIDANCE.points.map((pt, idx) => (
              <li key={idx} style={{ marginBottom: '0.35rem', color: 'var(--text-secondary)' }}>
                {pt}
              </li>
            ))}
          </ul>

          <details style={{ marginTop: '0.85rem' }}>
            <summary style={{ cursor: 'pointer', fontWeight: 700 }}>
              Plain-Language Terms (BRC, CRC, IE-CWSN, DEIC, DDRC, Home-Based Education)
            </summary>
            <dl className="iel-meta-list" style={{ marginTop: '0.65rem' }}>
              {PLAIN_LANGUAGE_GLOSSARY.map((item) => (
                <div key={item.term}>
                  <dt>{item.term}</dt>
                  <dd>{item.meaning}</dd>
                </div>
              ))}
            </dl>
          </details>
        </section>

        {/* Device-Only Private Preparation Notes (with Delete & Export Controls) */}
        <section className="iel-panel" aria-labelledby="iel-notes-heading">
          <h2 id="iel-notes-heading">{tr('notes.heading')}</h2>
          <p>{tr('notes.privacyNotice')}</p>

          {notesLoading ? (
            <p role="status">Loading device-only preparation notes…</p>
          ) : (
            <form onSubmit={handleSaveNotes}>
              <div className="iel-grid-filters">
                <div className="iel-field">
                  <label htmlFor="iel-note-scope">Note Scope (Facility or General Prep)</label>
                  <select
                    id="iel-note-scope"
                    value={noteScopeId}
                    onChange={(e) => handleNoteScopeChange(e.target.value)}
                  >
                    <option value="general-prep">General School / Referral Preparation</option>
                    {remoteFacilities.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.jurisdiction.district} — {f.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="iel-field">
                  <label htmlFor="iel-note-date">Planned Follow-up / Visit Date (optional)</label>
                  <input
                    id="iel-note-date"
                    type="date"
                    value={noteDraft.visitDate}
                    onChange={(e) => setNoteDraft((prev) => ({ ...prev, visitDate: e.target.value }))}
                  />
                </div>
              </div>

              <div className="iel-actions-row" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                {PREP_CHECKLIST_ITEMS.map(([key, label]) => (
                  <label key={key} className="iel-checkbox-label" htmlFor={`iel-chk-${key}`}>
                    <input
                      id={`iel-chk-${key}`}
                      type="checkbox"
                      checked={noteDraft.completed?.[key] === true}
                      onChange={(e) =>
                        setNoteDraft((prev) => ({
                          ...prev,
                          completed: { ...prev.completed, [key]: e.target.checked },
                        }))
                      }
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>

              <div className="iel-field" style={{ marginTop: '0.75rem' }}>
                <label htmlFor="iel-note-text">Private Notes (no child names, IDs, or diagnoses)</label>
                <textarea
                  id="iel-note-text"
                  maxLength={1000}
                  value={noteDraft.notes}
                  onChange={(e) => setNoteDraft((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="e.g. Confirm ground-floor ramp access with BRC office before visiting."
                />
              </div>

              {noteError && (
                <p role="alert" className="iel-banner iel-banner--error">
                  {noteError}
                </p>
              )}
              {noteStatusMsg && (
                <p role="status" className="iel-banner iel-banner--success">
                  {noteStatusMsg}
                </p>
              )}

              <div className="iel-actions-row">
                <button type="submit" className="iel-btn iel-btn--primary">
                  {tr('notes.save')}
                </button>
                <button type="button" className="iel-btn" onClick={handleExportNotes}>
                  <Download size={15} aria-hidden="true" />
                  <span>{tr('notes.export')}</span>
                </button>
                <button type="button" className="iel-btn iel-btn--danger" onClick={handleDeleteNote}>
                  <Trash2 size={15} aria-hidden="true" />
                  <span>{tr('notes.deleteOne')}</span>
                </button>
                <button type="button" className="iel-btn iel-btn--danger" onClick={handleDeleteAllNotes}>
                  <Trash2 size={15} aria-hidden="true" />
                  <span>{tr('notes.deleteAll')}</span>
                </button>
              </div>
            </form>
          )}

          {exportedJson && (
            <pre className="iel-export-preview" aria-label="Exported private preparation notes JSON">
              {exportedJson}
            </pre>
          )}
        </section>

        {/* Report-Correction & Coverage Gap Workflow */}
        <section className="iel-panel" aria-labelledby="iel-correction-heading">
          <h2 id="iel-correction-heading">{tr('correction.heading')}</h2>
          <p>{tr('correction.subtitle')}</p>

          <form onSubmit={handleSubmitCorrection} noValidate>
            <div className="iel-grid-filters">
              <div className="iel-field">
                <label htmlFor="iel-corr-facility">Target Listing or Coverage Gap</label>
                <select
                  id="iel-corr-facility"
                  value={correction.facilityId}
                  onChange={(e) => setCorrection((prev) => ({ ...prev, facilityId: e.target.value }))}
                >
                  <option value="coverage-gap">Missing District Centre / Coverage Gap</option>
                  {remoteFacilities.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.jurisdiction.state} — {f.jurisdiction.district} ({f.name})
                    </option>
                  ))}
                </select>
              </div>

              <div className="iel-field">
                <label htmlFor="iel-corr-state">State / Union Territory</label>
                <select
                  id="iel-corr-state"
                  required
                  value={correction.state}
                  onChange={(e) => setCorrection((prev) => ({ ...prev, state: e.target.value }))}
                >
                  <option value="">Select State / UT</option>
                  {INDIAN_STATES_AND_UTS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="iel-field">
                <label htmlFor="iel-corr-district">District</label>
                <input
                  id="iel-corr-district"
                  type="text"
                  required
                  maxLength={80}
                  value={correction.district}
                  onChange={(e) => setCorrection((prev) => ({ ...prev, district: e.target.value }))}
                  placeholder="e.g. Varanasi"
                />
              </div>

              <div className="iel-field">
                <label htmlFor="iel-corr-type">Correction Type</label>
                <select
                  id="iel-corr-type"
                  value={correction.correctionType}
                  onChange={(e) => setCorrection((prev) => ({ ...prev, correctionType: e.target.value }))}
                >
                  {ALLOWED_CORRECTION_TYPES.map((typeKey) => (
                    <option key={typeKey} value={typeKey}>
                      {typeKey.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </div>

              <div className="iel-field">
                <label htmlFor="iel-corr-url">Official Source URL (.gov.in / .nic.in)</label>
                <input
                  id="iel-corr-url"
                  type="url"
                  value={correction.officialSourceUrl}
                  onChange={(e) => setCorrection((prev) => ({ ...prev, officialSourceUrl: e.target.value }))}
                  placeholder="https://example.gov.in/circular.pdf"
                />
              </div>

              <div className="iel-field">
                <label htmlFor="iel-corr-date">Source Publication Date</label>
                <input
                  id="iel-corr-date"
                  type="date"
                  value={correction.sourceDate}
                  onChange={(e) => setCorrection((prev) => ({ ...prev, sourceDate: e.target.value }))}
                />
              </div>
            </div>

            {correction.correctionType === 'coverage_gap' && (
              <label className="iel-checkbox-label" htmlFor="iel-corr-gap-confirm" style={{ marginTop: '0.6rem' }}>
                <input
                  id="iel-corr-gap-confirm"
                  type="checkbox"
                  checked={correction.sourceUnavailableConfirmed}
                  onChange={(e) =>
                    setCorrection((prev) => ({ ...prev, sourceUnavailableConfirmed: e.target.checked }))
                  }
                />
                <span>Confirm I am reporting a coverage gap with no public circular URL found yet</span>
              </label>
            )}

            <div className="iel-field" style={{ marginTop: '0.65rem' }}>
              <label htmlFor="iel-corr-change">Correction or Coverage Gap Details (no child or personal data)</label>
              <textarea
                id="iel-corr-change"
                required
                minLength={10}
                maxLength={1200}
                value={correction.proposedChange}
                onChange={(e) => setCorrection((prev) => ({ ...prev, proposedChange: e.target.value }))}
                placeholder="Describe the facility update, accessibility correction, or district coverage gap using public office details only."
              />
            </div>

            <label className="iel-honeypot" aria-hidden="true" htmlFor="iel-website-trap">
              Leave this field empty
              <input
                id="iel-website-trap"
                tabIndex={-1}
                autoComplete="off"
                value={correction.website_trap}
                onChange={(e) => setCorrection((prev) => ({ ...prev, website_trap: e.target.value }))}
              />
            </label>

            {correctionErrors.length > 0 && (
              <div id="iel-correction-errors" role="alert" className="iel-banner iel-banner--error">
                <div>
                  <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <AlertTriangle size={16} aria-hidden="true" /> Please fix the following:
                  </strong>
                  <ul style={{ margin: '0.35rem 0 0 1.2rem', padding: 0 }}>
                    {correctionErrors.map((err, idx) => (
                      <li key={idx}>{err}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {correctionStatus.error && (
              <p role="alert" className="iel-banner iel-banner--error">
                {correctionStatus.error}
              </p>
            )}
            {correctionStatus.success && (
              <p role="status" className="iel-banner iel-banner--success">
                {correctionStatus.success}
              </p>
            )}

            <div className="iel-actions-row">
              <button
                type="submit"
                className="iel-btn iel-btn--primary"
                disabled={correctionStatus.submitting}
              >
                {correctionStatus.submitting ? 'Submitting…' : tr('correction.submit')}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
