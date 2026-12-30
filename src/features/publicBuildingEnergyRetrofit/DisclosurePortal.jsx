import { useEffect, useMemo, useRef, useState } from 'react';
import { useOptionalAuth } from '../../context/AuthContext.jsx';
import { useSourceReviews } from '../../hooks/useSourceReviews.js';
import { safeHttpUrl } from '../../utils/safeContent.js';
import {
  SOURCE_DIRECTORY,
  createInitialRetrofitDataset,
  validateSourceDirectory,
} from './catalog.js';
import {
  buildLowBandwidthBrief,
  buildProjectEvidenceGraphs,
  exportPublicDisclosuresCsv,
  exportPublicDisclosuresJson,
  filterProjectGraphs,
  formatEnergyReading,
  formatInr,
  formatNumber,
} from './disclosureEngine.js';
import {
  adaptFlatPortalExtract,
  createPublicSubmission,
  ingestRecordsBatch,
  transitionModerationItem,
} from './ingestion.js';
import {
  PERMISSIONS,
  ROLES,
  ROLE_LABELS,
  hasPermission,
} from './privacy.js';
import {
  DATA_LAYERS,
  DATA_LAYER_META,
  DEFAULT_REFERENCE_DATE,
  DOCUMENT_KINDS,
  DOCUMENT_KIND_LABELS,
  HEALTH_STATE_LABELS,
  OUT_OF_SCOPE_NOTICE,
  SCHEMA_VERSION,
} from './schemas.js';
import {
  clearWorkspaceOverlay,
  loadWorkspaceOverlay,
  saveWorkspaceOverlay,
} from './storage.js';
import './portal.css';

const TABS = [
  { id: 'disclosures', label: '1. Savings & Project Evidence' },
  { id: 'sources', label: '2. Ingestion & Source Health' },
  { id: 'moderation', label: '3. Moderation & Public Input' },
  { id: 'exports', label: '4. Exports & Workflows' },
];

const DEFAULT_FILTERS = {
  query: '',
  state: '',
  authorityId: '',
  documentKind: '',
  healthState: '',
  savingsState: '',
  dataLayer: '',
  dateFrom: '',
  dateTo: '',
};

const SOURCE_ENDPOINT = '/api/energy-retrofit-source-reviews';
const sourceCatalogIssues = validateSourceDirectory(SOURCE_DIRECTORY);
const sourceReviewsDirectory = {
  records: SOURCE_DIRECTORY,
  partial: sourceCatalogIssues.length > 0,
};

function detectSaveData() {
  if (typeof navigator === 'undefined') return false;
  return Boolean(navigator.connection && navigator.connection.saveData);
}

function downloadBlob(filename, content, mimeType) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

function SafePortalLink({ url, label }) {
  const safe = safeHttpUrl(url);
  if (!safe) return <span>Source URL unavailable</span>;
  return (
    <a href={safe} target="_blank" rel="noopener noreferrer">
      {label || safe}
    </a>
  );
}

function LayerBadge({ layer }) {
  const meta = DATA_LAYER_META[layer] || DATA_LAYER_META[DATA_LAYERS.OFFICIAL];
  return (
    <span className={`pber-badge pber-badge--${meta.id}`} title={meta.description}>
      {meta.shortLabel}
    </span>
  );
}

function HealthBadge({ state }) {
  return (
    <span className={`pber-badge pber-badge--${state}`}>
      {HEALTH_STATE_LABELS[state] || state}
    </span>
  );
}

function ProvenancePanel({ citation, label = 'Inspect source & verification' }) {
  const [open, setOpen] = useState(false);
  if (!citation) return null;
  return (
    <div>
      <button
        type="button"
        className="pber-btn"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        {open ? 'Hide source details' : label} ({citation.lastVerifiedDate || 'Unverified'})
      </button>
      {open && (
        <div className="pber-card" style={{ marginTop: '0.5rem' }}>
          <p>
            <strong>Source:</strong> {citation.sourceName} · <strong>Ref:</strong>{' '}
            <span className="pber-mono">{citation.referenceNumber}</span>
          </p>
          <p>
            <strong>Last verified:</strong> {citation.lastVerifiedDate || 'Unverified'} |{' '}
            <strong>Published:</strong> {citation.publishedAt || 'Not stated'} |{' '}
            <strong>Retrieved:</strong> {citation.retrievedAt || 'Missing'} |{' '}
            <strong>Version:</strong> v{citation.documentVersion ?? '?'}
          </p>
          <p>
            <strong>Portal URL:</strong> <SafePortalLink url={citation.sourceUrl} />
          </p>
          {citation.checksum && (
            <p className="pber-mono">
              Checksum: {citation.checksum}
            </p>
          )}
          {citation.availabilityNote && <p>{citation.availabilityNote}</p>}
        </div>
      )}
    </div>
  );
}

