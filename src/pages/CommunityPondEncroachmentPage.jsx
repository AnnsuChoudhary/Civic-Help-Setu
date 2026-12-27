import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Droplets,
  RefreshCw,
  Save,
  Trash2,
  WifiOff,
  Zap,
} from 'lucide-react';
import { LanguageContext } from '../context/LanguageContext.jsx';
import { getCurrentActor } from '../services/accessControl.js';
import {
  DEFAULT_POND_REFERENCE_DATE,
  INITIAL_PUBLIC_RECORDS,
  JURISDICTION_TIERS,
  JURISDICTION_TIER_MAP,
  ORIGIN_TYPES,
  POND_GLOSSARY,
  RELATED_WORKSPACES,
  VERIFICATION_STATUS_META,
  WORKFLOW_STEPS,
  computeChecklistProgress,
  createEmptyPondDraft,
  createPondGovernanceEngine,
  evaluateRecordFreshness,
  getJurisdictionChecklist,
  groupRecordsByJurisdiction,
} from '../services/communityPondEncroachmentService.js';
import {
  clearPondDraftState,
  loadPondDraftState,
  savePondDraftState,
} from '../services/communityPondEncroachmentStorage.js';
import { OriginBadge } from '../components/pondEncroachment/PondBadges.jsx';
import PublicRecordCard from '../components/pondEncroachment/PublicRecordCard.jsx';
import EvidenceChronologyPanel from '../components/pondEncroachment/EvidenceChronologyPanel.jsx';
import PrintableSummaryPanel from '../components/pondEncroachment/PrintableSummaryPanel.jsx';
import ReviewControlsPanel from '../components/pondEncroachment/ReviewControlsPanel.jsx';
import './CommunityPondEncroachmentPage.css';

const TABS = [
  { id: 'records', label: '1. Public Records' },
  { id: 'checklist', label: '2. Checklist' },
  { id: 'chronology', label: '3. Evidence Chronology' },
  { id: 'summary', label: '4. Printable Summary' },
  { id: 'glossary', label: '5. Plain-Language Glossary' },
  { id: 'review', label: '6. Review & History' },
];

