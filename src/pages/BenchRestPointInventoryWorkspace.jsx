/**
 * src/pages/BenchRestPointInventoryWorkspace.jsx
 *
 * Municipal Public Bench and Rest-Point Accessibility Inventory (#3610).
 * - Public walking-corridor benches & rest points only (private seating excluded).
 * - Tracks seating condition, shade, step-free approach, verification dates & confidence.
 * - Supports anonymous defect reports and new public corridor observations.
 * - Minimizes personal data and provides correction & deletion of stored user items.
 * - Exports anonymized ward-level accessibility observations as CSV or JSON.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BENCH_OWNERSHIP_TYPES,
  DEFECT_CATEGORIES,
  DEFECT_SEVERITIES,
  SEATING_CONDITIONS,
  SHADE_STATUSES,
  STEP_FREE_OPTIONS,
} from '../data/benchRestPointSeed.js';
import {
  BenchInventoryError,
  buildWardAccessibilitySummary,
  createBenchInventoryStore,
  exportWardObservationsCsv,
  exportWardObservationsJson,
  filterRestPoints,
} from '../services/benchRestPointService.js';
import { safeHttpUrl } from '../utils/safeContent.js';
import './BenchRestPointInventoryWorkspace.css';

const labelFromList = (list, id) => {
  const match = list.find((entry) => entry.id === id);
  return match ? match.label : 'Unknown / Unverified';
};

const CONFIDENCE_CLASS = {
  high: 'brp-badge-high',
  medium: 'brp-badge-medium',
  low: 'brp-badge-low',
  unverified: 'brp-badge-unverified',
};

const INITIAL_OBSERVATION_FORM = {
  ward: '',
  corridorName: '',
  landmark: '',
  jurisdiction: '',
  ownershipType: 'public_municipal',
  seatingCondition: 'unknown',
  shadeStatus: 'unknown',
  stepFreeApproach: 'unknown',
  officialSourceLabel: '',
  officialSourceUrl: '',
  verificationDate: '',
  notes: '',
};

const INITIAL_DEFECT_FORM = {
  restPointId: '',
  category: 'broken_seating',
  severity: 'medium',
  observedCondition: 'unknown',
  observedShade: 'unknown',
  observedStepFree: 'unknown',
  description: '',
};

export default function BenchRestPointInventoryWorkspace({
  store: injectedStore = null,
  loadInventory = null,
} = {}) {
  const [store] = useState(() => injectedStore || createBenchInventoryStore());
  const [phase, setPhase] = useState(() => (loadInventory ? 'loading' : 'ready'));
  const [loadError, setLoadError] = useState('');
  const [restPoints, setRestPoints] = useState(() => (loadInventory ? [] : store.listRestPoints()));
  const [defectReports, setDefectReports] = useState(() =>
    loadInventory ? [] : store.listDefectReports()
  );
  const [userObservations, setUserObservations] = useState(() =>
    loadInventory ? [] : store.listUserObservations()
  );

  const [filters, setFilters] = useState({
    ward: 'all',
    query: '',
    condition: 'all',
    shade: 'all',
    stepFree: 'all',
    confidence: 'all',
  });
  const [viewMode, setViewMode] = useState('cards');

  const [obsForm, setObsForm] = useState(INITIAL_OBSERVATION_FORM);
  const [editingObsId, setEditingObsId] = useState(null);
  const [obsErrors, setObsErrors] = useState([]);

  const [defectForm, setDefectForm] = useState(() => ({
    ...INITIAL_DEFECT_FORM,
    restPointId: restPoints[0]?.id || '',
  }));
  const [editingDefectId, setEditingDefectId] = useState(null);
  const [defectErrors, setDefectErrors] = useState([]);

  const [statusMessage, setStatusMessage] = useState('');
  const [exportPreview, setExportPreview] = useState({ format: '', content: '' });

  const defectSelectRef = useRef(null);
  const obsWardRef = useRef(null);

  const refreshFromStore = useCallback(() => {
    const nextPoints = store.listRestPoints();
    const nextReports = store.listDefectReports();
    const nextUserObs = store.listUserObservations();
    setRestPoints(nextPoints);
    setDefectReports(nextReports);
    setUserObservations(nextUserObs);
    setDefectForm((prev) => ({
      ...prev,
      restPointId:
        prev.restPointId && nextPoints.some((rp) => rp.id === prev.restPointId)
          ? prev.restPointId
          : nextPoints[0]?.id || '',
    }));
  }, [store]);

  const runLoad = useCallback(async () => {
    if (!loadInventory) {
      try {
        refreshFromStore();
        setLoadError('');
        setPhase('ready');
      } catch (err) {
        setLoadError(err?.message || 'Unable to load public bench inventory.');
        setPhase('error');
      }
      return;
    }

    setPhase('loading');
    setLoadError('');
    try {
      await loadInventory();
      refreshFromStore();
      setPhase('ready');
    } catch (err) {
      setLoadError(err?.message || 'Unable to load public bench inventory.');
      setPhase('error');
    }
  }, [loadInventory, refreshFromStore]);

  useEffect(() => {
    if (!loadInventory) return undefined;
    let active = true;
    (async () => {
      try {
        await loadInventory();
        if (!active) return;
        refreshFromStore();
        setPhase('ready');
      } catch (err) {
        if (!active) return;
        setLoadError(err?.message || 'Unable to load public bench inventory.');
        setPhase('error');
      }
    })();
    return () => {
      active = false;
    };
  }, [loadInventory, refreshFromStore]);

  const wardOptions = useMemo(() => {
    const set = new Set(restPoints.map((rp) => rp.ward).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [restPoints]);

  const filteredPoints = useMemo(() => filterRestPoints(restPoints, filters), [restPoints, filters]);

  const wardSummary = useMemo(
    () => buildWardAccessibilitySummary(restPoints, defectReports),
    [restPoints, defectReports]
  );

  const reportCountByPoint = useMemo(() => {
    const counts = new Map();
    for (const rep of defectReports) {
      counts.set(rep.restPointId, (counts.get(rep.restPointId) || 0) + 1);
    }
    return counts;
  }, [defectReports]);

  const handleResetFilters = () => {
    setFilters({
      ward: 'all',
      query: '',
      condition: 'all',
      shade: 'all',
      stepFree: 'all',
      confidence: 'all',
    });
    setStatusMessage('Filters reset to show all public walking-corridor rest points.');
  };

  const handleObservationSubmit = (event) => {
    event.preventDefault();
    setObsErrors([]);
    try {
      if (editingObsId) {
        store.updateObservation(editingObsId, obsForm);
        setStatusMessage('Stored public corridor observation updated.');
        setEditingObsId(null);
      } else {
        store.addObservation(obsForm);
        setStatusMessage('Public corridor rest-point observation added locally.');
      }
      setObsForm(INITIAL_OBSERVATION_FORM);
      refreshFromStore();
    } catch (err) {
      const details =
        err instanceof BenchInventoryError && err.details.length
          ? err.details
          : [err?.message || 'Could not save public rest-point observation.'];
      setObsErrors(details);
    }
  };

  const handleDefectSubmit = (event) => {
    event.preventDefault();
    setDefectErrors([]);
    try {
      if (editingDefectId) {
        store.updateDefectReport(editingDefectId, defectForm);
        setStatusMessage('Stored defect report updated.');
        setEditingDefectId(null);
      } else {
        store.submitDefectReport(defectForm);
        setStatusMessage(
          'Defect report recorded locally as unverified. No personal contact data was stored.'
        );
      }
      setDefectForm((prev) => ({
        ...INITIAL_DEFECT_FORM,
        restPointId: prev.restPointId || restPoints[0]?.id || '',
      }));
      refreshFromStore();
    } catch (err) {
      const details =
        err instanceof BenchInventoryError && err.details.length
          ? err.details
          : [err?.message || 'Could not submit defect report.'];
      setDefectErrors(details);
    }
  };

  const handleStartReportForPoint = (pointId) => {
    setEditingDefectId(null);
    setDefectErrors([]);
    setDefectForm((prev) => ({
      ...prev,
      restPointId: pointId,
    }));
    setStatusMessage('Selected rest point in the defect reporting form below.');
    defectSelectRef.current?.focus();
  };

  const handleEditObservation = (obs) => {
    setEditingObsId(obs.id);
    setObsErrors([]);
    setObsForm({
      ward: obs.ward || '',
      corridorName: obs.corridorName || '',
      landmark: obs.landmark || '',
      jurisdiction:
        obs.jurisdiction === 'Unknown / Unverified jurisdiction' ? '' : obs.jurisdiction || '',
      ownershipType: obs.ownershipType || 'public_municipal',
      seatingCondition: obs.seatingCondition || 'unknown',
      shadeStatus: obs.shadeStatus || 'unknown',
      stepFreeApproach: obs.stepFreeApproach || 'unknown',
      officialSourceLabel:
        obs.officialSourceLabel === 'Unverified — no official source recorded'
          ? ''
          : obs.officialSourceLabel || '',
      officialSourceUrl: obs.officialSourceUrl || '',
      verificationDate: obs.verificationDate || '',
      notes: obs.notes || '',
    });
    setStatusMessage(`Editing stored observation for ${obs.corridorName}.`);
    obsWardRef.current?.focus();
  };

  const handleDeleteObservation = (id) => {
    const removed = store.deleteObservation(id);
    if (editingObsId === id) {
      setEditingObsId(null);
      setObsForm(INITIAL_OBSERVATION_FORM);
    }
    if (removed) {
      refreshFromStore();
      setStatusMessage('Deleted locally stored corridor observation.');
    }
  };

  const handleEditDefect = (rep) => {
    setEditingDefectId(rep.id);
    setDefectErrors([]);
    setDefectForm({
      restPointId: rep.restPointId,
      category: rep.category,
      severity: rep.severity,
      observedCondition: rep.observedCondition || 'unknown',
      observedShade: rep.observedShade || 'unknown',
      observedStepFree: rep.observedStepFree || 'unknown',
      description: rep.description || '',
    });
    setStatusMessage(`Editing stored defect report ${rep.id}.`);
    defectSelectRef.current?.focus();
  };

  const handleDeleteDefect = (id) => {
    const removed = store.deleteDefectReport(id);
    if (editingDefectId === id) {
      setEditingDefectId(null);
      setDefectForm({
        ...INITIAL_DEFECT_FORM,
        restPointId: restPoints[0]?.id || '',
      });
    }
    if (removed) {
      refreshFromStore();
      setStatusMessage('Deleted locally stored defect report.');
    }
  };

  const handleClearAllUserData = () => {
    const result = store.clearUserStoredData();
    setEditingObsId(null);
    setEditingDefectId(null);
    setObsForm(INITIAL_OBSERVATION_FORM);
    setDefectForm({
      ...INITIAL_DEFECT_FORM,
      restPointId: restPoints[0]?.id || '',
    });
    refreshFromStore();
    setStatusMessage(
      `Cleared ${result.clearedObservations} user observation(s) and ${result.clearedDefectReports} defect report(s) from this device.`
    );
  };

  const triggerDownload = (content, filename, mimeType) => {
    if (typeof document === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
      return;
    }
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL?.(url);
  };

  const handleExportWard = (format) => {
    const wardScope = filters.ward || 'all';
    const content =
      format === 'csv'
        ? exportWardObservationsCsv(restPoints, defectReports, { wardFilter: wardScope })
        : exportWardObservationsJson(restPoints, defectReports, { wardFilter: wardScope });

    setExportPreview({ format: format.toUpperCase(), content });
    triggerDownload(
      content,
      `ward-bench-accessibility-${wardScope === 'all' ? 'all-wards' : 'filtered'}.${format}`,
      format === 'csv' ? 'text/csv;charset=utf-8' : 'application/json;charset=utf-8'
    );
    setStatusMessage(
      `Prepared ward-level ${format.toUpperCase()} accessibility export without personal data.`
    );
  };

  return (
    <div className="brp-workspace">
      <header className="brp-header">
        <h1>Municipal Public Bench and Rest-Point Accessibility Inventory</h1>
        <p className="brp-subtitle">
          Public walking-corridor seating inventory tracking seating condition, shade, step-free
          approach, verification dates, confidence levels, and ward-level accessibility
          observations.
        </p>
      </header>

      <div role="note" className="brp-notice">
        <strong>Public infrastructure only &amp; transparency notice:</strong> Built-in entries are
        sample synthetic corridor data. Private seating (shopfront, restaurant, commercial, or gated
        residential seating) is never listed. Unknown or unverified details are explicitly labelled,
        and this tool never fabricates fees, repair deadlines, helpline numbers, or legal mandates.
      </div>

      <div role="status" aria-live="polite" className={statusMessage ? 'brp-alert brp-alert-success' : ''}>
        {statusMessage}
      </div>

      {phase === 'loading' && (
        <div role="status" aria-live="polite" className="brp-state-card">
          Loading municipal public bench and rest-point inventory…
        </div>
      )}

      {phase === 'error' && (
        <div role="alert" className="brp-alert brp-alert-error">
          <p style={{ margin: '0 0 0.5rem' }}>
            <strong>Could not load inventory:</strong> {loadError}
          </p>
          <button type="button" className="brp-btn" onClick={runLoad}>
            Retry loading inventory
          </button>
        </div>
      )}

      {phase === 'ready' && (
        <>
          <section aria-labelledby="brp-filters-heading" className="brp-card">
            <div className="brp-toolbar">
              <h2 id="brp-filters-heading" style={{ margin: 0, fontSize: '1.15rem' }}>
                Filter public walking-corridor rest points
              </h2>
              <div className="brp-btn-group">
                <button
                  type="button"
                  className="brp-btn"
                  aria-pressed={viewMode === 'cards'}
                  onClick={() => setViewMode('cards')}
                >
                  Cards view
                </button>
                <button
                  type="button"
                  className="brp-btn"
                  aria-pressed={viewMode === 'table'}
                  onClick={() => setViewMode('table')}
                >
                  Accessible table view
                </button>
                <button type="button" className="brp-btn" onClick={handleResetFilters}>
                  Clear filters
                </button>
              </div>
            </div>

            <div className="brp-grid-filters">
              <div>
                <label htmlFor="brp-filter-query" className="brp-label">
                  Search corridor or landmark
                </label>
                <input
                  id="brp-filter-query"
                  type="search"
                  className="brp-input"
                  value={filters.query}
                  onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
                  placeholder="e.g. Hospital, Market, Metro"
                />
              </div>
              <div>
                <label htmlFor="brp-filter-ward" className="brp-label">
                  Ward
                </label>
                <select
                  id="brp-filter-ward"
                  className="brp-select"
                  value={filters.ward}
                  onChange={(e) => setFilters((prev) => ({ ...prev, ward: e.target.value }))}
                >
                  <option value="all">All wards</option>
                  {wardOptions.map((ward) => (
                    <option key={ward} value={ward}>
                      {ward}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="brp-filter-condition" className="brp-label">
                  Seating condition
                </label>
                <select
                  id="brp-filter-condition"
                  className="brp-select"
                  value={filters.condition}
                  onChange={(e) => setFilters((prev) => ({ ...prev, condition: e.target.value }))}
                >
                  <option value="all">All conditions</option>
                  {SEATING_CONDITIONS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="brp-filter-shade" className="brp-label">
                  Shade status
                </label>
                <select
                  id="brp-filter-shade"
                  className="brp-select"
                  value={filters.shade}
                  onChange={(e) => setFilters((prev) => ({ ...prev, shade: e.target.value }))}
                >
                  <option value="all">All shade statuses</option>
                  {SHADE_STATUSES.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="brp-filter-stepfree" className="brp-label">
                  Step-free approach
                </label>
                <select
                  id="brp-filter-stepfree"
                  className="brp-select"
                  value={filters.stepFree}
                  onChange={(e) => setFilters((prev) => ({ ...prev, stepFree: e.target.value }))}
                >
                  <option value="all">All approaches</option>
                  {STEP_FREE_OPTIONS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="brp-filter-confidence" className="brp-label">
                  Verification confidence
                </label>
                <select
                  id="brp-filter-confidence"
                  className="brp-select"
                  value={filters.confidence}
                  onChange={(e) => setFilters((prev) => ({ ...prev, confidence: e.target.value }))}
                >
                  <option value="all">All confidence levels</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                  <option value="unverified">Unverified</option>
                </select>
              </div>
            </div>
          </section>

          <section aria-labelledby="brp-inventory-heading" className="brp-card">
            <h2 id="brp-inventory-heading" style={{ marginTop: 0, fontSize: '1.15rem' }}>
              Public corridor benches and rest points ({filteredPoints.length})
            </h2>

            {filteredPoints.length === 0 ? (
              <div role="status" className="brp-state-card">
                <p style={{ margin: '0 0 0.6rem' }}>
                  No public rest points match your current filters.
                </p>
                <button type="button" className="brp-btn" onClick={handleResetFilters}>
                  Reset filters
                </button>
              </div>
            ) : viewMode === 'cards' ? (
              <div className="brp-cards-grid">
                {filteredPoints.map((point) => {
                  const safeUrl = safeHttpUrl(point.officialSourceUrl);
                  const openDefects = reportCountByPoint.get(point.id) || 0;
                  return (
                    <article key={point.id} className="brp-item-card">
                      <div className="brp-badges">
                        <span
                          className={`brp-badge ${CONFIDENCE_CLASS[point.confidenceLevel] || 'brp-badge-unverified'}`}
                        >
                          Confidence: {point.confidenceLevel.toUpperCase()}
                        </span>
                        {point.isSampleData && (
                          <span className="brp-badge brp-badge-sample">Sample data</span>
                        )}
                      </div>
                      <h3 className="brp-item-title">{point.corridorName}</h3>
                      <p className="brp-hint" style={{ marginTop: 0 }}>
                        {point.ward} · {point.landmark}
                      </p>
                      <dl className="brp-dl">
                        <dt>Ownership</dt>
                        <dd>{labelFromList(BENCH_OWNERSHIP_TYPES, point.ownershipType)}</dd>
                        <dt>Jurisdiction</dt>
                        <dd>{point.jurisdiction}</dd>
                        <dt>Seating condition</dt>
                        <dd>{labelFromList(SEATING_CONDITIONS, point.seatingCondition)}</dd>
                        <dt>Shade</dt>
                        <dd>{labelFromList(SHADE_STATUSES, point.shadeStatus)}</dd>
                        <dt>Step-free approach</dt>
                        <dd>{labelFromList(STEP_FREE_OPTIONS, point.stepFreeApproach)}</dd>
                        <dt>Verification date</dt>
                        <dd>
                          {point.verificationDate
                            ? `${point.verificationDate} (${point.freshnessLabel})`
                            : 'Unverified — no verification date recorded'}
                        </dd>
                        <dt>Confidence basis</dt>
                        <dd>{point.confidenceLabel}</dd>
                        <dt>Official source</dt>
                        <dd>
                          {safeUrl ? (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="brp-link"
                            >
                              {point.officialSourceLabel}
                            </a>
                          ) : (
                            'Unverified — no official source recorded'
                          )}
                        </dd>
                        <dt>Defect reports</dt>
                        <dd>{openDefects}</dd>
                      </dl>
                      {point.notes && <p className="brp-hint">{point.notes}</p>}
                      <div>
                        <button
                          type="button"
                          className="brp-btn"
                          onClick={() => handleStartReportForPoint(point.id)}
                        >
                          Report defect for this rest point
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="brp-table-wrap">
                <table className="brp-table">
                  <caption>
                    Public walking-corridor benches and rest points with accessibility and
                    verification status
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Corridor &amp; Landmark</th>
                      <th scope="col">Ward &amp; Jurisdiction</th>
                      <th scope="col">Condition</th>
                      <th scope="col">Shade</th>
                      <th scope="col">Step-free</th>
                      <th scope="col">Verification &amp; Confidence</th>
                      <th scope="col">Official source</th>
                      <th scope="col">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPoints.map((point) => {
                      const safeUrl = safeHttpUrl(point.officialSourceUrl);
                      return (
                        <tr key={point.id}>
                          <th scope="row">
                            {point.corridorName}
                            <div className="brp-hint">{point.landmark}</div>
                          </th>
                          <td>
                            {point.ward}
                            <div className="brp-hint">{point.jurisdiction}</div>
                          </td>
                          <td>{labelFromList(SEATING_CONDITIONS, point.seatingCondition)}</td>
                          <td>{labelFromList(SHADE_STATUSES, point.shadeStatus)}</td>
                          <td>{labelFromList(STEP_FREE_OPTIONS, point.stepFreeApproach)}</td>
                          <td>
                            {point.verificationDate || 'Unverified'} ·{' '}
                            {point.confidenceLevel.toUpperCase()}
                          </td>
                          <td>
                            {safeUrl ? (
                              <a
                                href={safeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="brp-link"
                              >
                                {point.officialSourceLabel}
                              </a>
                            ) : (
                              'Unverified — none recorded'
                            )}
                          </td>
                          <td>
                            <button
                              type="button"
                              className="brp-btn"
                              onClick={() => handleStartReportForPoint(point.id)}
                            >
                              Report defect
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section aria-labelledby="brp-ward-export-heading" className="brp-card">
            <div className="brp-toolbar">
              <h2 id="brp-ward-export-heading" style={{ margin: 0, fontSize: '1.15rem' }}>
                Ward-level accessibility observations &amp; export
              </h2>
              <div className="brp-btn-group">
                <button
                  type="button"
                  className="brp-btn brp-btn-primary"
                  onClick={() => handleExportWard('csv')}
                >
                  Export ward summary (CSV)
                </button>
                <button
                  type="button"
                  className="brp-btn"
                  onClick={() => handleExportWard('json')}
                >
                  Export ward summary (JSON)
                </button>
              </div>
            </div>
            <p className="brp-hint" style={{ marginTop: 0, marginBottom: '0.75rem' }}>
              Exports contain anonymized ward-level public infrastructure counts only—no personal
              data and no private seating.
            </p>
            <div className="brp-table-wrap">
              <table className="brp-table">
                <caption>Ward-level public bench accessibility summary</caption>
                <thead>
                  <tr>
                    <th scope="col">Ward</th>
                    <th scope="col">Public points</th>
                    <th scope="col">Good / Fair</th>
                    <th scope="col">Damaged / Missing</th>
                    <th scope="col">Shaded</th>
                    <th scope="col">Step-free</th>
                    <th scope="col">Open defect reports</th>
                    <th scope="col">Latest verification</th>
                  </tr>
                </thead>
                <tbody>
                  {wardSummary.map((row) => (
                    <tr key={row.ward}>
                      <th scope="row">{row.ward}</th>
                      <td>{row.totalPublicRestPoints}</td>
                      <td>{row.conditionCounts.good + row.conditionCounts.fair}</td>
                      <td>{row.conditionCounts.damaged + row.conditionCounts.missing}</td>
                      <td>{row.shadedCount}</td>
                      <td>{row.stepFreeCount}</td>
                      <td>{row.openDefectReportCount}</td>
                      <td>{row.latestVerificationDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {exportPreview.content && (
              <div style={{ marginTop: '0.75rem' }}>
                <p className="brp-label">Latest {exportPreview.format} export preview</p>
                <pre
                  className="brp-preview"
                  aria-label={`Ward accessibility ${exportPreview.format} export preview`}
                >
                  {exportPreview.content}
                </pre>
              </div>
            )}
          </section>

          <div className="brp-grid-two">
            <section aria-labelledby="brp-add-heading" className="brp-card">
              <h2 id="brp-add-heading" style={{ marginTop: 0, fontSize: '1.15rem' }}>
                {editingObsId
                  ? 'Correct stored public rest-point observation'
                  : 'Record public corridor rest point'}
              </h2>
              <p className="brp-hint" style={{ marginTop: 0, marginBottom: '0.75rem' }}>
                Only list public municipal or transit-corridor seating. Do not list private
                shopfront, cafe, or gated seating, and do not enter personal names, phone numbers,
                emails, or IDs.
              </p>

              {obsErrors.length > 0 && (
                <div role="alert" className="brp-alert brp-alert-error">
                  <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
                    {obsErrors.map((err) => (
                      <li key={err}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              <form onSubmit={handleObservationSubmit} noValidate>
                <div className="brp-grid-form">
                  <div>
                    <label htmlFor="brp-obs-ward" className="brp-label">
                      Ward (required)
                    </label>
                    <input
                      ref={obsWardRef}
                      id="brp-obs-ward"
                      type="text"
                      className="brp-input"
                      value={obsForm.ward}
                      onChange={(e) => setObsForm((prev) => ({ ...prev, ward: e.target.value }))}
                      placeholder="e.g. Ward 12 — Central Market"
                    />
                  </div>
                  <div>
                    <label htmlFor="brp-obs-corridor" className="brp-label">
                      Walking corridor name (required)
                    </label>
                    <input
                      id="brp-obs-corridor"
                      type="text"
                      className="brp-input"
                      value={obsForm.corridorName}
                      onChange={(e) =>
                        setObsForm((prev) => ({ ...prev, corridorName: e.target.value }))
                      }
                      placeholder="e.g. Station Feeder Footpath"
                    />
                  </div>
                  <div className="brp-field-full">
                    <label htmlFor="brp-obs-landmark" className="brp-label">
                      Public landmark / footpath spot (required)
                    </label>
                    <input
                      id="brp-obs-landmark"
                      type="text"
                      className="brp-input"
                      value={obsForm.landmark}
                      onChange={(e) =>
                        setObsForm((prev) => ({ ...prev, landmark: e.target.value }))
                      }
                      placeholder="e.g. Opposite municipal bus bay 2"
                    />
                  </div>
                  <div>
                    <label htmlFor="brp-obs-ownership" className="brp-label">
                      Public seating ownership
                    </label>
                    <select
                      id="brp-obs-ownership"
                      className="brp-select"
                      value={obsForm.ownershipType}
                      onChange={(e) =>
                        setObsForm((prev) => ({ ...prev, ownershipType: e.target.value }))
                      }
                    >
                      {BENCH_OWNERSHIP_TYPES.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="brp-obs-jurisdiction" className="brp-label">
                      Jurisdiction (optional)
                    </label>
                    <input
                      id="brp-obs-jurisdiction"
                      type="text"
                      className="brp-input"
                      value={obsForm.jurisdiction}
                      onChange={(e) =>
                        setObsForm((prev) => ({ ...prev, jurisdiction: e.target.value }))
                      }
                      placeholder="Leave blank if unverified"
                    />
                  </div>
                  <div>
                    <label htmlFor="brp-obs-condition" className="brp-label">
                      Seating condition
                    </label>
                    <select
                      id="brp-obs-condition"
                      className="brp-select"
                      value={obsForm.seatingCondition}
                      onChange={(e) =>
                        setObsForm((prev) => ({ ...prev, seatingCondition: e.target.value }))
                      }
                    >
                      {SEATING_CONDITIONS.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="brp-obs-shade" className="brp-label">
                      Shade status
                    </label>
                    <select
                      id="brp-obs-shade"
                      className="brp-select"
                      value={obsForm.shadeStatus}
                      onChange={(e) =>
                        setObsForm((prev) => ({ ...prev, shadeStatus: e.target.value }))
                      }
                    >
                      {SHADE_STATUSES.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="brp-obs-stepfree" className="brp-label">
                      Step-free approach
                    </label>
                    <select
                      id="brp-obs-stepfree"
                      className="brp-select"
                      value={obsForm.stepFreeApproach}
                      onChange={(e) =>
                        setObsForm((prev) => ({ ...prev, stepFreeApproach: e.target.value }))
                      }
                    >
                      {STEP_FREE_OPTIONS.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="brp-obs-date" className="brp-label">
                      Verification date (optional)
                    </label>
                    <input
                      id="brp-obs-date"
                      type="date"
                      className="brp-input"
                      value={obsForm.verificationDate}
                      onChange={(e) =>
                        setObsForm((prev) => ({ ...prev, verificationDate: e.target.value }))
                      }
                    />
                  </div>
                  <div>
                    <label htmlFor="brp-obs-source-url" className="brp-label">
                      Official source URL (optional)
                    </label>
                    <input
                      id="brp-obs-source-url"
                      type="url"
                      className="brp-input"
                      value={obsForm.officialSourceUrl}
                      onChange={(e) =>
                        setObsForm((prev) => ({ ...prev, officialSourceUrl: e.target.value }))
                      }
                      placeholder="https://..."
                    />
                  </div>
                  <div>
                    <label htmlFor="brp-obs-source-label" className="brp-label">
                      Official source title (optional)
                    </label>
                    <input
                      id="brp-obs-source-label"
                      type="text"
                      className="brp-input"
                      value={obsForm.officialSourceLabel}
                      onChange={(e) =>
                        setObsForm((prev) => ({ ...prev, officialSourceLabel: e.target.value }))
                      }
                      placeholder="e.g. Ward Works Register"
                    />
                  </div>
                  <div className="brp-field-full">
                    <label htmlFor="brp-obs-notes" className="brp-label">
                      Accessibility notes (optional, no personal data)
                    </label>
                    <textarea
                      id="brp-obs-notes"
                      rows={2}
                      className="brp-textarea"
                      value={obsForm.notes}
                      onChange={(e) => setObsForm((prev) => ({ ...prev, notes: e.target.value }))}
                      placeholder="Describe surface slope, backrest, or clearance without personal details"
                    />
                  </div>
                </div>
                <div className="brp-btn-group" style={{ marginTop: '0.85rem' }}>
                  <button type="submit" className="brp-btn brp-btn-primary">
                    {editingObsId ? 'Save observation correction' : 'Save public rest point'}
                  </button>
                  {editingObsId && (
                    <button
                      type="button"
                      className="brp-btn"
                      onClick={() => {
                        setEditingObsId(null);
                        setObsErrors([]);
                        setObsForm(INITIAL_OBSERVATION_FORM);
                      }}
                    >
                      Cancel edit
                    </button>
                  )}
                </div>
              </form>
            </section>

            <section aria-labelledby="brp-defect-heading" className="brp-card">
              <h2 id="brp-defect-heading" style={{ marginTop: 0, fontSize: '1.15rem' }}>
                {editingDefectId
                  ? 'Correct stored defect report'
                  : 'Report bench or approach defect'}
              </h2>
              <p className="brp-hint" style={{ marginTop: 0, marginBottom: '0.75rem' }}>
                Reports are stored locally without personal identifiers and marked unverified until
                municipal inspection. Do not enter phone numbers, emails, Aadhaar, or PAN.
              </p>

              {defectErrors.length > 0 && (
                <div role="alert" className="brp-alert brp-alert-error">
                  <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
                    {defectErrors.map((err) => (
                      <li key={err}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              <form onSubmit={handleDefectSubmit} noValidate>
                <div className="brp-grid-form">
                  <div className="brp-field-full">
                    <label htmlFor="brp-defect-point" className="brp-label">
                      Public rest point (required)
                    </label>
                    <select
                      ref={defectSelectRef}
                      id="brp-defect-point"
                      className="brp-select"
                      value={defectForm.restPointId}
                      onChange={(e) =>
                        setDefectForm((prev) => ({ ...prev, restPointId: e.target.value }))
                      }
                    >
                      {restPoints.map((rp) => (
                        <option key={rp.id} value={rp.id}>
                          {rp.ward} — {rp.corridorName} ({rp.landmark})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="brp-defect-category" className="brp-label">
                      Defect category
                    </label>
                    <select
                      id="brp-defect-category"
                      className="brp-select"
                      value={defectForm.category}
                      onChange={(e) =>
                        setDefectForm((prev) => ({ ...prev, category: e.target.value }))
                      }
                    >
                      {DEFECT_CATEGORIES.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="brp-defect-severity" className="brp-label">
                      Severity
                    </label>
                    <select
                      id="brp-defect-severity"
                      className="brp-select"
                      value={defectForm.severity}
                      onChange={(e) =>
                        setDefectForm((prev) => ({ ...prev, severity: e.target.value }))
                      }
                    >
                      {DEFECT_SEVERITIES.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="brp-defect-condition" className="brp-label">
                      Observed condition
                    </label>
                    <select
                      id="brp-defect-condition"
                      className="brp-select"
                      value={defectForm.observedCondition}
                      onChange={(e) =>
                        setDefectForm((prev) => ({ ...prev, observedCondition: e.target.value }))
                      }
                    >
                      {SEATING_CONDITIONS.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="brp-defect-stepfree" className="brp-label">
                      Observed step-free access
                    </label>
                    <select
                      id="brp-defect-stepfree"
                      className="brp-select"
                      value={defectForm.observedStepFree}
                      onChange={(e) =>
                        setDefectForm((prev) => ({ ...prev, observedStepFree: e.target.value }))
                      }
                    >
                      {STEP_FREE_OPTIONS.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="brp-field-full">
                    <label htmlFor="brp-defect-desc" className="brp-label">
                      Observed defect details (required, min 8 characters)
                    </label>
                    <textarea
                      id="brp-defect-desc"
                      rows={3}
                      className="brp-textarea"
                      value={defectForm.description}
                      onChange={(e) =>
                        setDefectForm((prev) => ({ ...prev, description: e.target.value }))
                      }
                      placeholder="Describe the seating, shade, or step-free barrier observed"
                    />
                  </div>
                </div>
                <div className="brp-btn-group" style={{ marginTop: '0.85rem' }}>
                  <button type="submit" className="brp-btn brp-btn-primary">
                    {editingDefectId ? 'Save defect correction' : 'Submit defect report'}
                  </button>
                  {editingDefectId && (
                    <button
                      type="button"
                      className="brp-btn"
                      onClick={() => {
                        setEditingDefectId(null);
                        setDefectErrors([]);
                        setDefectForm({
                          ...INITIAL_DEFECT_FORM,
                          restPointId: restPoints[0]?.id || '',
                        });
                      }}
                    >
                      Cancel edit
                    </button>
                  )}
                </div>
              </form>
            </section>
          </div>

          <section aria-labelledby="brp-userdata-heading" className="brp-card">
            <div className="brp-toolbar">
              <h2 id="brp-userdata-heading" style={{ margin: 0, fontSize: '1.15rem' }}>
                My locally stored observations &amp; defect reports (
                {userObservations.length + defectReports.length})
              </h2>
              <button
                type="button"
                className="brp-btn brp-btn-danger"
                onClick={handleClearAllUserData}
                disabled={userObservations.length === 0 && defectReports.length === 0}
              >
                Delete all my local reports and observations
              </button>
            </div>
            <p className="brp-hint" style={{ marginTop: 0, marginBottom: '0.75rem' }}>
              Data minimization: no personal identity fields are stored. You can correct or delete
              any locally stored entry at any time.
            </p>

            {userObservations.length === 0 && defectReports.length === 0 ? (
              <div role="status" className="brp-state-card">
                No locally stored user observations or defect reports on this device yet.
              </div>
            ) : (
              <ul className="brp-user-list">
                {userObservations.map((obs) => (
                  <li key={obs.id} className="brp-user-item">
                    <div>
                      <strong>Public observation:</strong> {obs.corridorName} ({obs.ward}) —{' '}
                      {obs.landmark}
                      <div className="brp-hint">
                        Condition: {labelFromList(SEATING_CONDITIONS, obs.seatingCondition)} ·
                        Shade: {labelFromList(SHADE_STATUSES, obs.shadeStatus)} · Step-free:{' '}
                        {labelFromList(STEP_FREE_OPTIONS, obs.stepFreeApproach)}
                      </div>
                    </div>
                    <div className="brp-btn-group">
                      <button
                        type="button"
                        className="brp-btn"
                        aria-label={`Correct observation ${obs.corridorName}`}
                        onClick={() => handleEditObservation(obs)}
                      >
                        Correct
                      </button>
                      <button
                        type="button"
                        className="brp-btn brp-btn-danger"
                        aria-label={`Delete observation ${obs.corridorName}`}
                        onClick={() => handleDeleteObservation(obs.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}

                {defectReports.map((rep) => (
                  <li key={rep.id} className="brp-user-item">
                    <div>
                      <strong>Defect report ({rep.severity}):</strong> {rep.corridorName} —{' '}
                      {labelFromList(DEFECT_CATEGORIES, rep.category)}
                      <div className="brp-hint">
                        {rep.description} · Status: Unverified (community report)
                      </div>
                    </div>
                    <div className="brp-btn-group">
                      <button
                        type="button"
                        className="brp-btn"
                        aria-label={`Correct defect report ${rep.id}`}
                        onClick={() => handleEditDefect(rep)}
                      >
                        Correct
                      </button>
                      <button
                        type="button"
                        className="brp-btn brp-btn-danger"
                        aria-label={`Delete defect report ${rep.id}`}
                        onClick={() => handleDeleteDefect(rep.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