export default function DisclosurePortal({ referenceDate = DEFAULT_REFERENCE_DATE }) {
  const auth = useOptionalAuth();
  const serverAdmin = auth?.user?.isClerk && auth.user.role === 'admin' ? auth : null;
  const sourceReviews = useSourceReviews(SOURCE_ENDPOINT, sourceReviewsDirectory);

  const initialDataset = useMemo(() => createInitialRetrofitDataset(), []);
  const [overlay, setOverlay] = useState(() => loadWorkspaceOverlay());
  const [lowBandwidth, setLowBandwidth] = useState(
    () => overlay.lowBandwidthMode || detectSaveData(),
  );
  const [activeTab, setActiveTab] = useState('disclosures');
  const [activeRole, setActiveRole] = useState(ROLES.PUBLIC_VIEWER);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [lastIngestionReport, setLastIngestionReport] = useState(null);

  const [subProjectId, setSubProjectId] = useState(initialDataset.projects[0]?.id || '');
  const [subCategory, setSubCategory] = useState('missing_report');
  const [subNote, setSubNote] = useState('');
  const [subDate, setSubDate] = useState(referenceDate);
  const [sourceReviewReason, setSourceReviewReason] = useState('broken');
  const [includeSubsInExport, setIncludeSubsInExport] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState(initialDataset.projects[0]?.id || '');
  const searchInputRef = useRef(null);

  const combinedDataset = useMemo(() => {
    let working = initialDataset;
    if (overlay.extraDocuments.length > 0) {
      const merged = ingestRecordsBatch(
        working,
        { documents: overlay.extraDocuments },
        { role: ROLES.EDITOR, referenceDate },
      );
      working = merged.dataset;
    }
    const baseModIds = new Set(working.moderationQueue.map((m) => m.id));
    const overrideMap = new Map(overlay.moderationOverrides.map((m) => [m.id, m]));
    const mergedQueue = working.moderationQueue
      .map((item) => overrideMap.get(item.id) || item)
      .concat(overlay.moderationOverrides.filter((item) => !baseModIds.has(item.id)));

    return {
      ...working,
      publicSubmissions: [...working.publicSubmissions, ...overlay.publicSubmissions],
      moderationQueue: mergedQueue,
    };
  }, [initialDataset, overlay, referenceDate]);

  const { projects: allProjects, duplicateLocations } = useMemo(
    () => buildProjectEvidenceGraphs(combinedDataset, referenceDate),
    [combinedDataset, referenceDate],
  );

  const filteredProjects = useMemo(
    () => filterProjectGraphs(allProjects, filters),
    [allProjects, filters],
  );

  const states = useMemo(
    () => [...new Set(allProjects.map((p) => p.state))].sort((a, b) => a.localeCompare(b, 'en')),
    [allProjects],
  );

  const selectedProject =
    filteredProjects.find((p) => p.id === selectedProjectId) || filteredProjects[0] || null;

  useEffect(() => {
    saveWorkspaceOverlay({ ...overlay, lowBandwidthMode: lowBandwidth });
  }, [overlay, lowBandwidth]);

  function updateFilter(key, value) {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  function resetFilters() {
    setFilters(DEFAULT_FILTERS);
    searchInputRef.current?.focus();
  }

  function handleRunSampleIngestion(kind) {
    setErrorMessage('');
    setStatusMessage('');
    try {
      let incomingDocs = [];
      if (kind === 'valid_v2') {
        const adapted = adaptFlatPortalExtract({
          id: 'doc-ka-perf-v1',
          seriesId: 'doc-ka-perf',
          projectId: 'proj-ka-blr-sec',
          authorityId: 'auth-ka-kredl',
          locationId: 'loc-ka-blr-sec',
          documentKind: DOCUMENT_KINDS.PERFORMANCE_REPORT,
          title: 'Bengaluru Secretariat Annual Post-Retrofit Report (2025–26)',
          ref_no: 'KREDL/MV/BLR-SEC/2026/11',
          version: 1,
          status: 'verified_disclosure',
          published_date: '2026-12-26',
          retrieved_at: '2026-12-27T11:00:00Z',
          last_verified_date: '2026-12-27',
          source_name: 'KREDL Disclosure Portal',
          source_url: 'https://kredl.karnataka.gov.in/',
          linked_baseline_doc_id: 'doc-ka-audit-v1',
          period_from: '2025-12-20',
          period_to: '2026-12-19',
          completeness: 'complete',
          measured_consumption: 912000,
          energy_unit: 'kwh',
          methodology: 'ami_scada',
          methodology_note: 'BESCOM AMI smart meter 12-month continuous interval logs.',
        });
        incomingDocs = [adapted.record];
      } else if (kind === 'duplicate_and_conflict') {
        const dup = combinedDataset.documents.find((d) => d.id === 'doc-mh-grant-v1');
        const conflictingAudit = {
          ...combinedDataset.documents.find((d) => d.id === 'doc-mh-audit-v2'),
          baselineConsumption: 2100,
        };
        incomingDocs = [dup, conflictingAudit].filter(Boolean);
      } else if (kind === 'sensitive_pii') {
        incomingDocs = [
          {
            id: 'doc-ka-bad-pii',
            seriesId: 'doc-ka-bad-pii',
            projectId: 'proj-ka-blr-sec',
            authorityId: 'auth-ka-kredl',
            locationId: 'loc-ka-blr-sec',
            documentKind: DOCUMENT_KINDS.ENERGY_AUDIT,
            title: 'Audit Contact officer@example.org 9876543210',
            referenceNumber: 'BAD/PII/01',
            version: 1,
            previousVersion: null,
            status: 'draft_disclosure',
            effectivePeriod: { effectiveFrom: '2026-12-01', effectiveTo: null },
            aadhaar: '1234-5678-9012',
            provenance: {
              sourceName: 'KREDL Portal',
              sourceUrl: 'https://kredl.karnataka.gov.in/',
              referenceNumber: 'BAD/PII/01',
              publishedAt: '2026-12-01',
              retrievedAt: '2026-12-20T09:00:00Z',
              lastVerifiedDate: '2026-12-20',
              retrievalStatus: 'verified',
            },
          },
        ];
      }

      const result = ingestRecordsBatch(
        combinedDataset,
        { documents: incomingDocs },
        { role: activeRole, referenceDate },
      );
      setLastIngestionReport(result.report);
      if (result.report.acceptedDocuments.length > 0) {
        setOverlay((prev) => ({
          ...prev,
          extraDocuments: [...prev.extraDocuments, ...incomingDocs],
        }));
      }
      setStatusMessage(
        `Ingestion complete: ${result.report.acceptedDocuments.length} accepted, ${result.report.duplicatesSkipped.length} deduplicated, ${result.report.quarantinedConflicts.length} conflict(s), ${result.report.quarantinedSensitive.length} sensitive hold(s).`,
      );
    } catch (err) {
      setErrorMessage(err.message);
    }
  }

  async function handleJsonImport(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setErrorMessage('');
    setStatusMessage('');
    if (file.size > 1024 * 1024) {
      setErrorMessage('File exceeds 1 MB limit.');
      return;
    }
    try {
      const parsed = JSON.parse(await file.text());
      const docs = Array.isArray(parsed?.documents) ? parsed.documents : [];
      const result = ingestRecordsBatch(
        combinedDataset,
        { documents: docs },
        { role: activeRole, referenceDate },
      );
      setLastIngestionReport(result.report);
      if (result.report.acceptedDocuments.length > 0) {
        setOverlay((prev) => ({
          ...prev,
          extraDocuments: [...prev.extraDocuments, ...docs],
        }));
      }
      setStatusMessage(`Imported ${result.report.acceptedDocuments.length} document(s) locally.`);
    } catch (err) {
      setErrorMessage(err.message || 'Could not import JSON file.');
    }
  }

  function handlePublicSubmission(event) {
    event.preventDefault();
    setErrorMessage('');
    setStatusMessage('');
    const locId =
      allProjects.find((p) => p.id === subProjectId)?.location?.id || '';
    const outcome = createPublicSubmission(
      {
        projectId: subProjectId,
        locationId: locId,
        category: subCategory,
        note: subNote,
        submittedAt: subDate,
      },
      { existingSubmissions: combinedDataset.publicSubmissions, referenceDate },
    );
    if (outcome.error) {
      setErrorMessage(outcome.error);
      return;
    }
    setOverlay((prev) => ({
      ...prev,
      publicSubmissions: [...prev.publicSubmissions, outcome.submission],
      moderationOverrides: [...prev.moderationOverrides, outcome.moderationItem],
    }));
    setSubNote('');
    setStatusMessage(
      outcome.submission.sensitiveDetected
        ? 'Public submission recorded with sensitive identifiers redacted and placed on moderation hold.'
        : 'Public submission saved separately as unverified and queued for editorial review.',
    );
  }

  function handleModerationTransition(itemId, nextStatus, { redactionConfirmed = false } = {}) {
    setErrorMessage('');
    setStatusMessage('');
    const outcome = transitionModerationItem(
      combinedDataset.moderationQueue,
      itemId,
      nextStatus,
      {
        role: activeRole,
        referenceDate,
        redactionConfirmed,
      },
    );
    if (outcome.error) {
      setErrorMessage(outcome.error);
      return;
    }
    setOverlay((prev) => {
      const rest = prev.moderationOverrides.filter((item) => item.id !== outcome.item.id);
      return {
        ...prev,
        moderationOverrides: [...rest, outcome.item],
      };
    });
    setStatusMessage(`Moderation item updated to "${nextStatus}".`);
  }

  async function handleServerSourceFlag(record, review, action) {
    setErrorMessage('');
    setStatusMessage('');
    try {
      await sourceReviews.submit(
        record,
        review?.revision ?? 0,
        action,
        action === 'publish' ? 'verified' : sourceReviewReason,
        serverAdmin,
      );
      setStatusMessage(
        action === 'submit'
          ? 'Source issue flag submitted to site editors without personal data.'
          : 'Server-verified source review decision recorded.',
      );
    } catch {
      setErrorMessage('Source review update failed. Confirm permissions and refresh reviews.');
    }
  }

  function handleExportJson() {
    setErrorMessage('');
    try {
      const json = exportPublicDisclosuresJson(filteredProjects, {
        includePublicSubmissions: includeSubsInExport,
        role: activeRole,
        referenceDate,
      });
      downloadBlob('public-building-energy-retrofit-disclosures.json', json, 'application/json');
      setStatusMessage('JSON disclosure export prepared with source references and disclaimers.');
    } catch (err) {
      setErrorMessage(err.message);
    }
  }

  function handleExportCsv() {
    setErrorMessage('');
    try {
      const csv = exportPublicDisclosuresCsv(filteredProjects, {
        includePublicSubmissions: includeSubsInExport,
        role: activeRole,
        referenceDate,
      });
      downloadBlob('public-building-energy-retrofit-disclosures.csv', csv, 'text/csv;charset=utf-8');
      setStatusMessage('Formula-safe CSV disclosure export prepared with source references.');
    } catch (err) {
      setErrorMessage(err.message);
    }
  }

  const lowBandwidthBriefText = useMemo(
    () => (lowBandwidth ? buildLowBandwidthBrief(filteredProjects, referenceDate) : ''),
    [lowBandwidth, filteredProjects, referenceDate],
  );

  return (
    <main className={`pber-page${lowBandwidth ? ' pber-low-bandwidth' : ''}`}>
      <header className="pber-hero">
        <p className="pber-eyebrow">Public Building Energy Disclosure · Schema v{SCHEMA_VERSION}</p>
        <h1>Public Building Energy Retrofit Grants &amp; Verified Savings Disclosures</h1>
        <p className="pber-lead">
          Connected project evidence linking energy audits, public funding sanction orders,
          procurement awards, installation &amp; commissioning milestones, and post-retrofit
          measured performance reports. Illustrative multi-state sample disclosures accompany
          curated official Indian government portal references.
        </p>
        <div className="pber-disclaimer" role="note">
          <strong>Important boundary:</strong> {OUT_OF_SCOPE_NOTICE}
        </div>
      </header>

      <div className="pber-controls-bar">
        <button
          type="button"
          className={`pber-btn${lowBandwidth ? ' pber-btn--primary' : ''}`}
          aria-pressed={lowBandwidth}
          onClick={() => setLowBandwidth((prev) => !prev)}
        >
          {lowBandwidth ? 'Low-Bandwidth Mode: ON (Text Brief)' : 'Enable Low-Bandwidth Mode'}
        </button>

        <label className="pber-field" style={{ flexDirection: 'row', alignItems: 'center', gap: '0.45rem' }}>
          <span>Workspace role preview</span>
          <select
            aria-label="Workspace role preview"
            value={activeRole}
            onChange={(e) => setActiveRole(e.target.value)}
          >
            {Object.values(ROLES).map((roleKey) => (
              <option key={roleKey} value={roleKey}>
                {ROLE_LABELS[roleKey]}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          className="pber-btn"
          onClick={() => {
            clearWorkspaceOverlay();
            setOverlay(loadWorkspaceOverlay());
            setLastIngestionReport(null);
            setStatusMessage('Local overlay cleared; restored baseline reference records.');
          }}
        >
          Reset local overlay
        </button>
      </div>

      {errorMessage && (
        <div className="pber-alert" role="alert">
          {errorMessage}
        </div>
      )}
      {statusMessage && (
        <div className="pber-status" role="status">
          {statusMessage}
        </div>
      )}

      <div className="pber-tabs" role="tablist" aria-label="Energy retrofit disclosure sections">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-controls={`panel-${tab.id}`}
            aria-selected={activeTab === tab.id}
            className="pber-tab"
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'disclosures' && (
        <section
          id="panel-disclosures"
          role="tabpanel"
          aria-labelledby="tab-disclosures"
        >
          <div className="pber-panel">
            <h2>Filter projects &amp; evidence stages</h2>
            <div className="pber-filters">
              <label className="pber-field">
                Search building, authority, or ref
                <input
                  ref={searchInputRef}
                  type="search"
                  value={filters.query}
                  onChange={(e) => updateFilter('query', e.target.value)}
                  placeholder="e.g., Pune, MEDA, IPMVP"
                />
              </label>

              <label className="pber-field">
                State / Jurisdiction
                <select
                  value={filters.state}
                  onChange={(e) => updateFilter('state', e.target.value)}
                >
                  <option value="">All states</option>
                  {states.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </label>

              <label className="pber-field">
                Authority
                <select
                  value={filters.authorityId}
                  onChange={(e) => updateFilter('authorityId', e.target.value)}
                >
                  <option value="">All authorities</option>
                  {combinedDataset.authorities.map((authItem) => (
                    <option key={authItem.id} value={authItem.id}>
                      {authItem.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="pber-field">
                Evidence stage
                <select
                  value={filters.documentKind}
                  onChange={(e) => updateFilter('documentKind', e.target.value)}
                >
                  <option value="">All stages</option>
                  {Object.entries(DOCUMENT_KIND_LABELS).map(([kind, label]) => (
                    <option key={kind} value={kind}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="pber-field">
                Source health state
                <select
                  value={filters.healthState}
                  onChange={(e) => updateFilter('healthState', e.target.value)}
                >
                  <option value="">All health states</option>
                  {Object.entries(HEALTH_STATE_LABELS).map(([code, label]) => (
                    <option key={code} value={code}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="pber-field">
                Savings verification
                <select
                  value={filters.savingsState}
                  onChange={(e) => updateFilter('savingsState', e.target.value)}
                >
                  <option value="">All savings states</option>
                  <option value="verified_measured">Verified measured savings</option>
                  <option value="verified_stale">Measured (Stale &gt;90d)</option>
                  <option value="withheld_incomplete">Withheld — incomplete period/method</option>
                  <option value="withheld_conflict">Withheld — conflicting records</option>
                  <option value="no_report">No post-retrofit report yet</option>
                </select>
              </label>

              <label className="pber-field">
                Effective / Verified from
                <input
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) => updateFilter('dateFrom', e.target.value)}
                />
              </label>

              <label className="pber-field">
                Effective / Verified to
                <input
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) => updateFilter('dateTo', e.target.value)}
                />
              </label>
            </div>
            <div className="pber-actions">
              <button type="button" className="pber-btn" onClick={resetFilters}>
                Reset filters
              </button>
              <span role="status">
                Showing {filteredProjects.length} of {allProjects.length} public building retrofit projects
              </span>
            </div>
          </div>

          <div className="pber-kpi-grid">
            <div className="pber-kpi">
              <span className="pber-kpi-label">Projects in view</span>
              <span className="pber-kpi-value">{filteredProjects.length}</span>
            </div>
            <div className="pber-kpi">
              <span className="pber-kpi-label">Verified measured savings</span>
              <span className="pber-kpi-value">
                {filteredProjects.filter((p) => p.measuredSavings.displayAllowed).length}
              </span>
            </div>
            <div className="pber-kpi">
              <span className="pber-kpi-label">Withheld / Missing report</span>
              <span className="pber-kpi-value">
                {filteredProjects.filter((p) => !p.measuredSavings.displayAllowed).length}
              </span>
            </div>
            <div className="pber-kpi">
              <span className="pber-kpi-label">Stale / Conflict / Unavailable</span>
              <span className="pber-kpi-value">
                {filteredProjects.filter((p) =>
                  ['stale', 'conflicting', 'unavailable', 'missing_provenance'].includes(p.overallHealth),
                ).length}
              </span>
            </div>
          </div>

          {lowBandwidth ? (
            <section className="pber-panel" aria-label="Low-bandwidth plain-text disclosure digest">
              <h2>Low-Bandwidth Text Digest</h2>
              <p>
                Compact view omitting expanded visual panels while retaining baseline, period,
                methodology, source URLs, and verification dates.
              </p>
              <pre className="pber-brief">{lowBandwidthBriefText}</pre>
            </section>
          ) : (
            <>
              <section className="pber-panel">
                <div className="pber-table-wrap">
                  <table className="pber-table">
                    <caption>
                      Public Building Energy Retrofit Grants, Projected Audit Estimates &amp; Measured Savings
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Project &amp; Authority</th>
                        <th scope="col">Linked Stages</th>
                        <th scope="col">Projected Savings (Audit)</th>
                        <th scope="col">Measured Savings (Verified Derived)</th>
                        <th scope="col">Source Health</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProjects.map((proj) => (
                        <tr key={proj.id}>
                          <th scope="row">
                            <button
                              type="button"
                              className="pber-btn"
                              onClick={() => setSelectedProjectId(proj.id)}
                            >
                              {proj.title}
                            </button>
                            <div>
                              <small>
                                {proj.state} · {proj.location?.buildingCode} · {proj.authority?.name}
                              </small>
                            </div>
                          </th>
                          <td>
                            <LayerBadge layer={DATA_LAYERS.DERIVED} />
                            {proj.derivedIndicators.linkedStageCount} / {proj.derivedIndicators.totalStages}
                          </td>
                          <td>
                            <LayerBadge layer={DATA_LAYERS.OFFICIAL} />
                            {proj.projectedSavings.available ? (
                              <>
                                <div>
                                  {formatEnergyReading(
                                    proj.projectedSavings.value,
                                    proj.projectedSavings.unit,
                                    proj.location?.floorAreaSqm,
                                  )}{' '}
                                  ({proj.projectedSavings.percent ?? 'N/A'}%)
                                </div>
                                <small>
                                  Ref: {proj.projectedSavings.sourceCitation?.referenceNumber} · Verified{' '}
                                  {proj.projectedSavings.sourceCitation?.lastVerifiedDate || 'Unverified'}
                                </small>
                              </>
                            ) : (
                              <span>Audit projection not reported</span>
                            )}
                          </td>
                          <td>
                            <LayerBadge layer={DATA_LAYERS.DERIVED} />
                            {proj.measuredSavings.displayAllowed ? (
                              <>
                                <div>
                                  <strong>
                                    {formatNumber(proj.measuredSavings.savedKwh, 0)} kWh (
                                    {proj.measuredSavings.savedPct}%)
                                  </strong>
                                  {proj.measuredSavings.isStale && ' [STALE >90d]'}
                                </div>
                                <small>
                                  Period: {proj.measuredSavings.period.from} to{' '}
                                  {proj.measuredSavings.period.to} ({proj.measuredSavings.period.days}d) ·{' '}
                                  {proj.measuredSavings.methodologyLabel}
                                </small>
                              </>
                            ) : (
                              <>
                                <strong>WITHHELD ({proj.measuredSavings.status})</strong>
                                <div>
                                  <small>{proj.measuredSavings.withheldReasons.join(' ')}</small>
                                </div>
                              </>
                            )}
                          </td>
                          <td>
                            <HealthBadge state={proj.overallHealth} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {selectedProject && (
                <article className="pber-card" aria-labelledby="selected-project-heading">
                  <header>
                    <HealthBadge state={selectedProject.overallHealth} />
                    {selectedProject.isIllustrative && (
                      <span className="pber-badge">Illustrative Reference Record</span>
                    )}
                    <h2 id="selected-project-heading">{selectedProject.title}</h2>
                    <p>
                      <strong>Building:</strong> {selectedProject.location?.buildingName} (
                      {selectedProject.location?.buildingCode},{' '}
                      {selectedProject.location?.floorAreaSqm} m²) ·{' '}
                      <strong>Authority:</strong> {selectedProject.authority?.name}
                    </p>
                    <p>
                      <strong>Grant Sanctioned:</strong>{' '}
                      {formatInr(selectedProject.derivedIndicators.totalSanctionedInr)} ·{' '}
                      <strong>Released:</strong>{' '}
                      {formatInr(selectedProject.derivedIndicators.totalReleasedInr)} ·{' '}
                      <strong>Procurement Awarded:</strong>{' '}
                      {formatInr(selectedProject.derivedIndicators.totalAwardedInr)}
                    </p>
                  </header>

                  {selectedProject.conflicts.length > 0 && (
                    <div className="pber-alert" role="region" aria-label="Conflicting official records">
                      <strong>Active Official Record Conflict:</strong>{' '}
                      {selectedProject.conflicts.map((c) => c.reason).join(' ')}
                      <div>
                        Conflicting record kept side-by-side without overwriting:{' '}
                        <span className="pber-mono">
                          {selectedProject.conflicts[0].conflictingRecord?.referenceNumber}
                        </span>{' '}
                        reports{' '}
                        {formatEnergyReading(
                          selectedProject.conflicts[0].conflictingRecord?.measuredConsumption,
                          selectedProject.conflicts[0].conflictingRecord?.energyUnit,
                          selectedProject.location?.floorAreaSqm,
                        )}
                        .
                      </div>
                    </div>
                  )}

                  <h3>5-Stage Connected Evidence Timeline</h3>
                  <ol className="pber-timeline">
                    {selectedProject.timeline.map((step) => (
                      <li
                        key={step.kind}
                        className={`pber-timeline-step${step.present ? '' : ' pber-timeline-step--missing'}`}
                      >
                        <strong>{step.label}</strong>
                        <div>
                          {step.present ? (
                            <>
                              <HealthBadge state={step.healthState} />
                              <div>Status: {step.status}</div>
                              <div>
                                Effective: {step.effectiveFrom || 'Unstated'} to{' '}
                                {step.effectiveTo || 'Open'}
                              </div>
                              <div>Versions archived/current: {step.versionCount}</div>
                            </>
                          ) : (
                            <span>Stage missing from linked disclosures (not proof of fault).</span>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>

                  <h3>Projected vs. Measured Savings Disclosure</h3>
                  <div className="pber-savings-split">
                    <div className="pber-savings-box">
                      <LayerBadge layer={DATA_LAYERS.OFFICIAL} />
                      <h4>Projected Savings (From Energy Audit)</h4>
                      {selectedProject.projectedSavings.available ? (
                        <>
                          <p>
                            {formatEnergyReading(
                              selectedProject.projectedSavings.value,
                              selectedProject.projectedSavings.unit,
                              selectedProject.location?.floorAreaSqm,
                            )}{' '}
                            ({selectedProject.projectedSavings.percent ?? 'N/A'}%)
                          </p>
                          <p>
                            Baseline:{' '}
                            {formatEnergyReading(
                              selectedProject.projectedSavings.baselineConsumption,
                              selectedProject.projectedSavings.baselineUnit,
                              selectedProject.location?.floorAreaSqm,
                            )}
                          </p>
                          <ProvenancePanel
                            citation={selectedProject.projectedSavings.sourceCitation}
                            label="Audit source"
                          />
                        </>
                      ) : (
                        <p>No audit projected savings reported.</p>
                      )}
                    </div>

                    <div className="pber-savings-box">
                      <LayerBadge layer={DATA_LAYERS.DERIVED} />
                      <h4>Measured Savings (Verified Derived Indicator)</h4>
                      {selectedProject.measuredSavings.displayAllowed ? (
                        <>
                          <p>
                            <strong>
                              {formatNumber(selectedProject.measuredSavings.savedKwh, 0)} kWh saved (
                              {selectedProject.measuredSavings.savedPct}%)
                            </strong>
                            {selectedProject.measuredSavings.isStale &&
                              ' — WARNING: Source verification is >90 days stale.'}
                          </p>
                          <p>
                            Baseline:{' '}
                            {formatNumber(selectedProject.measuredSavings.baselineKwh, 0)} kWh →
                            Measured:{' '}
                            {formatNumber(selectedProject.measuredSavings.measuredKwh, 0)} kWh
                          </p>
                          <p>
                            Period: {selectedProject.measuredSavings.period.from} to{' '}
                            {selectedProject.measuredSavings.period.to} (
                            {selectedProject.measuredSavings.period.days} days,{' '}
                            {selectedProject.measuredSavings.period.completeness})
                          </p>
                          <p>
                            Methodology: {selectedProject.measuredSavings.methodologyLabel}
                          </p>
                          <ProvenancePanel
                            citation={selectedProject.measuredSavings.reportCitation}
                            label="Performance report source"
                          />
                        </>
                      ) : (
                        <div className="pber-alert">
                          <strong>Measured savings withheld ({selectedProject.measuredSavings.status}):</strong>
                          <ul>
                            {selectedProject.measuredSavings.withheldReasons.map((reason) => (
                              <li key={reason}>{reason}</li>
                            ))}
                          </ul>
                          {selectedProject.measuredSavings.reportCitation && (
                            <ProvenancePanel
                              citation={selectedProject.measuredSavings.reportCitation}
                              label="Incomplete report source"
                            />
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <h3>Grant, Procurement &amp; Material Claims Provenance</h3>
                  <div className="pber-table-wrap">
                    <table className="pber-table">
                      <caption>Every material claim with linked source document and verification date</caption>
                      <thead>
                        <tr>
                          <th scope="col">Layer</th>
                          <th scope="col">Stage / Claim</th>
                          <th scope="col">Disclosed Value</th>
                          <th scope="col">Last Verified</th>
                          <th scope="col">Source &amp; Version</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedProject.materialClaims.map((claim) => (
                          <tr key={claim.claimId}>
                            <td>
                              <LayerBadge layer={claim.dataLayer} />
                            </td>
                            <th scope="row">{claim.stage}</th>
                            <td>{claim.valueDisplay}</td>
                            <td>
                              {claim.lastVerifiedDate || 'Unverified'}
                              <div>
                                <HealthBadge state={claim.healthState} />
                              </div>
                            </td>
                            <td>
                              <SafePortalLink url={claim.sourceUrl} label={claim.sourceName} />
                              <div className="pber-mono">
                                {claim.referenceNumber} · v{claim.documentVersion}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {selectedProject.byKind[DOCUMENT_KINDS.ENERGY_AUDIT].some(
                    (d) => d.archivedHistory?.length > 0,
                  ) && (
                    <details>
                      <summary>View archived baseline version history</summary>
                      {selectedProject.byKind[DOCUMENT_KINDS.ENERGY_AUDIT].map((doc) =>
                        doc.archivedHistory.map((old) => (
                          <p key={old.id}>
                            v{old.version} ({old.referenceNumber}): Baseline{' '}
                            {formatEnergyReading(old.baselineConsumption, old.energyUnit)} · Checksum{' '}
                            <span className="pber-mono">{old.provenance.checksum}</span>
                          </p>
                        )),
                      )}
                    </details>
                  )}

                  {selectedProject.publicSubmissions.length > 0 && (
                    <div className="pber-card" style={{ marginTop: '0.85rem' }}>
                      <LayerBadge layer={DATA_LAYERS.PUBLIC_SUBMISSION} />
                      <h4>Separated Public Submissions (Unverified)</h4>
                      <ul>
                        {selectedProject.publicSubmissions.map((sub) => (
                          <li key={sub.id}>
                            <strong>{sub.category}</strong> ({sub.submittedAt}): {sub.note}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </article>
              )}
            </>
          )}
        </section>
      )}

      {activeTab === 'sources' && (
        <section id="panel-sources" role="tabpanel" aria-labelledby="tab-sources">
          <div className="pber-panel">
            <h2>Official Portal Directory &amp; Server Source Reviews</h2>
            <p>
              Official portal checks are synced with <span className="pber-mono">{SOURCE_ENDPOINT}</span>.
              Public visitors may flag broken or conflicting links; only server-verified jurisdiction
              admins may publish or withhold catalog records.
            </p>
            <p className="pber-status" role="status">
              Source review service status: {sourceReviews.status || 'loaded'}
            </p>
            <div className="pber-actions">
              <button
                type="button"
                className="pber-btn"
                onClick={sourceReviews.reload}
                disabled={['loading', 'offline'].includes(sourceReviews.status)}
              >
                Refresh source reviews
              </button>
              <label className="pber-field" style={{ flexDirection: 'row', alignItems: 'center', gap: '0.4rem' }}>
                <span>Flag reason</span>
                <select
                  value={sourceReviewReason}
                  onChange={(e) => setSourceReviewReason(e.target.value)}
                >
                  <option value="broken">Broken link</option>
                  <option value="changed">Source changed</option>
                  <option value="conflict">Conflicting information</option>
                  <option value="appeal">Request reconsideration</option>
                </select>
              </label>
            </div>
            <div className="pber-table-wrap">
              <table className="pber-table">
                <caption>Official energy efficiency and procurement discovery portals</caption>
                <thead>
                  <tr>
                    <th scope="col">Portal</th>
                    <th scope="col">Authority &amp; Scope</th>
                    <th scope="col">Review Status</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {SOURCE_DIRECTORY.map((item) => {
                    const rev = sourceReviews.reviews[item.id];
                    return (
                      <tr key={item.id}>
                        <th scope="row">
                          <SafePortalLink url={item.source.url} label={item.source.title} />
                        </th>
                        <td>
                          {item.source.authority}
                          <div>
                            <small>{item.source.scope}</small>
                          </div>
                        </td>
                        <td>
                          {rev ? (
                            <>
                              <strong>{rev.publication}</strong> · checked {rev.checked || 'N/A'} · rev{' '}
                              {rev.revision}
                              {rev.pending?.length > 0 && (
                                <div>Pending flags: {rev.pending.join(', ')}</div>
                              )}
                            </>
                          ) : (
                            <span>Catalog baseline checked {item.source.checked}</span>
                          )}
                        </td>
                        <td>
                          <div className="pber-actions">
                            <button
                              type="button"
                              className="pber-btn"
                              onClick={() => handleServerSourceFlag(item, rev, 'submit')}
                            >
                              Flag source
                            </button>
                            {serverAdmin && (
                              <>
                                <button
                                  type="button"
                                  className="pber-btn pber-btn--primary"
                                  onClick={() => handleServerSourceFlag(item, rev, 'publish')}
                                >
                                  Verify
                                </button>
                                <button
                                  type="button"
                                  className="pber-btn"
                                  onClick={() => handleServerSourceFlag(item, rev, 'withhold')}
                                >
                                  Withhold
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="pber-panel">
            <h2>Local Batch Ingestion, Deduplication &amp; Validation</h2>
            <p>
              Requires Editor or Maintainer role ({ROLE_LABELS[activeRole]} currently active).
              Demonstrates validation, hash deduplication, conflict quarantine, and PII rejection.
            </p>
            <div className="pber-actions">
              <button
                type="button"
                className="pber-btn pber-btn--primary"
                onClick={() => handleRunSampleIngestion('valid_v2')}
              >
                Ingest valid Bengaluru M&amp;V report
              </button>
              <button
                type="button"
                className="pber-btn"
                onClick={() => handleRunSampleIngestion('duplicate_and_conflict')}
              >
                Test duplicate &amp; conflict batch
              </button>
              <button
                type="button"
                className="pber-btn"
                onClick={() => handleRunSampleIngestion('sensitive_pii')}
              >
                Test sensitive PII hold
              </button>
              <label className="pber-btn">
                Import JSON bundle
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleJsonImport}
                  style={{ display: 'none' }}
                />
              </label>
            </div>
            {duplicateLocations.length > 0 && (
              <div className="pber-alert">
                Duplicate building asset warning: {duplicateLocations.length} potential duplicate(s).
              </div>
            )}
            {lastIngestionReport && (
              <pre className="pber-brief">{JSON.stringify(lastIngestionReport, null, 2)}</pre>
            )}
          </div>
        </section>
      )}

      {activeTab === 'moderation' && (
        <section id="panel-moderation" role="tabpanel" aria-labelledby="tab-moderation">
          <div className="pber-panel">
            <h2>Submit Unverified Public Observation</h2>
            <p>
              Public submissions are stored separately from official records and derived savings.
              Do not enter names, phone numbers, email addresses, Aadhaar, PAN, or bank details.
            </p>
            <form className="pber-filters" onSubmit={handlePublicSubmission}>
              <label className="pber-field">
                Project
                <select
                  value={subProjectId}
                  onChange={(e) => setSubProjectId(e.target.value)}
                >
                  {allProjects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="pber-field">
                Observation category
                <select
                  value={subCategory}
                  onChange={(e) => setSubCategory(e.target.value)}
                >
                  <option value="missing_report">Missing post-retrofit report</option>
                  <option value="meter_discrepancy">Meter / noticeboard discrepancy</option>
                  <option value="broken_link">Broken official portal link</option>
                  <option value="commissioning_note">Commissioning progress observation</option>
                  <option value="other">Other public disclosure note</option>
                </select>
              </label>
              <label className="pber-field">
                Observation date
                <input
                  type="date"
                  required
                  value={subDate}
                  onChange={(e) => setSubDate(e.target.value)}
                />
              </label>
              <label className="pber-field" style={{ gridColumn: '1 / -1' }}>
                Public observation note (non-personal)
                <textarea
                  rows={2}
                  required
                  value={subNote}
                  onChange={(e) => setSubNote(e.target.value)}
                  placeholder="Describe the public noticeboard entry or missing document without personal details."
                />
              </label>
              <div>
                <button type="submit" className="pber-btn pber-btn--primary">
                  Save unverified public submission
                </button>
              </div>
            </form>
          </div>

          <div className="pber-panel">
            <h2>Editorial Moderation &amp; Conflict Review Queue</h2>
            <p>
              Active role: <strong>{ROLE_LABELS[activeRole]}</strong>.{' '}
              {hasPermission(activeRole, PERMISSIONS.TRIAGE_MODERATION_ITEM)
                ? 'Authorized to triage queued items.'
                : 'Read-only preview — triage/verification requires Reviewer, Editor, or Maintainer permissions.'}
            </p>
            <div className="pber-table-wrap">
              <table className="pber-table">
                <caption>Moderation queue for conflicting, stale, or sensitive records</caption>
                <thead>
                  <tr>
                    <th scope="col">Item</th>
                    <th scope="col">Category &amp; Status</th>
                    <th scope="col">Summary</th>
                    <th scope="col">Moderation Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {combinedDataset.moderationQueue.map((item) => (
                    <tr key={item.id}>
                      <th scope="row">
                        <span className="pber-mono">{item.id}</span>
                        <div>
                          <small>Updated {item.updatedAt}</small>
                        </div>
                      </th>
                      <td>
                        <strong>{item.category}</strong>
                        <div>Status: {item.status}</div>
                        {item.containsSensitive && (
                          <span className="pber-badge pber-badge--conflicting">Sensitive Hold</span>
                        )}
                      </td>
                      <td>{item.summary}</td>
                      <td>
                        <div className="pber-actions">
                          <button
                            type="button"
                            className="pber-btn"
                            onClick={() =>
                              handleModerationTransition(item.id, 'under_review', {
                                redactionConfirmed: item.containsSensitive,
                              })
                            }
                          >
                            Move to Under Review
                          </button>
                          <button
                            type="button"
                            className="pber-btn"
                            onClick={() => handleModerationTransition(item.id, 'verified_for_update')}
                          >
                            Verify Update
                          </button>
                          <button
                            type="button"
                            className="pber-btn"
                            onClick={() => handleModerationTransition(item.id, 'resolved_applied')}
                          >
                            Resolve Conflict
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {activeTab === 'exports' && (
        <section id="panel-exports" role="tabpanel" aria-labelledby="tab-exports">
          <div className="pber-panel">
            <h2>Public Exports with Source References &amp; Disclaimers</h2>
            <p>
              All exports preserve official source URLs, document versions, checksums,
              last-verified dates, withheld-savings reasons, and the out-of-scope disclaimer. CSV
              cells are neutralized against spreadsheet formula injection.
            </p>
            <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.75rem' }}>
              <input
                type="checkbox"
                checked={includeSubsInExport}
                onChange={(e) => setIncludeSubsInExport(e.target.checked)}
              />
              Include separated unverified public submissions in JSON audit bundle (Editor/Maintainer only)
            </label>
            <div className="pber-actions">
              <button type="button" className="pber-btn pber-btn--primary" onClick={handleExportJson}>
                Download JSON disclosure bundle
              </button>
              <button type="button" className="pber-btn" onClick={handleExportCsv}>
                Download CSV summary
              </button>
              <button type="button" className="pber-btn" onClick={() => window.print()}>
                Print disclosure view
              </button>
            </div>
          </div>

          <div className="pber-panel">
            <h2>Retention, Correction &amp; Update Workflows</h2>
            <ul>
              <li>
                <strong>Immutable version history:</strong> Corrections append an incremented
                document version (`v2`, `v3`) and archive earlier snapshots with `previousChecksum`.
              </li>
              <li>
                <strong>Conflict preservation:</strong> Disagreements between official portals at
                the same version are quarantined side-by-side (`conflict_unresolved`) rather than
                silently overwritten.
              </li>
              <li>
                <strong>90-day verification cadence:</strong> Sources older than 90 days are
                visibly marked stale until re-verified against the primary government portal.
              </li>
              <li>
                <strong>Browser &amp; audit retention:</strong> Local workspace overlays stay on this
                device until cleared; server review audits persist in Firestore with hashed actor
                identifiers and no citizen PII.
              </li>
            </ul>
          </div>
        </section>
      )}
    </main>
  );
}