export default function CommunityPondEncroachmentPage({
  initialViewState = 'ready',
  initialRecords = INITIAL_PUBLIC_RECORDS,
  initialOffline = false,
  storageOverride = null,
}) {
  const langCtx = useContext(LanguageContext);
  const tr = (key, fallback) => (langCtx?.t ? langCtx.t(key, fallback) : fallback);

  const actor = getCurrentActor();
  const actorId = actor?.id || null;

  const engineRef = useRef(null);
  if (!engineRef.current) {
    engineRef.current = createPondGovernanceEngine({ initialRecords });
  }

  const [viewState, setViewState] = useState(initialViewState);
  const [records, setRecords] = useState(() => engineRef.current.listRecords());
  const [auditEntries, setAuditEntries] = useState([]);
  const [activeTab, setActiveTab] = useState('records');
  const [statusFilter, setStatusFilter] = useState('all');
  const [lowBandwidth, setLowBandwidth] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errorBanner, setErrorBanner] = useState('');
  const [isOffline, setIsOffline] = useState(
    () => initialOffline || (typeof navigator !== 'undefined' && navigator.onLine === false)
  );
  const [draft, setDraft] = useState(() =>
    loadPondDraftState({ storage: storageOverride, actorId })
  );

  const tabRefs = useRef([]);

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    if (typeof window !== 'undefined') {
      window.addEventListener('online', onOnline);
      window.addEventListener('offline', onOffline);
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', onOnline);
        window.removeEventListener('offline', onOffline);
      }
    };
  }, []);

  const selectedTierId = draft.selectedJurisdiction;
  const selectedTier = JURISDICTION_TIER_MAP[selectedTierId] || JURISDICTION_TIERS[3];

  const groupedRecords = useMemo(
    () => groupRecordsByJurisdiction(records, DEFAULT_POND_REFERENCE_DATE),
    [records]
  );

  const activeTierRecords = useMemo(() => {
    const rawList = groupedRecords[selectedTierId]?.records || [];
    if (statusFilter === 'all') return rawList;
    return rawList.filter((r) => r.freshness.status === statusFilter);
  }, [groupedRecords, selectedTierId, statusFilter]);

  const activeChecklist = useMemo(
    () => getJurisdictionChecklist(selectedTierId),
    [selectedTierId]
  );

  const checklistProgress = useMemo(
    () => computeChecklistProgress(selectedTierId, draft.checklistState),
    [selectedTierId, draft.checklistState]
  );

  const staleOrFlaggedCount = useMemo(
    () =>
      records.filter((r) => evaluateRecordFreshness(r, DEFAULT_POND_REFERENCE_DATE).needsReview)
        .length,
    [records]
  );

  const refreshEngineState = () => {
    setRecords(engineRef.current.listRecords());
    try {
      setAuditEntries(engineRef.current.getAuditLog());
    } catch {
      setAuditEntries([]);
    }
  };

  const handleSaveDraft = () => {
    setErrorBanner('');
    setFeedback('');
    const result = savePondDraftState(draft, { storage: storageOverride, actorId });
    if (result.ok) {
      setDraft(result.state);
      setFeedback('Draft saved locally in this browser under your consent.');
    } else if (result.reason === 'CONSENT_REQUIRED') {
      setErrorBanner('Please enable local draft storage consent before saving.');
    } else if (result.reason === 'PII_BLOCKED') {
      setErrorBanner('Save blocked: remove personal ID numbers, phone numbers, emails, or secrets.');
    } else if (result.reason === 'SENSITIVE_LOCATION_BLOCKED') {
      setErrorBanner('Save blocked: remove exact GPS coordinates before saving.');
    } else {
      setErrorBanner(`Unable to save draft (${result.reason}).`);
    }
  };

  const handleClearDraft = () => {
    const result = clearPondDraftState({ storage: storageOverride, actorId });
    if (result.ok) {
      setDraft(createEmptyPondDraft(actorId));
      setFeedback('Saved local draft cleared.');
      setErrorBanner('');
    }
  };

  const handleFlagIssue = (recordId, payload) => {
    try {
      const res = engineRef.current.flagRecordIssue(recordId, payload);
      if (res.ok) refreshEngineState();
      return res;
    } catch (err) {
      return { ok: false, reason: err?.code || 'FORBIDDEN', error: 'Sign in to flag records for review.' };
    }
  };

  const handleSubmitDraft = (payload) => {
    try {
      const res = engineRef.current.submitRecordDraft(payload, {
        referenceDate: DEFAULT_POND_REFERENCE_DATE,
      });
      if (res.ok) refreshEngineState();
      return res;
    } catch (err) {
      return { ok: false, reason: err?.code || 'FORBIDDEN' };
    }
  };

  const handleAdminReview = (recordId, payload) => {
    try {
      const res = engineRef.current.reviewRecord(recordId, payload, {
        referenceDate: DEFAULT_POND_REFERENCE_DATE,
      });
      if (res.ok) {
        refreshEngineState();
        setFeedback('Reviewer decision recorded and appended to amendment history.');
      } else {
        setErrorBanner(res.error || 'Reviewer note (min 8 characters) is required.');
      }
      return res;
    } catch {
      setErrorBanner('Only authorised admin reviewers can modify record verification status.');
      return { ok: false, reason: 'FORBIDDEN' };
    }
  };

  const handleTabKeyDown = (event, index) => {
    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length;
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = TABS.length - 1;
    if (nextIndex !== null) {
      event.preventDefault();
      setActiveTab(TABS[nextIndex].id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  const handleRetry = () => {
    setErrorBanner('');
    setViewState(records.length === 0 ? 'empty' : 'ready');
    setFeedback('Workspace state reloaded.');
  };

  const activeStepIndex = TABS.findIndex((t) => t.id === activeTab);

  return (
    <main className="chs-pond-workspace" id="pond-main-content" aria-labelledby="pond-page-heading">
      <a href="#pond-workspace-content" className="chs-pond-skip-link">
        Skip to community pond evidence workspace
      </a>

      <header className="chs-pond-hero">
        <p className="chs-pond-eyebrow">
          <Droplets size={14} aria-hidden="true" />{' '}
          {tr('communityPondEncroachment.eyebrow', 'Civic Waterbody Evidence & Follow-Up')}
        </p>
        <h1 id="pond-page-heading">
          {tr(
            'communityPondEncroachment.title',
            'Community Pond Encroachment Complaint Evidence & Restoration Follow-Up'
          )}
        </h1>
        <p className="chs-pond-subtitle">
          {tr(
            'communityPondEncroachment.subtitle',
            'Organize public records, authority-specific checklists, dated factual observations, and a redacted printable follow-up summary.'
          )}
        </p>

        <div className="chs-pond-badge-row">
          <OriginBadge origin={ORIGIN_TYPES.OFFICIAL_RECORD} />
          <OriginBadge origin={ORIGIN_TYPES.USER_NOTE} />
          <OriginBadge origin={ORIGIN_TYPES.GENERAL_GUIDANCE} />
        </div>
      </header>

      <div className="chs-pond-banner chs-pond-banner-info" role="note">
        <AlertTriangle size={18} aria-hidden="true" />
        <div>
          <strong>Independent civic-information guide — not a government authority.</strong> Civic Help Setu helps residents understand published processes and organize evidence. It does not file official complaints, verify live case status, issue legal findings, or guarantee encroachment removal or restoration outcomes.
        </div>
      </div>

      {isOffline && (
        <div className="chs-pond-banner chs-pond-banner-warning" role="status" aria-live="polite">
          <WifiOff size={18} aria-hidden="true" />
          <div>
            <strong>Offline mode:</strong> Your locally saved checklist and chronology remain available. External official portal links require an internet connection to re-verify.
          </div>
        </div>
      )}

      {staleOrFlaggedCount > 0 && viewState === 'ready' && (
        <div className="chs-pond-banner chs-pond-banner-warning" role="status">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <strong>Freshness notice:</strong> {staleOrFlaggedCount} public record(s) are currently marked stale, conflicting, unavailable, or pending verification. Confirm live details directly on the linked official portal.
          </div>
        </div>
      )}

      {errorBanner && (
        <div className="chs-pond-banner chs-pond-banner-danger" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>{errorBanner}</div>
        </div>
      )}

      {feedback && (
        <div className="chs-pond-banner chs-pond-banner-success" role="status" aria-live="polite">
          <CheckCircle2 size={18} aria-hidden="true" />
          <div>{feedback}</div>
        </div>
      )}

      <div className="chs-pond-toolbar">
        <label className="chs-pond-checkbox-label">
          <input
            type="checkbox"
            checked={draft.consentGranted}
            onChange={(e) => setDraft((prev) => ({ ...prev, consentGranted: e.target.checked }))}
          />
          <span>Allow local browser draft storage (consent-gated, no PII)</span>
        </label>

        <button type="button" className="chs-pond-btn chs-pond-btn-secondary" onClick={handleSaveDraft}>
          <Save size={15} aria-hidden="true" /> Save draft
        </button>

        <button type="button" className="chs-pond-btn chs-pond-btn-ghost" onClick={handleClearDraft}>
          <Trash2 size={15} aria-hidden="true" /> Clear draft
        </button>

        <button
          type="button"
          className="chs-pond-btn chs-pond-btn-ghost"
          aria-pressed={lowBandwidth}
          onClick={() => setLowBandwidth((prev) => !prev)}
        >
          <Zap size={15} aria-hidden="true" /> {lowBandwidth ? 'Low-bandwidth: ON' : 'Low-bandwidth mode'}
        </button>
      </div>

      {!lowBandwidth && (
        <ol className="chs-pond-steps" aria-label="Guided 6-step citizen workflow">
          {WORKFLOW_STEPS.map((step, idx) => (
            <li
              key={step.id}
              className={`chs-pond-step ${idx === activeStepIndex ? 'is-active' : ''}`}
            >
              <span className="chs-pond-step-num">Step {step.stepNumber}</span>
              <div><strong>{step.title}</strong></div>
            </li>
          ))}
        </ol>
      )}

      <section className="chs-pond-jurisdiction-bar" aria-labelledby="pond-jurisdiction-heading">
        <h2 id="pond-jurisdiction-heading">Select Authority Boundary (kept strictly separate)</h2>
        <div className="chs-pond-tier-pills" role="group" aria-label="Jurisdiction tiers">
          {JURISDICTION_TIERS.map((tier) => (
            <button
              key={tier.id}
              type="button"
              className={`chs-pond-pill ${selectedTierId === tier.id ? 'is-selected' : ''}`}
              aria-pressed={selectedTierId === tier.id}
              onClick={() => {
                setDraft((prev) => ({ ...prev, selectedJurisdiction: tier.id }));
                setStatusFilter('all');
              }}
            >
              {tier.label}
            </button>
          ))}
        </div>
        <p className="chs-pond-hint">
          <strong>{selectedTier.label}:</strong> {selectedTier.disclaimer}
        </p>

        <div className="chs-pond-form-row">
          <div>
            <label htmlFor="pond-label-input">Pond / waterbody label (optional, general only)</label>
            <input
              id="pond-label-input"
              type="text"
              value={draft.pondLabel}
              onChange={(e) => setDraft((prev) => ({ ...prev, pondLabel: e.target.value }))}
              placeholder="e.g., Ward 14 community pond"
            />
          </div>
          <div>
            <label htmlFor="pond-ref-input">Masked acknowledgement code (optional)</label>
            <input
              id="pond-ref-input"
              type="text"
              value={draft.maskedReferenceCode}
              onChange={(e) => setDraft((prev) => ({ ...prev, maskedReferenceCode: e.target.value }))}
              placeholder="e.g., ACK-XXXX-14"
            />
          </div>
        </div>
      </section>

      <div id="pond-workspace-content">
        {viewState === 'loading' && (
          <div className="chs-pond-empty" role="status" aria-live="polite">
            <p>Loading public pond records and jurisdiction checklists...</p>
          </div>
        )}

        {viewState === 'error' && (
          <div className="chs-pond-banner chs-pond-banner-danger" role="alert">
            <p>Unable to load public pond records. Check your connection or retry.</p>
            <button type="button" className="chs-pond-btn chs-pond-btn-secondary" onClick={handleRetry}>
              <RefreshCw size={15} aria-hidden="true" /> Retry
            </button>
          </div>
        )}

        {viewState === 'empty' && (
          <div className="chs-pond-empty">
            <h2>No Public Records Registered</h2>
            <p>No official records are currently listed. Use the Review &amp; History tab to propose a verified reference.</p>
          </div>
        )}

        {viewState === 'ready' && (
          <>
            <div className="chs-pond-tablist" role="tablist" aria-label="Workspace sections">
              {TABS.map((tab, index) => (
                <button
                  key={tab.id}
                  ref={(el) => { tabRefs.current[index] = el; }}
                  id={`pond-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  className="chs-pond-tab"
                  aria-selected={activeTab === tab.id}
                  aria-controls={`pond-panel-${tab.id}`}
                  tabIndex={activeTab === tab.id ? 0 : -1}
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, index)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div
              id="pond-panel-records"
              role="tabpanel"
              aria-labelledby="pond-tab-records"
              hidden={activeTab !== 'records'}
            >
              <section className="chs-pond-section">
                <div className="chs-pond-form-footer">
                  <h2>{selectedTier.label} Public Records ({activeTierRecords.length})</h2>
                  <div>
                    <label htmlFor="pond-status-filter">Filter by verification status</label>
                    <select
                      id="pond-status-filter"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                    >
                      <option value="all">All statuses</option>
                      {Object.values(VERIFICATION_STATUS_META).map((meta) => (
                        <option key={meta.id} value={meta.id}>
                          {meta.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {activeTierRecords.length === 0 ? (
                  <div className="chs-pond-empty">
                    <p>No records match this filter under {selectedTier.label}.</p>
                  </div>
                ) : (
                  activeTierRecords.map((rec) => (
                    <PublicRecordCard
                      key={rec.recordId}
                      record={rec}
                      freshness={rec.freshness}
                      onFlagIssue={handleFlagIssue}
                      lowBandwidth={lowBandwidth}
                    />
                  ))
                )}
              </section>
            </div>

            <div
              id="pond-panel-checklist"
              role="tabpanel"
              aria-labelledby="pond-tab-checklist"
              hidden={activeTab !== 'checklist'}
            >
              <section className="chs-pond-section" aria-labelledby="pond-checklist-heading">
                <h2 id="pond-checklist-heading">
                  {selectedTier.label} Evidence Checklist (Authority-Scoped)
                </h2>
                <p>
                  Showing rules for <strong>{selectedTier.label}</strong> only — never mixed with other authority tiers. Required completed: <strong>{checklistProgress.requiredCompleted}/{checklistProgress.requiredTotal}</strong> | Optional completed: <strong>{checklistProgress.optionalCompleted}/{checklistProgress.optionalTotal}</strong> ({checklistProgress.percent}%)
                </p>
                <div className="chs-pond-progress-bar" role="progressbar" aria-valuenow={checklistProgress.percent} aria-valuemin={0} aria-valuemax={100} aria-label="Checklist progress">
                  <div className="chs-pond-progress-fill" style={{ width: `${checklistProgress.percent}%` }} />
                </div>

                <ul className="chs-pond-checklist">
                  {activeChecklist.map((item) => (
                    <li key={item.id} className="chs-pond-checklist-item">
                      <label className="chs-pond-checkbox-label">
                        <input
                          type="checkbox"
                          checked={Boolean(draft.checklistState[item.id])}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              checklistState: {
                                ...prev.checklistState,
                                [item.id]: e.target.checked,
                              },
                            }))
                          }
                        />
                        <div>
                          <span className={`chs-pond-badge ${item.requirement === 'required' ? 'chs-pond-status-warning' : 'chs-pond-status-neutral'}`}>
                            {item.requirement === 'required' ? 'Required' : 'Optional'}
                          </span>{' '}
                          <strong>{item.label}</strong>
                          {!lowBandwidth && <p className="chs-pond-hint">{item.plainExplanation}</p>}
                        </div>
                      </label>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <div
              id="pond-panel-chronology"
              role="tabpanel"
              aria-labelledby="pond-tab-chronology"
              hidden={activeTab !== 'chronology'}
            >
              <EvidenceChronologyPanel
                selectedJurisdiction={selectedTierId}
                observations={draft.observations}
                officialRecords={records}
                onAddObservation={(obs) =>
                  setDraft((prev) => ({ ...prev, observations: [obs, ...prev.observations] }))
                }
                onRemoveObservation={(obsId) =>
                  setDraft((prev) => ({
                    ...prev,
                    observations: prev.observations.filter((o) => o.observationId !== obsId),
                  }))
                }
              />
            </div>

            <div
              id="pond-panel-summary"
              role="tabpanel"
              aria-labelledby="pond-tab-summary"
              hidden={activeTab !== 'summary'}
            >
              <PrintableSummaryPanel draft={draft} officialRecords={records} />
            </div>

            <div
              id="pond-panel-glossary"
              role="tabpanel"
              aria-labelledby="pond-tab-glossary"
              hidden={activeTab !== 'glossary'}
            >
              <section className="chs-pond-section" aria-labelledby="pond-glossary-heading">
                <h2 id="pond-glossary-heading">Plain-Language Official Terms Glossary</h2>
                <div className="chs-pond-glossary-grid">
                  {POND_GLOSSARY.map((entry) => (
                    <article key={entry.term} className="chs-pond-card">
                      <span className="chs-pond-badge chs-pond-status-neutral">{entry.category}</span>
                      <h3 className="chs-pond-card-title">{entry.term}</h3>
                      <p>{entry.shortDefinition}</p>
                    </article>
                  ))}
                </div>
              </section>
            </div>

            <div
              id="pond-panel-review"
              role="tabpanel"
              aria-labelledby="pond-tab-review"
              hidden={activeTab !== 'review'}
            >
              <ReviewControlsPanel
                records={records}
                auditEntries={auditEntries}
                onSubmitDraft={handleSubmitDraft}
                onAdminReview={handleAdminReview}
              />
            </div>
          </>
        )}
      </div>

      <section className="chs-pond-section" aria-labelledby="pond-related-heading">
        <h2 id="pond-related-heading">Related existing Civic Help Setu workspaces</h2>
        <div className="chs-pond-related-grid">
          {RELATED_WORKSPACES.map((item) => (
            <Link key={item.to} to={item.to} className="chs-pond-related-card">
              <strong>{item.title}</strong>
              <p>{item.description}</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
