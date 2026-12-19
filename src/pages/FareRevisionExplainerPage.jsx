import { useContext, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BusFront,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import { LanguageContext } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { INDIAN_STATES_AND_UTS } from '../data/jurisdictions';
import {
  CONCESSION_PASSENGER_GROUPS,
  FARE_REVISION_CATEGORIES,
  NON_DETERMINATION_NOTICE,
  OFFICIAL_VS_COMMUNITY_NOTICE,
  TRANSIT_MODES,
} from '../data/fareRevisionContract';
import { FARE_REVISION_RECORDS } from '../data/fareRevisionRecords';
import { createFareTranslator } from '../data/fareRevisionMessages';
import { lookupFareRevisions } from '../services/fareRevisionExplainerService';
import {
  clearAllFareCaseNotes,
  deleteFareCaseNotes,
  exportFareCaseNotesJson,
  readFareStorageEnvelope,
  saveFareCaseNotes,
  setFareStorageConsent,
} from '../services/fareRevisionStorage';
import FareRevisionComparisonPanel from '../components/fareRevision/FareRevisionComparisonPanel';
import EffectiveDateTimelinePanel from '../components/fareRevision/EffectiveDateTimelinePanel';
import ExtractedClausesReviewPanel from '../components/fareRevision/ExtractedClausesReviewPanel';
import ContextualGlossaryPanel from '../components/fareRevision/ContextualGlossaryPanel';
import PassengerEvidenceChecklistPanel from '../components/fareRevision/PassengerEvidenceChecklistPanel';
import MismatchReportFormPanel from '../components/fareRevision/MismatchReportFormPanel';
import './FareRevisionExplainerPage.css';

const STEPS = [
  { id: 'all', label: 'All Steps' },
  { id: 'step1', label: '1. Jurisdiction' },
  { id: 'step2', label: '2. Fare & Rules' },
  { id: 'step3', label: '3. Date History' },
  { id: 'step4', label: '4. Checklist & Summary' },
  { id: 'step5', label: '5. Report Mismatch' },
];

export default function FareRevisionExplainerPage({
  initialRecords = FARE_REVISION_RECORDS,
  isOnlineOverride = null,
  nowMs = null,
} = {}) {
  const [defaultNowMs] = useState(() => Date.now());
  const effectiveNowMs = nowMs ?? defaultNowMs;
  const langCtx = useContext(LanguageContext);
  const language = langCtx?.language || 'en';
  const isPlainLanguage = langCtx?.isPlainLanguage || false;
  const togglePlainLanguage = langCtx?.togglePlainLanguage;

  const networkCtx = useNetwork();
  const isOnline = isOnlineOverride !== null ? isOnlineOverride : networkCtx.isOnline;

  const translator = useMemo(() => createFareTranslator(language), [language]);
  const { t } = translator;

  const [stateFilter, setStateFilter] = useState('all');
  const [modeFilter, setModeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [passengerGroup, setPassengerGroup] = useState('all');
  const [query, setQuery] = useState('');
  const [activeStep, setActiveStep] = useState('all');
  const [lowBandwidth, setLowBandwidth] = useState(false);
  const [selectedRecordId, setSelectedRecordId] = useState('');
  const [liveSyncStatus, setLiveSyncStatus] = useState({ unavailable: false, syncing: false });
  const [syncedRecords, setSyncedRecords] = useState(null);
  const liveRecords = syncedRecords ?? initialRecords;

  const [storageEnvelope, setStorageEnvelope] = useState(() => readFareStorageEnvelope());
  const [storageError, setStorageError] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const contentHeadingRef = useRef(null);

  const syncWithApi = async () => {
    if (!isOnline) return;
    setLiveSyncStatus({ unavailable: false, syncing: true });
    try {
      const response = await fetch('/api/fare-revision-explainer');
      if (!response.ok) throw new Error('Live directory unavailable');
      const data = await response.json();
      if (Array.isArray(data.records)) {
        setSyncedRecords(data.records);
      }
      setLiveSyncStatus({ unavailable: false, syncing: false });
    } catch {
      setLiveSyncStatus({ unavailable: true, syncing: false });
    }
  };

  const lookupResult = useMemo(
    () =>
      lookupFareRevisions(
        {
          state: stateFilter,
          mode: modeFilter,
          category: categoryFilter,
          passengerGroup,
          query,
        },
        liveRecords,
        effectiveNowMs
      ),
    [stateFilter, modeFilter, categoryFilter, passengerGroup, query, liveRecords, effectiveNowMs]
  );

  const matchingRecords = lookupResult.records || [];
  const selectedRecord =
    matchingRecords.find((r) => r.id === selectedRecordId) || matchingRecords[0] || null;

  const handleStepSelect = (stepId) => {
    setActiveStep(stepId);
    setAnnouncement(`Switched view to ${STEPS.find((s) => s.id === stepId)?.label || stepId}`);
    if (contentHeadingRef.current) {
      contentHeadingRef.current.focus();
    }
  };

  const handleResetFilters = () => {
    setStateFilter('all');
    setModeFilter('all');
    setCategoryFilter('all');
    setPassengerGroup('all');
    setQuery('');
    setSelectedRecordId('');
    setAnnouncement('All jurisdiction and mode filters reset.');
  };

  const handleToggleConsent = (nextGranted) => {
    try {
      const next = setFareStorageConsent(nextGranted);
      setStorageEnvelope(next);
      setStorageError('');
      setAnnouncement(
        nextGranted
          ? 'Local checklist storage enabled on this device.'
          : 'Local storage consent withdrawn and all saved notes wiped.'
      );
    } catch (err) {
      setStorageError(err.message);
    }
  };

  const handleSaveCaseEntry = (entry) => {
    if (!selectedRecord) return;
    try {
      const saved = saveFareCaseNotes(selectedRecord.id, entry);
      setStorageEnvelope((prev) => ({
        ...prev,
        cases: { ...prev.cases, [selectedRecord.id]: saved },
      }));
      setStorageError('');
    } catch (err) {
      setStorageError(err.message);
    }
  };

  const handleDeleteCaseEntry = () => {
    if (!selectedRecord) return;
    try {
      const next = deleteFareCaseNotes(selectedRecord.id);
      setStorageEnvelope(next);
      setStorageError('');
      setAnnouncement('Deleted saved checklist notes for the selected notice.');
    } catch (err) {
      setStorageError(err.message);
    }
  };

  const handleClearAll = () => {
    try {
      const next = clearAllFareCaseNotes();
      setStorageEnvelope(next);
      setStorageError('');
      setAnnouncement('All saved passenger checklist notes cleared from this device.');
    } catch (err) {
      setStorageError(err.message);
    }
  };

  const handleExportJson = () => {
    const json = exportFareCaseNotesJson();
    if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const href = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = href;
      a.download = 'fare-revision-checklist-notes.json';
      a.click();
      URL.revokeObjectURL(href);
    }
    setAnnouncement('Exported privacy-minimised local checklist notes as JSON.');
  };

  const showStep = (stepId) => activeStep === 'all' || activeStep === stepId;

  return (
    <main className={`fre-page section ${lowBandwidth ? 'fre-low-bandwidth' : ''}`}>
      <div className="container fre-container">
        <StandardPageHeader
          eyebrow={t('header.eyebrow', 'Public Transport Access & Tariffs')}
          eyebrowIcon={!lowBandwidth ? <BusFront size={16} /> : null}
          title={t('header.title', 'Public Transport Fare Revision & Passenger Entitlement Explainer')}
          subtitle={t(
            'header.subtitle',
            'Compare dated official fare revisions by route or zone, inspect concession rules and supersession history, keep private checklists offline, and report fare mismatches for human review.'
          )}
          badgeText={t('header.badge', 'Official-Source Traceable')}
          badgeType="accent"
        />

        <div className="fre-live-region" aria-live="polite">
          {announcement}
        </div>

        <div className="fre-top-controls">
          <button
            type="button"
            className="fre-btn"
            aria-pressed={lowBandwidth}
            onClick={() => setLowBandwidth((v) => !v)}
          >
            {lowBandwidth ? t('controls.lowBandwidthOn') : t('controls.lowBandwidthOff')}
          </button>
          {typeof togglePlainLanguage === 'function' && (
            <button
              type="button"
              className="fre-btn"
              aria-pressed={isPlainLanguage}
              onClick={togglePlainLanguage}
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>{isPlainLanguage ? t('controls.plainLanguageOn') : t('controls.plainLanguageOff')}</span>
            </button>
          )}
          <button
            type="button"
            className="fre-btn"
            disabled={!isOnline || liveSyncStatus.syncing}
            onClick={syncWithApi}
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>{liveSyncStatus.syncing ? 'Syncing…' : 'Sync Official Index'}</span>
          </button>
        </div>

        {translator.hasFallback() && (
          <div className="fre-banner fre-banner-info" role="status">
            {t('fallback.notice')}
          </div>
        )}

        {!isOnline && (
          <div className="fre-banner fre-banner-warn" role="status">
            <WifiOff size={16} aria-hidden="true" />
            <span>{t('states.offline')}</span>
          </div>
        )}

        {liveSyncStatus.unavailable && (
          <div className="fre-banner fre-banner-warn" role="status">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>{t('states.serviceUnavailable')}</span>
          </div>
        )}

        <div className="fre-banner fre-banner-legal" role="note">
          <ShieldCheck size={16} aria-hidden="true" />
          <div>
            <p style={{ margin: 0 }}>
              <strong>Non-Determination Guarantee:</strong> {t('disclaimer.nonDetermination', NON_DETERMINATION_NOTICE)}
            </p>
            <p style={{ margin: '0.35rem 0 0' }}>
              <strong>Official vs. Unverified Separation:</strong> {OFFICIAL_VS_COMMUNITY_NOTICE}
            </p>
          </div>
        </div>

        <p className="fre-privacy-strip" role="note">
          {t('disclaimer.privacy')}
        </p>

        <nav className="fre-stepper" aria-label="Fare revision journey steps">
          {STEPS.map((step) => (
            <button
              key={step.id}
              type="button"
              className={`fre-step-btn ${activeStep === step.id ? 'is-active' : ''}`}
              aria-current={activeStep === step.id ? 'step' : undefined}
              onClick={() => handleStepSelect(step.id)}
            >
              {step.label}
            </button>
          ))}
        </nav>

        <h2
          ref={contentHeadingRef}
          tabIndex={-1}
          className="fre-sr-focus-anchor"
        >
          {STEPS.find((s) => s.id === activeStep)?.label || 'Workflow'}
        </h2>

        {showStep('step1') && (
          <section className="fre-panel" aria-labelledby="fre-step1-heading">
            <div className="fre-panel-header">
              <h3 id="fre-step1-heading">{t('step1.title')}</h3>
              <button type="button" className="fre-btn" onClick={handleResetFilters}>
                {t('filters.reset')}
              </button>
            </div>

            <div className="fre-form-grid">
              <label className="fre-field">
                <span>{t('filters.state')}</span>
                <select
                  aria-label={t('filters.state')}
                  value={stateFilter}
                  onChange={(e) => setStateFilter(e.target.value)}
                >
                  <option value="all">All States / UTs</option>
                  {INDIAN_STATES_AND_UTS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </label>

              <label className="fre-field">
                <span>{t('filters.mode')}</span>
                <select
                  aria-label={t('filters.mode')}
                  value={modeFilter}
                  onChange={(e) => setModeFilter(e.target.value)}
                >
                  <option value="all">All Transport Modes</option>
                  {TRANSIT_MODES.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="fre-field">
                <span>{t('filters.category')}</span>
                <select
                  aria-label={t('filters.category')}
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="all">All Revision Categories</option>
                  {FARE_REVISION_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="fre-field">
                <span>{t('filters.passengerGroup')}</span>
                <select
                  aria-label={t('filters.passengerGroup')}
                  value={passengerGroup}
                  onChange={(e) => setPassengerGroup(e.target.value)}
                >
                  <option value="all">All Passenger Groups</option>
                  {CONCESSION_PASSENGER_GROUPS.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="fre-field fre-field-wide">
                <span>{t('filters.search')}</span>
                <input
                  type="search"
                  aria-label={t('filters.search')}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="e.g., DMRC, Zone 2, BMTC, Stage 3..."
                />
              </label>
            </div>

            {!lookupResult.ok ? (
              <div className="fre-error-banner" role="alert">
                {lookupResult.errorMessage}
              </div>
            ) : matchingRecords.length === 0 ? (
              <div className="fre-empty-box" role="status">
                <h4>{t('states.emptyTitle')}</h4>
                <p>{t('states.emptyBody')}</p>
                <button type="button" className="fre-btn" onClick={handleResetFilters}>
                  {t('filters.reset')}
                </button>
              </div>
            ) : (
              <div className="fre-record-selector" role="region" aria-label="Matching official notices">
                <p className="fre-result-meta">
                  Showing {matchingRecords.length} canonical notice(s) across {lookupResult.coveredStatesCount} of {lookupResult.totalStatesAndUts} States/UTs
                  {lookupResult.duplicateCount > 0 ? ` · ${lookupResult.duplicateCount} duplicate record(s) filtered` : ''}.
                </p>
                <div className="fre-notice-pills" role="listbox" aria-label="Select a fare revision notice">
                  {matchingRecords.map((rec) => {
                    const active = selectedRecord?.id === rec.id;
                    return (
                      <button
                        key={rec.id}
                        type="button"
                        role="option"
                        aria-selected={active}
                        className={`fre-notice-pill ${active ? 'is-selected' : ''}`}
                        onClick={() => setSelectedRecordId(rec.id)}
                      >
                        <strong>{rec.authority?.shortCode}</strong> · {rec.geography?.city} ({rec.health?.effectiveStatus})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}

        {showStep('step2') && selectedRecord && (
          <>
            <FareRevisionComparisonPanel
              record={selectedRecord}
              health={selectedRecord.health}
              passengerGroup={passengerGroup}
              isPlainLanguage={isPlainLanguage}
              nowMs={effectiveNowMs}
            />
            <ExtractedClausesReviewPanel record={selectedRecord} />
            <ContextualGlossaryPanel title={t('glossary.title')} />
          </>
        )}

        {showStep('step3') && selectedRecord && (
          <EffectiveDateTimelinePanel record={selectedRecord} />
        )}

        {showStep('step4') && (
          <PassengerEvidenceChecklistPanel
            record={selectedRecord}
            health={selectedRecord?.health}
            consentGranted={storageEnvelope.consentGranted}
            caseEntry={selectedRecord ? storageEnvelope.cases[selectedRecord.id] : null}
            storageError={storageError}
            onToggleConsent={handleToggleConsent}
            onSaveCaseEntry={handleSaveCaseEntry}
            onDeleteCaseEntry={handleDeleteCaseEntry}
            onClearAll={handleClearAll}
            onExportJson={handleExportJson}
            nowMs={effectiveNowMs}
          />
        )}

        {showStep('step5') && (
          <MismatchReportFormPanel
            selectedRecord={selectedRecord}
            isOnline={isOnline}
            records={liveRecords}
          />
        )}
      </div>
    </main>
  );
}
