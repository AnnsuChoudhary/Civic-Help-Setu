/**
 * @file SafetyMapPortal.jsx
 * @description Public School Transport Route Safety & Service Reliability Coordination Map (#5608).
 * Consolidates public school transport routes, stop accessibility, operator responsibility,
 * verified safety attributes, and official service disruption notices with strict data-layer
 * separation, zero student-level location collection, provenance inspection, RBAC moderation,
 * and low-bandwidth accessibility.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useOptionalAuth } from '../../context/AuthContext.jsx';
import { useSourceReviews } from '../../hooks/useSourceReviews.js';
import { safeHttpUrl } from '../../utils/safeContent.js';
import {
  SOURCE_DIRECTORY,
  createInitialTransportDataset,
  validateSourceDirectory,
} from './catalog.js';
import {
  adaptFlatTransportExtract,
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
  buildLowBandwidthDigest,
  buildRouteCoordinationGraphs,
  exportPublicDirectoryCsv,
  exportPublicDirectoryJson,
  filterRouteGraphs,
} from './routeEngine.js';
import {
  ACCESSIBILITY_FEATURES,
  ACCESSIBILITY_FEATURE_LABELS,
  DATA_LAYERS,
  DATA_LAYER_META,
  DEFAULT_REFERENCE_DATE,
  DOCUMENT_KINDS,
  HEALTH_STATE_LABELS,
  OUT_OF_SCOPE_NOTICE,
  SAFETY_ATTRIBUTE_LABELS,
  SCHEMA_VERSION,
  SERVICE_STATUS_LABELS,
  STUDENT_PRIVACY_NOTICE,
} from './schemas.js';
import {
  clearWorkspaceOverlay,
  loadWorkspaceOverlay,
  saveWorkspaceOverlay,
} from './storage.js';
import './portal.css';

const TABS = [
  { id: 'directory', label: '1. Route & Stop Safety Map' },
  { id: 'sources', label: '2. Ingestion & Source Health' },
  { id: 'moderation', label: '3. Moderation & Public Input' },
  { id: 'exports', label: '4. Exports & Workflows' },
];

const DEFAULT_FILTERS = {
  query: '',
  state: '',
  authorityId: '',
  accessibilityFeature: '',
  operationalStatus: '',
  healthState: '',
  dataLayer: '',
  dateFrom: '',
  dateTo: '',
};

const SOURCE_ENDPOINT = '/api/school-transport-source-reviews';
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
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function SafePortalLink({ url, label }) {
  const safe = safeHttpUrl(url);
  if (!safe) return <span>{label || 'Unavailable source URL'}</span>;
  return (
    <a href={safe} target="_blank" rel="noopener noreferrer">
      {label || safe}
    </a>
  );
}

export default function SafetyMapPortal({ referenceDate = DEFAULT_REFERENCE_DATE }) {
  const auth = useOptionalAuth();
  const serverAdmin = auth?.user?.isClerk && auth.user.role === 'admin' ? auth : null;
  const sourceReviews = useSourceReviews(SOURCE_ENDPOINT, sourceReviewsDirectory);

  const initialDataset = useMemo(() => createInitialTransportDataset(), []);
  const [overlay, setOverlay] = useState(() => loadWorkspaceOverlay());
  const [lowBandwidth, setLowBandwidth] = useState(
    () => overlay.lowBandwidthMode || detectSaveData(),
  );
  const [activeTab, setActiveTab] = useState('directory');
  const [activeRole, setActiveRole] = useState(ROLES.PUBLIC_VIEWER);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [lastIngestionReport, setLastIngestionReport] = useState(null);

  const [selectedRouteId, setSelectedRouteId] = useState(initialDataset.routes[0]?.id || '');
  const [subRouteId, setSubRouteId] = useState(initialDataset.routes[0]?.id || '');
  const [subCategory, setSubCategory] = useState('accessibility_barrier');
  const [subNote, setSubNote] = useState('');
  const [subDate, setSubDate] = useState(referenceDate);
  const [sourceReviewReason, setSourceReviewReason] = useState('broken');
  const [includeSubsInExport, setIncludeSubsInExport] = useState(false);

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

  const { routes: allRoutes } = useMemo(
    () => buildRouteCoordinationGraphs(combinedDataset, referenceDate),
    [combinedDataset, referenceDate],
  );

  const filteredRoutes = useMemo(
    () => filterRouteGraphs(allRoutes, filters),
    [allRoutes, filters],
  );

  const states = useMemo(
    () => [...new Set(allRoutes.map((r) => r.state))].sort((a, b) => a.localeCompare(b, 'en')),
    [allRoutes],
  );

  const authorities = useMemo(
    () =>
      [...combinedDataset.authorities].sort((a, b) => a.name.localeCompare(b.name, 'en')),
    [combinedDataset.authorities],
  );

  const selectedRoute =
    filteredRoutes.find((r) => r.id === selectedRouteId) || filteredRoutes[0] || null;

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
      if (kind === 'valid_disruption') {
        const adapted = adaptFlatTransportExtract({
          id: 'doc-ka-disruption-v1',
          seriesId: 'series-ka-disruption',
          routeId: 'route-ka-blr-02',
          stopIds: ['stop-ka-02'],
          affectedStopIds: ['stop-ka-02'],
          authorityId: 'auth-ka-bmtc-dsel',
          locationId: 'loc-ka-blr-malleshwaram',
          documentKind: DOCUMENT_KINDS.DISRUPTION_NOTICE,
          title: 'BMTC Malleshwaram 18th Cross Road Resurfacing Bay Shift',
          issuer: 'BMTC Operations Control — North Division',
          issuedAt: '2026-12-28T07:15:00+05:30',
          ref_no: 'BMTC/DIV/2026/208-A',
          version: 1,
          status: 'active_disruption',
          published_date: '2026-12-28',
          retrieved_at: '2026-12-28T02:00:00Z',
          last_verified_date: '2026-12-28',
          effective_from: '2026-12-28',
          effective_to: '2027-01-04',
          source_name: 'Karnataka Transport Department Portal',
          source_url: 'https://transport.karnataka.gov.in/',
          summary: 'Boarding shifted 60m east near KPS Pedestrian Gate during BBMP resurfacing.',
          reported_status: 'diverted_notice',
        });
        incomingDocs = [adapted.record];
      } else if (kind === 'duplicate_and_conflict') {
        const dup = combinedDataset.documents.find((d) => d.id === 'doc-ka-charter-v1');
        const conflictingCharter = {
          ...combinedDataset.documents.find((d) => d.id === 'doc-dl-charter-v2'),
          summary: 'Modified conflicting payload reusing v2 without incrementing version.',
        };
        incomingDocs = [dup, conflictingCharter].filter(Boolean);
      } else if (kind === 'student_location_pii') {
        incomingDocs = [
          {
            id: 'doc-dl-bad-student-pii',
            seriesId: 'series-dl-bad-student',
            routeId: 'route-dl-narela-01',
            authorityId: 'auth-dl-dtc-doe',
            locationId: 'loc-dl-narela-ggsss',
            documentKind: DOCUMENT_KINDS.ROUTE_CHARTER,
            title: 'Pickup list Student: Aarav House No: 14B 9876543210',
            referenceNumber: 'BAD/LOC/01',
            version: 1,
            status: 'active_verified',
            effectivePeriod: { effectiveFrom: '2026-12-01', effectiveTo: null },
            studentHomeAddress: 'House 14B, Sector 4, Narela',
            homeCoordinates: '28.8527, 77.0929',
            provenance: {
              sourceName: 'Transport GNCTD',
              sourceUrl: 'https://transport.delhi.gov.in/',
              referenceNumber: 'BAD/LOC/01',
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
      if (result.report.quarantinedConflicts.length > 0 || result.report.quarantinedSensitive.length > 0) {
        const addedMods = result.dataset.moderationQueue.filter(
          (m) => !combinedDataset.moderationQueue.some((e) => e.id === m.id),
        );
        if (addedMods.length > 0) {
          setOverlay((prev) => ({
            ...prev,
            moderationOverrides: [...prev.moderationOverrides, ...addedMods],
          }));
        }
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
      setStatusMessage(
        `Imported JSON batch: ${result.report.acceptedDocuments.length} accepted, ${result.report.rejectedValidation.length} rejected.`,
      );
    } catch (err) {
      setErrorMessage(err.message || 'Unable to parse JSON batch.');
    }
  }

  function handleSubmitPublicObservation(event) {
    event.preventDefault();
    setErrorMessage('');
    setStatusMessage('');
    const result = createPublicSubmission(
      {
        routeId: subRouteId,
        category: subCategory,
        note: subNote,
        submittedAt: subDate,
      },
      combinedDataset.publicSubmissions,
      referenceDate,
    );
    if (result.error) {
      setErrorMessage(result.error);
      return;
    }
    setOverlay((prev) => ({
      ...prev,
      publicSubmissions: [...prev.publicSubmissions, result.submission],
      moderationOverrides: [...prev.moderationOverrides, result.moderationItem],
    }));
    setSubNote('');
    setStatusMessage(
      result.submission.sensitiveDetected
        ? 'Observation redacted and placed on sensitive moderation hold. No student location data stored.'
        : 'Unverified public observation queued separately from official route disclosures.',
    );
  }

  function handleModerationTransition(itemId, nextStatus, redactionConfirmed = false) {
    setErrorMessage('');
    setStatusMessage('');
    const result = transitionModerationItem(combinedDataset.moderationQueue, itemId, nextStatus, {
      role: activeRole,
      referenceDate,
      redactionConfirmed,
      note: `Editorial action (${nextStatus}) by ${ROLE_LABELS[activeRole]}`,
    });
    if (result.error) {
      setErrorMessage(result.error);
      return;
    }
    setOverlay((prev) => {
      const rest = prev.moderationOverrides.filter((m) => m.id !== itemId);
      return { ...prev, moderationOverrides: [...rest, result.item] };
    });
    setStatusMessage(`Moderation item "${itemId}" moved to "${nextStatus}".`);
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
      setStatusMessage(`Source review updated for ${record.id} (${action}).`);
    } catch (err) {
      setErrorMessage(err.message || 'Unable to update source review.');
    }
  }

  function handleResetLocalOverlay() {
    clearWorkspaceOverlay();
    setOverlay({
      schemaVersion: SCHEMA_VERSION,
      lowBandwidthMode: false,
      extraDocuments: [],
      publicSubmissions: [],
      moderationOverrides: [],
    });
    setLowBandwidth(false);
    setStatusMessage('Local workspace overlay cleared.');
    setErrorMessage('');
  }

  const canViewQueue = hasPermission(activeRole, PERMISSIONS.VIEW_MODERATION_QUEUE);

  return (
    <div className={`stsm-page${lowBandwidth ? ' stsm-low-bandwidth' : ''}`}>
      <header className="stsm-hero">
        <p className="stsm-eyebrow">
          Civic Help Setu · School Transport Coordination · Schema v{SCHEMA_VERSION}
        </p>
        <h1>Public School Transport Route Safety &amp; Service Reliability Coordination Map</h1>
        <p className="stsm-lead">
          Consolidated directory of publicly operated and publicly documented school transport
          routes, stop accessibility attributes, operator responsibility splits, safety disclosures,
          and dated authority disruption notices.
        </p>
        <div className="stsm-disclaimer" role="note">
          {OUT_OF_SCOPE_NOTICE}
        </div>
        <div className="stsm-privacy-banner" role="note">
          {STUDENT_PRIVACY_NOTICE}
        </div>
      </header>

      <div className="stsm-controls-bar">
        <button
          type="button"
          className="stsm-btn"
          aria-pressed={lowBandwidth}
          onClick={() => setLowBandwidth((v) => !v)}
        >
          {lowBandwidth ? 'Disable Low-Bandwidth Mode' : 'Enable Low-Bandwidth Mode'}
        </button>

        <label className="stsm-field" style={{ flexDirection: 'row', alignItems: 'center', gap: '0.5rem' }}>
          <span>Workspace role preview</span>
          <select
            aria-label="Workspace role preview"
            value={activeRole}
            onChange={(e) => setActiveRole(e.target.value)}
          >
            {Object.entries(ROLE_LABELS).map(([roleId, label]) => (
              <option key={roleId} value={roleId}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <span className="stsm-badge stsm-badge-official">
          {DATA_LAYER_META[DATA_LAYERS.OFFICIAL].shortLabel}
        </span>
        <span className="stsm-badge stsm-badge-derived">
          {DATA_LAYER_META[DATA_LAYERS.DERIVED].shortLabel}
        </span>
        <span className="stsm-badge stsm-badge-public">
          {DATA_LAYER_META[DATA_LAYERS.PUBLIC_SUBMISSION].shortLabel}
        </span>
      </div>

      {statusMessage && (
        <div className="stsm-status" role="status" aria-live="polite">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div className="stsm-alert" role="alert">
          {errorMessage}
        </div>
      )}

      <div className="stsm-tabs" role="tablist" aria-label="School transport coordination sections">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            id={`tab-${tab.id}`}
            type="button"
            role="tab"
            className="stsm-tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`panel-${tab.id}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'directory' && (
        <section id="panel-directory" role="tabpanel" aria-labelledby="tab-directory">
          <div className="stsm-panel">
            <h2>Filter School Transport Routes, Stops &amp; Notices</h2>
            <div className="stsm-filters-grid">
              <label className="stsm-field">
                <span>Search route, school, stop, or notice</span>
                <input
                  ref={searchInputRef}
                  type="search"
                  value={filters.query}
                  placeholder="e.g. DL-SCH-104, Narela, ramp, PMPML"
                  onChange={(e) => updateFilter('query', e.target.value)}
                />
              </label>

              <label className="stsm-field">
                <span>State / Jurisdiction</span>
                <select
                  aria-label="State / Jurisdiction"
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

              <label className="stsm-field">
                <span>Authority / Operator</span>
                <select
                  aria-label="Authority / Operator"
                  value={filters.authorityId}
                  onChange={(e) => updateFilter('authorityId', e.target.value)}
                >
                  <option value="">All authorities</option>
                  {authorities.map((authItem) => (
                    <option key={authItem.id} value={authItem.id}>
                      {authItem.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="stsm-field">
                <span>Data layer</span>
                <select
                  aria-label="Data layer"
                  value={filters.dataLayer}
                  onChange={(e) => updateFilter('dataLayer', e.target.value)}
                >
                  <option value="">All data layers</option>
                  {Object.values(DATA_LAYER_META).map((meta) => (
                    <option key={meta.id} value={meta.id}>
                      {meta.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="stsm-field">
                <span>Stop accessibility feature</span>
                <select
                  aria-label="Stop accessibility feature"
                  value={filters.accessibilityFeature}
                  onChange={(e) => updateFilter('accessibilityFeature', e.target.value)}
                >
                  <option value="">Any accessibility attribute</option>
                  {ACCESSIBILITY_FEATURES.map((feat) => (
                    <option key={feat} value={feat}>
                      {ACCESSIBILITY_FEATURE_LABELS[feat]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="stsm-field">
                <span>Service status</span>
                <select
                  aria-label="Service status"
                  value={filters.operationalStatus}
                  onChange={(e) => updateFilter('operationalStatus', e.target.value)}
                >
                  <option value="">All operational statuses</option>
                  {Object.entries(SERVICE_STATUS_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="stsm-field">
                <span>Source health</span>
                <select
                  aria-label="Source health"
                  value={filters.healthState}
                  onChange={(e) => updateFilter('healthState', e.target.value)}
                >
                  <option value="">All health states</option>
                  {Object.entries(HEALTH_STATE_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="stsm-field">
                <span>Effective from</span>
                <input
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) => updateFilter('dateFrom', e.target.value)}
                />
              </label>

              <label className="stsm-field">
                <span>Effective to</span>
                <input
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) => updateFilter('dateTo', e.target.value)}
                />
              </label>
            </div>
            <div className="stsm-actions">
              <button type="button" className="stsm-btn" onClick={resetFilters}>
                Reset filters
              </button>
              <span aria-live="polite">
                Showing {filteredRoutes.length} of {allRoutes.length} school transport routes
              </span>
            </div>
          </div>

          {lowBandwidth ? (
            <div className="stsm-panel">
              <h2>Low-Bandwidth Text Digest</h2>
              <p>
                Compact plain-text view designed for slow mobile connections (Save-Data compatible).
              </p>
              <pre className="stsm-digest-pre">
                {buildLowBandwidthDigest(filteredRoutes, referenceDate)}
              </pre>
            </div>
          ) : (
            <>
              <div className="stsm-panel">
                <div className="stsm-table-wrap">
                  <table className="stsm-table">
                    <caption>
                      Public School Transport Routes, Operator Responsibility, Derived Stop Coverage
                      &amp; Official Disruption Notices
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Route &amp; Corridor</th>
                        <th scope="col">Operator Responsibility (Official)</th>
                        <th scope="col">Service Status &amp; Disruptions</th>
                        <th scope="col">Derived Stop Accessibility</th>
                        <th scope="col">Source Health &amp; Last Verified</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRoutes.length === 0 ? (
                        <tr>
                          <td colSpan={5}>
                            No school transport routes match the selected filters. Reset filters to
                            inspect all documented corridors.
                          </td>
                        </tr>
                      ) : (
                        filteredRoutes.map((route) => (
                          <tr key={route.id}>
                            <th scope="row">
                              <div>
                                <span className="stsm-mono">{route.routeCode}</span> ·{' '}
                                {route.routeName}
                              </div>
                              <div
                                className="stsm-lead"
                                style={{ fontSize: '0.82rem', margin: '0.2rem 0 0' }}
                              >
                                {route.state} · {route.district} · {route.campusCode}
                              </div>
                              <button
                                type="button"
                                className="stsm-btn"
                                style={{ marginTop: '0.35rem' }}
                                onClick={() => setSelectedRouteId(route.id)}
                              >
                                Inspect {route.routeCode} ({route.lastVerifiedDate || 'MISSING'})
                              </button>
                            </th>
                            <td>
                              <span className="stsm-badge stsm-badge-official">Official</span>
                              <div>
                                <strong>{route.operatorName}</strong>
                              </div>
                              <div style={{ fontSize: '0.84rem' }}>
                                {route.operatorResponsibility}
                              </div>
                              <div style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>
                                Helpline: {route.helplineContact}
                              </div>
                            </td>
                            <td>
                              <div>{route.operationalStatusLabel}</div>
                              {route.disruptionNotices.length > 0 ? (
                                route.disruptionNotices.map((n) => (
                                  <div
                                    key={n.id}
                                    style={{ fontSize: '0.82rem', marginTop: '0.35rem' }}
                                  >
                                    <strong>{n.title}</strong>
                                    <div>Issuer: {n.issuer}</div>
                                    <div>
                                      Timestamp: <span className="stsm-mono">{n.issuedAt}</span>
                                    </div>
                                  </div>
                                ))
                              ) : (
                                <div style={{ fontSize: '0.82rem' }}>
                                  No active disruption notice
                                </div>
                              )}
                            </td>
                            <td>
                              <span className="stsm-badge stsm-badge-derived">Derived</span>
                              {route.derivedReliability.displayAllowed ? (
                                <div>
                                  {route.derivedReliability.accessibilityCoveragePct}% accessible (
                                  {route.derivedReliability.verifiedAccessibleStops}/
                                  {route.derivedReliability.totalStops} stops)
                                </div>
                              ) : (
                                <div>
                                  <strong>WITHHELD</strong> —{' '}
                                  {route.derivedReliability.withheldReasons.join(' ')}
                                </div>
                              )}
                            </td>
                            <td>
                              <span className={`stsm-badge stsm-badge-${route.health.state}`}>
                                {HEALTH_STATE_LABELS[route.health.state] || route.health.state}
                              </span>
                              <div>
                                Last verified:{' '}
                                <span className="stsm-mono">
                                  {route.lastVerifiedDate || 'MISSING'}
                                </span>
                              </div>
                              <div style={{ fontSize: '0.8rem' }}>
                                {route.health.reasons.join(' ')}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {selectedRoute && (
                <div className="stsm-split">
                  <div className="stsm-panel">
                    <h2>
                      Corridor Stop Map &amp; Safety Attributes: {selectedRoute.routeCode}
                    </h2>
                    <p>
                      Authority: <strong>{selectedRoute.authorityName}</strong> (
                      <SafePortalLink
                        url={selectedRoute.authorityPortalUrl}
                        label="Official Portal"
                      />
                      )
                    </p>
                    <p>
                      <strong>Schedule:</strong> {selectedRoute.scheduleSummary}
                    </p>
                    <h3>Verified Safety Attributes</h3>
                    <ul>
                      {(selectedRoute.safetyAttributes || []).length > 0 ? (
                        selectedRoute.safetyAttributes.map((attr) => (
                          <li key={attr}>{SAFETY_ATTRIBUTE_LABELS[attr] || attr}</li>
                        ))
                      ) : (
                        <li>No verified safety attributes available.</li>
                      )}
                    </ul>
                    <h3>Public Boarding Stops (Ordered Sequence)</h3>
                    <ol className="stsm-corridor-list">
                      {selectedRoute.stops.map((stop) => (
                        <li key={stop.id} className="stsm-corridor-step">
                          <div>
                            <strong>
                              #{stop.sequenceOrder} {stop.stopName}
                            </strong>{' '}
                            (<span className="stsm-mono">{stop.stopCode}</span>)
                          </div>
                          <div>
                            Accessibility: <strong>{stop.accessibilityState}</strong>
                            {stop.accessibilityFeatures.length > 0
                              ? ` — ${stop.accessibilityFeatures
                                  .map((f) => ACCESSIBILITY_FEATURE_LABELS[f] || f)
                                  .join(', ')}`
                              : ' — Missing / unverified accessibility audit'}
                          </div>
                          <div style={{ fontSize: '0.85rem' }}>{stop.disruptionNote}</div>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="stsm-panel">
                    <h2>Notice Timeline &amp; Provenance Inspector</h2>
                    {selectedRoute.conflicts.length > 0 && (
                      <div className="stsm-alert" role="alert">
                        <strong>Conflicting Official Disclosures Flagged Side-by-Side:</strong>{' '}
                        {selectedRoute.conflicts.map((c) => c.summary).join(' ')}
                      </div>
                    )}
                    <ul className="stsm-timeline">
                      {selectedRoute.timelineEvents.map((ev) => (
                        <li key={`${ev.id}-${ev.version}`} className="stsm-timeline-item">
                          <div>
                            <span className="stsm-badge stsm-badge-official">
                              {ev.kindLabel} · v{ev.version}
                            </span>
                            <strong>{ev.title}</strong>
                          </div>
                          <div style={{ fontSize: '0.85rem' }}>
                            Issuer: <strong>{ev.issuer}</strong>
                          </div>
                          <div style={{ fontSize: '0.83rem' }}>
                            Issued: <span className="stsm-mono">{ev.issuedAt}</span> · Retrieved:{' '}
                            <span className="stsm-mono">{ev.retrievedAt}</span> · Verified:{' '}
                            <span className="stsm-mono">{ev.lastVerifiedDate || 'MISSING'}</span>
                          </div>
                          <div style={{ fontSize: '0.82rem' }}>
                            Effective: {ev.effectivePeriod?.effectiveFrom || 'N/A'} to{' '}
                            {ev.effectivePeriod?.effectiveTo || 'Open'} · Checksum:{' '}
                            <span className="stsm-mono">{ev.checksum}</span>
                          </div>
                          <div>
                            <SafePortalLink url={ev.sourceUrl} label={ev.sourceUrl} />
                          </div>
                        </li>
                      ))}
                    </ul>
                    {selectedRoute.publicObservations.length > 0 && (
                      <>
                        <h3>Unverified Public Observations</h3>
                        <ul>
                          {selectedRoute.publicObservations.map((obs) => (
                            <li key={obs.id}>
                              <span className="stsm-badge stsm-badge-public">
                                Public Submission (Unverified)
                              </span>
                              {obs.submittedAt}: {obs.note}
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      )}

      {activeTab === 'sources' && (
        <section id="panel-sources" role="tabpanel" aria-labelledby="tab-sources">
          <div className="stsm-panel">
            <h2>Ingestion Validation, Deduplication &amp; Student-Location Privacy Gate</h2>
            <p>
              Editor or Maintainer role is required for batch ingestion. Incoming payloads validate
              calendar dates, record linkage, checksums, and zero student-level location fields.
            </p>
            <div className="stsm-actions">
              <button
                type="button"
                className="stsm-btn stsm-btn-primary"
                onClick={() => handleRunSampleIngestion('valid_disruption')}
              >
                Ingest valid Bengaluru diversion notice
              </button>
              <button
                type="button"
                className="stsm-btn"
                onClick={() => handleRunSampleIngestion('duplicate_and_conflict')}
              >
                Test duplicate &amp; version-collision batch
              </button>
              <button
                type="button"
                className="stsm-btn"
                onClick={() => handleRunSampleIngestion('student_location_pii')}
              >
                Test student-location PII quarantine
              </button>
              <label className="stsm-btn" style={{ display: 'inline-flex', alignItems: 'center' }}>
                <span>Import JSON batch</span>
                <input
                  type="file"
                  accept="application/json"
                  onChange={handleJsonImport}
                  style={{ display: 'none' }}
                />
              </label>
            </div>
            {lastIngestionReport && (
              <div className="stsm-card">
                <h3>Last Ingestion Report</h3>
                <p>
                  Accepted: {lastIngestionReport.acceptedDocuments.length} · Deduplicated:{' '}
                  {lastIngestionReport.duplicatesSkipped.length} · Conflicts quarantined:{' '}
                  {lastIngestionReport.quarantinedConflicts.length} · Sensitive holds:{' '}
                  {lastIngestionReport.quarantinedSensitive.length} · Rejected:{' '}
                  {lastIngestionReport.rejectedValidation.length}
                </p>
              </div>
            )}
          </div>

          <div className="stsm-panel">
            <h2>Official Transport Portal Directory &amp; Server Source Reviews</h2>
            <p>
              Synced with <span className="stsm-mono">{SOURCE_ENDPOINT}</span>. Service status:{' '}
              <strong>{sourceReviews.status || 'loaded'}</strong>
            </p>
            <div className="stsm-actions">
              <button
                type="button"
                className="stsm-btn"
                onClick={sourceReviews.reload}
                disabled={['loading', 'offline'].includes(sourceReviews.status)}
              >
                Refresh source reviews
              </button>
              <label className="stsm-field" style={{ flexDirection: 'row', alignItems: 'center', gap: '0.4rem' }}>
                <span>Flag reason</span>
                <select
                  aria-label="Flag reason"
                  value={sourceReviewReason}
                  onChange={(e) => setSourceReviewReason(e.target.value)}
                >
                  <option value="broken">broken</option>
                  <option value="changed">changed</option>
                  <option value="conflict">conflict</option>
                  <option value="appeal">appeal</option>
                </select>
              </label>
            </div>
            <div className="stsm-table-wrap">
              <table className="stsm-table">
                <caption>Official School Transport &amp; Road Safety Source Directory</caption>
                <thead>
                  <tr>
                    <th scope="col">Authority &amp; Portal</th>
                    <th scope="col">Jurisdiction</th>
                    <th scope="col">Last Checked</th>
                    <th scope="col">Server Review State</th>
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
                        <td>{item.jurisdiction}</td>
                        <td className="stsm-mono">{item.source.checked}</td>
                        <td>
                          {rev
                            ? `${rev.publication} (rev ${rev.revision}, pending: ${rev.pending.join(', ') || 'none'})`
                            : 'Bundled catalog metadata'}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="stsm-btn"
                            onClick={() => handleServerSourceFlag(item, rev, 'submit')}
                          >
                            Flag source
                          </button>
                          {serverAdmin && (
                            <button
                              type="button"
                              className="stsm-btn"
                              style={{ marginLeft: '0.35rem' }}
                              onClick={() => handleServerSourceFlag(item, rev, 'publish')}
                            >
                              Verify (Admin)
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {activeTab === 'moderation' && (
        <section id="panel-moderation" role="tabpanel" aria-labelledby="tab-moderation">
          <div className="stsm-panel">
            <h2>Submit Unverified Route / Stop Observation</h2>
            <p>
              Public submissions are stored strictly outside official records. Never include
              student names, home addresses, roll numbers, or phone numbers; personal details are
              automatically redacted and placed on hold.
            </p>
            <form onSubmit={handleSubmitPublicObservation} className="stsm-filters-grid">
              <label className="stsm-field">
                <span>Route</span>
                <select value={subRouteId} onChange={(e) => setSubRouteId(e.target.value)}>
                  {allRoutes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.routeCode} — {r.routeName}
                    </option>
                  ))}
                </select>
              </label>

              <label className="stsm-field">
                <span>Observation category</span>
                <select value={subCategory} onChange={(e) => setSubCategory(e.target.value)}>
                  <option value="accessibility_barrier">Public stop accessibility barrier</option>
                  <option value="unposted_diversion">Unposted road diversion at public stop</option>
                  <option value="missing_stop_signage">Missing stop signage or bay marking</option>
                  <option value="schedule_mismatch">Published timetable mismatch</option>
                  <option value="broken_source_link">Broken official notice link</option>
                  <option value="other">Other route safety observation</option>
                </select>
              </label>

              <label className="stsm-field">
                <span>Observed date</span>
                <input
                  type="date"
                  value={subDate}
                  onChange={(e) => setSubDate(e.target.value)}
                />
              </label>

              <label className="stsm-field" style={{ gridColumn: '1 / -1' }}>
                <span>Public observation note (no student-level data)</span>
                <textarea
                  rows={3}
                  value={subNote}
                  placeholder="Describe only public stop infrastructure, signage, or official notice discrepancies..."
                  onChange={(e) => setSubNote(e.target.value)}
                />
              </label>

              <div className="stsm-actions">
                <button type="submit" className="stsm-btn stsm-btn-primary">
                  Save unverified public observation
                </button>
              </div>
            </form>
          </div>

          <div className="stsm-panel">
            <h2>Editorial &amp; Conflict Moderation Queue</h2>
            <p>
              Viewing queue requires Contributor+ role; triaging and verifying require Reviewer or
              Editor permissions. Sensitive records cannot be verified until redaction is confirmed.
            </p>
            {!canViewQueue && (
              <p className="stsm-disclaimer">
                Preview notice: Public Viewers cannot view internal queue privileges in production;
                buttons below demonstrate RBAC boundary enforcement.
              </p>
            )}
            <div className="stsm-table-wrap">
              <table className="stsm-table">
                <caption>Conflicting, Stale, Unavailable &amp; Sensitive Moderation Items</caption>
                <thead>
                  <tr>
                    <th scope="col">Item &amp; Category</th>
                    <th scope="col">Status</th>
                    <th scope="col">Summary</th>
                    <th scope="col">Moderation Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {combinedDataset.moderationQueue.map((item) => (
                    <tr key={item.id}>
                      <th scope="row">
                        <div className="stsm-mono">{item.id}</div>
                        <div>{item.category}</div>
                      </th>
                      <td>
                        <strong>{item.status}</strong>
                        {item.containsSensitive && (
                          <div className="stsm-badge stsm-badge-conflicting">Sensitive Hold</div>
                        )}
                      </td>
                      <td>{item.summary}</td>
                      <td>
                        <div className="stsm-actions">
                          <button
                            type="button"
                            className="stsm-btn"
                            onClick={() =>
                              handleModerationTransition(
                                item.id,
                                'under_review',
                                item.containsSensitive,
                              )
                            }
                          >
                            Move to Under Review
                          </button>
                          <button
                            type="button"
                            className="stsm-btn"
                            onClick={() => handleModerationTransition(item.id, 'verified_for_update')}
                          >
                            Verify for Update
                          </button>
                          <button
                            type="button"
                            className="stsm-btn"
                            onClick={() => handleModerationTransition(item.id, 'rejected')}
                          >
                            Reject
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
          <div className="stsm-panel">
            <h2>Public Exports (Provenance &amp; Disclaimers Preserved)</h2>
            <p>
              All exports strip forbidden student-location/PII fields, preserve official source URLs,
              document versions, checksums, last-verified dates, and embed non-certification
              disclaimers.
            </p>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <input
                type="checkbox"
                checked={includeSubsInExport}
                onChange={(e) => setIncludeSubsInExport(e.target.checked)}
              />
              <span>Include unverified public submissions (explicitly marked unverified)</span>
            </label>
            <div className="stsm-actions">
              <button
                type="button"
                className="stsm-btn stsm-btn-primary"
                onClick={() =>
                  downloadBlob(
                    'school-transport-safety-directory.json',
                    exportPublicDirectoryJson(filteredRoutes, combinedDataset.publicSubmissions, {
                      referenceDate,
                      includePublicSubmissions: includeSubsInExport,
                    }),
                    'application/json',
                  )
                }
              >
                Download JSON directory bundle
              </button>
              <button
                type="button"
                className="stsm-btn"
                onClick={() =>
                  downloadBlob(
                    'school-transport-safety-directory.csv',
                    exportPublicDirectoryCsv(filteredRoutes, referenceDate),
                    'text/csv;charset=utf-8',
                  )
                }
              >
                Download CSV summary
              </button>
              <button type="button" className="stsm-btn" onClick={handleResetLocalOverlay}>
                Reset local overlay
              </button>
            </div>
          </div>

          <div className="stsm-panel">
            <h2>Retention, Correction &amp; Update Workflows</h2>
            <ul>
              <li>
                <strong>Immutable Document Retention:</strong> Superseding a route charter or notice
                increments <span className="stsm-mono">version</span>, sets{' '}
                <span className="stsm-mono">previousChecksum</span>, and archives the prior snapshot
                inside <span className="stsm-mono">archivedHistory[]</span> rather than overwriting
                historical notices.
              </li>
              <li>
                <strong>Correction &amp; Conflict Workflow:</strong> Conflicting official disclosures
                are displayed side-by-side and queued under{' '}
                <span className="stsm-mono">conflict_unresolved</span> until an editor verifies an
                official corrigendum. Public observations never mutate official records directly.
              </li>
              <li>
                <strong>Update Cadence &amp; Source Health:</strong> Disruption notices are verified
                on publication; charters &amp; fitness audits are checked at least every 90 days;
                stale (&gt;90d) and HTTP-unavailable endpoints automatically withhold derived
                reliability summaries.
              </li>
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
