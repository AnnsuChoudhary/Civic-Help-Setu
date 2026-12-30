import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  Flag,
  GitMerge,
  History,
  MapPin,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  WifiOff,
  Wrench,
} from 'lucide-react';
import { LanguageContext } from '../../context/LanguageContext';
import { useOptionalAuth } from '../../context/AuthContext';
import { safeHttpUrl } from '../../utils/safeContent';
import {
  ACCESSIBLE_FEATURES,
  ACCESSIBLE_FEATURE_KEYS,
  AUTHORITIES,
  BASELINE_CORRIDOR_RECORDS,
  CONTINUITY_STATE_LABELS,
  CONTINUITY_STATES,
  EVIDENCE_CHECKLIST_ITEMS,
  FEATURE_STATUS_LABELS,
  FEATURE_STATUSES,
  JURISDICTIONS,
  OFFICIAL_HANDOFF_CHANNELS,
  RECORD_TIER_LABELS,
  RECORD_TYPE_LABELS,
  RECORD_TYPES,
  STATUS_DESCRIPTIONS,
  detectSensitiveData,
} from './catalog.js';
import {
  analyzeCorridorContinuity,
  projectGeometryToSvg,
} from './geometry.js';
import {
  buildChecklistJsonExport,
  clearWorkspaceState,
  createUserReminder,
  loadWorkspaceState,
  parseChecklistJsonImport,
  saveWorkspaceState,
  todayUtc,
  validateEvidenceUpload,
} from './storage.js';
import {
  addCommunityObservation,
  aggregateCorridorMetrics,
  buildRedactedExportSummary,
  detectSegmentConflicts,
  filterAndSearchRecords,
  linkDuplicateObservation,
} from './model.js';
import {
  fetchAuditLog,
  fetchFootpathContinuityRecords,
  fetchModerationQueue,
  moderateObservationAction,
  submitCommunityObservation,
  submitReviewerRecordAction,
} from './client.js';
import './workspace.css';

const TABS = [
  { id: 'map', key: 'footpathContinuityMap.tabs.map', fallback: '1. Route Segments & Public Map' },
  { id: 'report', key: 'footpathContinuityMap.tabs.report', fallback: '2. Report Gap & Duplicate Links' },
  { id: 'evidence', key: 'footpathContinuityMap.tabs.evidence', fallback: '3. Private Evidence & Reminders' },
  { id: 'moderation', key: 'footpathContinuityMap.tabs.moderation', fallback: '4. Reviewer Queue & History' },
  { id: 'handoff', key: 'footpathContinuityMap.tabs.handoff', fallback: '5. Official Channels & Export' },
];

const INITIAL_FILTERS = {
  query: '',
  jurisdiction: 'all',
  locality: '',
  authority: 'all',
  recordType: 'all',
  status: 'all',
  continuityState: 'all',
  evidenceLevel: 'all',
  dateFrom: '',
  dateTo: '',
  requiredFeatures: [],
  featureStatusFilter: 'any_recorded',
  sortBy: 'relevance',
};

const SORT_OPTIONS = [
  { value: 'relevance', label: 'Relevance & Match Score' },
  { value: 'continuity_gaps_first', label: 'Continuity Gaps First (Severed / Partial)' },
  { value: 'last_verified_desc', label: 'Most Recently Verified First' },
  { value: 'authority_tier', label: 'Responsible Authority (A–Z)' },
  { value: 'id_asc', label: 'Stable Identifier (A–Z)' },
];

const CONTINUITY_COLORS = {
  [CONTINUITY_STATES.CONTINUOUS]: '#047857',
  [CONTINUITY_STATES.PARTIAL_GAP]: '#b45309',
  [CONTINUITY_STATES.SEVERED_GAP]: '#b91c1c',
  [CONTINUITY_STATES.UNASSESSED]: '#475569',
};

export default function FootpathContinuityMapWorkspace(props) {
  const auth = useOptionalAuth();
  const userId = auth?.user?.id || null;
  return <FootpathContinuityInner key={userId || 'guest'} auth={auth} userId={userId} {...props} />;
}

