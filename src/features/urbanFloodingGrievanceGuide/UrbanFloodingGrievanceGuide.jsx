import { useEffect, useMemo, useRef, useState } from 'react';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import { ErrorState, LoadingState } from '../../components/common/AsyncStatePanel.jsx';
import {
  CORRIDOR_TYPES,
  EMERGENCY_TRIGGERS,
  GUIDE_META,
  ILLUSTRATIVE_SAMPLE_LOG,
  ISSUE_TYPES,
  JURISDICTION_PROFILES,
} from './catalog.js';
import {
  buildEvidenceLogCsv,
  buildRedactedExportJson,
  buildRedactedSummaryText,
  resolveFloodingPlan,
} from './engine.js';
import {
  getInitialDraftState,
  loadDraftState,
  saveDraftState,
  withdrawConsentAndClearStorage,
} from './storage.js';
import { DEFAULT_REFERENCE_DATE } from './schema.js';
import { UI_COPY } from './translations.js';
import {
  CorrectionReportPanel,
  EvidenceLogPanel,
  GlossaryPanel,
  ProvenanceMeta,
  RepeatEscalationPanel,
  SafeChecklistPanel,
  SourcesPanel,
  StatusBadge,
} from './GuidePanels.jsx';
import './workspace.css';

const TAB_KEYS = [
  'route',
  'checklist',
  'log',
  'repeat',
  'sources',
  'correction',
  'glossary',
];

