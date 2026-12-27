import { useState, useEffect, useMemo, useRef, useContext } from 'react';
import { Link } from 'react-router-dom';
import {
  Map,
  Building2,
  ClipboardCheck,
  FileText,
  BookOpen,
  ShieldAlert,
  Printer,
  Download,
  RefreshCw,
  WifiOff,
  Trash2,
  Search,
  Lock,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { LanguageContext } from '../context/LanguageContext.jsx';
import {
  INITIAL_ABC_RECORDS,
  JURISDICTION_LEVELS,
  RECORD_CATEGORIES,
  VERIFICATION_STATUSES,
  GUIDED_WORKFLOW_STEPS,
  EVIDENCE_CHECKLIST_ITEMS,
  GLOSSARY_TERMS,
  RELATED_WORKSPACES,
} from '../data/abcCoverageMapData.js';
import {
  DISCLAIMER_TEXT,
  USER_NOTE_LABEL,
  filterAbcRecords,
  groupRecordsByJurisdiction,
  summarizeAbcCoverage,
  computeChecklistProgress,
  computeEffectiveStatus,
  getStatusMeta,
  isSafeHttpUrl,
  detectSensitiveData,
  redactSensitiveText,
  createAbcCoverageGovernanceEngine,
  buildPrintableSummary,
} from '../services/abcCoverageMapService.js';
import {
  loadDraftState,
  saveDraftState,
  clearScopedDraft,
  purgeAllOnConsentWithdrawal,
  exportRedactedDraftJson,
} from '../services/abcCoverageMapStorage.js';
import AbcSchematicCoverageMap from '../components/abcCoverageMap/AbcSchematicCoverageMap.jsx';
import AbcRecordCard from '../components/abcCoverageMap/AbcRecordCard.jsx';
import AbcReviewGovernancePanel from '../components/abcCoverageMap/AbcReviewGovernancePanel.jsx';
import './AbcCoverageMapPage.css';

const TABS = [
  { id: 'map', labelKey: 'abcCoverageMap.tabs.map', fallback: '1. Map & Locations', icon: Map },
  { id: 'contractors', labelKey: 'abcCoverageMap.tabs.contractors', fallback: '2. Contractors & Coverage', icon: Building2 },
  { id: 'journey', labelKey: 'abcCoverageMap.tabs.journey', fallback: '3. Guided Workflow', icon: ClipboardCheck },
  { id: 'notes', labelKey: 'abcCoverageMap.tabs.notes', fallback: '4. Private Notes', icon: FileText },
  { id: 'summary', labelKey: 'abcCoverageMap.tabs.summary', fallback: '5. Glossary & Print', icon: BookOpen },
  { id: 'review', labelKey: 'abcCoverageMap.tabs.review', fallback: '6. Review & Audit', icon: ShieldAlert },
];

export default function AbcCoverageMapPage({
  initialTab = 'map',
  initialViewState = 'ready',
  accountScope = 'local-device',
  referenceDate,
} = {}) {
  const languageContext = useContext(LanguageContext);
  const t = (key, fallback) => {
    if (languageContext && typeof languageContext.t === 'function') {
      const value = languageContext.t(key);
      if (value && value !== key) return value;
    }
    return fallback;
  };

  const resolvedRefDate = useMemo(
    () => (referenceDate ? new Date(referenceDate) : new Date()),
    [referenceDate]
  );

  const engineRef = useRef(null);
  if (!engineRef.current) {
    engineRef.current = createAbcCoverageGovernanceEngine({
      initialRecords: INITIAL_ABC_RECORDS,
      enforceClientPermission: true,
    });
  }

  const tabRefs = useRef([]);
  const [activeTab, setActiveTab] = useState(
    TABS.some((tab) => tab.id === initialTab) ? initialTab : 'map'
  );
  const [viewState, setViewState] = useState(initialViewState);
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean'
      ? !navigator.onLine
      : false
  );
  const [announcement, setAnnouncement] = useState('');

  const [records, setRecords] = useState(() => engineRef.current.listRecords());
  const [jurisdictionFilter, setJurisdictionFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [zoneFilter, setZoneFilter] = useState('all');
  const [query, setQuery] = useState('');

  const initialStorage = useMemo(() => loadDraftState(accountScope), [accountScope]);
  const [consentGranted, setConsentGranted] = useState(initialStorage.consentGranted);
  const [draft, setDraft] = useState(initialStorage.draft);
  const [noteInput, setNoteInput] = useState('');
  const [noteCategory, setNoteCategory] = useState('observation');
  const [noteFeedback, setNoteFeedback] = useState(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const persistIfConsented = (nextDraft, nextConsent = consentGranted) => {
    if (!nextConsent) return;
    const res = saveDraftState({
      consentGranted: nextConsent,
      draft: nextDraft,
      accountScope,
    });
    if (!res.saved && res.reason === 'SENSITIVE_DATA_BLOCKED') {
      setNoteFeedback({
        type: 'error',
        text: 'Sensitive data blocked from local draft storage. Remove IDs, phones, emails, or GPS coordinates.',
      });
    }
  };

  const announce = (msg) => setAnnouncement(msg);

  const handleRetry = () => {
    setViewState('loading');
    announce('Reloading ABC transparency catalog.');
    setTimeout(() => {
      setRecords(engineRef.current.listRecords());
      setViewState('ready');
      announce('ABC transparency catalog loaded.');
    }, 10);
  };

  const handleTabKeyDown = (event, index) => {
    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TABS.length - 1;
    if (nextIndex !== null) {
      event.preventDefault();
      const targetTab = TABS[nextIndex];
      setActiveTab(targetTab.id);
      if (tabRefs.current[nextIndex]) {
        tabRefs.current[nextIndex].focus();
      }
      announce(`Opened ${targetTab.fallback}`);
    }
  };

  const handleToggleLowBandwidth = () => {
    const nextDraft = { ...draft, lowBandwidth: !draft.lowBandwidth };
    setDraft(nextDraft);
    persistIfConsented(nextDraft);
    announce(nextDraft.lowBandwidth ? 'Low-bandwidth mode enabled.' : 'Low-bandwidth mode disabled.');
  };

  const handleToggleChecklist = (itemId) => {
    const checkedSet = new Set(draft.checkedIds);
    if (checkedSet.has(itemId)) checkedSet.delete(itemId);
    else checkedSet.add(itemId);
    const nextDraft = { ...draft, checkedIds: [...checkedSet] };
    setDraft(nextDraft);
    persistIfConsented(nextDraft);
  };

  const handleToggleConsent = (checked) => {
    if (!checked) {
      purgeAllOnConsentWithdrawal();
      setConsentGranted(false);
      setNoteFeedback({ type: 'status', text: 'Consent withdrawn. Saved local drafts were purged from this browser.' });
      announce('Consent withdrawn and local draft storage purged.');
      return;
    }
    setConsentGranted(true);
    const res = saveDraftState({ consentGranted: true, draft, accountScope });
    setNoteFeedback({
      type: res.saved ? 'status' : 'error',
      text: res.saved
        ? 'Local draft saving enabled for this browser session.'
        : 'Draft could not be saved (remove any sensitive values first).',
    });
  };

  const handleAddNote = (event) => {
    event.preventDefault();
    const trimmed = noteInput.trim();
    if (!trimmed) {
      setNoteFeedback({ type: 'error', text: 'Enter a short non-personal note before adding.' });
      return;
    }
    const pii = detectSensitiveData(trimmed);
    if (pii.hasSensitiveData) {
      setNoteFeedback({
        type: 'error',
        text: `Blocked sensitive content: ${pii.matches.map((m) => m.label).join(', ')}. Do not enter IDs, phones, emails, or exact GPS coordinates.`,
      });
      announce('Note blocked because it appears to contain sensitive personal or location data.');
      return;
    }
    const entry = {
      id: `note-${Date.now()}`,
      text: redactSensitiveText(trimmed, 500),
      category: noteCategory,
      createdAt: new Date().toISOString().slice(0, 10),
      label: USER_NOTE_LABEL,
    };
    const nextDraft = {
      ...draft,
      userNotes: [entry, ...draft.userNotes],
    };
    setDraft(nextDraft);
    setNoteInput('');
    setNoteFeedback({ type: 'status', text: `Saved note labelled "${USER_NOTE_LABEL}".` });
    persistIfConsented(nextDraft);
    announce('Private note added. It is not official programme status.');
  };

  const handleDeleteNote = (noteId) => {
    const nextDraft = {
      ...draft,
      userNotes: draft.userNotes.filter((n) => n.id !== noteId),
    };
    setDraft(nextDraft);
    persistIfConsented(nextDraft);
    announce('Private note removed.');
  };

  const handleClearDraft = () => {
    clearScopedDraft(accountScope);
    setDraft({
      checkedIds: [],
      selectedJurisdiction: 'all',
      selectedZoneId: 'all',
      selectedLocalityLabel: '',
      userNotes: [],
      lowBandwidth: draft.lowBandwidth,
      updatedAt: null,
    });
    setNoteFeedback({ type: 'status', text: 'Cleared checklist progress and private notes.' });
    announce('Local draft cleared.');
  };

  const handleResetFilters = () => {
    setJurisdictionFilter('all');
    setCategoryFilter('all');
    setStatusFilter('all');
    setZoneFilter('all');
    setQuery('');
  };

  const handleExportJson = () => {
    const json = exportRedactedDraftJson({
      ...draft,
      selectedJurisdiction: jurisdictionFilter,
      selectedZoneId: zoneFilter,
    });
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'abc-coverage-map-private-draft.json';
    link.click();
    URL.revokeObjectURL(url);
    announce('Redacted JSON draft exported.');
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  const filteredRecords = useMemo(
    () =>
      filterAbcRecords(
        records,
        {
          jurisdictionLevel: jurisdictionFilter,
          category: categoryFilter,
          status: statusFilter,
          zoneId: zoneFilter,
          query,
        },
        resolvedRefDate
      ),
    [records, jurisdictionFilter, categoryFilter, statusFilter, zoneFilter, query, resolvedRefDate]
  );

  const groupedRecords = useMemo(
    () => groupRecordsByJurisdiction(filteredRecords, resolvedRefDate),
    [filteredRecords, resolvedRefDate]
  );

  const summaryCounts = useMemo(
    () => summarizeAbcCoverage(records, resolvedRefDate),
    [records, resolvedRefDate]
  );

  const contractorRecords = useMemo(
    () => records.filter((r) => r.contractorDisclosure || r.category === 'contractor'),
    [records]
  );

  const coverageRecords = useMemo(
    () => records.filter((r) => r.coverageMetrics || r.category === 'coverage'),
    [records]
  );

  const complaintChannels = useMemo(
    () => records.filter((r) => r.complaintChannel || r.category === 'complaint_channel'),
    [records]
  );

  const checklistProgress = useMemo(
    () => computeChecklistProgress(draft.checkedIds),
    [draft.checkedIds]
  );

  const printableSummaryText = useMemo(
    () =>
      buildPrintableSummary({
        draft: { ...draft, selectedJurisdiction: jurisdictionFilter },
        records,
        referenceDate: resolvedRefDate,
      }),
    [draft, jurisdictionFilter, records, resolvedRefDate]
  );

  const activeTabMeta = TABS.find((tab) => tab.id === activeTab) || TABS[0];

  return (
    <main className={`chs-abc-page ${draft.lowBandwidth ? 'chs-abc-low-bw' : ''}`}>
      <a href="#chs-abc-main-panel" className="chs-abc-skip-link">
        Skip to main ABC coverage content
      </a>

      <div className="chs-abc-sr-only" aria-live="polite">
        {announcement}
      </div>

      <header className="chs-abc-hero">
        <div className="chs-abc-hero-top">
          <p className="chs-abc-eyebrow">
            {t('abcCoverageMap.eyebrow', 'Urban Welfare · Animal Birth Control Transparency')}
          </p>
          <button
            type="button"
            className="chs-abc-btn chs-abc-btn-secondary"
            aria-pressed={draft.lowBandwidth}
            onClick={handleToggleLowBandwidth}
          >
            {draft.lowBandwidth ? 'Low-bandwidth mode: ON' : 'Low-bandwidth mode'}
          </button>
        </div>

        <h1>
          {t(
            'abcCoverageMap.title',
            'Municipal Animal Birth Control Programme Coverage & Sterilization Transparency Map'
          )}
        </h1>
        <p className="chs-abc-hero-subtitle">
          {t(
            'abcCoverageMap.subtitle',
            'Inspect verified national frameworks, illustrative zone-level coverage transparency slots, published contractor/AWO disclosure checks, and jurisdiction-separated complaint channels.'
          )}
        </p>

        <aside className="chs-abc-disclaimer" role="note" aria-label="Independent platform disclaimer">
          <strong>Independent Civic Information Notice:</strong> {DISCLAIMER_TEXT}
        </aside>

        <dl className="chs-abc-stat-strip" aria-label="Summary of catalog record statuses">
          <div>
            <dt>Total records</dt>
            <dd>{summaryCounts.total}</dd>
          </div>
          <div>
            <dt>Verified sources</dt>
            <dd>{summaryCounts.verified}</dd>
          </div>
          <div>
            <dt>Stale / Re-verify</dt>
            <dd>{summaryCounts.stale}</dd>
          </div>
          <div>
            <dt>Conflicting / Incomplete</dt>
            <dd>{summaryCounts.conflicting + summaryCounts.incomplete}</dd>
          </div>
          <div>
            <dt>Unavailable / Superseded</dt>
            <dd>{summaryCounts.unavailable + summaryCounts.superseded}</dd>
          </div>
        </dl>
      </header>

      {isOffline ? (
        <div className="chs-abc-banner chs-abc-banner-warn" role="status">
          <WifiOff size={16} aria-hidden="true" /> Offline mode detected. You can keep using cached reference data, schematic table, and consent-gated local notes. External government portal links need internet access.
        </div>
      ) : null}

      <nav aria-label="ABC transparency sections">
        <div className="chs-abc-tablist" role="tablist" aria-label="ABC Coverage Map views">
          {TABS.map((tab, index) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                id={`abc-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={`abc-panel-${tab.id}`}
                tabIndex={isSelected ? 0 : -1}
                className={`chs-abc-tab ${isSelected ? 'chs-abc-tab-active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{t(tab.labelKey, tab.fallback)}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <div
        id="chs-abc-main-panel"
        tabIndex={-1}
      >
        {viewState === 'loading' ? (
          <section className="chs-abc-card" role="status" aria-busy="true">
            <h2>Loading transparency map &amp; source records…</h2>
            <p className="chs-abc-muted">Checking freshness metadata and jurisdiction groupings.</p>
          </section>
        ) : viewState === 'error' ? (
          <section className="chs-abc-card chs-abc-error-card" role="alert">
            <h2>Could not refresh transparency map data</h2>
            <p>
              The catalog view encountered an error while refreshing. No official status was modified and your local notes remain untouched.
            </p>
            <button type="button" className="chs-abc-btn chs-abc-btn-primary" onClick={handleRetry}>
              <RefreshCw size={15} aria-hidden="true" /> Retry loading catalog
            </button>
          </section>
        ) : (
          <section
            id={`abc-panel-${activeTabMeta.id}`}
            role="tabpanel"
            aria-labelledby={`abc-tab-${activeTabMeta.id}`}
          >
            {activeTab === 'map' ? (
              <div className="chs-abc-stack">
                <AbcSchematicCoverageMap
                  selectedZoneId={zoneFilter}
                  onSelectZone={(nextZone) => {
                    setZoneFilter(nextZone);
                    announce(nextZone === 'all' ? 'Cleared zone filter.' : `Filtered records to ${nextZone}.`);
                  }}
                  lowBandwidth={draft.lowBandwidth}
                />

                <section className="chs-abc-card" aria-labelledby="abc-filter-heading">
                  <div className="chs-abc-map-header">
                    <h2 id="abc-filter-heading">Filter Verified Sources &amp; Records</h2>
                    <button
                      type="button"
                      className="chs-abc-btn chs-abc-btn-secondary"
                      onClick={handleResetFilters}
                    >
                      Reset filters
                    </button>
                  </div>
                  <div className="chs-abc-filter-grid">
                    <label className="chs-abc-field">
                      <span>Search keywords</span>
                      <div className="chs-abc-search-wrap">
                        <Search size={15} aria-hidden="true" />
                        <input
                          type="search"
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                          placeholder="AWBI, rules, zone, contractor…"
                        />
                      </div>
                    </label>
                    <label className="chs-abc-field">
                      <span>Jurisdiction tier</span>
                      <select
                        value={jurisdictionFilter}
                        onChange={(e) => setJurisdictionFilter(e.target.value)}
                      >
                        <option value="all">All tiers (kept separate)</option>
                        {JURISDICTION_LEVELS.map((tier) => (
                          <option key={tier.id} value={tier.id}>{tier.label}</option>
                        ))}
                      </select>
                    </label>
                    <label className="chs-abc-field">
                      <span>Record category</span>
                      <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                      >
                        <option value="all">All categories</option>
                        {RECORD_CATEGORIES.map((cat) => (
                          <option key={cat.id} value={cat.id}>{cat.label}</option>
                        ))}
                      </select>
                    </label>
                    <label className="chs-abc-field">
                      <span>Verification status</span>
                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                      >
                        <option value="all">All statuses</option>
                        {VERIFICATION_STATUSES.map((st) => (
                          <option key={st} value={st}>{getStatusMeta(st).label}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                </section>

                {filteredRecords.length === 0 ? (
                  <section className="chs-abc-card" role="status">
                    <h2>No matching records</h2>
                    <p className="chs-abc-muted">
                      No programme records match the current filters. Clear filters to view all jurisdiction tiers.
                    </p>
                    <button type="button" className="chs-abc-btn chs-abc-btn-secondary" onClick={handleResetFilters}>
                      Clear all filters
                    </button>
                  </section>
                ) : (
                  groupedRecords
                    .filter((group) => group.records.length > 0 || jurisdictionFilter === 'all')
                    .map((group) => (
                      <section key={group.id} className="chs-abc-jurisdiction-group" aria-labelledby={`jur-${group.id}`}>
                        <div className="chs-abc-jur-header">
                          <h2 id={`jur-${group.id}`}>{group.label}</h2>
                          <span className="chs-abc-badge chs-abc-badge-neutral">{group.records.length} record(s)</span>
                        </div>
                        <p className="chs-abc-muted">{group.ruleNote}</p>
                        {group.records.length === 0 ? (
                          <p className="chs-abc-empty-tier">No records in this tier match the current filters.</p>
                        ) : (
                          <div className="chs-abc-record-grid">
                            {group.records.map((rec) => (
                              <AbcRecordCard
                                key={rec.id}
                                record={rec}
                                referenceDate={resolvedRefDate}
                              />
                            ))}
                          </div>
                        )}
                      </section>
                    ))
                )}
              </div>
            ) : null}

            {activeTab === 'contractors' ? (
              <div className="chs-abc-stack">
                <section className="chs-abc-card" aria-labelledby="abc-contractors-heading">
                  <h2 id="abc-contractors-heading">Published Contractor / AWO Disclosures</h2>
                  <p className="chs-abc-muted">
                    Under ABC Rules, 2023, sterilization work may only be assigned to AWBI-recognised Animal Welfare Organisations or compliant municipal veterinary units. Missing tender references or expiry dates are explicitly flagged.
                  </p>
                  <div className="chs-abc-table-scroll">
                    <table className="chs-abc-table">
                      <thead>
                        <tr>
                          <th scope="col">Jurisdiction / Record</th>
                          <th scope="col">Entity / Slot</th>
                          <th scope="col">AWBI Recognition</th>
                          <th scope="col">Tender &amp; Period</th>
                          <th scope="col">Status</th>
                          <th scope="col">Source</th>
                        </tr>
                      </thead>
                      <tbody>
                        {contractorRecords.map((rec) => {
                          const st = getStatusMeta(computeEffectiveStatus(rec, resolvedRefDate));
                          return (
                            <tr key={rec.id}>
                              <th scope="row">{rec.jurisdictionName}</th>
                              <td>{rec.contractorDisclosure?.entityName || 'Not stated'}</td>
                              <td>{rec.contractorDisclosure?.awbiRecognitionStatus || 'Not stated'}</td>
                              <td>
                                {rec.contractorDisclosure?.tenderRef || 'Not stated'} / {rec.contractorDisclosure?.contractPeriod || 'Not stated'}
                              </td>
                              <td>
                                <span className={`chs-abc-badge chs-abc-badge-${st.tone}`}>{st.label}</span>
                              </td>
                              <td>
                                {isSafeHttpUrl(rec.sourceUrl) ? (
                                  <a href={rec.sourceUrl} target="_blank" rel="noopener noreferrer">
                                    Portal <ExternalLink size={12} aria-hidden="true" />
                                  </a>
                                ) : 'Unavailable'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="chs-abc-card" aria-labelledby="abc-coverage-heading">
                  <h2 id="abc-coverage-heading">Aggregate Sterilization Coverage Disclosures</h2>
                  <p className="chs-abc-muted">
                    Planned targets and authority-reported completed sterilizations are never combined. No live municipal counts are fabricated when feeds are unavailable.
                  </p>
                  <div className="chs-abc-table-scroll">
                    <table className="chs-abc-table">
                      <thead>
                        <tr>
                          <th scope="col">Zone / Record</th>
                          <th scope="col">Reporting Period</th>
                          <th scope="col">Planned Target</th>
                          <th scope="col">Reported Completed</th>
                          <th scope="col">ARV Doses</th>
                          <th scope="col">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {coverageRecords.map((rec) => {
                          const st = getStatusMeta(computeEffectiveStatus(rec, resolvedRefDate));
                          return (
                            <tr key={rec.id}>
                              <th scope="row">{rec.title}</th>
                              <td>{rec.coverageMetrics?.reportingPeriod || 'Unavailable'}</td>
                              <td>{rec.coverageMetrics?.plannedTarget || 'Unavailable'}</td>
                              <td>{rec.coverageMetrics?.authorityReportedCompleted || 'Unavailable'}</td>
                              <td>{rec.coverageMetrics?.arvDosesReported || 'Unavailable'}</td>
                              <td>
                                <span className={`chs-abc-badge chs-abc-badge-${st.tone}`}>{st.label}</span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            ) : null}

            {activeTab === 'journey' ? (
              <div className="chs-abc-stack">
                <section className="chs-abc-card" aria-labelledby="abc-workflow-heading">
                  <h2 id="abc-workflow-heading">Guided resident transparency workflow</h2>
                  <ol className="chs-abc-step-list">
                    {GUIDED_WORKFLOW_STEPS.map((item) => (
                      <li key={item.step}>
                        <strong>Step {item.step}: {item.title}</strong>
                        <p>{item.description}</p>
                      </li>
                    ))}
                  </ol>
                </section>

                <section className="chs-abc-card" aria-labelledby="abc-checklist-heading">
                  <div className="chs-abc-map-header">
                    <h2 id="abc-checklist-heading">Required vs optional evidence checklist</h2>
                    <span className="chs-abc-badge chs-abc-badge-neutral">
                      Required: {checklistProgress.requiredDone}/{checklistProgress.requiredTotal} ({checklistProgress.requiredPct}%)
                    </span>
                  </div>
                  <progress
                    max={checklistProgress.totalItems}
                    value={checklistProgress.totalDone}
                    aria-label="ABC evidence preparation progress"
                    className="chs-abc-progress"
                  />
                  <ul className="chs-abc-checklist">
                    {EVIDENCE_CHECKLIST_ITEMS.map((item) => {
                      const checked = draft.checkedIds.includes(item.id);
                      return (
                        <li key={item.id}>
                          <label className="chs-abc-check-row">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => handleToggleChecklist(item.id)}
                            />
                            <span>
                              <strong>{item.label}</strong>{' '}
                              <span className={`chs-abc-badge ${item.tier === 'required' ? 'chs-abc-badge-conflicting' : 'chs-abc-badge-neutral'}`}>
                                {item.tier === 'required' ? 'Required check' : 'Optional check'}
                              </span>
                              <span className="chs-abc-muted chs-abc-block">{item.hint}</span>
                            </span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </section>

                <section className="chs-abc-card" aria-labelledby="abc-channels-heading">
                  <h2 id="abc-channels-heading">Jurisdiction-separated official complaint channels</h2>
                  <div className="chs-abc-record-grid">
                    {complaintChannels.map((rec) => (
                      <AbcRecordCard key={rec.id} record={rec} referenceDate={resolvedRefDate} />
                    ))}
                  </div>
                </section>
              </div>
            ) : null}

            {activeTab === 'notes' ? (
              <div className="chs-abc-stack">
                <section className="chs-abc-card" aria-labelledby="abc-notes-heading">
                  <div className="chs-abc-map-header">
                    <div>
                      <h2 id="abc-notes-heading">Private Notes &amp; Observation Chronology</h2>
                      <p className="chs-abc-muted">
                        Every entry added here is strictly labelled <strong>{USER_NOTE_LABEL}</strong>. Do not enter Aadhaar numbers, OTPs, passwords, bank details, phone numbers, emails, or exact animal/feeder GPS coordinates.
                      </p>
                    </div>
                    <span className="chs-abc-badge chs-abc-badge-guidance">
                      <Lock size={13} aria-hidden="true" /> Local device only
                    </span>
                  </div>

                  <div className="chs-abc-consent-box">
                    <label className="chs-abc-check-row">
                      <input
                        type="checkbox"
                        checked={consentGranted}
                        onChange={(e) => handleToggleConsent(e.target.checked)}
                      />
                      <span>
                        <strong>Allow local draft saving</strong> — opt in to save checklist progress and redacted notes on this device (unchecking purges stored drafts).
                      </span>
                    </label>
                    <button
                      type="button"
                      className="chs-abc-btn chs-abc-btn-secondary"
                      onClick={handleClearDraft}
                    >
                      <Trash2 size={14} aria-hidden="true" /> Clear draft
                    </button>
                  </div>

                  <p className="chs-abc-muted">
                    Sensitive values (IDs, OTPs, passwords, bank/IFSC, phones, emails, GPS coordinates) are blocked automatically.
                  </p>

                  {noteFeedback ? (
                    <div
                      role={noteFeedback.type === 'error' ? 'alert' : 'status'}
                      className={`chs-abc-banner ${noteFeedback.type === 'error' ? 'chs-abc-banner-error' : 'chs-abc-banner-success'}`}
                    >
                      {noteFeedback.text}
                    </div>
                  ) : null}

                  <form onSubmit={handleAddNote} className="chs-abc-form-grid">
                    <label className="chs-abc-field">
                      <span>Note category</span>
                      <select value={noteCategory} onChange={(e) => setNoteCategory(e.target.value)}>
                        <option value="observation">Ward / notice observation</option>
                        <option value="contractor">Contractor disclosure follow-up</option>
                        <option value="rti">RTI / public enquiry reminder</option>
                        <option value="complaint">Complaint reference reminder (no PII)</option>
                      </select>
                    </label>
                    <label className="chs-abc-field chs-abc-span-2">
                      <span>Private note (never treated as official status)</span>
                      <textarea
                        rows={3}
                        value={noteInput}
                        onChange={(e) => setNoteInput(e.target.value)}
                        placeholder="e.g., Checked municipal portal notice board on 12 Dec; monthly ABC return not yet uploaded."
                      />
                    </label>
                    <div className="chs-abc-actions chs-abc-span-2">
                      <button type="submit" className="chs-abc-btn chs-abc-btn-primary">
                        Save private note
                      </button>
                    </div>
                  </form>

                  <h3>Saved notes ({draft.userNotes.length})</h3>
                  {draft.userNotes.length === 0 ? (
                    <p className="chs-abc-muted">No personal notes recorded yet.</p>
                  ) : (
                    <ul className="chs-abc-note-list">
                      {draft.userNotes.map((note) => (
                        <li key={note.id} className="chs-abc-note-item">
                          <div>
                            <span className="chs-abc-badge chs-abc-badge-guidance">{USER_NOTE_LABEL}</span>{' '}
                            <span className="chs-abc-muted">{note.category} · {note.createdAt}</span>
                            <p>{note.text}</p>
                          </div>
                          <button
                            type="button"
                            className="chs-abc-btn chs-abc-btn-small"
                            onClick={() => handleDeleteNote(note.id)}
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            ) : null}

            {activeTab === 'summary' ? (
              <div className="chs-abc-stack">
                <section className="chs-abc-card" aria-labelledby="abc-glossary-heading">
                  <h2 id="abc-glossary-heading">Plain-language official terms</h2>
                  <dl className="chs-abc-glossary">
                    {GLOSSARY_TERMS.map((item) => (
                      <div key={item.term}>
                        <dt>{item.term}</dt>
                        <dd>{item.plainMeaning}</dd>
                      </div>
                    ))}
                  </dl>
                </section>

                <section className="chs-abc-card" aria-labelledby="abc-print-heading">
                  <div className="chs-abc-map-header">
                    <h2 id="abc-print-heading">Printable preparation summary</h2>
                    <div className="chs-abc-actions">
                      <button type="button" className="chs-abc-btn chs-abc-btn-secondary" onClick={handleExportJson}>
                        <Download size={14} aria-hidden="true" /> Export redacted JSON
                      </button>
                      <button type="button" className="chs-abc-btn chs-abc-btn-primary" onClick={handlePrint}>
                        <Printer size={14} aria-hidden="true" /> Print summary
                      </button>
                    </div>
                  </div>
                  <pre className="chs-abc-print-preview">{printableSummaryText}</pre>
                </section>
              </div>
            ) : null}

            {activeTab === 'review' ? (
              <AbcReviewGovernancePanel
                records={records}
                engine={engineRef.current}
                onRecordsChange={(next) => setRecords(next)}
                onAnnounce={announce}
              />
            ) : null}
          </section>
        )}
      </div>

      <section className="chs-abc-card chs-abc-related" aria-labelledby="abc-related-heading">
        <h2 id="abc-related-heading">Related existing Civic Help Setu workspaces</h2>
        <p className="chs-abc-muted">
          This transparency map extends existing animal-welfare pages without duplicating them. Choose the tool matching your task:
        </p>
        <ul className="chs-abc-related-grid">
          {RELATED_WORKSPACES.map((item) => (
            <li key={item.to}>
              <Link to={item.to} className="chs-abc-related-link">
                <span>
                  <strong>{item.label}</strong>
                  <span className="chs-abc-muted chs-abc-block">{item.scope}</span>
                </span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
