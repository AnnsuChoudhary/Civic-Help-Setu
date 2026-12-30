import { useEffect, useMemo, useRef, useState } from 'react';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import {
  ErrorState,
  LoadingState,
} from '../../components/common/AsyncStatePanel.jsx';
import { CATALOG_METADATA, ILLUSTRATIVE_SAMPLE_ENTRIES } from './catalog.js';
import {
  buildGuidancePlan,
  removePreparationEntry,
  updatePreparationEntryStage,
} from './engine.js';
import { DEFAULT_REFERENCE_DATE } from './schema.js';
import {
  clearTrackerState,
  loadTrackerState,
  saveTrackerState,
} from './storage.js';
import { SUPPORTED_LANGUAGES, UI_COPY } from './translations.js';
import {
  DocumentsAndStagesPanel,
  EscalationAndGlossaryPanel,
  PathwayPanel,
  SourcesDirectoryPanel,
  TrackerAndCorrectionPanel,
} from './NavigatorPanels.jsx';
import './workspace.css';

const TAB_KEYS = ['pathway', 'documents', 'sources', 'tracker', 'escalation'];

export default function CompetitiveExamAccommodationNavigator({
  initialTab = 'pathway',
  initialLanguage = 'en',
  initialLoadState = 'ready',
  simulateOffline = false,
  simulateLoadError = false,
  referenceDate = DEFAULT_REFERENCE_DATE,
}) {
  const safeInitialTab = TAB_KEYS.includes(initialTab) ? initialTab : 'pathway';
  const [activeTab, setActiveTab] = useState(safeInitialTab);
  const [language, setLanguage] = useState(
    initialLanguage === 'hi' ? 'hi' : 'en',
  );
  const [compactPrint, setCompactPrint] = useState(false);

  const [loadState, setLoadState] = useState(initialLoadState);
  const [retryCount, setRetryCount] = useState(0);
  const effectiveLoadState =
    simulateLoadError && retryCount === 0 ? 'error' : loadState;

  const [browserOffline, setBrowserOffline] = useState(() => {
    if (simulateOffline) return true;
    if (typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean') {
      return !navigator.onLine;
    }
    return false;
  });

  const [examFamily, setExamFamily] = useState('central_recruitment');
  const [stateCode, setStateCode] = useState('MH');
  const [pathwayId, setPathwayId] = useState('benchmark_rpwd_40plus');
  const [localBodyType, setLocalBodyType] = useState('municipal_corporation');
  const [categoryId, setCategoryId] = useState('scribe_or_reader');

  const initialStorage = useMemo(() => loadTrackerState(), []);
  const [entries, setEntries] = useState(initialStorage.state.entries);
  const [storageMode, setStorageMode] = useState(initialStorage.mode);
  const [recoveredStorage] = useState(initialStorage.recovered);

  const tabRefs = useRef([]);
  const copy = UI_COPY[language] || UI_COPY.en;

  useEffect(() => {
    if (typeof window === 'undefined' || simulateOffline) return undefined;
    const goOffline = () => setBrowserOffline(true);
    const goOnline = () => setBrowserOffline(false);
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, [simulateOffline]);

  const plan = useMemo(
    () =>
      buildGuidancePlan({
        examFamily,
        stateCode,
        pathwayId,
        localBodyType,
        categoryId,
        referenceDate,
      }),
    [examFamily, stateCode, pathwayId, localBodyType, categoryId, referenceDate],
  );

  function persistEntries(nextEntries) {
    setEntries(nextEntries);
    const result = saveTrackerState(nextEntries);
    setStorageMode(result.mode);
  }

  function handleAddEntry(entry) {
    persistEntries([entry, ...entries]);
  }

  function handleUpdateStage(id, nextStage) {
    persistEntries(updatePreparationEntryStage(entries, id, nextStage, referenceDate));
  }

  function handleRemoveEntry(id) {
    persistEntries(removePreparationEntry(entries, id));
  }

  function handleLoadSamples() {
    const existingIds = new Set(entries.map((item) => item.id));
    const missing = ILLUSTRATIVE_SAMPLE_ENTRIES.filter(
      (item) => !existingIds.has(item.id),
    );
    persistEntries([...entries, ...missing]);
  }

  function handleClearAll() {
    const cleared = clearTrackerState();
    setEntries(cleared.entries);
  }

  function handleRetryLoad() {
    setRetryCount((prev) => prev + 1);
    setLoadState('ready');
  }

  function handleTabKeyDown(event, index) {
    let nextIndex;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TAB_KEYS.length;
    else if (event.key === 'ArrowLeft')
      nextIndex = (index - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TAB_KEYS.length - 1;
    else return;

    event.preventDefault();
    const nextKey = TAB_KEYS[nextIndex];
    setActiveTab(nextKey);
    const node = tabRefs.current[nextIndex];
    if (node && typeof node.focus === 'function') node.focus();
  }

  const isOffline = simulateOffline || browserOffline;

  return (
    <div
      className={`cean-workspace${compactPrint ? ' cean-workspace--compact' : ''}`}
    >
      <a className="cean-skip-link" href="#cean-main">
        {copy.skipLink}
      </a>

      <div className="cean-container">
        <StandardPageHeader
          eyebrow={copy.eyebrow}
          badgeText={`Issue #${CATALOG_METADATA.issueNumber}`}
          badgeType="accent"
          title={copy.title}
          subtitle={copy.subtitle}
          align="left"
          breadcrumbs={[
            { label: 'Home', to: '/' },
            { label: 'Learn', to: '/learn' },
            { label: 'Exam Accommodation Navigator' },
          ]}
        >
          <div className="cean-toolbar">
            <div className="cean-lang-switch" role="group" aria-label="Language">
              {SUPPORTED_LANGUAGES.map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  className={`cean-chip${language === lang.id ? ' cean-chip--active' : ''}`}
                  aria-pressed={language === lang.id}
                  onClick={() => setLanguage(lang.id)}
                >
                  {lang.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="cean-chip"
              aria-pressed={compactPrint}
              onClick={() => setCompactPrint((prev) => !prev)}
            >
              {compactPrint ? copy.normalView : copy.compactPrint}
            </button>
            <span className="cean-meta-pill">
              {copy.ruleVersionPrefix} {plan.ruleVersion}
            </span>
          </div>
        </StandardPageHeader>

        <div className="cean-notice-grid">
          <div className="cean-alert cean-alert--info" role="note">
            <strong>{CATALOG_METADATA.disclaimerTitle}</strong>
            <p>{CATALOG_METADATA.disclaimerBody}</p>
          </div>
          <div className="cean-alert cean-alert--warning" role="note">
            <strong>{CATALOG_METADATA.safetyNoticeTitle}</strong>
            <p>{CATALOG_METADATA.safetyNoticeBody}</p>
          </div>
        </div>

        {isOffline && (
          <div className="cean-alert cean-alert--warning" role="status">
            <strong>{copy.offlineBannerTitle}</strong>
            <p>{copy.offlineBannerBody}</p>
          </div>
        )}

        <main id="cean-main" tabIndex={-1}>
          {effectiveLoadState === 'loading' && (
            <LoadingState title={copy.loadingTitle} message={copy.loadingMessage} />
          )}

          {effectiveLoadState === 'error' && (
            <ErrorState
              title={copy.errorTitle}
              message={copy.errorMessage}
              onRetry={handleRetryLoad}
              retryLabel="Retry loading navigator"
              retryCount={retryCount}
            />
          )}

          {effectiveLoadState === 'ready' && (
            <>
              <div
                className="cean-tablist"
                role="tablist"
                aria-label="Competitive exam accommodation navigator sections"
              >
                {TAB_KEYS.map((key, idx) => {
                  const selected = activeTab === key;
                  return (
                    <button
                      key={key}
                      ref={(el) => {
                        tabRefs.current[idx] = el;
                      }}
                      id={`cean-tab-${key}`}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-controls={`cean-tabpanel-${key}`}
                      tabIndex={selected ? 0 : -1}
                      className={`cean-tab${selected ? ' cean-tab--active' : ''}`}
                      onClick={() => setActiveTab(key)}
                      onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    >
                      {copy.tabs[key]}
                    </button>
                  );
                })}
              </div>

              <div
                id={`cean-tabpanel-${activeTab}`}
                role="tabpanel"
                aria-labelledby={`cean-tab-${activeTab}`}
              >
                {activeTab === 'pathway' && (
                  <PathwayPanel
                    plan={plan}
                    examFamily={examFamily}
                    stateCode={stateCode}
                    pathwayId={pathwayId}
                    localBodyType={localBodyType}
                    categoryId={categoryId}
                    onChangeExamFamily={setExamFamily}
                    onChangeStateCode={setStateCode}
                    onChangePathwayId={setPathwayId}
                    onChangeLocalBodyType={setLocalBodyType}
                    onChangeCategoryId={setCategoryId}
                    copy={copy}
                  />
                )}
                {activeTab === 'documents' && (
                  <DocumentsAndStagesPanel plan={plan} />
                )}
                {activeTab === 'sources' && (
                  <SourcesDirectoryPanel
                    referenceDate={referenceDate}
                    copy={copy}
                  />
                )}
                {activeTab === 'tracker' && (
                  <TrackerAndCorrectionPanel
                    entries={entries}
                    storageMode={storageMode}
                    recoveredStorage={recoveredStorage}
                    referenceDate={referenceDate}
                    defaultExamFamily={examFamily}
                    defaultStateCode={stateCode}
                    defaultCategoryId={categoryId}
                    onAddEntry={handleAddEntry}
                    onUpdateStage={handleUpdateStage}
                    onRemoveEntry={handleRemoveEntry}
                    onLoadSamples={handleLoadSamples}
                    onClearAll={handleClearAll}
                    copy={copy}
                  />
                )}
                {activeTab === 'escalation' && (
                  <EscalationAndGlossaryPanel referenceDate={referenceDate} />
                )}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