function FootpathContinuityInner({
  auth,
  userId,
  initialTab = 'map',
  skipLiveFetch = false,
  initialRecords = null,
}) {
  const langCtx = useContext(LanguageContext);
  const t = useCallback(
    (key, fallback) => (langCtx?.t ? langCtx.t(key, fallback) : fallback),
    [langCtx]
  );

  const [activeTab, setActiveTab] = useState(initialTab);
  const tabRefs = useRef([]);

  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine === false : false
  );
  const [loadState, setLoadState] = useState(
    skipLiveFetch ? 'ready' : isOffline ? 'offline' : 'loading'
  );
  const [loadMessage, setLoadMessage] = useState(() =>
    isOffline
      ? 'Offline mode active: displaying bundled verified references and device-local draft tools.'
      : ''
  );

  const [records, setRecords] = useState(() =>
    Array.isArray(initialRecords) ? initialRecords : [...BASELINE_CORRIDOR_RECORDS]
  );
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [selectedId, setSelectedId] = useState(
    () => (Array.isArray(initialRecords) ? initialRecords[0]?.stableId : BASELINE_CORRIDOR_RECORDS[0]?.stableId) || ''
  );
  const [announcement, setAnnouncement] = useState('');

  // Tab 2: Community observation / correction / duplicate link state
  const [submissionKind, setSubmissionKind] = useState('community_observation');
  const [reportTargetId, setReportTargetId] = useState(BASELINE_CORRIDOR_RECORDS[0].stableId);
  const [reportFeatureKey, setReportFeatureKey] = useState('curbRampAtEnds');
  const [reportFeatureStatus, setReportFeatureStatus] = useState(FEATURE_STATUSES.DAMAGED_OR_PARTIAL);
  const [reportAnchorZone, setReportAnchorZone] = useState('');
  const [reportObservedDate, setReportObservedDate] = useState(() => todayUtc());
  const [reportSummary, setReportSummary] = useState('');
  const [primaryObsId, setPrimaryObsId] = useState('CO-KA-101');
  const [duplicateObsId, setDuplicateObsId] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportFeedback, setReportFeedback] = useState(null);

  // Tab 3: Local private evidence, checklist & user reminders
  const initialLocal = useMemo(() => loadWorkspaceState(userId), [userId]);
  const [checklistIds, setChecklistIds] = useState(() => initialLocal.checklistIds);
  const [evidenceInventory, setEvidenceInventory] = useState(() => initialLocal.evidenceInventory);
  const [evidenceError, setEvidenceError] = useState('');
  const [reminders, setReminders] = useState(() => initialLocal.reminders);
  const [reminderDate, setReminderDate] = useState(() => todayUtc());
  const [reminderNote, setReminderNote] = useState('');
  const [reminderError, setReminderError] = useState('');
  const [storageStatus, setStorageStatus] = useState('');

  // Tab 4: Reviewer moderation & audit log
  const [queueData, setQueueData] = useState(null);
  const [auditEntries, setAuditEntries] = useState([]);
  const [staffError, setStaffError] = useState('');
  const [staffStatus, setStaffStatus] = useState('');
  const [repairTitle, setRepairTitle] = useState('');
  const [repairTargetDate, setRepairTargetDate] = useState('2027-02-15');
  const [repairOwnerUnit, setRepairOwnerUnit] = useState('');

  // Tab 5: Editable summary & export gating
  const [customExportNotes, setCustomExportNotes] = useState('');
  const [reviewConfirmed, setReviewConfirmed] = useState(false);
  const [exportStatus, setExportStatus] = useState('');

  const syncFromApi = useCallback(async () => {
    if (skipLiveFetch) return;
    setLoadState('loading');
    const res = await fetchFootpathContinuityRecords();
    if (res.ok && res.data?.records) {
      setRecords(res.data.records);
      setLoadState('ready');
      setLoadMessage('');
      setAnnouncement(`Loaded ${res.data.records.length} footpath continuity records.`);
    } else if (res.offline) {
      setIsOffline(true);
      setLoadState('offline');
      setLoadMessage(res.error);
    } else {
      setLoadState('error');
      setLoadMessage(res.error || 'Could not reach live API; showing baseline reference records.');
    }
  }, [skipLiveFetch]);

  useEffect(() => {
    if (skipLiveFetch) return undefined;
    let active = true;
    fetchFootpathContinuityRecords().then((res) => {
      if (!active) return;
      if (res.ok && Array.isArray(res.data?.records) && res.data.records.length > 0) {
        setRecords(res.data.records);
        setLoadState('ready');
        setLoadMessage('');
      } else if (res.offline) {
        setIsOffline(true);
        setLoadState('offline');
        setLoadMessage(res.error);
      } else {
        setLoadState('error');
        setLoadMessage(res.error || 'Using bundled reference catalog due to API error.');
      }
    });
    return () => {
      active = false;
    };
  }, [skipLiveFetch]);

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => {
      setIsOffline(true);
      setLoadState('offline');
      setLoadMessage('Browser went offline. Device-local drafts, checklists, and reminders stay usable.');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const referenceDate = useMemo(() => todayUtc(), []);

  const filteredRecords = useMemo(
    () => filterAndSearchRecords(records, filters, referenceDate),
    [records, filters, referenceDate]
  );

  const selectedRecord = useMemo(
    () => filteredRecords.find((r) => r.stableId === selectedId) || filteredRecords[0] || null,
    [filteredRecords, selectedId]
  );

  const metrics = useMemo(
    () => aggregateCorridorMetrics(filteredRecords, referenceDate),
    [filteredRecords, referenceDate]
  );

  const corridorContinuity = useMemo(
    () => analyzeCorridorContinuity(filteredRecords),
    [filteredRecords]
  );

  const conflicts = useMemo(
    () => detectSegmentConflicts(filteredRecords, referenceDate),
    [filteredRecords, referenceDate]
  );

  const svgProjection = useMemo(
    () => projectGeometryToSvg(filteredRecords, { width: 760, height: 260 }),
    [filteredRecords]
  );

  const allCommunityObservations = useMemo(() => {
    const list = [];
    for (const r of records) {
      for (const o of r.communityObservations || []) {
        list.push({ ...o, segmentId: r.stableId, jurisdiction: r.jurisdiction });
      }
    }
    return list;
  }, [records]);

  const reportPiiFindings = useMemo(
    () => detectSensitiveData(`${reportSummary} ${reportAnchorZone}`),
    [reportSummary, reportAnchorZone]
  );

  const exportPacket = useMemo(
    () =>
      buildRedactedExportSummary(
        selectedRecord,
        { localChecklistIds: checklistIds, reminders, customNotes: customExportNotes },
        referenceDate
      ),
    [selectedRecord, checklistIds, reminders, customExportNotes, referenceDate]
  );

  const handleTabKeyDown = (event, index) => {
    const key = event.key;
    let next;
    if (key === 'ArrowRight') next = (index + 1) % TABS.length;
    else if (key === 'ArrowLeft') next = (index - 1 + TABS.length) % TABS.length;
    else if (key === 'Home') next = 0;
    else if (key === 'End') next = TABS.length - 1;
    else return;
    event.preventDefault();
    setActiveTab(TABS[next].id);
    tabRefs.current[next]?.focus();
  };

  const toggleFeatureFilter = (featureKey) => {
    setFilters((prev) => {
      const exists = prev.requiredFeatures.includes(featureKey);
      return {
        ...prev,
        requiredFeatures: exists
          ? prev.requiredFeatures.filter((k) => k !== featureKey)
          : [...prev.requiredFeatures, featureKey],
      };
    });
  };

  const resetAllFilters = () => {
    setFilters(INITIAL_FILTERS);
    setAnnouncement('All search terms and accessibility filters reset.');
  };

  const handleSubmitObservation = async (event) => {
    event.preventDefault();
    setReportFeedback(null);
    if (reportPiiFindings.length > 0) {
      setReportFeedback({
        ok: false,
        message: `Blocked to protect privacy: remove ${reportPiiFindings.join(', ')} before submitting.`,
      });
      return;
    }

    setReportSubmitting(true);
    if (submissionKind === 'duplicate_link_proposal') {
      const localRes = linkDuplicateObservation(records, {
        primaryObsId,
        duplicateObsId,
        reason: reportSummary || 'Duplicate physical gap reported at same corridor anchor',
        actorRole: 'citizen',
      });
      if (!localRes.ok) {
        setReportSubmitting(false);
        setReportFeedback({ ok: false, message: localRes.error });
        return;
      }
      setRecords(localRes.records);
    }

    const payload = {
      submissionKind,
      targetSegmentId: reportTargetId,
      featureKey: reportFeatureKey,
      reportedFeatureStatus: reportFeatureStatus,
      publicAnchorZone: reportAnchorZone || 'Corridor midpoint zone (~250m grid)',
      observedDate: reportObservedDate,
      summary: reportSummary,
      primaryObsId: submissionKind === 'duplicate_link_proposal' ? primaryObsId : undefined,
      duplicateObsId: submissionKind === 'duplicate_link_proposal' ? duplicateObsId : undefined,
    };

    const apiRes = await submitCommunityObservation(payload);
    if (submissionKind === 'community_observation') {
      setRecords((prev) =>
        prev.map((rec) => {
          if (rec.stableId !== reportTargetId) return rec;
          const added = addCommunityObservation(rec, {
            id: apiRes.ok ? apiRes.data?.receiptCode : undefined,
            featureKey: reportFeatureKey,
            reportedFeatureStatus: reportFeatureStatus,
            summary: reportSummary,
            observedDate: reportObservedDate,
            publicAnchorZone: reportAnchorZone || 'Corridor midpoint zone (~250m grid)',
          });
          return added.ok ? added.record : rec;
        })
      );
    }

    setReportSubmitting(false);
    if (apiRes.ok) {
      setReportFeedback({
        ok: true,
        message: `Recorded under receipt ${apiRes.data.receiptCode} as an unverified community entry (reporter location coarsened; not filed to government portals).`,
      });
      setReportSummary('');
      setAnnouncement(`Saved unverified observation receipt ${apiRes.data.receiptCode}.`);
    } else {
      setReportFeedback({
        ok: true,
        message: `Recorded locally for your session (${apiRes.offline ? 'offline' : 'server unreachable'} — ${apiRes.error}).`,
      });
    }
  };

  const handleEvidenceFileChange = async (event) => {
    setEvidenceError('');
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const buf = typeof file.arrayBuffer === 'function' ? new Uint8Array(await file.arrayBuffer()) : null;
      const check = validateEvidenceUpload({
        name: file.name,
        type: file.type,
        size: file.size,
        bytes: buf,
      });
      if (!check.valid) {
        setEvidenceError(check.error);
        return;
      }
      setEvidenceInventory((prev) => [...prev, check.metadata]);
      setAnnouncement(`Attached private stripped metadata entry for ${check.metadata.fileName}.`);
    } catch {
      setEvidenceError('Could not read file bytes locally.');
    } finally {
      event.target.value = '';
    }
  };

  const handleAddReminder = (event) => {
    event.preventDefault();
    setReminderError('');
    const res = createUserReminder({
      segmentId: selectedRecord?.stableId || 'GENERAL',
      targetDate: reminderDate,
      note: reminderNote,
    });
    if (!res.ok) {
      setReminderError(res.error);
      return;
    }
    setReminders((prev) => [...prev, res.reminder]);
    setReminderNote('');
    setAnnouncement(`Added user-entered reminder for ${res.reminder.targetDate}.`);
  };

  const handleSaveLocalDraft = () => {
    const res = saveWorkspaceState(userId, {
      checklistIds,
      evidenceInventory,
      reminders,
    });
    if (!res.ok) {
      setStorageStatus(res.reason || 'Could not save draft.');
      return;
    }
    setStorageStatus('Saved device-local checklist, stripped evidence inventory, and reminders for current session scope.');
  };

  const handleClearLocalDraft = () => {
    clearWorkspaceState(userId);
    setChecklistIds([]);
    setEvidenceInventory([]);
    setReminders([]);
    setStorageStatus('Cleared all local workspace drafts and reminders for current session scope.');
  };

  const handleExportJson = () => {
    const content = buildChecklistJsonExport({ checklistIds, evidenceInventory, reminders });
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `footpath-continuity-checklist-${todayUtc()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = parseChecklistJsonImport(text);
      if (!res.ok) {
        setStorageStatus(res.error);
        return;
      }
      setChecklistIds(res.state.checklistIds);
      setEvidenceInventory(res.state.evidenceInventory);
      setReminders(res.state.reminders);
      setStorageStatus('Imported sanitized checklist and local reminders.');
    } catch {
      setStorageStatus('Unable to read backup JSON file.');
    } finally {
      event.target.value = '';
    }
  };

  const handleLoadStaffQueue = async () => {
    setStaffError('');
    setStaffStatus('');
    const token = auth?.getToken ? await auth.getToken() : null;
    const [qRes, aRes] = await Promise.all([
      fetchModerationQueue(token),
      fetchAuditLog(token),
    ]);
    if (!qRes.ok) {
      setStaffError(qRes.error || 'Reviewer sign-in with verified staff role required.');
      return;
    }
    setQueueData(qRes.data);
    if (aRes.ok) setAuditEntries(aRes.data.entries || []);
    setStaffStatus(`Loaded moderation queue scoped to jurisdiction ${qRes.data?.actor?.jurisdiction || '*'}.`);
  };

  const handleAddRepairCommitment = async (event) => {
    event.preventDefault();
    setStaffError('');
    setStaffStatus('');
    if (!selectedRecord) return;
    const token = auth?.getToken ? await auth.getToken() : null;
    const res = await submitReviewerRecordAction(
      {
        action: 'add_repair_commitment',
        stableId: selectedRecord.stableId,
        expectedVersion: selectedRecord.version || 1,
        commitment: {
          title: repairTitle,
          targetCompletionDate: repairTargetDate,
          ownerUnit: repairOwnerUnit || AUTHORITIES[selectedRecord.authority],
          sourceUrl: selectedRecord.sourceUrl,
        },
      },
      token
    );
    if (!res.ok) {
      setStaffError(res.error || 'Unable to publish repair commitment.');
      return;
    }
    setRecords((prev) => prev.map((r) => (r.stableId === res.data.record.stableId ? res.data.record : r)));
    setRepairTitle('');
    setStaffStatus(`Published repair commitment on ${res.data.record.stableId} (v${res.data.record.version}).`);
  };

  const handleModeratePending = async (receiptCode, decision) => {
    setStaffError('');
    const token = auth?.getToken ? await auth.getToken() : null;
    const res = await moderateObservationAction({ receiptCode, decision, note: `Reviewed via queue (${decision})` }, token);
    if (!res.ok) {
      setStaffError(res.error || 'Moderation failed.');
      return;
    }
    setStaffStatus(`Updated ${receiptCode} to ${res.data.observation.moderationStatus}.`);
    await handleLoadStaffQueue();
  };

  const handleCopySummary = async () => {
    if (!reviewConfirmed || !exportPacket.ok) return;
    try {
      await navigator.clipboard.writeText(exportPacket.text);
      setExportStatus('Copied redacted preparation summary to clipboard.');
    } catch {
      setExportStatus('Clipboard unavailable; download the .txt summary instead.');
    }
  };

  const handleDownloadSummary = () => {
    if (!reviewConfirmed || !exportPacket.ok) return;
    const blob = new Blob([exportPacket.text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedRecord?.stableId || 'footpath-continuity'}-summary.txt`;
    a.click();
    URL.revokeObjectURL(url);
    setExportStatus('Downloaded plain-text preparation summary.');
  };

  return (
    <div className="fcg-workspace">
      <nav className="fcg-breadcrumb" aria-label="Breadcrumb">
        <Link to="/services">All Services</Link>
        <span aria-hidden="true">/</span>
        <Link to="/footpath-resolution">Footpath Encroachment Planner</Link>
        <span aria-hidden="true">/</span>
        <Link to="/pedestrian-barrier-map">Pedestrian Barrier Map</Link>
        <span aria-hidden="true">/</span>
        <span>Footpath Continuity &amp; Crossing Gap Map</span>
      </nav>

      <header className="fcg-hero">
        <p className="fcg-eyebrow">
          {t('footpathContinuityMap.eyebrow', 'Urban Pedestrian Accessibility & Provenance Workspace (#5232)')}
        </p>
        <h1 className="fcg-title">
          {t(
            'footpathContinuityMap.title',
            'Public City Footpath Continuity & Accessible Crossing Gap Mapping Tool'
          )}
        </h1>
        <p className="fcg-subtitle">
          {t(
            'footpathContinuityMap.subtitle',
            'Map footpath segments, individual accessible crossing features, separated verified vs community observations, duplicate reports, and municipal repair commitments — without leaking reporter locations or making unverified safety claims.'
          )}
        </p>
      </header>

      <section className="fcg-disclaimer-banner" aria-label="Platform scope and safety disclaimer">
        <ShieldAlert size={20} aria-hidden="true" />
        <div>
          <strong>Independent Civic Mapping Tool (Not a Government Portal):</strong>{' '}
          Civic Help Setu does not submit municipal complaints, certify street accessibility, or classify unassessed gaps as safe or unsafe without dated verified evidence. Public maps protect reporter location by coarsening coordinates to ~250m corridor anchors.
        </div>
      </section>

      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {loadState === 'loading' && (
        <div className="fcg-status-banner fcg-status-loading" role="status">
          <RefreshCw size={16} aria-hidden="true" /> Loading footpath continuity records and official sources...
        </div>
      )}

      {loadState === 'offline' && (
        <div className="fcg-status-banner fcg-status-offline" role="status">
          <WifiOff size={16} aria-hidden="true" />
          <span>{loadMessage}</span>
          <button type="button" className="fcg-btn-secondary" onClick={syncFromApi}>
            Retry Live Sync
          </button>
        </div>
      )}

      {loadState === 'error' && (
        <div className="fcg-status-banner fcg-status-error" role="alert">
          <AlertTriangle size={16} aria-hidden="true" />
          <span>{loadMessage}</span>
          <button type="button" className="fcg-btn-secondary" onClick={syncFromApi}>
            Retry Connection
          </button>
        </div>
      )}

      {/* Metrics Strip */}
      <section className="fcg-metrics-grid" aria-label="Corridor continuity summary">
        <div className="fcg-metric-card">
          <span className="fcg-metric-value">{metrics.totalRecords}</span>
          <span className="fcg-metric-label">Matching Segments &amp; Crossings</span>
        </div>
        <div className="fcg-metric-card">
          <span className="fcg-metric-value">{metrics.verifiedObservationCount}</span>
          <span className="fcg-metric-label">Verified Official Observations</span>
        </div>
        <div className="fcg-metric-card">
          <span className="fcg-metric-value">{metrics.communityObservationCount}</span>
          <span className="fcg-metric-label">Unverified Community Reports ({metrics.linkedDuplicateCount} linked dup.)</span>
        </div>
        <div className="fcg-metric-card">
          <span className="fcg-metric-value">{metrics.unassessedSafetyCount}</span>
          <span className="fcg-metric-label">Unassessed Gaps (Evidence Required)</span>
        </div>
        <div className="fcg-metric-card">
          <span className="fcg-metric-value">{metrics.repairCommitmentCount}</span>
          <span className="fcg-metric-label">Municipal Repair Commitments</span>
        </div>
      </section>

      {/* Tabs */}
      <div className="fcg-tablist" role="tablist" aria-label="Footpath Continuity Workspace Sections">
        {TABS.map((tab, idx) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              id={`fcg-tab-${tab.id}`}
              role="tab"
              type="button"
              aria-selected={active}
              aria-controls={`fcg-panel-${tab.id}`}
              tabIndex={active ? 0 : -1}
              className={`fcg-tab-btn ${active ? 'is-active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
            >
              {t(tab.key, tab.fallback)}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Route Segments, Continuity & Public Map */}
      {activeTab === 'map' && (
        <section
          id="fcg-panel-map"
          role="tabpanel"
          aria-labelledby="fcg-tab-map"
          className="fcg-tabpanel"
        >
          {/* Search & Multi-Filter Controls */}
          <div className="fcg-filter-card">
            <div className="fcg-filter-header">
              <h2>Search &amp; Filter Route Segments and Accessible Crossings</h2>
              <button type="button" className="fcg-btn-secondary" onClick={resetAllFilters}>
                <RotateCcw size={14} aria-hidden="true" /> Reset All Filters
              </button>
            </div>

            <div className="fcg-filter-grid">
              <div className="fcg-field">
                <label htmlFor="fcg-search-input">Plain-language or official-term search</label>
                <input
                  id="fcg-search-input"
                  type="search"
                  value={filters.query}
                  onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
                  placeholder="e.g., dropped kerb, blind path, open drain, BBMP, FGC-KA..."
                />
              </div>

              <div className="fcg-field">
                <label htmlFor="fcg-filter-jurisdiction">Jurisdiction</label>
                <select
                  id="fcg-filter-jurisdiction"
                  value={filters.jurisdiction}
                  onChange={(e) => setFilters((f) => ({ ...f, jurisdiction: e.target.value }))}
                >
                  <option value="all">All Jurisdictions</option>
                  {Object.entries(JURISDICTIONS).map(([code, name]) => (
                    <option key={code} value={code}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="fcg-field">
                <label htmlFor="fcg-filter-locality">Locality / Ward / Corridor</label>
                <input
                  id="fcg-filter-locality"
                  type="text"
                  value={filters.locality}
                  onChange={(e) => setFilters((f) => ({ ...f, locality: e.target.value }))}
                  placeholder="e.g., Indiranagar, Dadar, T. Nagar"
                />
              </div>

              <div className="fcg-field">
                <label htmlFor="fcg-filter-authority">Responsible Authority</label>
                <select
                  id="fcg-filter-authority"
                  value={filters.authority}
                  onChange={(e) => setFilters((f) => ({ ...f, authority: e.target.value }))}
                >
                  <option value="all">All Authorities</option>
                  {Object.entries(AUTHORITIES).map(([code, name]) => (
                    <option key={code} value={code}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="fcg-field">
                <label htmlFor="fcg-filter-type">Record Type</label>
                <select
                  id="fcg-filter-type"
                  value={filters.recordType}
                  onChange={(e) => setFilters((f) => ({ ...f, recordType: e.target.value }))}
                >
                  <option value="all">All Record Types</option>
                  {Object.entries(RECORD_TYPE_LABELS).map(([code, label]) => (
                    <option key={code} value={code}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="fcg-field">
                <label htmlFor="fcg-filter-status">Verification &amp; Lifecycle Status</label>
                <select
                  id="fcg-filter-status"
                  value={filters.status}
                  onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
                >
                  <option value="all">All Statuses</option>
                  {Object.entries(STATUS_DESCRIPTIONS).map(([code, info]) => (
                    <option key={code} value={code}>
                      {info.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="fcg-field">
                <label htmlFor="fcg-filter-continuity">Continuity Gap Status</label>
                <select
                  id="fcg-filter-continuity"
                  value={filters.continuityState}
                  onChange={(e) => setFilters((f) => ({ ...f, continuityState: e.target.value }))}
                >
                  <option value="all">All Continuity States</option>
                  {Object.entries(CONTINUITY_STATE_LABELS).map(([code, label]) => (
                    <option key={code} value={code}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="fcg-field">
                <label htmlFor="fcg-filter-evidence">Evidence Separation Filter</label>
                <select
                  id="fcg-filter-evidence"
                  value={filters.evidenceLevel}
                  onChange={(e) => setFilters((f) => ({ ...f, evidenceLevel: e.target.value }))}
                >
                  <option value="all">All Evidence Layers</option>
                  <option value="verified_only">Current Verified Official Evidence Only</option>
                  <option value="has_community_reports">Has Community Reports</option>
                  <option value="unassessed_needs_evidence">Unassessed (Needs Evidence)</option>
                </select>
              </div>

              <div className="fcg-field">
                <label htmlFor="fcg-filter-date-from">Verified / Published From</label>
                <input
                  id="fcg-filter-date-from"
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) => setFilters((f) => ({ ...f, dateFrom: e.target.value }))}
                />
              </div>

              <div className="fcg-field">
                <label htmlFor="fcg-filter-date-to">Verified / Published To</label>
                <input
                  id="fcg-filter-date-to"
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) => setFilters((f) => ({ ...f, dateTo: e.target.value }))}
                />
              </div>

              <div className="fcg-field">
                <label htmlFor="fcg-filter-sort">Sort Results</label>
                <select
                  id="fcg-filter-sort"
                  value={filters.sortBy}
                  onChange={(e) => setFilters((f) => ({ ...f, sortBy: e.target.value }))}
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Individual Accessibility Feature Filters */}
            <fieldset className="fcg-feature-fieldset">
              <legend>Individual Accessibility Feature Filters</legend>
              <div className="fcg-feature-mode-row">
                <label htmlFor="fcg-feature-filter-mode">Feature match mode:</label>
                <select
                  id="fcg-feature-filter-mode"
                  value={filters.featureStatusFilter}
                  onChange={(e) => setFilters((f) => ({ ...f, featureStatusFilter: e.target.value }))}
                >
                  <option value="any_recorded">Feature recorded (any status)</option>
                  <option value="present_verified">Present &amp; Verified Evidence Only</option>
                  <option value="gap_or_missing">Missing or Damaged / Partial Gap Only</option>
                </select>
              </div>
              <div className="fcg-checkbox-grid">
                {ACCESSIBLE_FEATURE_KEYS.map((featKey) => {
                  const feat = ACCESSIBLE_FEATURES[featKey];
                  const checked = filters.requiredFeatures.includes(featKey);
                  return (
                    <label key={featKey} className="fcg-checkbox-pill" htmlFor={`fcg-feat-${featKey}`}>
                      <input
                        id={`fcg-feat-${featKey}`}
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleFeatureFilter(featKey)}
                      />
                      <span>{feat.label}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <p className="fcg-result-count" role="status">
              Showing <strong>{filteredRecords.length}</strong> of <strong>{records.length}</strong> route segments &amp; crossings
            </p>
          </div>

          {/* Empty State */}
          {filteredRecords.length === 0 ? (
            <div className="fcg-empty-state" role="status">
              <h3>No footpath segments or crossings match the current filters</h3>
              <p>Try clearing one or more accessibility feature filters, expanding the date window, or resetting all filters.</p>
              <button type="button" className="fcg-btn-primary" onClick={resetAllFilters}>
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              {/* Public Corridor SVG Map (Reporter Location Coarsened) */}
              <div className="fcg-map-card">
                <div className="fcg-map-header">
                  <h2>Public Corridor Map (Reporter Location Coarsened to ~250m Anchors)</h2>
                  <span className="fcg-privacy-chip">
                    <ShieldCheck size={14} aria-hidden="true" /> Public map protects reporter location
                  </span>
                </div>

                {!svgProjection.isEmpty && (
                  <figure className="fcg-svg-figure">
                    <svg
                      viewBox={svgProjection.viewBox}
                      role="img"
                      aria-label={`Interactive footpath continuity diagram showing ${svgProjection.segments.length} segments and coarsened public anchor zones`}
                      className="fcg-corridor-svg"
                    >
                      {svgProjection.segments.map((seg) => {
                        const stroke = CONTINUITY_COLORS[seg.continuityState] || '#475569';
                        const isSelected = selectedRecord?.stableId === seg.stableId;
                        return (
                          <g key={seg.stableId}>
                            <line
                              x1={seg.p1.x}
                              y1={seg.p1.y}
                              x2={seg.p2.x}
                              y2={seg.p2.y}
                              stroke={stroke}
                              strokeWidth={isSelected ? '8' : '5'}
                              strokeDasharray={seg.recordType === RECORD_TYPES.CROSSING_GAP ? '6 4' : undefined}
                            />
                            {seg.publicZones.map((zone) => (
                              <circle
                                key={zone.observationId}
                                cx={zone.x}
                                cy={zone.y}
                                r="14"
                                fill="rgba(217, 119, 6, 0.22)"
                                stroke="#b45309"
                                strokeWidth="1.5"
                                strokeDasharray="3 2"
                              />
                            ))}
                            <circle cx={seg.p1.x} cy={seg.p1.y} r="5" fill="#0f172a" />
                            <circle cx={seg.p2.x} cy={seg.p2.y} r="5" fill="#0f172a" />
                            <text x={seg.mid.x} y={seg.mid.y - 10} textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
                              {seg.stableId}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                    <figcaption>
                      Green = documented continuity · Amber = partial gap / coarsened report zone · Red = severed crossing/segment gap · Slate = unassessed (not classified safe/unsafe). Dashed orange circles represent ~250m anonymized reporter corridor zones (exact GPS never plotted).
                    </figcaption>
                  </figure>
                )}

                {corridorContinuity.geometryWarnings.length > 0 && (
                  <div className="fcg-warning-box" role="status">
                    <strong>Geometry &amp; Continuity Edge-Case Checks ({corridorContinuity.gapCount} gap(s)):</strong>
                    <ul>
                      {corridorContinuity.geometryWarnings.slice(0, 5).map((w, idx) => (
                        <li key={`${w.stableId}-${idx}`}>
                          <strong>{w.stableId}:</strong> {w.message}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {conflicts.length > 0 && (
                  <div className="fcg-conflict-box" role="alert">
                    <strong>Transparent Data &amp; Source Conflicts ({conflicts.length}):</strong>
                    <ul>
                      {conflicts.map((c, idx) => (
                        <li key={`${c.type}-${idx}`}>
                          <strong>{c.type}:</strong> {c.message}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Segment Cards + Selected Detail Split */}
              <div className="fcg-split-layout">
                <div className="fcg-list-pane" aria-label="Filtered route segments">
                  {filteredRecords.map((rec) => {
                    const isSelected = selectedRecord?.stableId === rec.stableId;
                    return (
                      <article
                        key={rec.stableId}
                        className={`fcg-segment-card ${isSelected ? 'is-selected' : ''}`}
                      >
                        <div className="fcg-card-top">
                          <span className="fcg-id-badge">{rec.stableId}</span>
                          <span className="fcg-tier-badge">
                            {RECORD_TIER_LABELS[rec.recordTier] || rec.recordTier}
                          </span>
                          <span className={`fcg-safety-pill fcg-safety-${rec.safetyDisclosure.state}`}>
                            {rec.safetyDisclosure.badgeLabel}
                          </span>
                        </div>

                        <h3>
                          <button
                            type="button"
                            className="fcg-select-heading-btn"
                            onClick={() => {
                              setSelectedId(rec.stableId);
                              setReportTargetId(rec.stableId);
                            }}
                            aria-pressed={isSelected}
                          >
                            {rec.title}
                          </button>
                        </h3>

                        <p className="fcg-meta-line">
                          <MapPin size={14} aria-hidden="true" />{' '}
                          {JURISDICTIONS[rec.jurisdiction] || rec.jurisdiction} · {rec.locality}
                        </p>
                        <p className="fcg-meta-line">
                          Authority: <strong>{AUTHORITIES[rec.authority] || rec.authority}</strong> · Type:{' '}
                          {RECORD_TYPE_LABELS[rec.recordType] || rec.recordType}
                        </p>

                        {rec.missingFields.length > 0 && (
                          <p className="fcg-partial-badge">
                            Partial / Incomplete Record — Missing: {rec.missingFields.join(', ')}
                          </p>
                        )}

                        <div className="fcg-match-reasons">
                          <strong>Why this matched:</strong>{' '}
                          {rec.matchReasons.join(' · ')}
                        </div>
                      </article>
                    );
                  })}
                </div>

                {selectedRecord && (
                  <aside className="fcg-detail-pane" aria-label="Selected segment provenance and features">
                    <div className="fcg-detail-header">
                      <h2>{selectedRecord.title}</h2>
                      <p>
                        <strong>{selectedRecord.stableId}</strong> (v{selectedRecord.version || 1}) ·{' '}
                        {selectedRecord.statusInfo.label}
                      </p>
                      <p className="fcg-plain-state">
                        <strong>State in plain language:</strong> {selectedRecord.statusInfo.plainLanguage}{' '}
                        <strong>Next available action:</strong> {selectedRecord.statusInfo.nextAction}
                      </p>
                    </div>

                    <div className={`fcg-safety-callout fcg-safety-${selectedRecord.safetyDisclosure.state}`}>
                      <strong>Safety Evidence Disclosure:</strong>{' '}
                      {selectedRecord.safetyDisclosure.badgeLabel}
                      <p>{selectedRecord.safetyDisclosure.explanation}</p>
                    </div>

                    {/* Provenance & Dates */}
                    <div className="fcg-detail-section">
                      <h3>Official Provenance &amp; Dates</h3>
                      <dl className="fcg-dl">
                        <dt>Official Source</dt>
                        <dd>
                          {safeHttpUrl(selectedRecord.sourceUrl) ? (
                            <a
                              href={safeHttpUrl(selectedRecord.sourceUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {selectedRecord.sourceTitle || selectedRecord.sourceUrl} (leaves Civic Help Setu){' '}
                              <ExternalLink size={13} aria-hidden="true" />
                            </a>
                          ) : (
                            <span>No verified official URL recorded</span>
                          )}
                        </dd>
                        <dt>Official Publication Date</dt>
                        <dd>{selectedRecord.publicationDate || 'Not stated by official source'}</dd>
                        <dt>Last Verified Date (Official)</dt>
                        <dd>
                          {selectedRecord.lastVerifiedDate || 'Unverified'} —{' '}
                          <em>{selectedRecord.freshness.reason}</em>
                        </dd>
                        <dt>Official Claim</dt>
                        <dd>{selectedRecord.officialClaim || 'None recorded'}</dd>
                        <dt>Explanatory Guidance (Non-Statutory)</dt>
                        <dd>{selectedRecord.explanatoryGuidance || 'None recorded'}</dd>
                      </dl>
                    </div>

                    {/* Individual Accessible Features */}
                    <div className="fcg-detail-section">
                      <h3>Individual Accessible Features (Recorded Separately)</h3>
                      <ul className="fcg-feature-list">
                        {selectedRecord.featureSummary.entries.map((feat) => (
                          <li key={feat.key} className="fcg-feature-item">
                            <div>
                              <strong>{feat.label}</strong>
                              <span className={`fcg-feat-status status-${feat.status}`}>
                                {feat.statusLabel}
                              </span>
                            </div>
                            <p className="fcg-feat-note">
                              {feat.note || 'No additional field note.'}{' '}
                              {feat.evidenceDate
                                ? `(Evidence date: ${feat.evidenceDate})`
                                : '(Unverified — no dated field evidence)'}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Verified vs Community Observations (Strictly Separated) */}
                    <div className="fcg-detail-section">
                      <h3>Verified Official Observations ({selectedRecord.verifiedObservations?.length || 0})</h3>
                      {selectedRecord.verifiedObservations?.length ? (
                        <ul className="fcg-obs-list">
                          {selectedRecord.verifiedObservations.map((vo) => (
                            <li key={vo.id} className="fcg-verified-obs">
                              <strong>[{vo.date}] {AUTHORITIES[vo.authority] || vo.authority}:</strong> {vo.summary}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="fcg-muted">No verified official inspection observations yet.</p>
                      )}
                    </div>

                    <div className="fcg-detail-section fcg-community-section">
                      <h3>
                        Unverified Community Observations ({selectedRecord.communityObservations?.length || 0})
                      </h3>
                      <p className="fcg-muted">
                        Kept separate from verified municipal records. Reporter GPS &amp; addresses are stripped and snapped to ~250m corridor anchor zones.
                      </p>
                      {selectedRecord.communityObservations?.length ? (
                        <ul className="fcg-obs-list">
                          {selectedRecord.communityObservations.map((co) => (
                            <li key={co.id} className="fcg-community-obs">
                              <div className="fcg-obs-meta">
                                <strong>{co.id}</strong> · {co.observedDate || 'Undated'} ·{' '}
                                <span>Moderation: {co.moderationStatus}</span>
                                {co.duplicateOfId && (
                                  <span className="fcg-dup-badge">
                                    <GitMerge size={12} aria-hidden="true" /> Linked Duplicate of {co.duplicateOfId}
                                  </span>
                                )}
                              </div>
                              <p>{co.summary}</p>
                              <p className="fcg-anchor-line">
                                Public anchor zone: {co.publicAnchorZone} (Exact reporter location protected)
                              </p>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="fcg-muted">No unverified community reports on this segment.</p>
                      )}
                    </div>

                    {/* Municipal Repair Commitments */}
                    <div className="fcg-detail-section">
                      <h3>
                        <Wrench size={16} aria-hidden="true" /> Municipal Repair Commitments ({selectedRecord.repairCommitments?.length || 0})
                      </h3>
                      {selectedRecord.repairCommitments?.length ? (
                        <ul className="fcg-obs-list">
                          {selectedRecord.repairCommitments.map((rc) => (
                            <li key={rc.id} className="fcg-repair-card">
                              <strong>{rc.id}: {rc.title}</strong>
                              <p>
                                Owner: {rc.ownerUnit} · Status: <strong>{rc.status}</strong> · Published:{' '}
                                {rc.publishedDate || 'N/A'} · Target Completion:{' '}
                                <strong>{rc.targetCompletionDate || 'Unlisted'}</strong>
                              </p>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="fcg-muted">No published municipal repair commitments linked to this segment.</p>
                      )}
                    </div>

                    {/* Linked Amendments, Superseding & Chronological Version History */}
                    <div className="fcg-detail-section">
                      <h3>
                        <History size={16} aria-hidden="true" /> Linked Records &amp; Chronological History
                      </h3>
                      {selectedRecord.relationships?.supersedesId && (
                        <p>Supersedes archived record: <strong>{selectedRecord.relationships.supersedesId}</strong></p>
                      )}
                      {selectedRecord.relationships?.supersededById && (
                        <p>Superseded by current notice: <strong>{selectedRecord.relationships.supersededById}</strong></p>
                      )}
                      <ul className="fcg-history-list">
                        {(selectedRecord.history || []).map((h, idx) => (
                          <li key={`${h.version}-${idx}`}>
                            <strong>v{h.version}</strong> ({h.timestamp?.slice(0, 10)}) [{h.actorRole}]: {h.summary}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </aside>
                )}
              </div>
            </>
          )}
        </section>
      )}

      {/* TAB 2: Community Observation, Correction & Duplicate Linking */}
      {activeTab === 'report' && (
        <section
          id="fcg-panel-report"
          role="tabpanel"
          aria-labelledby="fcg-tab-report"
          className="fcg-tabpanel"
        >
          <div className="fcg-form-card">
            <h2>Submit Unverified Observation, Correction Request, or Duplicate Link</h2>
            <p className="fcg-muted">
              Submissions remain separate from official municipal records until verified. Do not enter personal names, phone numbers, emails, Aadhaar/PAN, or exact home/flat addresses — reporter coordinates are coarsened before display.
            </p>

            <form onSubmit={handleSubmitObservation} className="fcg-form">
              <div className="fcg-filter-grid">
                <div className="fcg-field">
                  <label htmlFor="fcg-sub-kind">Submission Type</label>
                  <select
                    id="fcg-sub-kind"
                    value={submissionKind}
                    onChange={(e) => setSubmissionKind(e.target.value)}
                  >
                    <option value="community_observation">Unverified Obstruction / Gap Report</option>
                    <option value="correction_request">Correction / Stale Source Flag</option>
                    <option value="duplicate_link_proposal">Link Duplicate Report to Primary</option>
                  </select>
                </div>

                <div className="fcg-field">
                  <label htmlFor="fcg-sub-target">Target Segment or Crossing</label>
                  <select
                    id="fcg-sub-target"
                    value={reportTargetId}
                    onChange={(e) => setReportTargetId(e.target.value)}
                  >
                    {records.map((r) => (
                      <option key={r.stableId} value={r.stableId}>
                        {r.stableId} — {r.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="fcg-field">
                  <label htmlFor="fcg-sub-feature">Individual Accessible Feature</label>
                  <select
                    id="fcg-sub-feature"
                    value={reportFeatureKey}
                    onChange={(e) => setReportFeatureKey(e.target.value)}
                  >
                    {ACCESSIBLE_FEATURE_KEYS.map((k) => (
                      <option key={k} value={k}>
                        {ACCESSIBLE_FEATURES[k].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="fcg-field">
                  <label htmlFor="fcg-sub-feat-status">Observed Feature Condition</label>
                  <select
                    id="fcg-sub-feat-status"
                    value={reportFeatureStatus}
                    onChange={(e) => setReportFeatureStatus(e.target.value)}
                  >
                    {Object.entries(FEATURE_STATUS_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="fcg-field">
                  <label htmlFor="fcg-sub-date">Observation Date</label>
                  <input
                    id="fcg-sub-date"
                    type="date"
                    value={reportObservedDate}
                    onChange={(e) => setReportObservedDate(e.target.value)}
                  />
                </div>

                <div className="fcg-field">
                  <label htmlFor="fcg-sub-anchor">Public Corridor Landmark Zone (No Home Address)</label>
                  <input
                    id="fcg-sub-anchor"
                    type="text"
                    value={reportAnchorZone}
                    onChange={(e) => setReportAnchorZone(e.target.value)}
                    placeholder="e.g., Near 12th Main signal junction (~250m grid)"
                  />
                </div>
              </div>

              {submissionKind === 'duplicate_link_proposal' && (
                <div className="fcg-filter-grid">
                  <div className="fcg-field">
                    <label htmlFor="fcg-dup-primary">Primary Observation ID</label>
                    <select
                      id="fcg-dup-primary"
                      value={primaryObsId}
                      onChange={(e) => setPrimaryObsId(e.target.value)}
                    >
                      {allCommunityObservations.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.id} ({o.segmentId})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="fcg-field">
                    <label htmlFor="fcg-dup-secondary">Duplicate Observation ID to Link</label>
                    <select
                      id="fcg-dup-secondary"
                      value={duplicateObsId}
                      onChange={(e) => setDuplicateObsId(e.target.value)}
                    >
                      <option value="">Select duplicate observation</option>
                      {allCommunityObservations.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.id} ({o.segmentId})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="fcg-field">
                <label htmlFor="fcg-sub-summary">Factual Condition Description (Min 8 chars, zero PII)</label>
                <textarea
                  id="fcg-sub-summary"
                  rows={3}
                  value={reportSummary}
                  onChange={(e) => setReportSummary(e.target.value)}
                  placeholder="Describe only physical footpath, curb ramp, drain cover, or crossing conditions..."
                  required
                />
              </div>

              {reportPiiFindings.length > 0 && (
                <div className="fcg-conflict-box" role="alert">
                  Privacy guard blocked submission: detected {reportPiiFindings.join(', ')}. Remove personal identifiers before continuing.
                </div>
              )}

              {reportFeedback && (
                <div
                  className={`fcg-status-banner ${reportFeedback.ok ? 'fcg-status-success' : 'fcg-status-error'}`}
                  role={reportFeedback.ok ? 'status' : 'alert'}
                >
                  {reportFeedback.message}
                </div>
              )}

              <button
                type="submit"
                className="fcg-btn-primary"
                disabled={reportSubmitting || reportPiiFindings.length > 0}
              >
                <Flag size={16} aria-hidden="true" />{' '}
                {reportSubmitting ? 'Submitting...' : 'Submit Unverified Entry'}
              </button>
            </form>
          </div>
        </section>
      )}

      {/* TAB 3: Private Evidence, Checklist & Local Reminders */}
      {activeTab === 'evidence' && (
        <section
          id="fcg-panel-evidence"
          role="tabpanel"
          aria-labelledby="fcg-tab-evidence"
          className="fcg-tabpanel"
        >
          <div className="fcg-two-col">
            <div className="fcg-form-card">
              <h2>
                <ClipboardCheck size={18} aria-hidden="true" /> Optional Preparation Checklist &amp; Local Evidence
              </h2>
              <p className="fcg-muted">
                Files are validated locally in your browser (JPG, PNG, WEBP, PDF up to 2 MB; SVG/HTML/executables rejected). EXIF/GPS metadata is stripped from raster images locally and attachments stay strictly on your device.
              </p>

              <ul className="fcg-checklist">
                {EVIDENCE_CHECKLIST_ITEMS.map((item) => {
                  const checked = checklistIds.includes(item.id);
                  return (
                    <li key={item.id}>
                      <label htmlFor={`fcg-chk-${item.id}`} className="fcg-check-row">
                        <input
                          id={`fcg-chk-${item.id}`}
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setChecklistIds((prev) =>
                              prev.includes(item.id)
                                ? prev.filter((x) => x !== item.id)
                                : [...prev, item.id]
                            )
                          }
                        />
                        <span>
                          <strong>{item.label}</strong>
                          <small>{item.note}</small>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>

              <div className="fcg-field">
                <label htmlFor="fcg-evidence-upload">
                  Validate &amp; Strip Evidence Metadata Locally (JPG, PNG, WEBP, PDF, max 2 MB)
                </label>
                <input
                  id="fcg-evidence-upload"
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                  onChange={handleEvidenceFileChange}
                />
              </div>

              {evidenceError && (
                <div className="fcg-status-banner fcg-status-error" role="alert">
                  {evidenceError}
                </div>
              )}

              {evidenceInventory.length > 0 && (
                <ul className="fcg-obs-list" aria-label="Local stripped evidence metadata">
                  {evidenceInventory.map((ev) => (
                    <li key={ev.id} className="fcg-evidence-item">
                      <strong>{ev.fileName}</strong> ({ev.mimeType}, {ev.strippedSizeBytes} bytes) ·{' '}
                      {ev.metadataStripped ? 'EXIF/metadata stripped locally' : 'Device-only file'}
                      <p className="fcg-muted">{ev.warning}</p>
                    </li>
                  ))}
                </ul>
              )}

              <div className="fcg-action-row">
                <button type="button" className="fcg-btn-primary" onClick={handleSaveLocalDraft}>
                  Save Device-Local Draft
                </button>
                <button type="button" className="fcg-btn-secondary" onClick={handleClearLocalDraft}>
                  Clear Session Local Data
                </button>
                <button type="button" className="fcg-btn-secondary" onClick={handleExportJson}>
                  <Download size={14} aria-hidden="true" /> Export JSON Backup
                </button>
                <label htmlFor="fcg-import-json" className="fcg-btn-secondary fcg-file-btn">
                  Import JSON Backup
                  <input
                    id="fcg-import-json"
                    type="file"
                    accept=".json,application/json"
                    onChange={handleImportJson}
                    className="sr-only"
                  />
                </label>
              </div>
              {storageStatus && (
                <p className="fcg-status-note" role="status">
                  {storageStatus}
                </p>
              )}
            </div>

            <div className="fcg-form-card">
              <h2>User-Entered Follow-Up Reminders (Non-Official)</h2>
              <p className="fcg-muted">
                User-entered reminders are stored only for your own re-check schedule and are strictly labeled separate from official municipal target dates.
              </p>

              <form onSubmit={handleAddReminder} className="fcg-form">
                <div className="fcg-field">
                  <label htmlFor="fcg-rem-date">Local Re-Check Reminder Date</label>
                  <input
                    id="fcg-rem-date"
                    type="date"
                    value={reminderDate}
                    onChange={(e) => setReminderDate(e.target.value)}
                    required
                  />
                </div>
                <div className="fcg-field">
                  <label htmlFor="fcg-rem-note">Reminder Note (Zero PII)</label>
                  <input
                    id="fcg-rem-note"
                    type="text"
                    value={reminderNote}
                    onChange={(e) => setReminderNote(e.target.value)}
                    placeholder="e.g., Re-check tactile paver repair near metro exit"
                  />
                </div>
                {reminderError && (
                  <div className="fcg-status-banner fcg-status-error" role="alert">
                    {reminderError}
                  </div>
                )}
                <button type="submit" className="fcg-btn-primary">
                  Add Personal Re-Check Reminder
                </button>
              </form>

              <ul className="fcg-obs-list" aria-label="User-entered local reminders">
                {reminders.length === 0 ? (
                  <li className="fcg-muted">No user-entered reminders saved yet.</li>
                ) : (
                  reminders.map((rem) => (
                    <li key={rem.id} className="fcg-reminder-item">
                      <strong>{rem.targetDate}</strong> ({rem.segmentId}) — {rem.note || 'Follow-up re-check'}
                      <span className="fcg-reminder-tag">User-entered reminder (non-official)</span>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* TAB 4: Maintainer Review Queue & Chronological Audit History */}
      {activeTab === 'moderation' && (
        <section
          id="fcg-panel-moderation"
          role="tabpanel"
          aria-labelledby="fcg-tab-moderation"
          className="fcg-tabpanel"
        >
          <div className="fcg-form-card">
            <h2>Reviewer Moderation Queue, Repair Commitments &amp; Audit History</h2>
            <p className="fcg-muted">
              Server endpoints enforce verified Clerk JWT roles (`inspector` / `admin`) and jurisdiction scoping. Unauthorized or cross-jurisdiction writes are rejected on the server.
            </p>

            <div className="fcg-action-row">
              <button type="button" className="fcg-btn-primary" onClick={handleLoadStaffQueue}>
                Load Server Moderation Queue &amp; Audit Trail
              </button>
            </div>

            {staffError && (
              <div className="fcg-status-banner fcg-status-error" role="alert">
                {staffError}
              </div>
            )}
            {staffStatus && (
              <div className="fcg-status-banner fcg-status-success" role="status">
                {staffStatus}
              </div>
            )}

            <form onSubmit={handleAddRepairCommitment} className="fcg-form fcg-subform">
              <h3>Publish Municipal Repair Commitment ({selectedRecord?.stableId || 'Select segment'})</h3>
              <div className="fcg-filter-grid">
                <div className="fcg-field">
                  <label htmlFor="fcg-rc-title">Repair Commitment Summary</label>
                  <input
                    id="fcg-rc-title"
                    type="text"
                    value={repairTitle}
                    onChange={(e) => setRepairTitle(e.target.value)}
                    placeholder="e.g., Install 1:12 dropped kerb on east crossing apron"
                    required
                  />
                </div>
                <div className="fcg-field">
                  <label htmlFor="fcg-rc-date">Published Target Completion Date</label>
                  <input
                    id="fcg-rc-date"
                    type="date"
                    value={repairTargetDate}
                    onChange={(e) => setRepairTargetDate(e.target.value)}
                  />
                </div>
                <div className="fcg-field">
                  <label htmlFor="fcg-rc-owner">Responsible Municipal Division</label>
                  <input
                    id="fcg-rc-owner"
                    type="text"
                    value={repairOwnerUnit}
                    onChange={(e) => setRepairOwnerUnit(e.target.value)}
                    placeholder="e.g., Ward Engineering Division"
                  />
                </div>
              </div>
              <button type="submit" className="fcg-btn-secondary">
                Publish Repair Commitment (Server Auth Required)
              </button>
            </form>

            {queueData && (
              <div className="fcg-detail-section">
                <h3>Pending Community Observations ({queueData.pendingObservations?.length || 0})</h3>
                {queueData.pendingObservations?.length ? (
                  <ul className="fcg-obs-list">
                    {queueData.pendingObservations.map((obs) => (
                      <li key={obs.receiptCode} className="fcg-community-obs">
                        <strong>{obs.receiptCode}</strong> ({obs.jurisdiction}) — {obs.summary}
                        <div className="fcg-action-row">
                          <button
                            type="button"
                            className="fcg-btn-secondary"
                            onClick={() => handleModeratePending(obs.receiptCode, 'approve_observation')}
                          >
                            Approve as Community Report
                          </button>
                          <button
                            type="button"
                            className="fcg-btn-secondary"
                            onClick={() => handleModeratePending(obs.receiptCode, 'link_duplicate')}
                          >
                            Mark Linked Duplicate
                          </button>
                          <button
                            type="button"
                            className="fcg-btn-secondary"
                            onClick={() => handleModeratePending(obs.receiptCode, 'reject_observation')}
                          >
                            Reject
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="fcg-muted">No pending observations in your scoped jurisdiction.</p>
                )}
              </div>
            )}

            {auditEntries.length > 0 && (
              <div className="fcg-detail-section">
                <h3>Chronological Server Audit Log ({auditEntries.length})</h3>
                <ul className="fcg-history-list">
                  {auditEntries.map((entry, i) => (
                    <li key={`${entry.timestamp}-${i}`}>
                      <strong>{entry.timestamp}</strong> [{entry.event}] {entry.summary}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 5: Official Channels & Exportable Packet */}
      {activeTab === 'handoff' && (
        <section
          id="fcg-panel-handoff"
          role="tabpanel"
          aria-labelledby="fcg-tab-handoff"
          className="fcg-tabpanel"
        >
          <div className="fcg-two-col">
            <div className="fcg-form-card">
              <h2>Official Municipal &amp; Accessibility Channels</h2>
              <p className="fcg-muted">
                Civic Help Setu never files complaints or requests on your behalf. Use the verified authority portals below to lodge or follow up on footpath repairs directly.
              </p>

              {(OFFICIAL_HANDOFF_CHANNELS[selectedRecord?.jurisdiction || 'IN'] || OFFICIAL_HANDOFF_CHANNELS.IN).map(
                (ch) => {
                  const safeUrl = safeHttpUrl(ch.url);
                  return (
                    <div key={ch.label} className="fcg-handoff-card">
                      <h3>{ch.label}</h3>
                      <p>{ch.scope}</p>
                      {safeUrl && (
                        <a href={safeUrl} target="_blank" rel="noopener noreferrer" className="fcg-ext-link">
                          Open Official Portal (leaves Civic Help Setu) <ExternalLink size={14} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  );
                }
              )}
            </div>

            <div className="fcg-form-card">
              <h2>Editable Redacted Summary &amp; Export Packet</h2>
              <div className="fcg-field">
                <label htmlFor="fcg-export-notes">Additional Neutral Field Notes (Zero PII)</label>
                <textarea
                  id="fcg-export-notes"
                  rows={3}
                  value={customExportNotes}
                  onChange={(e) => setCustomExportNotes(e.target.value)}
                  placeholder="Optional factual observation notes to include in downloaded packet..."
                />
              </div>

              {!exportPacket.ok ? (
                <div className="fcg-conflict-box" role="alert">
                  {exportPacket.error}
                </div>
              ) : (
                <>
                  <div className="fcg-field">
                    <label htmlFor="fcg-export-preview">Generated Plain-Text Packet Preview</label>
                    <textarea
                      id="fcg-export-preview"
                      rows={11}
                      readOnly
                      value={exportPacket.text}
                    />
                  </div>

                  <label htmlFor="fcg-export-confirm" className="fcg-check-row">
                    <input
                      id="fcg-export-confirm"
                      type="checkbox"
                      checked={reviewConfirmed}
                      onChange={(e) => setReviewConfirmed(e.target.checked)}
                    />
                    <span>
                      I have reviewed the summary above, confirmed no personal identifiers or exact home addresses appear, and understand Civic Help Setu does not submit this to authorities.
                    </span>
                  </label>

                  <div className="fcg-action-row">
                    <button
                      type="button"
                      className="fcg-btn-primary"
                      disabled={!reviewConfirmed}
                      onClick={handleCopySummary}
                    >
                      <Copy size={14} aria-hidden="true" /> Copy Summary
                    </button>
                    <button
                      type="button"
                      className="fcg-btn-secondary"
                      disabled={!reviewConfirmed}
                      onClick={handleDownloadSummary}
                    >
                      <Download size={14} aria-hidden="true" /> Download .txt Packet
                    </button>
                  </div>

                  {exportStatus && (
                    <p className="fcg-status-note" role="status">
                      <CheckCircle2 size={14} aria-hidden="true" /> {exportStatus}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
