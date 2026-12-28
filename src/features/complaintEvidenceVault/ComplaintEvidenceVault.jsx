import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileCheck2,
  Info,
  Lock,
  RefreshCw,
  Shield,
  ShieldAlert,
  Trash2,
  Undo2,
} from 'lucide-react';
import {
  COMPLAINT_CATEGORIES,
  DEFAULT_RETENTION_DAYS,
  FOLLOW_UP_EVENT_TYPES,
  GRANT_PURPOSES,
  INDEPENDENCE_DISCLAIMER,
  JURISDICTIONS,
  LAST_CATALOG_REVIEW,
  MAX_GRANT_READS,
  MAX_GRANT_TTL_HOURS,
  PROHIBITED_DATA_GUIDANCE,
  RETENTION_PRESETS,
  SOURCE_STATUS_META,
  resolveRouting,
} from './complaintEvidenceVaultCatalog.js';
import {
  addComplaintCase,
  addEvidenceItem,
  addFollowUp,
  buildSafeExport,
  cancelEvidenceDeletion,
  createEmptyVaultState,
  createReviewGrant,
  deleteComplaintCase,
  deleteFollowUp,
  detectSensitiveData,
  fingerprintFileBytes,
  grantConsent,
  purgeEvidenceNow,
  readEvidenceWithGrant,
  requestEvidenceDeletion,
  revokeReviewGrant,
  runRetentionSweep,
  toggleChecklistItem,
  toggleLegalHold,
  verifyVaultAuditLog,
  withdrawConsent,
} from './complaintEvidenceVaultEngine.js';
import {
  clearVaultScope,
  loadVaultState,
  saveVaultState,
} from './complaintEvidenceVaultStorage.js';
import './complaintEvidenceVault.css';

const TABS = [
  { id: 'routing', label: '1. Routing & Sources' },
  { id: 'cases', label: '2. Consent & Cases' },
  { id: 'evidence', label: '3. Evidence & Retention' },
  { id: 'access', label: '4. Access & Audit Log' },
  { id: 'followup', label: '5. Follow-Up & Export' },
];

const formatDate = (ms) => {
  if (!ms) return '—';
  try {
    return new Date(ms).toISOString().slice(0, 10);
  } catch {
    return '—';
  }
};

const formatDateTime = (ms) => {
  if (!ms) return '—';
  try {
    return new Date(ms).toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
  } catch {
    return '—';
  }
};