function triggerDownload(filename, content, mimeType) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export default function UrbanFloodingGrievanceGuide({
  initialTab = 'route',
  initialLanguage = 'en',
  initialLoadState = 'ready',
  simulateOffline = false,
  simulateLoadError = false,
  referenceDate = DEFAULT_REFERENCE_DATE,
}) {
  const safeInitialTab = TAB_KEYS.includes(initialTab) ? initialTab : 'route';
  const [activeTab, setActiveTab] = useState(safeInitialTab);
  const [language, setLanguage] = useState(initialLanguage === 'hi' ? 'hi' : 'en');
  const [compactPrint, setCompactPrint] = useState(false);

  const [loadState, setLoadState] = useState(initialLoadState);
  const [retryCount, setRetryCount] = useState(0);
  const effectiveLoadState = simulateLoadError && retryCount === 0 ? 'error' : loadState;

  const [browserOffline, setBrowserOffline] = useState(() => {
    if (simulateOffline) return true;
    if (typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean') {
      return !navigator.onLine;
    }
    return false;
  });

  const initialStorage = useMemo(() => loadDraftState(), []);
  const [draft, setDraft] = useState(() => initialStorage.draft);
  const [storageMode, setStorageMode] = useState(initialStorage.storageMode);
  const [storageMessage, setStorageMessage] = useState('');
  const [announcement, setAnnouncement] = useState('');

  const tabRefs = useRef({});
  const isOffline = simulateOffline || browserOffline;
  const copy = UI_COPY[language] || UI_COPY.en;

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleOnline = () => setBrowserOffline(false);
    const handleOffline = () => setBrowserOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const plan = useMemo(
    () =>
      resolveFloodingPlan({
        stateId: draft.stateId,
        issueType: draft.issueType,
        corridorType: draft.corridorType,
        activeTriggers: draft.activeTriggers,
        waterDepth: draft.waterDepth,
        electricalHazard: draft.electricalHazard,
        referenceDate,
      }),
    [
      draft.stateId,
      draft.issueType,
      draft.corridorType,
      draft.activeTriggers,
      draft.waterDepth,
      draft.electricalHazard,
      referenceDate,
    ],
  );

  const updateDraftField = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleToggleTrigger = (triggerId) => {
    setDraft((prev) => {
      const next = new Set(prev.activeTriggers);
      if (next.has(triggerId)) next.delete(triggerId);
      else next.add(triggerId);
      return { ...prev, activeTriggers: [...next] };
    });
  };

  const handleToggleChecklist = (docId) => {
    setDraft((prev) => {
      const next = new Set(prev.checkedIds);
      if (next.has(docId)) next.delete(docId);
      else next.add(docId);
      return { ...prev, checkedIds: [...next] };
    });
  };

  const handleAddEntry = (entry) => {
    setDraft((prev) => ({
      ...prev,
      evidenceLog: [entry, ...prev.evidenceLog].slice(0, 50),
    }));
  };

  const handleUpdateEntryStatus = (id, status) => {
    setDraft((prev) => ({
      ...prev,
      evidenceLog: prev.evidenceLog.map((entry) =>
        entry.id === id ? { ...entry, status } : entry,
      ),
    }));
    setAnnouncement(`Updated local entry status to ${status.replaceAll('_', ' ')}.`);
  };

  const handleRemoveEntry = (id) => {
    setDraft((prev) => ({
      ...prev,
      evidenceLog: prev.evidenceLog.filter((entry) => entry.id !== id),
    }));
    setAnnouncement('Removed entry from local evidence log.');
  };

  const handleLoadSampleLog = () => {
    setDraft((prev) => {
      const existingIds = new Set(prev.evidenceLog.map((item) => item.id));
      const toAdd = ILLUSTRATIVE_SAMPLE_LOG.filter((item) => !existingIds.has(item.id));
      return { ...prev, evidenceLog: [...toAdd, ...prev.evidenceLog].slice(0, 50) };
    });
    setAnnouncement('Loaded illustrative sample repeat-flooding entries.');
  };

  const handleClearLog = () => {
    setDraft((prev) => ({ ...prev, evidenceLog: [] }));
    setAnnouncement('Cleared all local evidence log entries.');
  };

  const handleSaveDraft = () => {
    const res = saveDraftState(draft);
    setStorageMode(res.storageMode);
    if (res.ok) {
      setStorageMessage(`Redacted draft saved locally (${res.storageMode}). Nothing sent to any server.`);
      setAnnouncement('Local draft saved.');
    } else {
      setStorageMessage(res.reason);
      setAnnouncement(res.reason);
    }
  };

  const handleWithdrawConsent = () => {
    const res = withdrawConsentAndClearStorage();
    setDraft(getInitialDraftState());
    setStorageMode(res.storageMode);
    setStorageMessage('Consent withdrawn and saved local data cleared.');
    setAnnouncement('Consent withdrawn and local data cleared.');
  };

  const handleTabKeyDown = (event, index) => {
    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TAB_KEYS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TAB_KEYS.length - 1;
    if (nextIndex !== null) {
      event.preventDefault();
      const nextKey = TAB_KEYS[nextIndex];
      setActiveTab(nextKey);
      tabRefs.current[nextKey]?.focus();
    }
  };

  const handleRetry = () => {
    setRetryCount((prev) => prev + 1);
    setLoadState('ready');
    setAnnouncement('Guide reloaded.');
  };

  if (effectiveLoadState === 'loading') {
    return (
      <div className="ufg-page">
        <StandardPageHeader
          eyebrow={copy.eyebrow}
          title={copy.title}
          subtitle={copy.subtitle}
          breadcrumbs={[
            { label: 'Home', to: '/' },
            { label: 'Learn', to: '/learn' },
            { label: 'Urban Flooding Guide' },
          ]}
          align="left"
        />
        <LoadingState title={copy.loadingTitle} message={copy.loadingMessage} />
      </div>
    );
  }

  if (effectiveLoadState === 'error') {
    return (
      <div className="ufg-page">
        <StandardPageHeader
          eyebrow={copy.eyebrow}
          title={copy.title}
          subtitle={copy.subtitle}
          breadcrumbs={[
            { label: 'Home', to: '/' },
            { label: 'Learn', to: '/learn' },
            { label: 'Urban Flooding Guide' },
          ]}
          align="left"
        />
        <ErrorState
          title={copy.errorTitle}
          message={copy.errorMessage}
          errorCode="LOCAL_VIEW"
          retryCount={retryCount}
          onRetry={handleRetry}
        />
      </div>
    );
  }

  const activePanelId = `ufg-panel-${activeTab}`;
  const activeTabId = `ufg-tab-${activeTab}`;

  return (
    <main className={`ufg-page${compactPrint ? ' ufg-page--compact-print' : ''}`}>
      <a href={`#${activePanelId}`} className="ufg-skip-link">
        {copy.skipToContent}
      </a>

      <div className="ufg-sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <StandardPageHeader
        eyebrow={copy.eyebrow}
        badgeText={`Issue #${GUIDE_META.issueNumber}`}
        title={copy.title}
        subtitle={copy.subtitle}
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Learn', to: '/learn' },
          { label: 'Urban Flooding Guide' },
        ]}
        align="left"
        style={{ marginBottom: '1.25rem' }}
      />

      <div className="ufg-banner" role="note" aria-label="Independence disclosure">
        <strong>{copy.disclaimerTitle}:</strong> {copy.disclaimerBody}
      </div>

      {isOffline && (
        <div className="ufg-banner ufg-banner--offline" role="status">
          {copy.offlineBanner}
        </div>
      )}

      {plan.triage === 'emergency' && (
        <div className="ufg-banner ufg-banner--emergency" role="alert">
          <div className="ufg-badges-row">
            <StatusBadge state="emergency" label="[EMERGENCY]" />
            <strong>{copy.emergencyHeading}</strong>
          </div>
          <p className="ufg-mt-xs">
            Call <strong>112</strong> (ERSS pan-India), <strong>1077</strong> (District Disaster
            Control Room), or <strong>1070</strong> (State Disaster Control Room). For electrical
            hazards, also call your local DISCOM emergency line (often <strong>1912</strong> —
            confirm on your bill). Stay away from submerged poles, wires, and moving water.
          </p>
        </div>
      )}

      <div className="ufg-toolbar">
        <div className="ufg-toolbar__group">
          <label htmlFor="ufg-lang-select">{copy.languageLabel}</label>
          <select
            id="ufg-lang-select"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="ufg-select-inline"
          >
            <option value="en">English</option>
            <option value="hi">हिन्दी (Hindi)</option>
          </select>

          <label className="ufg-check-label">
            <input
              type="checkbox"
              checked={compactPrint}
              onChange={(e) => setCompactPrint(e.target.checked)}
            />
            <span>{copy.compactPrintLabel}</span>
          </label>
        </div>

        <div className="ufg-toolbar__group ufg-no-print">
          <button
            type="button"
            className="ufg-btn ufg-btn--secondary"
            onClick={() => triggerDownload(
              'urban-flooding-routing-redacted.txt',
              buildRedactedSummaryText(plan, referenceDate),
              'text/plain;charset=utf-8',
            )}
          >
            {copy.exportTxtBtn}
          </button>
          <button
            type="button"
            className="ufg-btn ufg-btn--secondary"
            onClick={() => triggerDownload(
              'urban-flooding-guide-redacted.json',
              buildRedactedExportJson(plan, draft.evidenceLog, referenceDate),
              'application/json;charset=utf-8',
            )}
          >
            {copy.exportJsonBtn}
          </button>
          <button
            type="button"
            className="ufg-btn ufg-btn--secondary"
            onClick={() => {
              if (typeof window !== 'undefined' && window.print) window.print();
            }}
          >
            {copy.printBtn}
          </button>
        </div>
      </div>

      <div className="ufg-tablist ufg-no-print" role="tablist" aria-label="Flooding guide sections">
        {TAB_KEYS.map((key, index) => {
          const isSelected = activeTab === key;
          return (
            <button
              key={key}
              id={`ufg-tab-${key}`}
              ref={(el) => {
                tabRefs.current[key] = el;
              }}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`ufg-panel-${key}`}
              tabIndex={isSelected ? 0 : -1}
              className="ufg-tab"
              onClick={() => setActiveTab(key)}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
            >
              {copy.tabs[key]}
            </button>
          );
        })}
      </div>

      <div
        id={activePanelId}
        role="tabpanel"
        aria-labelledby={activeTabId}
        tabIndex={0}
      >
        {activeTab === 'route' && (
          <div className="ufg-stack">
            <section className="ufg-card" aria-labelledby="ufg-route-inputs-heading">
              <h2 id="ufg-route-inputs-heading">Step 1: Safety Triage & Jurisdiction Inputs</h2>
              <div className="ufg-grid ufg-grid--2">
                <div className="ufg-field">
                  <label htmlFor="ufg-state-select">State / Union Territory / City Profile</label>
                  <select
                    id="ufg-state-select"
                    value={draft.stateId}
                    onChange={(e) => updateDraftField('stateId', e.target.value)}
                  >
                    {JURISDICTION_PROFILES.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="ufg-field">
                  <label htmlFor="ufg-issue-select">Primary issue type</label>
                  <select
                    id="ufg-issue-select"
                    value={draft.issueType}
                    onChange={(e) => updateDraftField('issueType', e.target.value)}
                  >
                    {ISSUE_TYPES.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="ufg-field">
                  <label htmlFor="ufg-corridor-select">Road, drain, or asset jurisdiction</label>
                  <select
                    id="ufg-corridor-select"
                    value={draft.corridorType}
                    onChange={(e) => updateDraftField('corridorType', e.target.value)}
                  >
                    {CORRIDOR_TYPES.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="ufg-grid ufg-grid--2">
                  <div className="ufg-field">
                    <label htmlFor="ufg-depth-select">Observed water depth</label>
                    <select
                      id="ufg-depth-select"
                      value={draft.waterDepth}
                      onChange={(e) => updateDraftField('waterDepth', e.target.value)}
                    >
                      <option value="none">Dry / no standing water</option>
                      <option value="ankle">Ankle-deep</option>
                      <option value="calf">Calf-deep</option>
                      <option value="knee_plus">Knee-deep or higher</option>
                      <option value="unknown">Unknown</option>
                    </select>
                  </div>

                  <div className="ufg-field">
                    <label htmlFor="ufg-elec-select">Electrical hazard nearby?</label>
                    <select
                      id="ufg-elec-select"
                      value={draft.electricalHazard}
                      onChange={(e) => updateDraftField('electricalHazard', e.target.value)}
                    >
                      <option value="no">No</option>
                      <option value="unsure">Unsure</option>
                      <option value="yes">Yes — sparking/submerged</option>
                    </select>
                  </div>
                </div>
              </div>

              <fieldset className="ufg-fieldset ufg-mt-md">
                <legend>Immediate emergency check (select any active hazard)</legend>
                <div className="ufg-grid ufg-grid--2">
                  {EMERGENCY_TRIGGERS.map((trigger) => (
                    <label key={trigger.id} className="ufg-check-label">
                      <input
                        type="checkbox"
                        checked={draft.activeTriggers.includes(trigger.id)}
                        onChange={() => handleToggleTrigger(trigger.id)}
                      />
                      <span>{trigger.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </section>

            <section className="ufg-card" aria-labelledby="ufg-route-result-heading">
              <div className="ufg-badges-row ufg-mb-sm">
                <StatusBadge state={plan.triage} label={plan.triageBadge} />
                {plan.hasConflict && <StatusBadge state="conflicting" label="[CONFLICT]" />}
                {plan.hasOutdated && <StatusBadge state="outdated" label="[OUTDATED]" />}
                {plan.hasIncomplete && <StatusBadge state="incomplete" label="[INCOMPLETE]" />}
              </div>

              <h2 id="ufg-route-result-heading">
                {plan.triage === 'emergency' ? copy.emergencyHeading : copy.routineHeading}
              </h2>

              <ProvenanceMeta
                referenceDate={referenceDate}
                state={
                  plan.hasConflict
                    ? 'conflicting'
                    : plan.hasOutdated
                      ? 'outdated'
                      : plan.hasIncomplete
                        ? 'incomplete'
                        : 'verified'
                }
                badgeText={
                  plan.hasConflict
                    ? '[CONFLICT]'
                    : plan.hasOutdated
                      ? '[OUTDATED]'
                      : plan.hasIncomplete
                        ? '[INCOMPLETE]'
                        : '[VERIFIED]'
                }
              />

              <div className="ufg-banner ufg-banner--warning ufg-mt-sm" role="note">
                <strong>Safety note:</strong> {plan.issue.safetyWarning}
              </div>

              {plan.precautionaryElectricalWarning && (
                <div className="ufg-banner ufg-banner--offline" role="status">
                  <strong>Electrical caution:</strong> Standing water is present and electrical
                  safety is marked unsure. Treat submerged poles, feeder pillars, and junction boxes
                  as live until cleared by emergency or DISCOM personnel.
                </div>
              )}

              {plan.jurisdiction.conflictNote && (
                <div className="ufg-banner ufg-banner--offline" role="note">
                  <strong>[CONFLICT] Multi-agency overlap notice:</strong>{' '}
                  {plan.jurisdiction.conflictNote}
                </div>
              )}

              <div className="ufg-grid ufg-grid--2 ufg-mt-md">
                <div className="ufg-subcard">
                  <h3>Coordinated Agency Plan</h3>
                  <ol className="ufg-ladder">
                    {plan.coordinationSteps.map((step) => (
                      <li key={step.role} className="ufg-ladder__item">
                        <strong>{step.role}:</strong> {step.agency}
                        <p className="ufg-muted">{step.action}</p>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="ufg-subcard">
                  <h3>Local Context & Emergency Numbers</h3>
                  <p>
                    <strong>Municipal context:</strong> {plan.jurisdiction.municipalNote}
                  </p>
                  <p>
                    <strong>DISCOM / power note:</strong> {plan.jurisdiction.discomNote}
                  </p>
                  <ul className="ufg-list-tight">
                    {plan.emergencyChannels.map((ch) => (
                      <li key={ch.id}>
                        <strong>{ch.number}</strong> — {ch.name} ({ch.scope})
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="ufg-subcard ufg-mt-md">
                <h3>Fees, Deadlines & Transparent Data Gaps</h3>
                <p>
                  <strong>Fees:</strong> {plan.feeGuidance}
                </p>
                <p>
                  <strong>Deadlines / SLAs:</strong> {plan.deadlineGuidance}
                </p>
                <p className="ufg-muted">{plan.disclaimer}</p>
              </div>

              <div className="ufg-subcard ufg-mt-md">
                <h3>Linked Official Sources for This Selection</h3>
                <ul className="ufg-list-tight">
                  {plan.sources.map((src) => (
                    <li key={src.id}>
                      <StatusBadge state={src.evaluated.state} label={src.evaluated.badgeText} />{' '}
                      {src.evaluated.isDemo && (
                        <>
                          <StatusBadge state="illustrative" label="[ILLUSTRATIVE]" />{' '}
                        </>
                      )}
                      {src.evaluated.safeUrl ? (
                        <a href={src.evaluated.safeUrl} target="_blank" rel="noopener noreferrer">
                          {src.title}
                        </a>
                      ) : (
                        <span>{src.title}</span>
                      )}{' '}
                      <small className="ufg-muted">
                        ({src.geography}, verified {src.lastVerifiedAt})
                      </small>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>
        )}

        {activeTab === 'checklist' && (
          <SafeChecklistPanel
            issueType={draft.issueType}
            checklistItems={plan.checklistItems}
            checkedIds={draft.checkedIds}
            onToggleItem={handleToggleChecklist}
          />
        )}

        {activeTab === 'log' && (
          <EvidenceLogPanel
            entries={draft.evidenceLog}
            defaultIssueType={draft.issueType}
            defaultCorridorType={draft.corridorType}
            onAddEntry={handleAddEntry}
            onUpdateStatus={handleUpdateEntryStatus}
            onRemoveEntry={handleRemoveEntry}
            onLoadSampleLog={handleLoadSampleLog}
            onClearLog={handleClearLog}
            onExportCsv={() => triggerDownload(
              'urban-flooding-evidence-log-redacted.csv',
              buildEvidenceLogCsv(draft.evidenceLog),
              'text/csv;charset=utf-8',
            )}
            onAnnounce={setAnnouncement}
          />
        )}

        {activeTab === 'repeat' && (
          <RepeatEscalationPanel
            entries={draft.evidenceLog}
            stateId={draft.stateId}
            referenceDate={referenceDate}
            onDownloadPacket={(text) => triggerDownload(
              'urban-flooding-escalation-draft.txt',
              text,
              'text/plain;charset=utf-8',
            )}
          />
        )}

        {activeTab === 'sources' && <SourcesPanel referenceDate={referenceDate} />}

        {activeTab === 'correction' && (
          <CorrectionReportPanel
            referenceDate={referenceDate}
            onDownloadDraft={(json) => triggerDownload(
              'urban-flooding-source-correction-draft.json',
              json,
              'application/json;charset=utf-8',
            )}
          />
        )}

        {activeTab === 'glossary' && <GlossaryPanel referenceDate={referenceDate} />}
      </div>

      <section className="ufg-card ufg-no-print ufg-mt-md" aria-labelledby="ufg-storage-heading">
        <h2 id="ufg-storage-heading">Consent-Gated Local Browser Draft</h2>
        <p className="ufg-muted">
          Nothing is saved to <code>localStorage</code> unless you explicitly opt in below. All
          text is automatically redacted before saving. {copy.storageNotePrefix}{' '}
          <strong>{storageMode}</strong>.
        </p>
        <label className="ufg-check-label">
          <input
            type="checkbox"
            checked={draft.consentGiven}
            onChange={(e) => updateDraftField('consentGiven', e.target.checked)}
          />
          <span>{copy.consentLabel}</span>
        </label>
        <div className="ufg-actions-row">
          <button type="button" className="ufg-btn ufg-btn--primary" onClick={handleSaveDraft}>
            {copy.saveDraftBtn}
          </button>
          <button
            type="button"
            className="ufg-btn ufg-btn--danger-outline"
            onClick={handleWithdrawConsent}
          >
            {copy.withdrawBtn}
          </button>
        </div>
        {storageMessage && (
          <p className="ufg-muted ufg-mt-xs" role="status" aria-live="polite">
            {storageMessage}
          </p>
        )}
      </section>
    </main>
  );
}
