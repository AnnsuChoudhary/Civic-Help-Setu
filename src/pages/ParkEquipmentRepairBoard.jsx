/**
 * src/pages/ParkEquipmentRepairBoard.jsx
 *
 * Public Park Equipment Repair and Inspection History Board (#3599).
 * Lightweight reporting & transparency page for broken or unsafe park equipment:
 * - Records park, equipment category, observed defect, and date.
 * - Links official maintenance contacts and park rules.
 * - Displays repair status (`reported`, `acknowledged`, `verified_repaired`) and
 *   authority-published inspection history.
 * - Prominently instructs visitors to keep children away from visibly unsafe equipment.
 * - Zero child images and zero personal information collected.
 */

import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  ExternalLink,
  History,
  PhoneCall,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trees,
  WifiOff,
  Wrench,
} from 'lucide-react';
import {
  CHILD_SAFETY_INSTRUCTION,
  EQUIPMENT_CATEGORIES,
  EQUIPMENT_REPAIR_STATUSES,
  INSPECTION_OUTCOMES,
  PRIVACY_BOUNDARY_NOTICE,
  STATUS_LABELS,
  filterBoardItems,
  getEquipmentCategoryLabel,
  getParkCatalog,
  getStatusMeta,
} from '../services/parkEquipmentRepairService.js';
import {
  addAuthorityInspectionRecord,
  addParkEquipmentReport,
  editParkEquipmentReport,
  loadParkEquipmentBoardState,
  resetParkEquipmentBoardState,
  updateParkEquipmentReportStatus,
} from '../services/parkEquipmentRepairStorage.js';
import './ParkEquipmentRepairBoard.css';

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

function formatTimestamp(iso) {
  if (!iso) return 'Not recorded';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  try {
    return parsed.toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return parsed.toISOString();
  }
}

