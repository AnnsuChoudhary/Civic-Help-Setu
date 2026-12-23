/**
 * Early Intervention Centre & Disability Support Referral Directory (#3700).
 *
 * Strictly informational directory integrated into Civic Help Setu navigation,
 * LanguageContext, AccessibilityContext (high contrast & scalable text), and
 * NetworkContext/offline awareness. Never performs medical diagnosis/screening
 * and keeps private preparation notes strictly local to this device.
 */

import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  HeartPulse,
  Languages,
  Loader2,
  RefreshCw,
  RotateCcw,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  WifiOff,
} from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import { LanguageContext } from '../context/LanguageContext';
import {
  APPOINTMENT_POLICIES,
  EARLY_INTERVENTION_RECORDS,
  REFERRAL_ROUTE_TYPES,
  SERVICE_CATEGORIES,
  SERVICE_STREAMS,
  VERIFICATION_STATUSES,
} from '../data/earlyInterventionDirectory.js';
import {
  DIRECTORY_SUPPORTED_LOCALES,
  getDirectoryTranslationCoverage,
  resolveDirectoryMessage,
} from '../data/earlyInterventionMessages.js';
import {
  MAX_CHILD_AGE_YEARS,
  MAX_NOTE_LENGTH,
  buildCorrectionDraft,
  buildShareableEarlyInterventionUrl,
  evaluateChildSupportEligibility,
  filterDirectoryEntries,
  getDirectoryJurisdictionOptions,
} from '../services/earlyInterventionDirectoryService.js';
import {
  CAREGIVER_CHECKLIST_ITEMS,
  deleteAllCaregiverNotes,
  deleteCaregiverNote,
  exportCaregiverNotesJson,
  readAllCaregiverNotes,
  saveCaregiverNote,
} from '../services/earlyInterventionNotesStorage.js';
import { safeHttpUrl } from '../utils/safeContent.js';
import './EarlyInterventionDirectoryPage.css';

const STREAM_LABELS = {
  [SERVICE_STREAMS.MEDICAL_CARE]: 'stream.medical_care',
  [SERVICE_STREAMS.SCHEME_NAVIGATION]: 'stream.scheme_navigation',
};

const categoryLabel = (id) => SERVICE_CATEGORIES.find((c) => c.id === id)?.label || id;
const referralLabel = (id) => REFERRAL_ROUTE_TYPES.find((r) => r.id === id)?.label || id;
const appointmentLabel = (id) => APPOINTMENT_POLICIES.find((a) => a.id === id)?.label || id;

function parseInitialParams(searchParams) {
  const { states } = getDirectoryJurisdictionOptions();
  const state = states.includes(searchParams.get('state')) ? searchParams.get('state') : 'All';
  const { districts } = getDirectoryJurisdictionOptions(EARLY_INTERVENTION_RECORDS, state);
  const rawStream = searchParams.get('stream') || 'All';
  const rawStatus = searchParams.get('status') || 'All';
  return {
    stream: Object.values(SERVICE_STREAMS).includes(rawStream) ? rawStream : 'All',
    state,
    district: districts.includes(searchParams.get('district')) ? searchParams.get('district') : 'All',
    category: SERVICE_CATEGORIES.find(c => c.id === searchParams.get('cat'))?.id || 'All',
    referralRoute: 'All',
    appointmentPolicy: 'All',
    status: VERIFICATION_STATUSES.includes(rawStatus) ? rawStatus : 'All',
    ageYears: '',
    query: '',
  };
}