const formatBytes = (bytes) => {
  const n = Number(bytes) || 0;
  if (n === 0) return '0 B (no file)';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KiB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MiB`;
};

const StatusBadge = ({ status }) => {
  const meta = SOURCE_STATUS_META[status] || SOURCE_STATUS_META.unavailable;
  const Icon =
    meta.tone === 'ok' ? CheckCircle2 : meta.tone === 'warn' ? AlertTriangle : Info;
  return (
    <span className={`cev-badge cev-badge--${meta.tone}`}>
      <Icon size={13} aria-hidden="true" />
      {meta.label}
    </span>
  );
};

export default function ComplaintEvidenceVault({
  scopeId = 'guest',
  storage,
  now = () => Date.now(),
  skipInitialDelay = false,
}) {
  const [activeTab, setActiveTab] = useState('routing');
  const [loading, setLoading] = useState(!skipInitialDelay);
  const [jurisdiction, setJurisdiction] = useState('central');
  const [category, setCategory] = useState('municipal_service');
  const [vault, setVault] = useState(() => createEmptyVaultState(now()));
  const [storageCorrupted, setStorageCorrupted] = useState(false);
  const [feedback, setFeedback] = useState(null); // { tone: 'success'|'error'|'warn'|'info', text }

  // Consent form state
  const [consentLocalStorage, setConsentLocalStorage] = useState(false);
  const [consentAutoRedact, setConsentAutoRedact] = useState(true);
  const [consentRetention, setConsentRetention] = useState(true);

  // Complaint case form state
  const [caseTitle, setCaseTitle] = useState('');
  const [caseRefSuffix, setCaseRefSuffix] = useState('');
  const [caseSummary, setCaseSummary] = useState('');
  const [caseFiledDate, setCaseFiledDate] = useState('');
  const [caseRetentionDays, setCaseRetentionDays] = useState(DEFAULT_RETENTION_DAYS);

  // Evidence form state
  const [selectedCaseId, setSelectedCaseId] = useState('');
  const [evLabel, setEvLabel] = useState('');
  const [evNote, setEvNote] = useState('');
  const [evRetentionDays, setEvRetentionDays] = useState(DEFAULT_RETENTION_DAYS);
  const [evFileMeta, setEvFileMeta] = useState(null);
  const [hashingFile, setHashingFile] = useState(false);
  const [holdReasons, setHoldReasons] = useState({});

  // Grant & reviewer preview state
  const [grantEvidenceId, setGrantEvidenceId] = useState('');
  const [grantReviewer, setGrantReviewer] = useState('');
  const [grantPurpose, setGrantPurpose] = useState('case_review');
  const [grantTtlHours, setGrantTtlHours] = useState(24);
  const [grantMaxReads, setGrantMaxReads] = useState(3);
  const [previewResult, setPreviewResult] = useState(null);

  // Follow-up form state
  const [fuCaseId, setFuCaseId] = useState('');
  const [fuEventType, setFuEventType] = useState('submitted');
  const [fuEventDate, setFuEventDate] = useState(LAST_CATALOG_REVIEW);
  const [fuNextDueDate, setFuNextDueDate] = useState('');
  const [fuNote, setFuNote] = useState('');

  const tabRefs = useRef([]);

  const showMessage = (tone, text) => {
    setFeedback({ tone, text });
  };

  // Load saved state cleanly on mount (opt-in consent respected)
  useEffect(() => {
    let active = true;
    const hydrate = () => {
      const loaded = loadVaultState(scopeId, { storage, now });
      if (!active) return;
      setVault(loaded.state);
      if (loaded.corrupted) {
        setStorageCorrupted(true);
        showMessage(
          'error',
          'Saved local vault data looked corrupted and was not loaded. Reset the local store to start fresh.'
        );
      } else if (!loaded.ok && loaded.error !== 'storage_unavailable') {
        showMessage('error', 'Browser storage could not be read. You can still browse official routing and checklists.');
      }
      if (loaded.state?.cases?.length) {
        setSelectedCaseId((prev) => prev || loaded.state.cases[0].id);
        setFuCaseId((prev) => prev || loaded.state.cases[0].id);
      }
      setLoading(false);
    };

    if (skipInitialDelay) {
      hydrate();
    } else {
      const timer = setTimeout(hydrate, 0);
      return () => {
        active = false;
        clearTimeout(timer);
      };
    }
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopeId]);

  const persistIfAllowed = (nextState, successText) => {
    setVault(nextState);
    if (!nextState.consent?.granted) return true;
    const saved = saveVaultState(nextState, scopeId, { storage });
    if (!saved.ok) {
      showMessage(
        'error',
        saved.message || 'Changes are active in memory only because browser storage write failed.'
      );
      return false;
    }
    if (successText) showMessage('success', successText);
    return true;
  };

  const routing = useMemo(
    () => resolveRouting({ jurisdiction, category, today: LAST_CATALOG_REVIEW }),
    [jurisdiction, category]
  );

  const auditIntegrity = useMemo(() => verifyVaultAuditLog(vault), [vault]);
  const caseKey = `${jurisdiction}:${category}`;
  const checkedIds = vault.checklistProgress?.[caseKey] || [];
  const activeGrantsCount = vault.grants.filter(
    (g) => !g.revoked && g.expiresAt > now() && g.readsLeft > 0
  ).length;

  const caseTitleHits = useMemo(
    () => detectSensitiveData(`${caseTitle} ${caseRefSuffix} ${caseSummary}`),
    [caseTitle, caseRefSuffix, caseSummary]
  );

  const exportPayload = useMemo(() => buildSafeExport(vault, now()), [vault, now]);

  const handleTabKeyDown = (event, index) => {
    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TABS.length - 1;
    if (nextIndex !== null) {
      event.preventDefault();
      setActiveTab(TABS[nextIndex].id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  const handleGrantConsent = (event) => {
    event.preventDefault();
    const res = grantConsent(
      vault,
      {
        localStorage: consentLocalStorage,
        piiAutoRedact: consentAutoRedact,
        retentionEnforcement: consentRetention,
      },
      now()
    );
    if (!res.ok) {
      showMessage('error', res.message);
      return;
    }
    persistIfAllowed(
      res.state,
      'Opt-in consent enabled. Records you add will stay on this device only.'
    );
    setStorageCorrupted(false);
  };

  const handleWithdrawConsent = () => {
    const res = withdrawConsent(now());
    clearVaultScope(scopeId, { storage });
    setVault(res.state);
    setConsentLocalStorage(false);
    setSelectedCaseId('');
    setFuCaseId('');
    setGrantEvidenceId('');
    setPreviewResult(null);
    setStorageCorrupted(false);
    showMessage(
      'success',
      'Consent withdrawn and all locally stored complaint records in this scope were purged.'
    );
  };

  const handleResetCorrupted = () => {
    clearVaultScope(scopeId, { storage });
    setVault(createEmptyVaultState(now()));
    setStorageCorrupted(false);
    showMessage('success', 'Corrupted local store cleared. You can opt in again when ready.');
  };

  const handleAddCase = (event) => {
    event.preventDefault();
    const res = addComplaintCase(
      vault,
      {
        title: caseTitle,
        referenceSuffix: caseRefSuffix,
        summary: caseSummary,
        filedDate: caseFiledDate,
        jurisdiction,
        category,
        retentionDays: Number(caseRetentionDays),
        autoRedact: Boolean(vault.consent?.purposes?.piiAutoRedact),
      },
      now()
    );
    if (!res.ok) {
      showMessage('error', res.message);
      return;
    }
    const notice = res.redactedCount
      ? `Saved complaint reference with ${res.redactedCount} sensitive fragment(s) automatically redacted.`
      : 'Complaint reference saved locally (manual self-tracking only).';
    if (persistIfAllowed(res.state, notice)) {
      setCaseTitle('');
      setCaseRefSuffix('');
      setCaseSummary('');
      setCaseFiledDate('');
      setSelectedCaseId(res.caseRecord.id);
      setFuCaseId(res.caseRecord.id);
    }
  };

  const handleDeleteCase = (id) => {
    const res = deleteComplaintCase(vault, id, now());
    if (!res.ok) {
      showMessage('error', res.message);
      return;
    }
    persistIfAllowed(res.state, 'Complaint reference and its linked metadata were removed.');
    if (selectedCaseId === id) setSelectedCaseId('');
    if (fuCaseId === id) setFuCaseId('');
  };

  const handleToggleChecklist = (itemId) => {
    const res = toggleChecklistItem(vault, caseKey, itemId, now());
    if (!res.ok) {
      showMessage('error', res.message);
      return;
    }
    persistIfAllowed(res.state, res.checked ? 'Checklist item marked ready.' : 'Checklist item unchecked.');
  };

  const handleFileFingerprint = async (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      setEvFileMeta(null);
      return;
    }
    setHashingFile(true);
    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      const res = fingerprintFileBytes(bytes, file.name);
      if (!res.ok) {
        setEvFileMeta(null);
        showMessage('error', res.message);
        return;
      }
      setEvFileMeta(res.metadata);
      showMessage(
        'info',
        'Computed local SHA-256 fingerprint in memory. File bytes were discarded and are never uploaded or saved.'
      );
    } catch {
      setEvFileMeta(null);
      showMessage('error', 'Could not read the selected file locally.');
    } finally {
      setHashingFile(false);
    }
  };

  const handleAddEvidence = (event) => {
    event.preventDefault();
    const res = addEvidenceItem(
      vault,
      {
        caseId: selectedCaseId || vault.cases[0]?.id,
        label: evLabel,
        note: evNote,
        retentionDays: Number(evRetentionDays),
        autoRedact: Boolean(vault.consent?.purposes?.piiAutoRedact),
        ...(evFileMeta || {}),
      },
      now()
    );
    if (!res.ok) {
      showMessage('error', res.message);
      return;
    }
    if (
      persistIfAllowed(
        res.state,
        'Evidence metadata added. Remember: keep original files safely offline or in DigiLocker.'
      )
    ) {
      setEvLabel('');
      setEvNote('');
      setEvFileMeta(null);
      setGrantEvidenceId(res.item.id);
    }
  };

  const handleHoldToggle = (item, placeHold) => {
    const reason = holdReasons[item.id] || '';
    const res = toggleLegalHold(vault, item.id, placeHold, reason, now());
    if (!res.ok) {
      showMessage('error', res.message);
      return;
    }
    persistIfAllowed(
      res.state,
      placeHold ? 'Hold placed: automatic deletion sweep will skip this item.' : 'Hold lifted.'
    );
  };

  const handleRequestDeletion = (id) => {
    const res = requestEvidenceDeletion(vault, id, now());
    if (!res.ok) {
      showMessage('error', res.message);
      return;
    }
    persistIfAllowed(
      res.state,
      `Deletion scheduled with a 7-day grace window (until ${formatDate(res.deleteAt)}). Active grants were revoked.`
    );
  };

  const handleCancelDeletion = (id) => {
    const res = cancelEvidenceDeletion(vault, id, now());
    if (!res.ok) {
      showMessage('error', res.message);
      return;
    }
    persistIfAllowed(res.state, 'Scheduled deletion cancelled and item restored.');
  };

  const handlePurgeNow = (id) => {
    const res = purgeEvidenceNow(vault, id, now());
    if (!res.ok) {
      showMessage('error', res.message);
      return;
    }
    persistIfAllowed(res.state, 'Evidence metadata permanently purged from this device.');
  };

  const handleRunSweep = () => {
    const res = runRetentionSweep(vault, now());
    if (!res.ok) {
      showMessage('error', res.message);
      return;
    }
    persistIfAllowed(
      res.state,
      `Retention sweep complete: ${res.removedCount} removed (${res.expiredCount} expired, ${res.scheduledDeletedCount} grace-period complete), ${res.heldCount} skipped due to hold.`
    );
  };

  const handleCreateGrant = (event) => {
    event.preventDefault();
    const res = createReviewGrant(
      vault,
      {
        evidenceId: grantEvidenceId || vault.evidence.find((e) => e.state === 'active')?.id,
        reviewerLabel: grantReviewer,
        purpose: grantPurpose,
        ttlHours: Number(grantTtlHours),
        maxReads: Number(grantMaxReads),
      },
      now()
    );
    if (!res.ok) {
      showMessage('error', res.message);
      return;
    }
    if (persistIfAllowed(res.state, 'Expiring local review grant created.')) {
      setGrantReviewer('');
    }
  };

  const handleRevokeGrant = (id) => {
    const res = revokeReviewGrant(vault, id, now());
    if (!res.ok) {
      showMessage('error', res.message);
      return;
    }
    persistIfAllowed(res.state, 'Review grant revoked immediately.');
    setPreviewResult(null);
  };

  const handlePreviewGrant = (id) => {
    const res = readEvidenceWithGrant(vault, id, now());
    if (!res.ok) {
      if (res.state) persistIfAllowed(res.state);
      setPreviewResult({ ok: false, message: res.message });
      showMessage('error', res.message);
      return;
    }
    persistIfAllowed(res.state, 'Redacted reviewer preview recorded in audit log.');
    setPreviewResult({ ok: true, view: res.view });
  };

  const handleAddFollowUp = (event) => {
    event.preventDefault();
    const res = addFollowUp(
      vault,
      {
        caseId: fuCaseId || vault.cases[0]?.id,
        eventType: fuEventType,
        eventDate: fuEventDate,
        nextDueDate: fuNextDueDate,
        note: fuNote,
        autoRedact: Boolean(vault.consent?.purposes?.piiAutoRedact),
      },
      now()
    );
    if (!res.ok) {
      showMessage('error', res.message);
      return;
    }
    if (persistIfAllowed(res.state, 'Follow-up note added (manual tracking only).')) {
      setFuNote('');
      setFuNextDueDate('');
    }
  };

  const handleDeleteFollowUp = (id) => {
    const res = deleteFollowUp(vault, id, now());
    if (!res.ok) {
      showMessage('error', res.message);
      return;
    }
    persistIfAllowed(res.state, 'Follow-up note removed.');
  };

  const handleCopyExport = async () => {
    const text = JSON.stringify(exportPayload, null, 2);
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        showMessage('success', 'Sanitized JSON export copied to clipboard.');
      } else {
        showMessage('warn', 'Clipboard API is unavailable in this browser. Use Download JSON instead.');
      }
    } catch {
      showMessage('error', 'Could not copy export to clipboard. Use Download JSON instead.');
    }
  };

  const handleDownloadExport = () => {
    try {
      const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `complaint-evidence-vault-export-${LAST_CATALOG_REVIEW}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showMessage('success', 'Sanitized JSON export downloaded.');
    } catch {
      showMessage('error', 'Download failed in this browser environment.');
    }
  };

  if (loading) {
    return (
      <div className="cev-root" role="status" aria-live="polite">
        <p className="cev-banner cev-banner--info">
          <RefreshCw size={18} aria-hidden="true" />
          Loading Civic Complaint Evidence Vault and checking local consent settings…
        </p>
      </div>
    );
  }

  return (
    <div className="cev-root">
      <header className="cev-header">
        <nav className="cev-breadcrumbs" aria-label="Breadcrumb">
          <Link to="/services">All Services</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Civic Complaint Evidence Vault</span>
        </nav>

        <span className="cev-eyebrow">
          <Shield size={14} aria-hidden="true" />
          Privacy-first · Opt-in · Local-only metadata
        </span>

        <h1 className="cev-title">
          Civic Complaint Evidence Vault with Privacy &amp; Retention Controls
        </h1>
        <p className="cev-subtitle">
          Organise complaint references, evidence checklists, metadata fingerprints, and follow-up
          history on your own device without unnecessary sensitive-data retention. Every rule, fee,
          deadline, and authority detail links to an official source with its verification date.
        </p>
      </header>

      <div className="cev-banner cev-banner--info" role="note">
        <Info size={18} aria-hidden="true" />
        <div>
          <strong>Independent platform &amp; no live status:</strong> {INDEPENDENCE_DISCLAIMER}
          {' '}Catalog last reviewed: <strong>{LAST_CATALOG_REVIEW}</strong>.
        </div>
      </div>

      {storageCorrupted && (
        <div className="cev-banner cev-banner--error" role="alert">
          <ShieldAlert size={18} aria-hidden="true" />
          <div>
            <strong>Local storage recovery needed:</strong> Existing saved data could not be parsed.
            <div className="cev-actions">
              <button type="button" className="cev-btn cev-btn--danger" onClick={handleResetCorrupted}>
                Reset corrupted local store
              </button>
            </div>
          </div>
        </div>
      )}

      {feedback && (
        <div
          className={`cev-banner cev-banner--${feedback.tone}`}
          role={feedback.tone === 'error' ? 'alert' : 'status'}
          aria-live={feedback.tone === 'error' ? 'assertive' : 'polite'}
        >
          {feedback.tone === 'error' ? (
            <AlertTriangle size={18} aria-hidden="true" />
          ) : feedback.tone === 'success' ? (
            <CheckCircle2 size={18} aria-hidden="true" />
          ) : (
            <Info size={18} aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <section aria-label="Vault privacy summary" className="cev-summary-grid">
        <div className="cev-stat-card">
          <span className="cev-stat-label">Opt-in consent</span>
          <span className="cev-stat-value">
            {vault.consent?.granted ? 'Enabled (local only)' : 'Off (nothing saved)'}
          </span>
        </div>
        <div className="cev-stat-card">
          <span className="cev-stat-label">Tracked cases (manual)</span>
          <span className="cev-stat-value">{vault.cases.length}</span>
        </div>
        <div className="cev-stat-card">
          <span className="cev-stat-label">Metadata items</span>
          <span className="cev-stat-value">{vault.evidence.length}</span>
        </div>
        <div className="cev-stat-card">
          <span className="cev-stat-label">Active review grants</span>
          <span className="cev-stat-value">{activeGrantsCount}</span>
        </div>
        <div className="cev-stat-card">
          <span className="cev-stat-label">Audit chain</span>
          <span className="cev-stat-value">
            {auditIntegrity.ok ? `Intact (${auditIntegrity.count})` : `Broken #${auditIntegrity.brokenAt}`}
          </span>
        </div>
      </section>

      <div className="cev-tablist" role="tablist" aria-label="Complaint Evidence Vault sections">
        {TABS.map((tab, index) => (
          <button
            key={tab.id}
            ref={(el) => { tabRefs.current[index] = el; }}
            id={`cev-tab-${tab.id}`}
            type="button"
            role="tab"
            className="cev-tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`cev-panel-${tab.id}`}
            tabIndex={activeTab === tab.id ? 0 : -1}
            onClick={() => setActiveTab(tab.id)}
            onKeyDown={(event) => handleTabKeyDown(event, index)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: ROUTING & OFFICIAL SOURCES */}
      <section
        id="cev-panel-routing"
        role="tabpanel"
        aria-labelledby="cev-tab-routing"
        hidden={activeTab !== 'routing'}
        className="cev-panel"
      >
        <div className="cev-card">
          <h2>Jurisdiction-aware complaint routing</h2>
          <p className="cev-muted">
            Select your State/UT and complaint type to view official portals, fees, deadlines,
            evidence checklists, and transparent warnings about missing, conflicting, expired, or
            unavailable details.
          </p>
          <div className="cev-form-grid">
            <div className="cev-field">
              <label htmlFor="cev-jurisdiction">Jurisdiction (State / UT / Central)</label>
              <select
                id="cev-jurisdiction"
                value={jurisdiction}
                onChange={(e) => setJurisdiction(e.target.value)}
              >
                {JURISDICTIONS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label} ({item.tier})
                  </option>
                ))}
              </select>
            </div>
            <div className="cev-field">
              <label htmlFor="cev-category">Complaint category</label>
              <select
                id="cev-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {COMPLAINT_CATEGORIES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <p className="cev-muted" style={{ marginTop: '0.85rem', marginBottom: '0.25rem' }}>
            <strong>Plain-language scope:</strong> {routing.category.plainSummary}
          </p>
          <p className="cev-hint">
            <strong>Data minimisation tip:</strong> {routing.category.minimizeTip}
          </p>
        </div>

        {routing.warnings.length > 0 && (
          <div className="cev-banner cev-banner--warn" role="status">
            <AlertTriangle size={18} aria-hidden="true" />
            <div>
              <strong>Transparency notices for this selection</strong>
              <ul className="cev-steps">
                {routing.warnings.map((w) => (
                  <li key={w.code}>
                    <StatusBadge status={w.status} /> {w.message}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <div className="cev-card">
          <h3>Official sources, rules, fees &amp; deadlines</h3>
          {routing.sources.length === 0 ? (
            <div className="cev-empty">
              No mapped sources for this combination yet. Check your official State/UT (.gov.in / .nic.in) portal.
            </div>
          ) : (
            <ul className="cev-list">
              {routing.sources.map((source) => (
                <li key={source.id} className="cev-item">
                  <div className="cev-item-header">
                    <h4 className="cev-item-title">{source.sourceTitle}</h4>
                    <StatusBadge status={source.effectiveStatus} />
                  </div>
                  <p className="cev-muted" style={{ margin: '0.25rem 0 0.5rem' }}>
                    {source.ruleSummary}
                  </p>
                  <dl className="cev-meta-list">
                    <div>
                      <dt>Authority ({source.authorityTier})</dt>
                      <dd>{source.authorityName}</dd>
                    </div>
                    <div>
                      <dt>Jurisdiction</dt>
                      <dd>{source.jurisdiction}</dd>
                    </div>
                    <div>
                      <dt>Last verified</dt>
                      <dd>{source.lastVerifiedDate}</dd>
                    </div>
                    <div>
                      <dt>Fee</dt>
                      <dd>{source.feeDisplay}</dd>
                    </div>
                    <div>
                      <dt>Deadline / timeline</dt>
                      <dd>{source.deadlineDisplay}</dd>
                    </div>
                    <div>
                      <dt>Official portal</dt>
                      <dd>
                        <a
                          href={source.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="cev-source-link"
                        >
                          {source.officialUrl}
                          <ExternalLink size={13} aria-hidden="true" />
                        </a>
                        {source.supportingUrl && (
                          <div>
                            <a
                              href={source.supportingUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="cev-source-link"
                            >
                              Supporting source
                              <ExternalLink size={12} aria-hidden="true" />
                            </a>
                          </div>
                        )}
                      </dd>
                    </div>
                  </dl>
                  {source.deadlineConflictNote && (
                    <p className="cev-hint">
                      <strong>Verification note:</strong> {source.deadlineConflictNote}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="cev-card">
          <h3>Evidence &amp; document checklist ({checkedIds.length}/{routing.checklist.length})</h3>
          <p className="cev-hint">
            {vault.consent?.granted
              ? 'Check progress is saved only on this device.'
              : 'Enable opt-in consent in Tab 2 to save checklist progress locally.'}
          </p>
          <ul className="cev-list" style={{ marginTop: '0.6rem' }}>
            {routing.checklist.map((item) => {
              const checked = checkedIds.includes(item.id);
              return (
                <li key={item.id} className="cev-item">
                  <label className="cev-checkbox-row" style={{ margin: 0 }}>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={!vault.consent?.granted}
                      onChange={() => handleToggleChecklist(item.id)}
                    />
                    <span>
                      <strong>{item.label}</strong>{' '}
                      <span className="cev-badge cev-badge--neutral">
                        {item.required ? 'Recommended core' : 'Optional'}
                      </span>
                      <br />
                      <span className="cev-hint">{item.hint}</span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="cev-card">
          <h3>Clear follow-up steps</h3>
          <ol className="cev-steps">
            {routing.followUpSteps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </div>

        <div className="cev-card">
          <h3>Do not store these sensitive items here</h3>
          <ul className="cev-steps">
            {PROHIBITED_DATA_GUIDANCE.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* TAB 2: OPT-IN CONSENT & COMPLAINT CASES */}
      <section
        id="cev-panel-cases"
        role="tabpanel"
        aria-labelledby="cev-tab-cases"
        hidden={activeTab !== 'cases'}
        className="cev-panel"
      >
        <div className="cev-card">
          <h2>
            <Lock size={18} aria-hidden="true" style={{ verticalAlign: 'text-bottom', marginRight: '0.35rem' }} />
            Opt-in privacy &amp; consent controls
          </h2>
          {!vault.consent?.granted ? (
            <form onSubmit={handleGrantConsent}>
              <p className="cev-muted">
                This vault does <strong>not</strong> save anything until you explicitly opt in.
                You can withdraw consent and purge all local data at any time.
              </p>
              <label className="cev-checkbox-row">
                <input
                  type="checkbox"
                  checked={consentLocalStorage}
                  onChange={(e) => setConsentLocalStorage(e.target.checked)}
                />
                <span>
                  <strong>Required to save:</strong> Store my minimised complaint notes and metadata
                  strictly in this browser’s local storage (never uploaded to a server).
                </span>
              </label>
              <label className="cev-checkbox-row">
                <input
                  type="checkbox"
                  checked={consentAutoRedact}
                  onChange={(e) => setConsentAutoRedact(e.target.checked)}
                />
                <span>
                  Automatically mask sensitive patterns (12-digit IDs, PAN, IFSC, phone, email,
                  credentials) if accidentally typed.
                </span>
              </label>
              <label className="cev-checkbox-row">
                <input
                  type="checkbox"
                  checked={consentRetention}
                  onChange={(e) => setConsentRetention(e.target.checked)}
                />
                <span>
                  Enable bounded retention dates and manual sweep reminders (preference only, not legal advice).
                </span>
              </label>
              <div className="cev-actions">
                <button type="submit" className="cev-btn cev-btn--primary">
                  Enable opt-in local vault
                </button>
              </div>
            </form>
          ) : (
            <div>
              <p className="cev-muted">
                <strong>Consent active</strong> (version {vault.consent.version}, granted{' '}
                {formatDateTime(vault.consent.grantedAt)}). Auto-redaction:{' '}
                <strong>{vault.consent.purposes.piiAutoRedact ? 'On' : 'Off'}</strong>. Retention
                tracking: <strong>{vault.consent.purposes.retentionEnforcement ? 'On' : 'Off'}</strong>.
              </p>
              <div className="cev-actions">
                <button type="button" className="cev-btn cev-btn--danger" onClick={handleWithdrawConsent}>
                  <Trash2 size={15} aria-hidden="true" />
                  Withdraw consent &amp; purge local data
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="cev-card">
          <h3>Add complaint reference (manual self-tracking)</h3>
          <form onSubmit={handleAddCase}>
            <div className="cev-form-grid">
              <div className="cev-field">
                <label htmlFor="cev-case-title">Plain-language title *</label>
                <input
                  id="cev-case-title"
                  type="text"
                  value={caseTitle}
                  onChange={(e) => setCaseTitle(e.target.value)}
                  placeholder="e.g., Ward 14 streetlight repair follow-up"
                  required
                  aria-invalid={caseTitle.length > 0 && caseTitle.trim().length < 4}
                />
              </div>
              <div className="cev-field">
                <label htmlFor="cev-case-ref">Masked reference suffix (optional)</label>
                <input
                  id="cev-case-ref"
                  type="text"
                  value={caseRefSuffix}
                  onChange={(e) => setCaseRefSuffix(e.target.value)}
                  placeholder="e.g., XXXX-4821"
                />
              </div>
              <div className="cev-field">
                <label htmlFor="cev-case-date">Filing date (optional)</label>
                <input
                  id="cev-case-date"
                  type="date"
                  value={caseFiledDate}
                  onChange={(e) => setCaseFiledDate(e.target.value)}
                />
              </div>
              <div className="cev-field">
                <label htmlFor="cev-case-retention">Retention preference</label>
                <select
                  id="cev-case-retention"
                  value={caseRetentionDays}
                  onChange={(e) => setCaseRetentionDays(Number(e.target.value))}
                >
                  {RETENTION_PRESETS.map((preset) => (
                    <option key={preset.days} value={preset.days}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="cev-field cev-field--full">
                <label htmlFor="cev-case-summary">Neutral summary (optional)</label>
                <textarea
                  id="cev-case-summary"
                  rows={3}
                  value={caseSummary}
                  onChange={(e) => setCaseSummary(e.target.value)}
                  placeholder="Describe the issue neutrally without personal IDs, phone numbers, or bank details."
                />
              </div>
            </div>

            {caseTitleHits.length > 0 && (
              <div className="cev-banner cev-banner--warn" role="status" style={{ marginTop: '0.75rem' }}>
                <AlertTriangle size={16} aria-hidden="true" />
                <span>
                  Sensitive data detected ({caseTitleHits.map((h) => h.label).join(', ')}).{' '}
                  {vault.consent?.purposes?.piiAutoRedact
                    ? 'Auto-redaction will mask this before saving.'
                    : 'Remove it before saving because auto-redaction is off.'}
                </span>
              </div>
            )}

            <div className="cev-actions">
              <button
                type="submit"
                className="cev-btn cev-btn--primary"
                disabled={!vault.consent?.granted}
              >
                Save complaint reference
              </button>
            </div>
          </form>
        </div>

        <div className="cev-card">
          <h3>Saved complaint references ({vault.cases.length})</h3>
          {vault.cases.length === 0 ? (
            <div className="cev-empty">
              No complaint references saved yet. Enable consent above and add your first reference.
            </div>
          ) : (
            <ul className="cev-list">
              {vault.cases.map((c) => {
                const jLabel = JURISDICTIONS.find((j) => j.id === c.jurisdiction)?.label || c.jurisdiction;
                const catLabel = COMPLAINT_CATEGORIES.find((x) => x.id === c.category)?.label || c.category;
                return (
                  <li key={c.id} className="cev-item">
                    <div className="cev-item-header">
                      <h4 className="cev-item-title">{c.title}</h4>
                      <span className="cev-badge cev-badge--neutral">Manual · not live-synced</span>
                    </div>
                    <dl className="cev-meta-list">
                      <div><dt>Reference suffix</dt><dd>{c.referenceSuffix}</dd></div>
                      <div><dt>Jurisdiction</dt><dd>{jLabel}</dd></div>
                      <div><dt>Category</dt><dd>{catLabel}</dd></div>
                      <div><dt>Retention until</dt><dd>{formatDate(c.retentionUntil)}</dd></div>
                    </dl>
                    {c.summary && <p className="cev-muted" style={{ margin: '0.35rem 0' }}>{c.summary}</p>}
                    <div className="cev-actions">
                      <button
                        type="button"
                        className="cev-btn cev-btn--danger"
                        onClick={() => handleDeleteCase(c.id)}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        Delete case &amp; linked metadata
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* TAB 3: EVIDENCE INVENTORY & RETENTION */}
      <section
        id="cev-panel-evidence"
        role="tabpanel"
        aria-labelledby="cev-tab-evidence"
        hidden={activeTab !== 'evidence'}
        className="cev-panel"
      >
        <div className="cev-card">
          <h2>Add metadata-only evidence entry</h2>
          <p className="cev-muted">
            Raw images and PDFs are <strong>never</strong> stored in browser storage or uploaded.
            Optionally select a local file below to compute a SHA-256 fingerprint in memory only —
            the file bytes are immediately discarded.
          </p>
          <form onSubmit={handleAddEvidence}>
            <div className="cev-form-grid">
              <div className="cev-field">
                <label htmlFor="cev-ev-case">Complaint case *</label>
                <select
                  id="cev-ev-case"
                  value={selectedCaseId || vault.cases[0]?.id || ''}
                  onChange={(e) => setSelectedCaseId(e.target.value)}
                  disabled={vault.cases.length === 0}
                >
                  {vault.cases.length === 0 ? (
                    <option value="">Create a case in Tab 2 first</option>
                  ) : (
                    vault.cases.map((c) => (
                      <option key={c.id} value={c.id}>{c.title}</option>
                    ))
                  )}
                </select>
              </div>
              <div className="cev-field">
                <label htmlFor="cev-ev-label">Evidence description *</label>
                <input
                  id="cev-ev-label"
                  type="text"
                  value={evLabel}
                  onChange={(e) => setEvLabel(e.target.value)}
                  placeholder="e.g., Portal acknowledgement receipt"
                  required
                />
              </div>
              <div className="cev-field">
                <label htmlFor="cev-ev-retention">Retention period</label>
                <select
                  id="cev-ev-retention"
                  value={evRetentionDays}
                  onChange={(e) => setEvRetentionDays(Number(e.target.value))}
                >
                  {RETENTION_PRESETS.map((p) => (
                    <option key={p.days} value={p.days}>{p.label}</option>
                  ))}
                </select>
              </div>
              <div className="cev-field">
                <label htmlFor="cev-ev-file">Optional file (fingerprint only, PNG/JPG/PDF/TXT)</label>
                <input
                  id="cev-ev-file"
                  type="file"
                  accept=".png,.jpg,.jpeg,.pdf,.txt"
                  onChange={handleFileFingerprint}
                  disabled={!vault.consent?.granted || hashingFile}
                />
                {hashingFile && <span className="cev-hint">Computing SHA-256 locally…</span>}
                {evFileMeta && (
                  <span className="cev-hint cev-code">
                    {evFileMeta.fileName} ({evFileMeta.mimeType}, {formatBytes(evFileMeta.sizeBytes)})
                    · SHA-256: {evFileMeta.sha256.slice(0, 16)}…
                  </span>
                )}
              </div>
              <div className="cev-field cev-field--full">
                <label htmlFor="cev-ev-note">Short note (optional, redacted)</label>
                <input
                  id="cev-ev-note"
                  type="text"
                  value={evNote}
                  onChange={(e) => setEvNote(e.target.value)}
                  placeholder="Where you keep the original safely (e.g., DigiLocker / local folder)"
                />
              </div>
            </div>
            <div className="cev-actions">
              <button
                type="submit"
                className="cev-btn cev-btn--primary"
                disabled={!vault.consent?.granted || vault.cases.length === 0 || hashingFile}
              >
                <FileCheck2 size={15} aria-hidden="true" />
                Save metadata entry
              </button>
              <button
                type="button"
                className="cev-btn"
                onClick={handleRunSweep}
                disabled={!vault.consent?.granted}
              >
                <Clock size={15} aria-hidden="true" />
                Run retention sweep now
              </button>
            </div>
          </form>
        </div>

        <div className="cev-card">
          <h3>Evidence inventory &amp; holds ({vault.evidence.length})</h3>
          {vault.lastSweepAt && (
            <p className="cev-hint">Last retention sweep: {formatDateTime(vault.lastSweepAt)}</p>
          )}
          {vault.evidence.length === 0 ? (
            <div className="cev-empty">
              No evidence metadata entries recorded yet.
            </div>
          ) : (
            <ul className="cev-list">
              {vault.evidence.map((item) => (
                <li key={item.id} className="cev-item">
                  <div className="cev-item-header">
                    <h4 className="cev-item-title">{item.label}</h4>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <span className="cev-badge cev-badge--neutral">Metadata only</span>
                      {item.hold && (
                        <span className="cev-badge cev-badge--warn">Hold active</span>
                      )}
                      {item.state === 'pending_deletion' && (
                        <span className="cev-badge cev-badge--warn">
                          Deletion pending ({formatDate(item.deleteAt)})
                        </span>
                      )}
                    </div>
                  </div>
                  <dl className="cev-meta-list">
                    <div><dt>File metadata</dt><dd>{item.fileName ? `${item.fileName} (${formatBytes(item.sizeBytes)})` : 'No file fingerprinted'}</dd></div>
                    <div><dt>SHA-256 fingerprint</dt><dd className="cev-code">{item.sha256 ? `${item.sha256.slice(0, 24)}…` : 'None'}</dd></div>
                    <div><dt>Retention until</dt><dd>{formatDate(item.retentionUntil)}</dd></div>
                    <div><dt>EXIF reminder</dt><dd>{item.exifWarning ? 'Strip photo location/EXIF before sharing externally' : 'Not an image'}</dd></div>
                  </dl>
                  {item.note && <p className="cev-muted" style={{ margin: '0.25rem 0 0.5rem' }}>{item.note}</p>}

                  <div className="cev-field" style={{ maxWidth: '420px', marginTop: '0.5rem' }}>
                    <label htmlFor={`hold-reason-${item.id}`}>Hold reason (min 5 chars)</label>
                    <input
                      id={`hold-reason-${item.id}`}
                      type="text"
                      value={holdReasons[item.id] || ''}
                      onChange={(e) => setHoldReasons((prev) => ({ ...prev, [item.id]: e.target.value }))}
                      placeholder="e.g., Appeal hearing pending"
                    />
                  </div>
                  <div className="cev-actions">
                    {item.hold ? (
                      <button type="button" className="cev-btn" onClick={() => handleHoldToggle(item, false)}>
                        Lift hold
                      </button>
                    ) : (
                      <button type="button" className="cev-btn" onClick={() => handleHoldToggle(item, true)}>
                        Place personal/legal hold
                      </button>
                    )}

                    {item.state === 'active' ? (
                      <button type="button" className="cev-btn" onClick={() => handleRequestDeletion(item.id)}>
                        Schedule deletion (7-day grace)
                      </button>
                    ) : (
                      <button type="button" className="cev-btn" onClick={() => handleCancelDeletion(item.id)}>
                        <Undo2 size={14} aria-hidden="true" />
                        Cancel deletion
                      </button>
                    )}

                    <button
                      type="button"
                      className="cev-btn cev-btn--danger"
                      onClick={() => handlePurgeNow(item.id)}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      Purge now
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* TAB 4: ACCESS BOUNDARIES & AUDIT LOG */}
      <section
        id="cev-panel-access"
        role="tabpanel"
        aria-labelledby="cev-tab-access"
        hidden={activeTab !== 'access'}
        className="cev-panel"
      >
        <div className="cev-card">
          <h2>Expiring local review grants (access boundaries)</h2>
          <p className="cev-muted">
            Model read-only, purpose-scoped, time-limited (max {MAX_GRANT_TTL_HOURS}h), and
            read-budgeted (1–{MAX_GRANT_READS} views) access locally. Grants do not create public URLs
            or send data over the network.
          </p>
          <form onSubmit={handleCreateGrant}>
            <div className="cev-form-grid">
              <div className="cev-field">
                <label htmlFor="cev-grant-ev">Evidence item *</label>
                <select
                  id="cev-grant-ev"
                  value={grantEvidenceId || vault.evidence.find((e) => e.state === 'active')?.id || ''}
                  onChange={(e) => setGrantEvidenceId(e.target.value)}
                  disabled={vault.evidence.filter((e) => e.state === 'active').length === 0}
                >
                  {vault.evidence.filter((e) => e.state === 'active').length === 0 ? (
                    <option value="">Add an active evidence item in Tab 3</option>
                  ) : (
                    vault.evidence
                      .filter((e) => e.state === 'active')
                      .map((e) => <option key={e.id} value={e.id}>{e.label}</option>)
                  )}
                </select>
              </div>
              <div className="cev-field">
                <label htmlFor="cev-grant-reviewer">Reviewer alias (no email/phone) *</label>
                <input
                  id="cev-grant-reviewer"
                  type="text"
                  value={grantReviewer}
                  onChange={(e) => setGrantReviewer(e.target.value)}
                  placeholder="e.g., Legal Aid Volunteer"
                  required
                />
              </div>
              <div className="cev-field">
                <label htmlFor="cev-grant-purpose">Purpose</label>
                <select
                  id="cev-grant-purpose"
                  value={grantPurpose}
                  onChange={(e) => setGrantPurpose(e.target.value)}
                >
                  {GRANT_PURPOSES.map((p) => (
                    <option key={p.id} value={p.id}>{p.label}</option>
                  ))}
                </select>
              </div>
              <div className="cev-field">
                <label htmlFor="cev-grant-ttl">Lifetime (hours, 1–{MAX_GRANT_TTL_HOURS})</label>
                <input
                  id="cev-grant-ttl"
                  type="number"
                  min={1}
                  max={MAX_GRANT_TTL_HOURS}
                  value={grantTtlHours}
                  onChange={(e) => setGrantTtlHours(Number(e.target.value))}
                />
              </div>
              <div className="cev-field">
                <label htmlFor="cev-grant-reads">Max views (1–{MAX_GRANT_READS})</label>
                <input
                  id="cev-grant-reads"
                  type="number"
                  min={1}
                  max={MAX_GRANT_READS}
                  value={grantMaxReads}
                  onChange={(e) => setGrantMaxReads(Number(e.target.value))}
                />
              </div>
            </div>
            <div className="cev-actions">
              <button
                type="submit"
                className="cev-btn cev-btn--primary"
                disabled={!vault.consent?.granted || vault.evidence.filter((e) => e.state === 'active').length === 0}
              >
                Create review grant
              </button>
            </div>
          </form>
        </div>

        <div className="cev-card">
          <h3>Active &amp; past review grants ({vault.grants.length})</h3>
          {vault.grants.length === 0 ? (
            <div className="cev-empty">No review grants created yet.</div>
          ) : (
            <ul className="cev-list">
              {vault.grants.map((g) => {
                const expired = now() >= g.expiresAt;
                const exhausted = g.readsLeft < 1;
                const statusLabel = g.revoked
                  ? 'Revoked'
                  : expired
                    ? 'Expired'
                    : exhausted
                      ? 'Exhausted'
                      : 'Active';
                return (
                  <li key={g.id} className="cev-item">
                    <div className="cev-item-header">
                      <h4 className="cev-item-title">{g.reviewerLabel}</h4>
                      <span className={`cev-badge cev-badge--${statusLabel === 'Active' ? 'ok' : 'warn'}`}>
                        {statusLabel}
                      </span>
                    </div>
                    <dl className="cev-meta-list">
                      <div><dt>Purpose</dt><dd>{g.purpose}</dd></div>
                      <div><dt>Expires</dt><dd>{formatDateTime(g.expiresAt)}</dd></div>
                      <div><dt>Views remaining</dt><dd>{g.readsLeft} / {g.maxReads}</dd></div>
                      <div><dt>Scope</dt><dd>Read-only redacted metadata</dd></div>
                    </dl>
                    <div className="cev-actions">
                      <button type="button" className="cev-btn" onClick={() => handlePreviewGrant(g.id)}>
                        <Eye size={14} aria-hidden="true" />
                        Test reviewer read
                      </button>
                      {!g.revoked && (
                        <button type="button" className="cev-btn cev-btn--danger" onClick={() => handleRevokeGrant(g.id)}>
                          Revoke immediately
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {previewResult && (
            <div
              className={`cev-banner ${previewResult.ok ? 'cev-banner--success' : 'cev-banner--error'}`}
              style={{ marginTop: '0.85rem' }}
              role={previewResult.ok ? 'status' : 'alert'}
            >
              {previewResult.ok ? (
                <div>
                  <strong>Redacted reviewer preview allowed:</strong> {previewResult.view.label}
                  {' '}(views left: {previewResult.view.readsLeftAfter}).
                  {previewResult.view.note ? ` Note: ${previewResult.view.note}` : ''}
                </div>
              ) : (
                <span>{previewResult.message}</span>
              )}
            </div>
          )}
        </div>

        <div className="cev-card">
          <h3>Tamper-evident local audit log</h3>
          <p className="cev-muted">
            Chain status:{' '}
            <strong className={auditIntegrity.ok ? 'cev-badge cev-badge--ok' : 'cev-badge cev-badge--warn'}>
              {auditIntegrity.ok ? 'Verified intact' : `Integrity break at entry #${auditIntegrity.brokenAt}`}
            </strong>{' '}
            — stores only event type, hashed target prefix, role, and timestamp (never personal data or file names).
          </p>
          {vault.auditLog.length === 0 ? (
            <div className="cev-empty">No activity recorded yet.</div>
          ) : (
            <div className="cev-table-wrap">
              <table className="cev-table">
                <thead>
                  <tr>
                    <th scope="col">#</th>
                    <th scope="col">Time</th>
                    <th scope="col">Event</th>
                    <th scope="col">Role</th>
                    <th scope="col">Hash prefix</th>
                  </tr>
                </thead>
                <tbody>
                  {[...vault.auditLog].reverse().slice(0, 30).map((entry) => (
                    <tr key={entry.seq}>
                      <td>{entry.seq}</td>
                      <td>{formatDateTime(entry.at)}</td>
                      <td>{entry.type}</td>
                      <td>{entry.actorRole}</td>
                      <td className="cev-code">{entry.hash.slice(0, 12)}…</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* TAB 5: FOLLOW-UP HISTORY & SAFE EXPORT */}
      <section
        id="cev-panel-followup"
        role="tabpanel"
        aria-labelledby="cev-tab-followup"
        hidden={activeTab !== 'followup'}
        className="cev-panel"
      >
        <div className="cev-card">
          <h2>Add follow-up milestone (manual note)</h2>
          <form onSubmit={handleAddFollowUp}>
            <div className="cev-form-grid">
              <div className="cev-field">
                <label htmlFor="cev-fu-case">Complaint case *</label>
                <select
                  id="cev-fu-case"
                  value={fuCaseId || vault.cases[0]?.id || ''}
                  onChange={(e) => setFuCaseId(e.target.value)}
                  disabled={vault.cases.length === 0}
                >
                  {vault.cases.length === 0 ? (
                    <option value="">Create a case in Tab 2 first</option>
                  ) : (
                    vault.cases.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)
                  )}
                </select>
              </div>
              <div className="cev-field">
                <label htmlFor="cev-fu-type">Event type</label>
                <select
                  id="cev-fu-type"
                  value={fuEventType}
                  onChange={(e) => setFuEventType(e.target.value)}
                >
                  {FOLLOW_UP_EVENT_TYPES.map((t) => (
                    <option key={t.id} value={t.id}>{t.label}</option>
                  ))}
                </select>
              </div>
              <div className="cev-field">
                <label htmlFor="cev-fu-date">Event date *</label>
                <input
                  id="cev-fu-date"
                  type="date"
                  value={fuEventDate}
                  onChange={(e) => setFuEventDate(e.target.value)}
                  required
                />
              </div>
              <div className="cev-field">
                <label htmlFor="cev-fu-next">Next reminder date (optional)</label>
                <input
                  id="cev-fu-next"
                  type="date"
                  value={fuNextDueDate}
                  onChange={(e) => setFuNextDueDate(e.target.value)}
                />
              </div>
              <div className="cev-field cev-field--full">
                <label htmlFor="cev-fu-note">Note *</label>
                <textarea
                  id="cev-fu-note"
                  rows={2}
                  value={fuNote}
                  onChange={(e) => setFuNote(e.target.value)}
                  placeholder="Neutral dated follow-up note (no Aadhaar, PAN, phone, or OTP)."
                  required
                />
              </div>
            </div>
            <div className="cev-actions">
              <button
                type="submit"
                className="cev-btn cev-btn--primary"
                disabled={!vault.consent?.granted || vault.cases.length === 0}
              >
                Add follow-up entry
              </button>
            </div>
          </form>
        </div>

        <div className="cev-card">
          <h3>Follow-up history ({vault.followUps.length})</h3>
          {vault.followUps.length === 0 ? (
            <div className="cev-empty">No follow-up history entries yet.</div>
          ) : (
            <ul className="cev-list">
              {vault.followUps.map((f) => {
                const label = FOLLOW_UP_EVENT_TYPES.find((t) => t.id === f.eventType)?.label || f.eventType;
                return (
                  <li key={f.id} className="cev-item">
                    <div className="cev-item-header">
                      <h4 className="cev-item-title">{label}</h4>
                      <span className="cev-badge cev-badge--neutral">{f.eventDate}</span>
                    </div>
                    <p className="cev-muted" style={{ margin: '0.25rem 0' }}>{f.note}</p>
                    <p className="cev-hint">
                      {f.sourceLabel}
                      {f.nextDueDate ? ` · Next reminder: ${f.nextDueDate}` : ''}
                    </p>
                    <div className="cev-actions">
                      <button
                        type="button"
                        className="cev-btn cev-btn--danger"
                        onClick={() => handleDeleteFollowUp(f.id)}
                      >
                        Delete entry
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="cev-card">
          <h3>Redacted safe export (JSON)</h3>
          <p className="cev-muted">
            Export includes linked official sources, last-verified dates, disclaimer, and audit
            chain integrity. Personal identifiers are scrubbed and no raw file bytes are included.
          </p>
          <div className="cev-actions">
            <button type="button" className="cev-btn cev-btn--primary" onClick={handleDownloadExport}>
              <Download size={15} aria-hidden="true" />
              Download sanitized JSON
            </button>
            <button type="button" className="cev-btn" onClick={handleCopyExport}>
              <Copy size={15} aria-hidden="true" />
              Copy JSON
            </button>
          </div>
          <pre className="cev-pre" aria-label="Sanitized JSON export preview">
            {JSON.stringify(exportPayload, null, 2)}
          </pre>
        </div>
      </section>
    </div>
  );
}