export default function ParkEquipmentRepairBoard() {
  const catalog = useMemo(() => getParkCatalog(), []);

  const initialLoad = (() => {
    try {
      const loaded = loadParkEquipmentBoardState();
      return {
        state: loaded.state,
        storageWarning: loaded.storageWarning,
        errorMsg: '',
      };
    } catch (err) {
      return {
        state: { schemaVersion: '1.0.0', reports: [], inspections: [] },
        storageWarning: '',
        errorMsg: err?.message || 'Unable to load park equipment board.',
      };
    }
  })();

  const [boardState, setBoardState] = useState(initialLoad.state);
  const [storageWarning, setStorageWarning] = useState(initialLoad.storageWarning);
  const [errorMsg, setErrorMsg] = useState(initialLoad.errorMsg);
  const [noticeMsg, setNoticeMsg] = useState('');
  const [isOffline, setIsOffline] = useState(
    () => typeof navigator !== 'undefined' && navigator.onLine === false
  );

  // Filters
  const [filterParkId, setFilterParkId] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  // New defect report form (strictly no file/photo or personal info inputs)
  const [reportParkId, setReportParkId] = useState(catalog[0]?.parkId || '');
  const [reportCategory, setReportCategory] = useState(EQUIPMENT_CATEGORIES[0].id);
  const [reportDate, setReportDate] = useState(todayIsoDate);
  const [reportDefect, setReportDefect] = useState('');

  // Correction state
  const [editingReportId, setEditingReportId] = useState(null);
  const [editParkId, setEditParkId] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editDefect, setEditDefect] = useState('');
  const [editReason, setEditReason] = useState('');

  // Authority status transition & inspection publishing state
  const [transitionReportId, setTransitionReportId] = useState(null);
  const [authorityUnit, setAuthorityUnit] = useState('Municipal Parks Engineering Wing');
  const [authorityNote, setAuthorityNote] = useState('');
  const [authorityRef, setAuthorityRef] = useState('');

  const [showInspectionForm, setShowInspectionForm] = useState(false);
  const [inspParkId, setInspParkId] = useState(catalog[0]?.parkId || '');
  const [inspCategory, setInspCategory] = useState(EQUIPMENT_CATEGORIES[0].id);
  const [inspUnit, setInspUnit] = useState('Municipal Parks Safety Inspector');
  const [inspRef, setInspRef] = useState('');
  const [inspDate, setInspDate] = useState(todayIsoDate);
  const [inspOutcome, setInspOutcome] = useState(INSPECTION_OUTCOMES[0].id);
  const [inspSummary, setInspSummary] = useState('');

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    if (typeof window !== 'undefined') {
      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
      }
    };
  }, []);

  const filtered = useMemo(
    () =>
      filterBoardItems({
        reports: boardState.reports,
        inspections: boardState.inspections,
        parkId: filterParkId,
        status: filterStatus,
        category: filterCategory,
      }),
    [boardState, filterParkId, filterStatus, filterCategory]
  );

  const counts = useMemo(() => {
    const all = boardState.reports || [];
    return {
      reported: all.filter((r) => r.status === EQUIPMENT_REPAIR_STATUSES.REPORTED).length,
      acknowledged: all.filter((r) => r.status === EQUIPMENT_REPAIR_STATUSES.ACKNOWLEDGED).length,
      verifiedRepaired: all.filter((r) => r.status === EQUIPMENT_REPAIR_STATUSES.VERIFIED_REPAIRED)
        .length,
      openUnsafe: all.filter((r) => r.status !== EQUIPMENT_REPAIR_STATUSES.VERIFIED_REPAIRED).length,
      inspections: (boardState.inspections || []).filter((i) => i.publishedByAuthority).length,
    };
  }, [boardState]);

  const displayedParks = useMemo(() => {
    if (filterParkId === 'all') return catalog;
    return catalog.filter((p) => p.parkId === filterParkId);
  }, [catalog, filterParkId]);

  const handleSubmitReport = (e) => {
    e.preventDefault();
    setErrorMsg('');
    setNoticeMsg('');
    try {
      const { report, state } = addParkEquipmentReport({
        parkId: reportParkId,
        equipmentCategory: reportCategory,
        observedDefect: reportDefect,
        observedDate: reportDate,
      });
      setBoardState(state);
      setReportDefect('');
      setNoticeMsg(
        `Report ${report.reportId} recorded with status Reported at ${formatTimestamp(report.createdAt)}. Keep children away from this equipment until verified repaired.`
      );
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to record equipment defect report.');
    }
  };

  const startCorrection = (report) => {
    setErrorMsg('');
    setNoticeMsg('');
    setEditingReportId(report.reportId);
    setEditParkId(report.parkId);
    setEditCategory(report.equipmentCategory);
    setEditDate(report.observedDate);
    setEditDefect(report.observedDefect);
    setEditReason('');
  };

  const handleSaveCorrection = (e, reportId) => {
    e.preventDefault();
    setErrorMsg('');
    setNoticeMsg('');
    try {
      const { report, state } = editParkEquipmentReport(reportId, {
        parkId: editParkId,
        equipmentCategory: editCategory,
        observedDefect: editDefect,
        observedDate: editDate,
        correctionReason: editReason,
      });
      setBoardState(state);
      setEditingReportId(null);
      setEditReason('');
      setNoticeMsg(
        `Report ${report.reportId} corrected and timestamped (${formatTimestamp(report.updatedAt)}).`
      );
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to apply report correction.');
    }
  };

  const openTransitionPanel = (report) => {
    setErrorMsg('');
    setNoticeMsg('');
    setTransitionReportId(report.reportId);
    setAuthorityUnit(
      report.authorityUnit ||
        catalog.find((p) => p.parkId === report.parkId)?.maintenanceAuthority?.name ||
        'Municipal Parks Engineering Wing'
    );
    setAuthorityNote('');
    setAuthorityRef(report.inspectionRef || '');
  };

  const handleTransitionStatus = (e, report, nextStatus) => {
    e.preventDefault();
    setErrorMsg('');
    setNoticeMsg('');
    try {
      const { report: updated, state } = updateParkEquipmentReportStatus(report.reportId, {
        nextStatus,
        authorityUnit,
        note: authorityNote,
        inspectionRef: authorityRef,
      });
      setBoardState(state);
      setTransitionReportId(null);
      setAuthorityNote('');
      setNoticeMsg(
        `Report ${updated.reportId} updated to ${getStatusMeta(updated.status).label}.`
      );
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to transition repair status.');
    }
  };

  const handlePublishInspection = (e) => {
    e.preventDefault();
    setErrorMsg('');
    setNoticeMsg('');
    try {
      const { inspection, state } = addAuthorityInspectionRecord({
        parkId: inspParkId,
        equipmentCategory: inspCategory,
        inspectorUnit: inspUnit,
        inspectionRef: inspRef,
        inspectedDate: inspDate,
        outcome: inspOutcome,
        summary: inspSummary,
      });
      setBoardState(state);
      setInspRef('');
      setInspSummary('');
      setShowInspectionForm(false);
      setNoticeMsg(
        `Published authority inspection ${inspection.inspectionRef} for ${inspection.parkName}.`
      );
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to publish authority inspection record.');
    }
  };

  const handleResetDemoBoard = () => {
    resetParkEquipmentBoardState();
    const loaded = loadParkEquipmentBoardState();
    setBoardState(loaded.state);
    setStorageWarning('');
    setErrorMsg('');
    setEditingReportId(null);
    setTransitionReportId(null);
    setNoticeMsg('Reset board to baseline verified park equipment records.');
  };

  return (
    <main className="section per-board" aria-labelledby="per-board-heading">
      <div className="per-container">
        <header className="per-panel">
          <div className="per-header-top">
            <div>
              <h1 id="per-board-heading" className="per-title">
                Public Park Equipment Repair &amp; Inspection History Board
              </h1>
              <p className="per-subtitle">
                Report broken or unsafe equipment in public parks, track repair progress from
                Reported to Verified Repaired, check authority inspection history, and verify
                official park maintenance contacts and rules.
              </p>
            </div>
            <button
              type="button"
              className="per-btn per-btn-secondary"
              onClick={handleResetDemoBoard}
            >
              <RotateCcw size={16} aria-hidden="true" /> Reset Local Board
            </button>
          </div>

          <section className="per-safety-banner" aria-label="Child Safety Notice">
            <ShieldAlert size={22} aria-hidden="true" style={{ flexShrink: 0, color: '#f59e0b' }} />
            <div>
              <strong>Child Safety Instruction:</strong> {CHILD_SAFETY_INSTRUCTION}{' '}
              <span>
                Currently tracking <strong>{counts.openUnsafe}</strong> open unsafe/unverified
                equipment item{counts.openUnsafe === 1 ? '' : 's'}.
              </span>
            </div>
          </section>

          <div id="per-privacy-boundary" className="per-privacy-banner">
            <ShieldCheck size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
            <span>{PRIVACY_BOUNDARY_NOTICE}</span>
          </div>
        </header>

        {isOffline && (
          <div className="per-alert per-alert-warning" role="status" aria-live="polite">
            <WifiOff size={18} aria-hidden="true" />
            <span>
              <strong>Offline Mode:</strong> Cached equipment reports, park contacts, and published
              inspection logs remain available locally.
            </span>
          </div>
        )}

        {storageWarning && (
          <div className="per-alert per-alert-warning" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <span>{storageWarning}</span>
          </div>
        )}

        {errorMsg && (
          <div className="per-alert per-alert-error" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {noticeMsg && (
          <div className="per-alert per-alert-success" role="status" aria-live="polite">
            <CheckCircle2 size={18} aria-hidden="true" />
            <span>{noticeMsg}</span>
          </div>
        )}

        <section className="per-stats-grid" aria-label="Repair Status Summary">
          <div className="per-stat-card">
            <div className="per-stat-value">{counts.reported}</div>
            <div className="per-stat-label">Reported (Awaiting Ack)</div>
          </div>
          <div className="per-stat-card">
            <div className="per-stat-value">{counts.acknowledged}</div>
            <div className="per-stat-label">Acknowledged (Repair Scheduled)</div>
          </div>
          <div className="per-stat-card">
            <div className="per-stat-value">{counts.verifiedRepaired}</div>
            <div className="per-stat-label">Verified Repaired</div>
          </div>
          <div className="per-stat-card">
            <div className="per-stat-value">{counts.inspections}</div>
            <div className="per-stat-label">Published Inspections</div>
          </div>
        </section>

        <div className="per-layout-grid">
          {/* Left column: Report Form */}
          <section className="per-panel" aria-labelledby="per-report-form-heading">
            <h2 id="per-report-form-heading" style={{ marginTop: 0, fontSize: '1.2rem' }}>
              Report Broken or Unsafe Equipment
            </h2>
            <p style={{ marginTop: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              Every report is automatically timestamped and can be corrected later if details
              change. No photos or personal details are accepted.
            </p>

            <form onSubmit={handleSubmitReport} className="per-form-grid" noValidate>
              <div className="per-field">
                <label htmlFor="per-park">Public Park</label>
                <select
                  id="per-park"
                  value={reportParkId}
                  onChange={(e) => setReportParkId(e.target.value)}
                  required
                >
                  {catalog.map((park) => (
                    <option key={park.parkId} value={park.parkId}>
                      {park.name} (Ward {park.wardNumber})
                    </option>
                  ))}
                </select>
              </div>

              <div className="per-field">
                <label htmlFor="per-category">Equipment Category</label>
                <select
                  id="per-category"
                  value={reportCategory}
                  onChange={(e) => setReportCategory(e.target.value)}
                  required
                >
                  {EQUIPMENT_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="per-field">
                <label htmlFor="per-date">Date Observed</label>
                <input
                  id="per-date"
                  type="date"
                  value={reportDate}
                  max={todayIsoDate()}
                  onChange={(e) => setReportDate(e.target.value)}
                  required
                />
              </div>

              <div className="per-field">
                <label htmlFor="per-defect">Observed Defect (Non-Identifying)</label>
                <textarea
                  id="per-defect"
                  value={reportDefect}
                  onChange={(e) => setReportDefect(e.target.value)}
                  maxLength={280}
                  placeholder="Example: Broken swing chain link near south play area gate; sharp metal edge exposed."
                  aria-describedby="per-privacy-boundary"
                  required
                />
              </div>

              <button type="submit" className="per-btn per-btn-primary">
                <Plus size={16} aria-hidden="true" /> Submit Timestamped Report
              </button>
            </form>
          </section>

          {/* Right column: Transparency Board */}
          <section className="per-panel" aria-labelledby="per-board-list-heading">
            <h2 id="per-board-list-heading" style={{ marginTop: 0, fontSize: '1.2rem' }}>
              Repair Status &amp; Correction History
            </h2>

            <div className="per-filters" role="group" aria-label="Filter Equipment Reports">
              <div className="per-field">
                <label htmlFor="per-filter-park">Filter by Park</label>
                <select
                  id="per-filter-park"
                  value={filterParkId}
                  onChange={(e) => setFilterParkId(e.target.value)}
                >
                  <option value="all">All Parks</option>
                  {catalog.map((park) => (
                    <option key={park.parkId} value={park.parkId}>
                      {park.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="per-field">
                <label htmlFor="per-filter-category">Filter by Equipment</label>
                <select
                  id="per-filter-category"
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                >
                  <option value="all">All Equipment Categories</option>
                  {EQUIPMENT_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="per-field">
                <label htmlFor="per-filter-status">Filter by Repair Status</label>
                <select
                  id="per-filter-status"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <option value="all">All Statuses</option>
                  {Object.values(STATUS_LABELS).map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {filtered.reports.length === 0 ? (
              <div className="per-empty">
                No equipment repair reports match the selected filters.
              </div>
            ) : (
              <div className="per-report-list">
                {filtered.reports.map((report) => {
                  const statusMeta = getStatusMeta(report.status);
                  const isEditing = editingReportId === report.reportId;
                  const isTransitioning = transitionReportId === report.reportId;
                  const nextAllowed =
                    report.status === EQUIPMENT_REPAIR_STATUSES.REPORTED
                      ? EQUIPMENT_REPAIR_STATUSES.ACKNOWLEDGED
                      : report.status === EQUIPMENT_REPAIR_STATUSES.ACKNOWLEDGED
                      ? EQUIPMENT_REPAIR_STATUSES.VERIFIED_REPAIRED
                      : null;

                  return (
                    <article
                      key={report.reportId}
                      className="per-card"
                      aria-label={`Report ${report.reportId}: ${report.parkName}`}
                    >
                      <div className="per-card-header">
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '1rem' }}>
                            {report.parkName} — {getEquipmentCategoryLabel(report.equipmentCategory)}
                          </div>
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                            Ref: <code>{report.reportId}</code>
                          </div>
                        </div>
                        <span
                          className={`per-status-badge per-status-${report.status}`}
                          data-status={report.status}
                        >
                          {statusMeta.label}
                        </span>
                      </div>

                      <p style={{ margin: '0.35rem 0 0.5rem' }}>{report.observedDefect}</p>

                      {report.status !== EQUIPMENT_REPAIR_STATUSES.VERIFIED_REPAIRED && (
                        <p
                          style={{
                            margin: '0 0 0.5rem',
                            fontSize: '0.86rem',
                            color: '#f59e0b',
                            fontWeight: 600,
                          }}
                        >
                          Keep children away from this equipment until Verified Repaired.
                        </p>
                      )}

                      <div className="per-meta-row">
                        <span>Observed Date: {report.observedDate}</span>
                        <span>Reported: {formatTimestamp(report.createdAt)}</span>
                        <span>Updated: {formatTimestamp(report.updatedAt)}</span>
                        {report.correctionCount > 0 && (
                          <span>Corrections: {report.correctionCount}</span>
                        )}
                        {report.inspectionRef && <span>Inspection Ref: {report.inspectionRef}</span>}
                      </div>

                      <div className="per-actions-row">
                        {report.status !== EQUIPMENT_REPAIR_STATUSES.VERIFIED_REPAIRED ? (
                          <button
                            type="button"
                            className="per-btn per-btn-secondary"
                            onClick={() =>
                              isEditing ? setEditingReportId(null) : startCorrection(report)
                            }
                          >
                            <Edit3 size={15} aria-hidden="true" />{' '}
                            {isEditing ? 'Cancel Correction' : 'Correct Report'}
                          </button>
                        ) : (
                          <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                            Verified Repaired record locked for audit integrity.
                          </span>
                        )}

                        {nextAllowed && (
                          <button
                            type="button"
                            className="per-btn per-btn-secondary"
                            onClick={() =>
                              isTransitioning
                                ? setTransitionReportId(null)
                                : openTransitionPanel(report)
                            }
                          >
                            <Wrench size={15} aria-hidden="true" />{' '}
                            {nextAllowed === EQUIPMENT_REPAIR_STATUSES.ACKNOWLEDGED
                              ? 'Authority: Mark Acknowledged'
                              : 'Authority: Mark Verified Repaired'}
                          </button>
                        )}
                      </div>

                      {isEditing && (
                        <form
                          className="per-subpanel per-form-grid"
                          onSubmit={(e) => handleSaveCorrection(e, report.reportId)}
                        >
                          <div className="per-form-grid per-form-grid-two">
                            <div className="per-field">
                              <label htmlFor={`edit-park-${report.reportId}`}>Correct Park</label>
                              <select
                                id={`edit-park-${report.reportId}`}
                                value={editParkId}
                                onChange={(e) => setEditParkId(e.target.value)}
                              >
                                {catalog.map((p) => (
                                  <option key={p.parkId} value={p.parkId}>
                                    {p.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="per-field">
                              <label htmlFor={`edit-cat-${report.reportId}`}>
                                Correct Equipment Category
                              </label>
                              <select
                                id={`edit-cat-${report.reportId}`}
                                value={editCategory}
                                onChange={(e) => setEditCategory(e.target.value)}
                              >
                                {EQUIPMENT_CATEGORIES.map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {c.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div className="per-form-grid per-form-grid-two">
                            <div className="per-field">
                              <label htmlFor={`edit-date-${report.reportId}`}>
                                Correct Date Observed
                              </label>
                              <input
                                id={`edit-date-${report.reportId}`}
                                type="date"
                                value={editDate}
                                max={todayIsoDate()}
                                onChange={(e) => setEditDate(e.target.value)}
                              />
                            </div>
                            <div className="per-field">
                              <label htmlFor={`edit-reason-${report.reportId}`}>
                                Reason for Correction
                              </label>
                              <input
                                id={`edit-reason-${report.reportId}`}
                                value={editReason}
                                onChange={(e) => setEditReason(e.target.value)}
                                placeholder="e.g. Clarified exact equipment bay"
                                required
                              />
                            </div>
                          </div>

                          <div className="per-field">
                            <label htmlFor={`edit-defect-${report.reportId}`}>
                              Corrected Defect Description
                            </label>
                            <textarea
                              id={`edit-defect-${report.reportId}`}
                              value={editDefect}
                              onChange={(e) => setEditDefect(e.target.value)}
                              maxLength={280}
                              required
                            />
                          </div>

                          <div>
                            <button type="submit" className="per-btn per-btn-primary">
                              Save Timestamped Correction
                            </button>
                          </div>
                        </form>
                      )}

                      {isTransitioning && nextAllowed && (
                        <form
                          className="per-subpanel per-form-grid"
                          onSubmit={(e) => handleTransitionStatus(e, report, nextAllowed)}
                        >
                          <div className="per-form-grid per-form-grid-two">
                            <div className="per-field">
                              <label htmlFor={`auth-unit-${report.reportId}`}>
                                Authority Maintenance Unit
                              </label>
                              <input
                                id={`auth-unit-${report.reportId}`}
                                value={authorityUnit}
                                onChange={(e) => setAuthorityUnit(e.target.value)}
                                required
                              />
                            </div>
                            <div className="per-field">
                              <label htmlFor={`auth-ref-${report.reportId}`}>
                                {nextAllowed === EQUIPMENT_REPAIR_STATUSES.VERIFIED_REPAIRED
                                  ? 'Inspection Reference ID (Required)'
                                  : 'Inspection Reference ID (Optional)'}
                              </label>
                              <input
                                id={`auth-ref-${report.reportId}`}
                                value={authorityRef}
                                onChange={(e) => setAuthorityRef(e.target.value)}
                                placeholder="e.g. BBMP-INSP-2026-99"
                                required={
                                  nextAllowed === EQUIPMENT_REPAIR_STATUSES.VERIFIED_REPAIRED
                                }
                              />
                            </div>
                          </div>
                          <div className="per-field">
                            <label htmlFor={`auth-note-${report.reportId}`}>
                              Authority Status Update Note
                            </label>
                            <input
                              id={`auth-note-${report.reportId}`}
                              value={authorityNote}
                              onChange={(e) => setAuthorityNote(e.target.value)}
                              placeholder="Describe inspection finding or verified repair work"
                              required
                            />
                          </div>
                          <div>
                            <button type="submit" className="per-btn per-btn-primary">
                              Confirm {getStatusMeta(nextAllowed).label}
                            </button>
                          </div>
                        </form>
                      )}

                      <div className="per-subpanel">
                        <strong style={{ fontSize: '0.88rem' }}>
                          Status &amp; Revision Trail
                        </strong>
                        <ul className="per-timeline">
                          {report.statusHistory?.map((entry, idx) => (
                            <li key={`${report.reportId}-st-${idx}`}>
                              <strong>{getStatusMeta(entry.status).label}</strong> (
                              {formatTimestamp(entry.timestamp)}): {entry.note}
                              {entry.authorityUnit ? ` — ${entry.authorityUnit}` : ''}
                            </li>
                          ))}
                          {report.revisionHistory
                            ?.filter((rev) => rev.action === 'corrected')
                            .map((rev) => (
                              <li key={`${report.reportId}-rev-${rev.version}`}>
                                <strong>Correction v{rev.version}</strong> (
                                {formatTimestamp(rev.timestamp)}): {rev.reason}
                              </li>
                            ))}
                        </ul>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Authority Inspection History Section */}
        <section className="per-panel" aria-labelledby="per-inspections-heading">
          <div className="per-header-top" style={{ marginBottom: '0.9rem' }}>
            <div>
              <h2
                id="per-inspections-heading"
                style={{
                  margin: 0,
                  fontSize: '1.2rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                }}
              >
                <History size={18} aria-hidden="true" />
                Authority-Published Inspection History ({filtered.inspections.length})
              </h2>
              <p style={{ margin: '0.3rem 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                Inspection records appear here only when published by the park maintenance authority.
              </p>
            </div>
            <button
              type="button"
              className="per-btn per-btn-secondary"
              onClick={() => setShowInspectionForm((prev) => !prev)}
            >
              <ClipboardCheck size={16} aria-hidden="true" />{' '}
              {showInspectionForm ? 'Close Inspection Form' : 'Publish Authority Inspection'}
            </button>
          </div>

          {showInspectionForm && (
            <form
              className="per-card per-form-grid"
              style={{ marginBottom: '1rem' }}
              onSubmit={handlePublishInspection}
            >
              <div className="per-form-grid per-form-grid-two">
                <div className="per-field">
                  <label htmlFor="insp-park">Park Inspected</label>
                  <select
                    id="insp-park"
                    value={inspParkId}
                    onChange={(e) => setInspParkId(e.target.value)}
                  >
                    {catalog.map((p) => (
                      <option key={p.parkId} value={p.parkId}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="per-field">
                  <label htmlFor="insp-cat">Equipment Category</label>
                  <select
                    id="insp-cat"
                    value={inspCategory}
                    onChange={(e) => setInspCategory(e.target.value)}
                  >
                    {EQUIPMENT_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="per-form-grid per-form-grid-two">
                <div className="per-field">
                  <label htmlFor="insp-unit">Inspector Authority Unit</label>
                  <input
                    id="insp-unit"
                    value={inspUnit}
                    onChange={(e) => setInspUnit(e.target.value)}
                    required
                  />
                </div>
                <div className="per-field">
                  <label htmlFor="insp-ref">Inspection Reference ID</label>
                  <input
                    id="insp-ref"
                    value={inspRef}
                    onChange={(e) => setInspRef(e.target.value)}
                    placeholder="e.g. NDMC-INSP-2026-14"
                    required
                  />
                </div>
              </div>

              <div className="per-form-grid per-form-grid-two">
                <div className="per-field">
                  <label htmlFor="insp-date">Inspection Date</label>
                  <input
                    id="insp-date"
                    type="date"
                    value={inspDate}
                    max={todayIsoDate()}
                    onChange={(e) => setInspDate(e.target.value)}
                    required
                  />
                </div>
                <div className="per-field">
                  <label htmlFor="insp-outcome">Inspection Outcome</label>
                  <select
                    id="insp-outcome"
                    value={inspOutcome}
                    onChange={(e) => setInspOutcome(e.target.value)}
                  >
                    {INSPECTION_OUTCOMES.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="per-field">
                <label htmlFor="insp-summary">Published Inspection Summary</label>
                <textarea
                  id="insp-summary"
                  value={inspSummary}
                  onChange={(e) => setInspSummary(e.target.value)}
                  maxLength={280}
                  placeholder="Describe structural checks, safety cordoning, or repair verification."
                  required
                />
              </div>

              <div>
                <button type="submit" className="per-btn per-btn-primary">
                  Publish Authority Inspection Log
                </button>
              </div>
            </form>
          )}

          {filtered.inspections.length === 0 ? (
            <div className="per-empty">
              No inspection history has been published by the authority for the selected park or
              equipment category yet.
            </div>
          ) : (
            <div className="per-inspection-list">
              {filtered.inspections.map((insp) => (
                <article key={insp.inspectionId} className="per-card">
                  <div className="per-card-header">
                    <div>
                      <strong>{insp.parkName}</strong>{' '}
                      {insp.equipmentCategory
                        ? `— ${getEquipmentCategoryLabel(insp.equipmentCategory)}`
                        : ''}
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                        Inspection Ref: <code>{insp.inspectionRef}</code> • Unit: {insp.inspectorUnit}
                      </div>
                    </div>
                    <span className="per-status-badge per-status-acknowledged">
                      {INSPECTION_OUTCOMES.find((o) => o.id === insp.outcome)?.label || insp.outcome}
                    </span>
                  </div>
                  <p style={{ margin: '0.35rem 0' }}>{insp.summary}</p>
                  <div className="per-meta-row">
                    <span>Inspected Date: {insp.inspectedDate}</span>
                    <span>Published by Authority: {formatTimestamp(insp.publishedAt)}</span>
                    {insp.reportId && <span>Linked Report: {insp.reportId}</span>}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Official Maintenance Contacts & Park Rules */}
        <section className="per-panel" aria-labelledby="per-contacts-heading">
          <h2
            id="per-contacts-heading"
            style={{
              marginTop: 0,
              fontSize: '1.2rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
            }}
          >
            <Trees size={18} aria-hidden="true" />
            Official Maintenance Contacts &amp; Park Rules
          </h2>
          <p style={{ marginTop: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Verify responsible municipal maintenance offices, inspection schedules, and posted park
            safety rules. Also view{' '}
            <Link to="/park-maintenance-schedule" className="per-link">
              Park Maintenance &amp; Amenity Schedule
            </Link>{' '}
            or{' '}
            <Link to="/contact-directory" className="per-link">
              Public Contact Directory
            </Link>
            .
          </p>

          <div className="per-park-cards">
            {displayedParks.map((park) => (
              <article key={park.parkId} className="per-card">
                <h3 style={{ margin: '0 0 0.35rem', fontSize: '1.05rem' }}>{park.name}</h3>
                <p style={{ margin: '0 0 0.5rem', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  Ward {park.wardNumber} ({park.wardName}) • {park.address}
                </p>

                <div style={{ fontSize: '0.9rem', marginBottom: '0.65rem' }}>
                  <div>
                    <strong>Maintenance Authority:</strong> {park.maintenanceAuthority.name}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.2rem' }}>
                    <PhoneCall size={14} aria-hidden="true" />
                    <span>Official Contact:</span>
                    <a
                      href={`mailto:${park.maintenanceAuthority.officerContact}`}
                      className="per-link"
                    >
                      {park.maintenanceAuthority.officerContact}
                    </a>
                  </div>
                  <div>
                    <strong>Inspection Cycle:</strong> {park.maintenanceAuthority.inspectionCycle}
                  </div>
                  <div>
                    <strong>Rules Provenance:</strong> {park.rulesProvenance.status} (
                    {park.rulesProvenance.freshness})
                  </div>
                </div>

                <strong style={{ fontSize: '0.88rem' }}>Park Safety &amp; Usage Rules</strong>
                <ul className="per-timeline" style={{ marginBottom: '0.7rem' }}>
                  {park.parkRules.map((rule, idx) => (
                    <li key={`${park.parkId}-rule-${idx}`}>{rule}</li>
                  ))}
                </ul>

                <div className="per-actions-row">
                  {park.maintenanceAuthority.officialPortalUrl && (
                    <a
                      href={park.maintenanceAuthority.officialPortalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="per-link"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                    >
                      Official Maintenance Portal <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  )}
                  {park.rulesUrl && (
                    <a
                      href={park.rulesUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="per-link"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                    >
                      Park Rules &amp; Guidelines <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