export default function EarlyInterventionDirectoryPage({
  loadRecords = null,
  initialRecords = EARLY_INTERVENTION_RECORDS,
  nowMs,
  initialOffline,
} = {}) {
  const langCtx = useContext(LanguageContext);
  const [localLang, setLocalLang] = useState(langCtx?.language || 'en');
  const activeLang = langCtx?.language || localLang;
  const [plainMode, setPlainMode] = useState(Boolean(langCtx?.isPlainLanguage));

  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => parseInitialParams(searchParams));

  const [records, setRecords] = useState(() => (loadRecords ? [] : initialRecords));
  const [loadStatus, setLoadStatus] = useState(() => (loadRecords ? 'loading' : 'ready'));
  const [failedRetries, setFailedRetries] = useState(0);
  const [announcement, setAnnouncement] = useState('');
  const resultsRef = useRef(null);
  const shouldFocusResultsRef = useRef(false);

  const [isOffline, setIsOffline] = useState(() =>
    typeof initialOffline === 'boolean'
      ? initialOffline
      : typeof navigator !== 'undefined' && navigator.onLine === false
  );

  // Private device-local notes & checklist state
  const [notesMap, setNotesMap] = useState(() => {
    try {
      return readAllCaregiverNotes();
    } catch {
      return {};
    }
  });
  const [selectedEntryId, setSelectedEntryId] = useState(() => initialRecords[0]?.id || '');
  const effectiveSelectedEntryId = useMemo(
    () => (records.some((r) => r.id === selectedEntryId) ? selectedEntryId : records[0]?.id || ''),
    [records, selectedEntryId]
  );
  const [draftNoteText, setDraftNoteText] = useState(() => {
    const firstId = initialRecords[0]?.id || '';
    return notesMap[firstId]?.note || '';
  });
  const [draftChecklist, setDraftChecklist] = useState(() => {
    const firstId = initialRecords[0]?.id || '';
    return notesMap[firstId]?.checklist || {};
  });
  const [noteError, setNoteError] = useState('');
  const [noteFeedback, setNoteFeedback] = useState('');
  const [exportedJsonPreview, setExportedJsonPreview] = useState('');
  const [shareFeedback, setShareFeedback] = useState('');

  // Source correction draft state
  const [correctionForm, setCorrectionForm] = useState({
    recordId: initialRecords[0]?.id || '',
    proposedChange: '',
    officialSourceUrl: '',
    sourceDate: '',
  });
  const effectiveCorrectionRecordId = useMemo(
    () =>
      records.some((r) => r.id === correctionForm.recordId)
        ? correctionForm.recordId
        : records[0]?.id || '',
    [records, correctionForm.recordId]
  );
  const [correctionErrors, setCorrectionErrors] = useState({});
  const [correctionDraft, setCorrectionDraft] = useState(null);

  const [renderNow] = useState(() => nowMs ?? Date.now());

  const msg = useCallback(
    (key, fallback = '') => resolveDirectoryMessage(activeLang, key, fallback).text,
    [activeLang]
  );

  const translationCoverage = useMemo(
    () => getDirectoryTranslationCoverage(activeLang),
    [activeLang]
  );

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

  const executeLoad = useCallback(
    async (isRetry = false) => {
      if (!loadRecords) {
        setRecords(initialRecords);
        setLoadStatus('ready');
        return;
      }
      setLoadStatus('loading');
      try {
        const loaded = await loadRecords();
        if (!Array.isArray(loaded) || loaded.some(item => !item?.id || !item.name || !item.jurisdiction)) {
          throw new Error('Invalid directory payload');
        }
        setRecords(loaded);
        setLoadStatus('ready');
        setFailedRetries(0);
        setAnnouncement(`Loaded ${loaded.length} early-intervention and support entries.`);
        if (isRetry) {
          shouldFocusResultsRef.current = true;
        }
      } catch {
        setLoadStatus('error');
        setFailedRetries((prev) => {
          const next = isRetry ? prev + 1 : prev;
          setAnnouncement(
            isRetry
              ? `Directory still unavailable (retry ${next}). Retry loading or visit official government portals directly.`
              : 'Directory data is temporarily unavailable.'
          );
          return next;
        });
      }
    },
    [initialRecords, loadRecords]
  );

  useEffect(() => {
    if (!loadRecords) return undefined;
    let active = true;
    Promise.resolve()
      .then(() => loadRecords())
      .then((loaded) => {
        if (!active) return;
        if (!Array.isArray(loaded) || loaded.some(item => !item?.id || !item.name || !item.jurisdiction)) {
          throw new Error('Invalid directory payload');
        }
        setRecords(loaded);
        setLoadStatus('ready');
        setFailedRetries(0);
        setAnnouncement(`Loaded ${loaded.length} early-intervention and support entries.`);
      })
      .catch(() => {
        if (!active) return;
        setLoadStatus('error');
        setAnnouncement('Directory data is temporarily unavailable.');
      });
    return () => {
      active = false;
    };
  }, [loadRecords]);

  useEffect(() => {
    if (loadStatus === 'ready' && shouldFocusResultsRef.current) {
      shouldFocusResultsRef.current = false;
      resultsRef.current?.focus();
    }
  }, [loadStatus]);

  const handleSelectEntryForNotes = (nextId) => {
    setExportedJsonPreview('');
    setSelectedEntryId(nextId);
    const existing = notesMap[nextId] || { checklist: {}, note: '' };
    setDraftNoteText(existing.note || '');
    setDraftChecklist(existing.checklist || {});
    setNoteError('');
    setNoteFeedback('');
  };

  const { states, districts } = useMemo(
    () => getDirectoryJurisdictionOptions(records, filters.state),
    [records, filters.state]
  );

  const filteredEntries = useMemo(
    () => filterDirectoryEntries(records, filters, renderNow),
    [records, filters, renderNow]
  );

  const hasActiveFilters = Boolean(
    filters.stream !== 'All' ||
      filters.state !== 'All' ||
      filters.district !== 'All' ||
      filters.category !== 'All' ||
      filters.referralRoute !== 'All' ||
      filters.appointmentPolicy !== 'All' ||
      filters.status !== 'All' ||
      filters.ageYears !== '' ||
      filters.query.trim() !== ''
  );

  const updateFilter = (key, value) => {
    const next = { ...filters, [key]: value };
    if (key === 'state') {
      next.district = 'All';
    }
    setFilters(next);
    setShareFeedback('');
    if (key === 'query' || key === 'ageYears') return;
    const { urlPath } = buildShareableEarlyInterventionUrl('', next);
    const queryPart = urlPath.includes('?') ? urlPath.split('?')[1] : '';
    setSearchParams(new URLSearchParams(queryPart), { replace: true });
  };

  const handleResetFilters = () => {
    const resetState = {
      stream: 'All',
      state: 'All',
      district: 'All',
      category: 'All',
      referralRoute: 'All',
      appointmentPolicy: 'All',
      status: 'All',
      ageYears: '',
      query: '',
    };
    setFilters(resetState);
    setSearchParams({}, { replace: true });
    setShareFeedback('');
    setAnnouncement('All directory filters reset.');
  };

  const handleLanguageChange = (nextLang) => {
    if (langCtx?.setLanguage) {
      langCtx.setLanguage(nextLang);
    } else {
      setLocalLang(nextLang);
    }
  };

  const handleCopyShareLink = async () => {
    const { urlPath, omitted } = buildShareableEarlyInterventionUrl('/early-intervention-directory', {
      ...filters,
      hasPrivateNotes: Object.keys(notesMap).length > 0,
    });
    const fullUrl =
      typeof window !== 'undefined' ? `${window.location.origin}${urlPath}` : urlPath;

    let copied = false;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullUrl);
        copied = true;
      }
    } catch {
      copied = false;
    }

    const omittedNote =
      omitted.length > 0
        ? ` Excluded from link for child privacy: ${omitted.join(', ')}.`
        : ' Private notes and child age are never included in shareable URLs.';
    setShareFeedback(`${copied ? 'Copied shareable link:' : 'Shareable link ready:'} ${urlPath}.${omittedNote}`);
  };

  const handleSaveNote = (event) => {
    event.preventDefault();
    setNoteError('');
    setNoteFeedback('');
    try {
      saveCaregiverNote(effectiveSelectedEntryId, {
        checklist: draftChecklist,
        note: draftNoteText,
      });
      setExportedJsonPreview('');
      setNotesMap(readAllCaregiverNotes());
      setNoteFeedback('Saved preparation note locally on this device only.');
    } catch (err) {
      setNoteError(err?.message || 'Could not save preparation note.');
    }
  };

  const handleDeleteEntryNote = () => {
    setNoteError('');
    setNoteFeedback('');
    try {
      deleteCaregiverNote(effectiveSelectedEntryId);
      setExportedJsonPreview('');
      setNotesMap(readAllCaregiverNotes());
      setDraftNoteText('');
      setDraftChecklist({});
      setNoteFeedback('Deleted saved note for this entry from this device.');
    } catch (err) {
      setNoteError(err?.message || 'Could not delete note.');
    }
  };

  const handleDeleteAllNotes = () => {
    setNoteError('');
    setNoteFeedback('');
    try {
      deleteAllCaregiverNotes();
      setNotesMap({});
      setDraftNoteText('');
      setDraftChecklist({});
      setExportedJsonPreview('');
      setNoteFeedback('Deleted all saved preparation notes from this device.');
    } catch (err) {
      setNoteError(err?.message || 'Could not delete saved notes.');
    }
  };

  const handleExportNotes = () => {
    setNoteError('');
    try {
      setExportedJsonPreview(exportCaregiverNotesJson());
    } catch {
      setExportedJsonPreview('');
      setNoteFeedback('');
      setNoteError('Could not read saved notes. Check browser storage.');
      return;
    }
    setNoteFeedback('Exported device-local preparation notes as JSON below.');
  };

  const handleCorrectionSubmit = (event) => {
    event.preventDefault();
    const targetRecord = records.find((r) => r.id === effectiveCorrectionRecordId) || null;
    const result = buildCorrectionDraft(targetRecord, correctionForm);
    setCorrectionErrors(result.errors);
    if (result.ok) {
      setCorrectionDraft(result.draft);
      setAnnouncement('Prepared source-verification draft for review.');
    } else {
      setCorrectionDraft(null);
    }
  };

  const ageNumeric = filters.ageYears !== '' ? Number(filters.ageYears) : null;
  const ageInvalid =
    filters.ageYears !== '' &&
    (!Number.isInteger(ageNumeric) || ageNumeric < 0 || ageNumeric > MAX_CHILD_AGE_YEARS);

  return (
    <div className="ei-directory section">
      <div className="container">
        <StandardPageHeader
          eyebrow={msg('page.eyebrow')}
          eyebrowIcon={<HeartPulse size={16} aria-hidden="true" />}
          badgeText="Informational · Official Sources"
          badgeType="accent"
          title={msg('page.title')}
          subtitle={msg('page.subtitle')}
          maxWidth="780px"
        >
          <div className="ei-actions-row" style={{ justifyContent: 'center' }}>
            <label
              htmlFor="ei-lang-select"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600 }}
            >
              <Languages size={16} aria-hidden="true" />
              <span>Language</span>
              <select
                id="ei-lang-select"
                aria-label="Interface language"
                value={activeLang}
                onChange={(e) => handleLanguageChange(e.target.value)}
                style={{ minHeight: '44px', padding: '0.35rem 0.6rem', borderRadius: '0.5rem' }}
              >
                {DIRECTORY_SUPPORTED_LOCALES.map((code) => (
                  <option key={code} value={code}>
                    {code === 'en'
                      ? 'English'
                      : code === 'hi'
                        ? 'हिन्दी (Hindi)'
                        : code === 'bn'
                          ? 'বাংলা (Bengali)'
                          : 'தமிழ் (Tamil)'}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="ei-btn"
              aria-pressed={plainMode}
              onClick={() => setPlainMode((prev) => !prev)}
            >
              {msg('filters.plainLanguage')}
            </button>
          </div>
        </StandardPageHeader>

        {(!translationCoverage.isComplete || activeLang !== 'en') && (
          <div className="ei-banner" role="note" aria-label="Language fallback notice">
            <Languages size={18} aria-hidden="true" />
            <span>{msg('notice.translationFallback')}</span>
          </div>
        )}

        {isOffline && (
          <div className="ei-banner ei-banner--offline" role="status" aria-live="polite">
            <WifiOff size={18} aria-hidden="true" />
            <span>{msg('state.offline')}</span>
          </div>
        )}

        <aside className="ei-notice-grid" aria-label="Important scope, medical boundary, and privacy notices">
          <div className="ei-notice-box ei-notice-box--warning">
            <h2>{msg('notice.informationalTitle')}</h2>
            <p>{msg('notice.informationalBody')}</p>
            <a href="https://www.spniwcd.wcd.gov.in/child-helpline" rel="noreferrer">
              Mission Vatsalya · 1098 and 112 · 2026-12-23
            </a>
          </div>
          <div className="ei-notice-box">
            <h2>Medical Care vs. Scheme Navigation</h2>
            <p>{msg('notice.streamSeparation')}</p>
          </div>
          <div className="ei-notice-box ei-notice-box--privacy">
            <h2>Child Privacy &amp; Data Minimization</h2>
            <p>{msg('notice.privacyBanner')}</p>
          </div>
        </aside>

        {loadStatus === 'loading' && (
          <section
            className="ei-panel"
            role="status"
            aria-live="polite"
            aria-busy="true"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Loader2 size={22} className="animate-spin" aria-hidden="true" />
              <p style={{ margin: 0 }}>{msg('state.loading')}</p>
            </div>
          </section>
        )}

        {loadStatus === 'error' && (
          <section className="ei-panel ei-banner--error" role="alert" aria-live="assertive">
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
              <AlertTriangle size={22} aria-hidden="true" />
              <div>
                <h2 style={{ margin: '0 0 0.4rem' }}>Early-Intervention Directory Temporarily Unavailable</h2>
                <p style={{ margin: '0 0 0.75rem' }}>{msg('state.unavailable')}</p>
                <div className="ei-actions-row">
                  <button
                    type="button"
                    className="ei-btn ei-btn--primary"
                    onClick={() => executeLoad(true)}
                  >
                    <RefreshCw size={16} aria-hidden="true" />
                    <span>{msg('state.retry')}</span>
                  </button>
                  {hasActiveFilters && (
                    <button type="button" className="ei-btn" onClick={handleResetFilters}>
                      <RotateCcw size={16} aria-hidden="true" />
                      <span>{msg('filters.reset')}</span>
                    </button>
                  )}
                </div>
                {failedRetries > 0 && (
                  <p className="ei-status-text">Retry attempts: {failedRetries}</p>
                )}
              </div>
            </div>
          </section>
        )}

        {loadStatus === 'ready' && (
          <>
            <section className="ei-panel" aria-labelledby="ei-filters-heading">
              <h2 id="ei-filters-heading">{msg('filters.heading')}</h2>

              <div className="ei-stream-tabs" role="group" aria-label={msg('filters.streamLabel')}>
                {[
                  { id: 'All', label: msg('filters.streamAll') },
                  { id: SERVICE_STREAMS.MEDICAL_CARE, label: msg('filters.streamMedical') },
                  { id: SERVICE_STREAMS.SCHEME_NAVIGATION, label: msg('filters.streamScheme') },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className="ei-btn"
                    aria-pressed={filters.stream === tab.id}
                    onClick={() => updateFilter('stream', tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="ei-filter-grid">
                <label className="ei-field">
                  <span>{msg('filters.stateLabel')}</span>
                  <select
                    aria-label={msg('filters.stateLabel')}
                    value={filters.state}
                    onChange={(e) => updateFilter('state', e.target.value)}
                  >
                    <option value="All">All States / UTs (includes National)</option>
                    {states.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="ei-field">
                  <span>{msg('filters.districtLabel')}</span>
                  <select
                    aria-label={msg('filters.districtLabel')}
                    value={filters.district}
                    disabled={filters.state === 'All' || districts.length === 0}
                    onChange={(e) => updateFilter('district', e.target.value)}
                  >
                    <option value="All">
                      {filters.state === 'All'
                        ? 'Select a state first'
                        : districts.length === 0
                          ? 'State-level & National rules'
                          : 'All districts in state'}
                    </option>
                    {districts.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="ei-field">
                  <span>{msg('filters.categoryLabel')}</span>
                  <select
                    aria-label={msg('filters.categoryLabel')}
                    value={filters.category}
                    onChange={(e) => updateFilter('category', e.target.value)}
                  >
                    <option value="All">All service categories</option>
                    {SERVICE_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="ei-field">
                  <span>{msg('filters.referralLabel')}</span>
                  <select
                    aria-label={msg('filters.referralLabel')}
                    value={filters.referralRoute}
                    onChange={(e) => updateFilter('referralRoute', e.target.value)}
                  >
                    <option value="All">All referral routes</option>
                    {REFERRAL_ROUTE_TYPES.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="ei-field">
                  <span>{msg('filters.appointmentLabel')}</span>
                  <select
                    aria-label={msg('filters.appointmentLabel')}
                    value={filters.appointmentPolicy}
                    onChange={(e) => updateFilter('appointmentPolicy', e.target.value)}
                  >
                    <option value="All">All appointment rules</option>
                    {APPOINTMENT_POLICIES.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="ei-field">
                  <span>{msg('filters.statusLabel')}</span>
                  <select
                    aria-label={msg('filters.statusLabel')}
                    value={filters.status}
                    onChange={(e) => updateFilter('status', e.target.value)}
                  >
                    <option value="All">All statuses</option>
                    {VERIFICATION_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {msg(`status.${st}`)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="ei-field">
                  <span>{msg('filters.ageLabel')}</span>
                  <input
                    type="number"
                    min="0"
                    max={MAX_CHILD_AGE_YEARS}
                    step="1"
                    inputMode="numeric"
                    value={filters.ageYears}
                    aria-invalid={ageInvalid ? 'true' : undefined}
                    aria-describedby={ageInvalid ? 'ei-age-error' : 'ei-age-hint'}
                    onChange={(e) => updateFilter('ageYears', e.target.value)}
                    placeholder="e.g. 4"
                  />
                  <span id="ei-age-hint" className="ei-field-hint">
                    0–{MAX_CHILD_AGE_YEARS} years. Kept strictly in memory; never added to URLs.
                  </span>
                  {ageInvalid && (
                    <span id="ei-age-error" role="alert" className="ei-error-text">
                      Enter a whole age between 0 and {MAX_CHILD_AGE_YEARS} years.
                    </span>
                  )}
                </label>

                <label className="ei-field">
                  <span>{msg('filters.searchLabel')}</span>
                  <input
                    type="search"
                    value={filters.query}
                    maxLength={100}
                    onChange={(e) => updateFilter('query', e.target.value)}
                    placeholder="e.g. DEIC, UDID, speech, Mumbai"
                  />
                </label>
              </div>

              <div className="ei-actions-row">
                {hasActiveFilters && (
                  <button type="button" className="ei-btn" onClick={handleResetFilters}>
                    <RotateCcw size={16} aria-hidden="true" />
                    <span>{msg('filters.reset')}</span>
                  </button>
                )}
                <button type="button" className="ei-btn" onClick={handleCopyShareLink}>
                  <Share2 size={16} aria-hidden="true" />
                  <span>{msg('filters.share')}</span>
                </button>
              </div>
              {shareFeedback && (
                <p className="ei-status-text" role="status" aria-live="polite">
                  {shareFeedback}
                </p>
              )}
            </section>

            <section
              ref={resultsRef}
              tabIndex={-1}
              className="ei-panel"
              aria-labelledby="ei-results-heading"
            >
              <h2 id="ei-results-heading">{msg('results.heading')}</h2>
              <p role="status" aria-live="polite" className="ei-status-text">
                {filteredEntries.length} {filteredEntries.length === 1 ? 'entry' : 'entries'} shown.
                {filters.ageYears && !ageInvalid && msg('filters.unknownAge')}
              </p>

              {filteredEntries.length === 0 ? (
                <div role="status" aria-live="polite" style={{ marginTop: '1rem' }}>
                  <p>
                    <strong>{msg('state.empty')}</strong>
                  </p>
                  <p>{msg('state.emptyGuidance')}</p>
                  <div className="ei-actions-row">
                    {filters.query && (
                      <button
                        type="button"
                        className="ei-btn"
                        onClick={() => updateFilter('query', '')}
                      >
                        Clear search
                      </button>
                    )}
                    {hasActiveFilters && (
                      <button
                        type="button"
                        className="ei-btn ei-btn--primary"
                        onClick={handleResetFilters}
                      >
                        {msg('filters.reset')}
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="ei-cards">
                  {filteredEntries.map((entry) => {
                    const { verification } = entry;
                    const { visibleStatus } = verification;
                    const eligibilityEval = evaluateChildSupportEligibility(
                      entry,
                      {
                        ageYears: filters.ageYears,
                        state: filters.state,
                        district: filters.district,
                      },
                      renderNow
                    );
                    const framework = entry.frameworkId && records.find(r => r.id === entry.frameworkId);
                    const sourceHref = safeHttpUrl(entry.officialSourceUrl);
                    const isSelectedForNotes = effectiveSelectedEntryId === entry.id;

                    return (
                      <article key={entry.id} className="ei-card" aria-labelledby={`ei-title-${entry.id}`}>
                        <div className="ei-badges">
                          <span
                            className={`ei-badge ${
                              entry.stream === SERVICE_STREAMS.MEDICAL_CARE
                                ? 'ei-badge--medical'
                                : 'ei-badge--scheme'
                            }`}
                          >
                            {msg(STREAM_LABELS[entry.stream])}
                          </span>
                          <span className={`ei-badge ei-badge--${visibleStatus}`}>
                            {verification.effectiveStatus === 'active' && !verification.isStale ? (
                              <ShieldCheck size={14} aria-hidden="true" />
                            ) : (
                              <ShieldAlert size={14} aria-hidden="true" />
                            )}
                            <span>{msg(`status.${visibleStatus}`)}</span>
                          </span>
                          {verification.isStale && verification.effectiveStatus === 'active' && (
                            <span className="ei-badge ei-badge--stale">{msg('status.staleTag')}</span>
                          )}
                        </div>

                        <h3 id={`ei-title-${entry.id}`} style={{ margin: '0 0 0.35rem' }}>
                          {entry.name}
                        </h3>
                        <p style={{ margin: '0 0 0.65rem', color: 'var(--text-secondary)' }}>
                          {verification.canShowOperationalRules && entry.plainLanguageExplanation}
                        </p>

                        <dl className="ei-meta-grid">
                          <div>
                            <dt>Jurisdiction</dt>
                            <dd>{entry.jurisdictionLabel}</dd>
                          </div>
                          <div>
                            <dt>Issuing authority</dt>
                            <dd>{entry.issuingAuthority}</dd>
                          </div>
                          <div>
                            <dt>Official source</dt>
                            <dd>
                              {sourceHref ? (
                                <a href={sourceHref} target="_blank" rel="noopener noreferrer">
                                  <span>{msg('source.open')} — {entry.issuingAuthority}</span>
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
                            <dd>{entry.publicationOrEffectiveDate || 'Unavailable in linked source'}</dd>
                          </div>
                          <div>
                            <dt>Last verified date</dt>
                            <dd>{entry.lastVerifiedDate || 'Not yet verified'}</dd>
                          </div>
                        </dl>

                        {!verification.canShowOperationalRules ? (
                          <div className="ei-eligibility-box" role="status">
                            <strong>Operational details withheld ({msg(`status.${visibleStatus}`)}): </strong>
                            <span>{verification.statusMessage}</span>
                          </div>
                        ) : (
                          <div className="ei-rules-block">
                            <p>
                              {framework && (
                                <a href={safeHttpUrl(framework.officialSourceUrl)} target="_blank" rel="noreferrer">
                                  {framework.issuingAuthority} · {framework.publicationOrEffectiveDate} · {framework.lastVerifiedDate}
                                </a>
                              )}
                              <strong> Age range:</strong>{' '}
                              {entry.ageRange?.label || 'Unavailable — confirm with issuing authority'}
                            </p>
                            <p>
                              <strong>Service categories:</strong>{' '}
                              {entry.serviceCategories?.length
                                ? entry.serviceCategories.map(categoryLabel).join('; ')
                                : 'Unavailable'}
                            </p>
                            <p>
                              <strong>Referral route ({referralLabel(entry.referralRoute?.type)}):</strong>{' '}
                              {plainMode
                                ? entry.referralRoute?.plainLanguageSummary || entry.referralRoute?.summary || 'Unavailable'
                                : entry.referralRoute?.summary || 'Unavailable'}
                            </p>
                            <p>
                              <strong>Appointments ({appointmentLabel(entry.appointmentRequirement?.policy)}):</strong>{' '}
                              {entry.appointmentRequirement?.detail ||
                                'Specific appointment schedule is unavailable; confirm before visiting.'}
                            </p>
                            <p>
                              <strong>Eligibility (informational):</strong>{' '}
                              {entry.eligibilitySummary || 'Unavailable in linked official source.'}
                            </p>
                            <p>
                              <strong>Contact / location guidance:</strong>{' '}
                              {entry.contactInfo?.helpline
                                ? `${entry.contactInfo.helpline} · `
                                : 'Official helpline number unpublished — '}
                              {entry.contactInfo?.officialAddressNote || 'Check official portal above.'}
                            </p>
                            <p>
                              <strong>Caveats:</strong> {entry.exclusionsOrCaveats}
                            </p>
                          </div>
                        )}

                        <div className="ei-eligibility-box">
                          <strong>{msg('eligibility.heading')}:</strong> {eligibilityEval.summary}{' '}
                          <span className="ei-field-hint">({msg('eligibility.disclaimer')})</span>
                        </div>

                        <div className="ei-actions-row">
                          <button
                            type="button"
                            className="ei-btn"
                            aria-pressed={isSelectedForNotes}
                            onClick={() => handleSelectEntryForNotes(entry.id)}
                          >
                            {isSelectedForNotes
                              ? 'Selected in preparation notes'
                              : 'Prepare private visit notes for this entry'}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="ei-panel" aria-labelledby="ei-notes-heading">
              <h2 id="ei-notes-heading">{msg('notes.heading')}</h2>
              <p className="ei-field-hint">
                Saved unencrypted in this browser until deleted. Avoid shared devices. Do not enter a child’s name, DOB, Aadhaar, UDID number, phone, email, or diagnostic/medical records.
              </p>

              <form onSubmit={handleSaveNote} noValidate>
                <label className="ei-field">
                  <span>Selected centre or scheme</span>
                  <select
                    aria-label="Selected centre or scheme for private notes"
                    value={effectiveSelectedEntryId}
                    onChange={(e) => handleSelectEntryForNotes(e.target.value)}
                  >
                    {records.map((rec) => (
                      <option key={rec.id} value={rec.id}>
                        {rec.shortTitle || rec.name}
                      </option>
                    ))}
                  </select>
                </label>

                <fieldset style={{ border: 'none', padding: 0, margin: '0.85rem 0 0' }}>
                  <legend style={{ fontWeight: 700 }}>Caregiver preparation checklist</legend>
                  <div className="ei-checklist">
                    {CAREGIVER_CHECKLIST_ITEMS.map((item) => (
                      <label key={item.id}>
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

                <label className="ei-field">
                  <span>Private preparation note (no personal or medical identifiers)</span>
                  <textarea
                    value={draftNoteText}
                    maxLength={MAX_NOTE_LENGTH}
                    aria-invalid={noteError ? 'true' : undefined}
                    aria-describedby={noteError ? 'ei-note-error' : 'ei-note-hint'}
                    onChange={(e) => setDraftNoteText(e.target.value)}
                    placeholder="Example: Ask DEIC counter on Monday morning about speech therapy OPD timing."
                  />
                  <span id="ei-note-hint" className="ei-field-hint">
                    {draftNoteText.length}/{MAX_NOTE_LENGTH} characters. Kept off shareable URLs and analytics.
                  </span>
                </label>

                {noteError && (
                  <p id="ei-note-error" role="alert" className="ei-error-text">
                    {noteError}
                  </p>
                )}
                {noteFeedback && (
                  <p className="ei-status-text" role="status" aria-live="polite">
                    <CheckCircle2 size={15} aria-hidden="true" /> {noteFeedback}
                  </p>
                )}

                <div className="ei-actions-row">
                  <button type="submit" className="ei-btn ei-btn--primary">
                    Save private note locally
                  </button>
                  <button type="button" className="ei-btn" onClick={handleExportNotes}>
                    <Download size={16} aria-hidden="true" />
                    <span>{msg('notes.exportJson')}</span>
                  </button>
                  <button
                    type="button"
                    className="ei-btn ei-btn--danger"
                    onClick={handleDeleteEntryNote}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                    <span>{msg('notes.deleteEntry')}</span>
                  </button>
                  <button
                    type="button"
                    className="ei-btn ei-btn--danger"
                    onClick={handleDeleteAllNotes}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                    <span>{msg('notes.deleteAll')}</span>
                  </button>
                </div>
              </form>

              {exportedJsonPreview && (
                <div style={{ marginTop: '1rem' }}>
                  <h3>Exported JSON (device-local notes)</h3>
                  <pre
                    style={{
                      overflowX: 'auto',
                      padding: '0.85rem',
                      borderRadius: '0.5rem',
                      background: 'var(--bg-main)',
                      border: '1px solid var(--border-main)',
                      fontSize: '0.82rem',
                    }}
                  >
                    {exportedJsonPreview}
                  </pre>
                </div>
              )}
            </section>

            <section className="ei-panel" aria-labelledby="ei-correction-heading">
              <h2 id="ei-correction-heading">Prepare a Source-Backed Correction Draft</h2>
              <p className="ei-field-hint">
                Verify updates against an official HTTPS government URL before submitting to maintainers. Do not include personal child details.
              </p>

              <form onSubmit={handleCorrectionSubmit} noValidate>
                <div className="ei-filter-grid">
                  <label className="ei-field">
                    <span>Centre or scheme entry</span>
                    <select
                      aria-label="Centre or scheme entry to correct"
                      value={effectiveCorrectionRecordId}
                      onChange={(e) =>
                        setCorrectionForm((prev) => ({ ...prev, recordId: e.target.value }))
                      }
                    >
                      {records.map((rec) => (
                        <option key={rec.id} value={rec.id}>
                          {rec.shortTitle || rec.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="ei-field">
                    <span>Official HTTPS source URL (required)</span>
                    <input
                      type="url"
                      value={correctionForm.officialSourceUrl}
                      aria-invalid={correctionErrors.officialSourceUrl ? 'true' : undefined}
                      aria-describedby={
                        correctionErrors.officialSourceUrl ? 'ei-corr-url-err' : undefined
                      }
                      onChange={(e) =>
                        setCorrectionForm((prev) => ({ ...prev, officialSourceUrl: e.target.value }))
                      }
                      placeholder="https://rbsk.mohfw.gov.in/..."
                    />
                    {correctionErrors.officialSourceUrl && (
                      <span id="ei-corr-url-err" role="alert" className="ei-error-text">
                        {correctionErrors.officialSourceUrl}
                      </span>
                    )}
                  </label>

                  <label className="ei-field">
                    <span>Official source date (required)</span>
                    <input
                      type="date"
                      value={correctionForm.sourceDate}
                      aria-invalid={correctionErrors.sourceDate ? 'true' : undefined}
                      aria-describedby={
                        correctionErrors.sourceDate ? 'ei-corr-date-err' : undefined
                      }
                      onChange={(e) =>
                        setCorrectionForm((prev) => ({ ...prev, sourceDate: e.target.value }))
                      }
                    />
                    {correctionErrors.sourceDate && (
                      <span id="ei-corr-date-err" role="alert" className="ei-error-text">
                        {correctionErrors.sourceDate}
                      </span>
                    )}
                  </label>
                </div>

                <label className="ei-field" style={{ marginTop: '0.85rem' }}>
                  <span>Factual update or status change (no personal or medical details)</span>
                  <textarea
                    value={correctionForm.proposedChange}
                    aria-invalid={correctionErrors.proposedChange ? 'true' : undefined}
                    aria-describedby={
                      correctionErrors.proposedChange ? 'ei-corr-text-err' : undefined
                    }
                    onChange={(e) =>
                      setCorrectionForm((prev) => ({ ...prev, proposedChange: e.target.value }))
                    }
                    placeholder="Example: State circular dated 2026-12-01 confirms DEIC OPD operates Mon–Sat 9:00–16:00."
                  />
                  {correctionErrors.proposedChange && (
                    <span id="ei-corr-text-err" role="alert" className="ei-error-text">
                      {correctionErrors.proposedChange}
                    </span>
                  )}
                </label>

                <div className="ei-actions-row">
                  <button type="submit" className="ei-btn ei-btn--primary">
                    Validate &amp; prepare correction draft
                  </button>
                </div>
              </form>

              {correctionDraft && (
                <div className="ei-eligibility-box" role="status" aria-live="polite">
                  <strong>Validated correction draft ready:</strong>{' '}
                  {correctionDraft.recordName} — verified against {correctionDraft.officialSourceUrl} ({correctionDraft.sourceDate}).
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
