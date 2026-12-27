import FloodplainGuide from '../floodplainGuide/FloodplainGuide';
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  Download,
  ExternalLink,
  Printer,
  RefreshCw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { LanguageContext } from '../../context/LanguageContext';
import { useOptionalAuth } from '../../context/AuthContext';
import {
  ACCOUNTABILITY_STAGES,
  ACCOUNTABILITY_STAGE_LABELS,
  APPEAL_TARGETS,
  APPEAL_TARGET_LABELS,
  AUTHORITY_LEVELS,
  AUTHORITY_LEVEL_LABELS,
  CORRECTION_ISSUE_LABELS,
  CORRECTION_ISSUE_TYPES,
  EVIDENCE_CATEGORIES,
  EVIDENCE_CATEGORY_LABELS,
  EVIDENCE_POLICY,
  FRESHNESS_MAX_AGE_DAYS,
  INCIDENT_TYPES,
  INCIDENT_TYPE_LABELS,
  PRIVACY_AND_BOUNDARY_NOTICES,
  RAINFALL_CONTEXT_LABELS,
  RAINFALL_CONTEXT_OPTIONS,
  RECORD_CATEGORIES,
  RECORD_CATEGORY_LABELS,
  RELATED_INTERNAL_ROUTES,
  SUBMISSION_KINDS,
  SUBMISSION_KIND_LABELS,
  VERIFICATION_STATUSES,
  VERIFICATION_STATUS_LABELS,
  WORKSPACE_TAB_IDS,
  WORK_ORDER_STATES,
  WORK_ORDER_STATE_LABELS,
} from '../../constants/stormwaterAccountability';
import {
  DEFAULT_CHECKLIST_ITEMS,
  buildAccountabilitySummary,
  getStormwaterCatalog,
  mapWorkflowToAuthorities,
  scanForProhibitedPii,
  searchStormwaterSources,
} from '../../services/stormwaterAccountabilityEngine';
import {
  clearScopedDraft,
  formatChecklistExport,
  formatFileSize,
  loadScopedDraft,
  processEvidenceFile,
  revokeEvidencePreviewUrls,
  saveScopedDraft,
} from '../../services/stormwaterEvidenceService';
import {
  fetchStormwaterCatalog,
  submitStormwaterCorrection,
} from '../../services/stormwaterAccountabilityClient';
import { safeHttpUrl } from '../../utils/safeContent';
import { getServiceFallbackStatus } from '../../utils/translationCoverage';
import StormwaterSourceReviewQueue from './StormwaterSourceReviewQueue';
import './stormwaterAccountability.css';

const EMPTY_DRAFT = {
  incidentType: 'blocked_stormwater_drain',
  stage: 'resident_observation',
  state: '',
  city: '',
  ward: '',
  landmark: '',
  observedAt: '',
  rainfallContext: 'unknown_check_imd',
  nearHighwayOrRail: false,
  complaintRef: '',
  workOrderState: 'not_available',
  workOrderRef: '',
  description: '',
};

const INITIAL_FILTERS = {
  query: '',
  authorityLevel: 'all',
  localAuthority: 'all',
  state: 'all',
  category: 'all',
  verificationStatus: 'all',
  hideStale: false,
  sortBy: 'relevance',
};

function badgeTone(status, isStale) {
  if (isStale || status === 'conflicting' || status === 'missing') return 'sw-badge sw-badge--warn';
  if (status === 'retired' || status === 'unsupported') return 'sw-badge sw-badge--danger';
  if (status === 'verified') return 'sw-badge sw-badge--verified';
  return 'sw-badge sw-badge--muted';
}

function StormwaterAccountabilityInner({ userId, languageCtx }) {
  const t = useCallback(
    (key, fallback) => {
      const val = languageCtx?.t?.(key);
      return val && val !== key ? val : fallback;
    },
    [languageCtx]
  );

  const activeLanguage = languageCtx?.language || 'en';
  const translationFallback = useMemo(
    () => getServiceFallbackStatus(activeLanguage),
    [activeLanguage]
  );

  const [activeTab, setActiveTab] = useState('sources');
  const [plainLanguage, setPlainLanguage] = useState(Boolean(languageCtx?.isPlainLanguage));
  const [lowBandwidth, setLowBandwidth] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  // Remote catalog status: loading | ready | partial | network_error | server_error
  const [catalogStatus, setCatalogStatus] = useState('loading');
  const [catalogNotice, setCatalogNotice] = useState('');
  const [catalogRecords, setCatalogRecords] = useState(() => getStormwaterCatalog().records);
  const [liveReviewStatus, setLiveReviewStatus] = useState('unavailable');

  // Filters
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [selectedSourceIds, setSelectedSourceIds] = useState(['SW-NAT-NDMA-001', 'SW-NAT-IMD-002']);

  // Draft & evidence (user-scoped local only)
  const [draft, setDraft] = useState(() => loadScopedDraft(userId)?.draft || EMPTY_DRAFT);
  const [evidenceItems, setEvidenceItems] = useState([]);
  const [evidenceCategory, setEvidenceCategory] = useState('blocked_drain_photo');
  const [evidenceError, setEvidenceError] = useState('');
  const [checkedIds, setCheckedIds] = useState(() => loadScopedDraft(userId)?.checkedIds || []);
  const [saveMessage, setSaveMessage] = useState('');

  // Summary review gate
  const [editedSummaryText, setEditedSummaryText] = useState('');
  const [summaryEdited, setSummaryEdited] = useState(false);
  const [reviewConfirmed, setReviewConfirmed] = useState(false);
  const [exportStatus, setExportStatus] = useState('');

  // Correction & appeal form
  const [corrForm, setCorrForm] = useState({
    submissionKind: 'source_correction',
    appealTarget: 'authority_mapping',
    expectedClassification: '',
    recordId: 'SW-NAT-NDMA-001',
    issueType: 'outdated_authority_or_ward',
    note: '',
    referenceUrl: '',
  });
  const [corrState, setCorrState] = useState({ status: 'idle', message: '', receiptCode: '' });

  const tabRefs = useRef([]);
  const evidenceItemsRef = useRef(evidenceItems);

  useEffect(() => {
    evidenceItemsRef.current = evidenceItems;
  }, [evidenceItems]);

  useEffect(() => {
    return () => {
      revokeEvidencePreviewUrls(evidenceItemsRef.current);
    };
  }, []);

  const announce = useCallback((msg) => {
    setAnnouncement(msg);
  }, []);

  const applyCatalogResponse = useCallback(
    (res) => {
      if (!res.ok) {
        const bundled = getStormwaterCatalog();
        setCatalogRecords(bundled.records);
        setLiveReviewStatus('unavailable');
        if (res.code === 'NETWORK_ERROR') {
          setCatalogStatus('network_error');
          setCatalogNotice(
            `${res.message} Check your internet connection and retry, or continue preparing your offline draft using bundled reference sources.`
          );
        } else {
          setCatalogStatus('server_error');
          setCatalogNotice(
            `Server returned HTTP ${res.status || 'error'}. Showing bundled baseline records; retry later or verify directly on the official government portals.`
          );
        }
        announce('Live catalog unreachable; showing bundled public reference records.');
        return;
      }

      const remoteRecords = Array.isArray(res.data?.records) ? res.data.records : [];
      setCatalogRecords(remoteRecords.length > 0 ? remoteRecords : getStormwaterCatalog().records);
      setLiveReviewStatus(res.data?.liveReviewStatus || 'unavailable');
      setCatalogStatus(res.data?.liveReviewStatus === 'connected' ? 'ready' : 'partial');
      if (res.data?.liveReviewStatus !== 'connected') {
        setCatalogNotice(
          'Live maintainer review overlay is currently unavailable; showing verified baseline records with client-side freshness checks.'
        );
      } else {
        setCatalogNotice('');
      }
      announce(`Loaded ${remoteRecords.length} stormwater accountability reference records.`);
    },
    [announce]
  );

  const handleRefreshCatalog = useCallback(async () => {
    setCatalogStatus('loading');
    setCatalogNotice('');
    const res = await fetchStormwaterCatalog();
    applyCatalogResponse(res);
  }, [applyCatalogResponse]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetchStormwaterCatalog();
      if (!cancelled) applyCatalogResponse(res);
    })();
    return () => {
      cancelled = true;
    };
  }, [applyCatalogResponse]);

  const uniqueStates = useMemo(() => {
    const set = new Set();
    for (const row of catalogRecords) {
      if (row.jurisdiction?.state && !row.jurisdiction.state.toLowerCase().includes('all states')) {
        set.add(row.jurisdiction.state);
      }
    }
    return Array.from(set).sort();
  }, [catalogRecords]);

  const uniqueAuthorities = useMemo(() => {
    const set = new Set();
    for (const row of catalogRecords) {
      if (row.issuingAuthority) set.add(row.issuingAuthority);
    }
    return Array.from(set).sort();
  }, [catalogRecords]);

  const filteredRecords = useMemo(
    () => searchStormwaterSources(catalogRecords, filters),
    [catalogRecords, filters]
  );

  const selectedSourceRecords = useMemo(
    () => catalogRecords.filter((r) => selectedSourceIds.includes(r.id)),
    [catalogRecords, selectedSourceIds]
  );

  const authoritySteps = useMemo(
    () =>
      mapWorkflowToAuthorities({
        state: draft.state,
        incidentType: draft.incidentType,
        nearHighwayOrRail: draft.nearHighwayOrRail,
      }),
    [draft.state, draft.incidentType, draft.nearHighwayOrRail]
  );

  const draftPiiScan = useMemo(
    () => scanForProhibitedPii(`${draft.landmark} ${draft.description} ${draft.complaintRef}`),
    [draft.landmark, draft.description, draft.complaintRef]
  );

  const generatedSummary = useMemo(
    () => buildAccountabilitySummary(draft, evidenceItems, selectedSourceRecords),
    [draft, evidenceItems, selectedSourceRecords]
  );

  const displayedSummary = summaryEdited ? editedSummaryText : generatedSummary;

  const summaryPiiScan = useMemo(
    () => scanForProhibitedPii(displayedSummary),
    [displayedSummary]
  );

  const hasActiveFilters =
    Boolean(filters.query.trim()) ||
    filters.authorityLevel !== 'all' ||
    filters.localAuthority !== 'all' ||
    filters.state !== 'all' ||
    filters.category !== 'all' ||
    filters.verificationStatus !== 'all' ||
    filters.hideStale ||
    filters.sortBy !== 'relevance';

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
    announce('Filters reset without changing your draft, checklist, or selected sources.');
  };

  const openClassificationAppeal = (appealTarget, contextNote = '') => {
    setCorrForm((prev) => ({
      ...prev,
      submissionKind: 'classification_appeal',
      appealTarget,
      issueType: appealTarget === 'authority_mapping' ? 'outdated_authority_or_ward' : 'misclassified_drainage_network',
      note: contextNote || prev.note,
    }));
    setActiveTab('correction');
    announce(`Opened appeal form for ${APPEAL_TARGET_LABELS[appealTarget] || appealTarget}.`);
  };

  const handleTabKeyDown = (event, index) => {
    const total = WORKSPACE_TAB_IDS.length;
    let next;
    if (event.key === 'ArrowRight') next = (index + 1) % total;
    else if (event.key === 'ArrowLeft') next = (index - 1 + total) % total;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = total - 1;
    else return;
    event.preventDefault();
    setActiveTab(WORKSPACE_TAB_IDS[next]);
    tabRefs.current[next]?.focus();
  };

  const toggleSourceSelected = (id) => {
    setSelectedSourceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    setReviewConfirmed(false);
  };

  const handleEvidenceUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setEvidenceError('');
    const result = await processEvidenceFile(file, {
      category: evidenceCategory,
      existingCount: evidenceItems.length,
    });
    if (!result.ok) {
      const msg = result.errors.join(' ');
      setEvidenceError(msg);
      announce(`Evidence file rejected: ${msg}`);
      return;
    }
    setEvidenceItems((prev) => [...prev, result.item]);
    setReviewConfirmed(false);
    announce(`Added private evidence item ${result.item.name}.`);
  };

  const handleSaveDraft = () => {
    const res = saveScopedDraft(userId, { draft, checkedIds });
    if (res.saved) {
      const piiNote = draftPiiScan.hasPii
        ? ' Warning: remove detected personal/payment details before copying or sharing externally.'
        : '';
      const msg = `Draft saved locally on this device (${userId ? 'account-scoped' : 'guest session'}).${piiNote}`;
      setSaveMessage(msg);
      announce(msg);
    } else {
      setSaveMessage(res.reason);
      announce(res.reason);
    }
  };

  const handleClearDraft = () => {
    revokeEvidencePreviewUrls(evidenceItems);
    clearScopedDraft(userId);
    setDraft(EMPTY_DRAFT);
    setCheckedIds([]);
    setEvidenceItems([]);
    setSummaryEdited(false);
    setEditedSummaryText('');
    setReviewConfirmed(false);
    setSaveMessage('Local draft and checklist cleared.');
    announce('Local draft and checklist cleared.');
  };

  const guardSummaryExport = () => {
    if (!reviewConfirmed) {
      const msg = 'Confirm the review checkbox before copying, downloading, or printing your summary.';
      setExportStatus(msg);
      announce(msg);
      return false;
    }
    if (summaryPiiScan.hasPii) {
      const msg = `Export blocked: personal or payment details detected (${summaryPiiScan.findings.map((f) => f.label).join(', ')}). Remove them from the summary first.`;
      setExportStatus(msg);
      announce(msg);
      return false;
    }
    return true;
  };

  const handleCopySummary = async () => {
    if (!guardSummaryExport()) return;
    const content = formatChecklistExport({
      summaryText: displayedSummary,
      checklistItems: DEFAULT_CHECKLIST_ITEMS,
      checkedIds,
      sourceRecords: selectedSourceRecords,
    });
    try {
      await navigator.clipboard.writeText(content);
      setExportStatus('Draft summary and source checklist copied to clipboard.');
      announce('Draft summary copied to clipboard.');
    } catch {
      setExportStatus('Clipboard blocked by browser. Use Download (.txt) or copy directly from the text box.');
    }
  };

  const handleDownloadChecklist = () => {
    if (!guardSummaryExport()) return;
    const content = formatChecklistExport({
      summaryText: displayedSummary,
      checklistItems: DEFAULT_CHECKLIST_ITEMS,
      checkedIds,
      sourceRecords: selectedSourceRecords,
    });
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'stormwater-incident-draft-checklist.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setExportStatus('Downloaded checklist with official source provenance.');
    announce('Downloaded checklist text file.');
  };

  const handlePrintChecklist = () => {
    if (!guardSummaryExport()) return;
    setExportStatus('Opening browser print dialog with full source provenance.');
    window.print();
  };

  const handleCorrectionSubmit = async (event) => {
    event.preventDefault();
    const scan = scanForProhibitedPii(
      `${corrForm.note} ${corrForm.referenceUrl} ${corrForm.expectedClassification}`
    );
    if (scan.hasPii) {
      const msg = `Remove personal or sensitive details (${scan.findings.map((f) => f.label).join(', ')}) before submitting.`;
      setCorrState({ status: 'error', message: msg, receiptCode: '' });
      announce(msg);
      return;
    }

    setCorrState({ status: 'loading', message: '', receiptCode: '' });
    const payload =
      corrForm.submissionKind === 'classification_appeal'
        ? {
            submissionKind: 'classification_appeal',
            appealTarget: corrForm.appealTarget,
            expectedClassification: corrForm.expectedClassification,
            recordId: `AUTO-${corrForm.appealTarget.toUpperCase()}`,
            issueType: corrForm.issueType,
            note: corrForm.note,
            referenceUrl: corrForm.referenceUrl,
          }
        : {
            submissionKind: 'source_correction',
            recordId: corrForm.recordId,
            issueType: corrForm.issueType,
            note: corrForm.note,
            referenceUrl: corrForm.referenceUrl,
          };

    const res = await submitStormwaterCorrection(payload);
    if (!res.ok) {
      setCorrState({ status: 'error', message: res.message || 'Submission failed.', receiptCode: '' });
      announce(res.message || 'Correction request failed.');
      return;
    }

    const msg = `${
      corrForm.submissionKind === 'classification_appeal' ? 'Classification appeal' : 'Correction request'
    } queued (${res.data?.receiptCode}). No government complaint was submitted.`;
    setCorrState({ status: 'success', message: msg, receiptCode: res.data?.receiptCode || '' });
    setCorrForm((prev) => ({ ...prev, note: '', referenceUrl: '', expectedClassification: '' }));
    announce(msg);
  };

  const tabs = [
    { id: 'sources', label: t('stormwaterAccountability.tabSources', 'Sources & Authorities') },
    { id: 'incident', label: t('stormwaterAccountability.tabIncident', 'Incident & Evidence') },
    { id: 'summary', label: t('stormwaterAccountability.tabSummary', 'Summary & Checklist') },
    { id: 'correction', label: t('stormwaterAccountability.tabCorrection', 'Correction & Appeals') },
    { id: 'review', label: t('stormwaterAccountability.tabReview', 'Maintainer Review') },
  ];

  const printSnapshot = useMemo(
    () =>
      formatChecklistExport({
        summaryText: displayedSummary,
        checklistItems: DEFAULT_CHECKLIST_ITEMS,
        checkedIds,
        sourceRecords: selectedSourceRecords,
      }),
    [displayedSummary, checkedIds, selectedSourceRecords]
  );

  return (
    <main className="sw-page" id="main-content">
      <div className="sw-sr-only" aria-live="polite" role="status">
        {announcement}
      </div>

      <header className="sw-hero">
        <div className="sw-hero-top">
          <span className="sw-eyebrow">
            {t('stormwaterAccountability.eyebrow', 'Urban Flooding & Stormwater Drainage Accountability')}
          </span>
          <div className="sw-controls-inline">
            <span className="sw-badge sw-badge--warn">
              {t('stormwaterAccountability.badge', 'No complaints submitted here')}
            </span>
            <button
              type="button"
              className="sw-btn"
              aria-pressed={plainLanguage}
              onClick={() => {
                setPlainLanguage((prev) => !prev);
                announce(`Plain language mode ${!plainLanguage ? 'enabled' : 'disabled'}.`);
              }}
            >
              {plainLanguage ? 'Standard labels' : 'Plain language'}
            </button>
            <button
              type="button"
              className="sw-btn"
              aria-pressed={lowBandwidth}
              onClick={() => {
                setLowBandwidth((prev) => !prev);
                announce(`Low-bandwidth mode ${!lowBandwidth ? 'enabled' : 'disabled'}.`);
              }}
            >
              {lowBandwidth ? 'Standard view' : 'Low-bandwidth mode'}
            </button>
          </div>
        </div>
        <h1>
          {t(
            'stormwaterAccountability.title',
            'Urban Flooding & Stormwater Drainage Incident Accountability Network'
          )}
        </h1>
        <p>
          {plainLanguage
            ? t(
                'stormwaterAccountability.subtitlePlain',
                'Check official flood and drain offices, note what you saw safely, keep photos private on your device, and build a clear draft note to copy or print.'
              )
            : t(
                'stormwaterAccountability.subtitle',
                'Connect resident observations, rainfall context checks, ward and inter-agency responsibility, work order tracking, and private evidence into an auditable civic preparation workflow.'
              )}
        </p>

        {!lowBandwidth && (
          <ol className="sw-journey" aria-label="Accountability workflow steps">
            <li><strong>1. Discover:</strong> Search official portals &amp; verify freshness.</li>
            <li><strong>2. Map Authority:</strong> Distinguish central, state, district, municipal &amp; utility roles.</li>
            <li><strong>3. Prepare Evidence:</strong> Keep photos private &amp; strip EXIF locally.</li>
            <li><strong>4. Review &amp; Export:</strong> Edit summary, verify review gate, leave to file.</li>
            <li><strong>5. Follow-up &amp; Appeal:</strong> Track work orders or challenge wrong matches.</li>
          </ol>
        )}
      </header>
      <FloodplainGuide userId={userId} />

      <div className="sw-banner" role="note">
        <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>Safety &amp; platform boundary:</strong> {PRIVACY_AND_BOUNDARY_NOTICES.safetyNotice}{' '}
          {PRIVACY_AND_BOUNDARY_NOTICES.nonSubmissionBanner}
        </div>
      </div>

      <div className="sw-banner sw-banner--info" role="note">
        <ShieldAlert size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>Language &amp; legal notice:</strong> {PRIVACY_AND_BOUNDARY_NOTICES.translationNotice}
          {translationFallback.usesEnglishServiceFallback && (
            <span>
              {' '}
              ({translationFallback.interfaceCoverage.percent}% UI labels translated for{' '}
              <code>{translationFallback.language}</code>; official source text remains in English.)
            </span>
          )}
        </div>
      </div>

      <nav className="sw-actions-row" aria-label="Related flood and stormwater tools">
        {RELATED_INTERNAL_ROUTES.map((route) => (
          <Link key={route.path} to={route.path} className="sw-btn">
            {route.label}
          </Link>
        ))}
      </nav>

      <div className="sw-tablist" role="tablist" aria-label="Stormwater accountability workspace sections">
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            id={`sw-tab-${tab.id}`}
            type="button"
            role="tab"
            className="sw-tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`sw-tabpanel-${tab.id}`}
            tabIndex={activeTab === tab.id ? 0 : -1}
            onClick={() => setActiveTab(tab.id)}
            onKeyDown={(e) => handleTabKeyDown(e, index)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Sources & Authorities */}
      <div
        id="sw-tabpanel-sources"
        role="tabpanel"
        aria-labelledby="sw-tab-sources"
        hidden={activeTab !== 'sources'}
      >
        <section className="sw-panel">
          <div className="sw-hero-top">
            <h2>
              {plainLanguage
                ? t('stormwaterAccountability.sourcesHeadingPlain', 'Verified Flood & Drain Offices (Check Before Filing)')
                : t('stormwaterAccountability.sourcesHeading', 'Authoritative Sources, Freshness & Responsibility Matrix')}
            </h2>
            <button
              type="button"
              className="sw-btn"
              onClick={handleRefreshCatalog}
              disabled={catalogStatus === 'loading'}
            >
              <RefreshCw size={15} aria-hidden="true" />
              Refresh records
            </button>
          </div>
          <p className="sw-muted">{PRIVACY_AND_BOUNDARY_NOTICES.rankingExplanationNote}</p>

          {catalogStatus === 'loading' && (
            <p role="status">Checking live maintainer verification status…</p>
          )}
          {(catalogStatus === 'partial' || catalogStatus === 'network_error' || catalogStatus === 'server_error') && (
            <div className="sw-banner" role="status">
              <div style={{ flex: 1 }}>
                {catalogNotice}{' '}
                <button type="button" className="sw-btn" onClick={handleRefreshCatalog}>
                  Retry live check
                </button>
              </div>
            </div>
          )}

          <div className="sw-filters">
            <div className="sw-field">
              <label htmlFor="sw-search">
                {t('stormwaterAccountability.searchLabel', 'Search phrase, authority, state/city, category, or ID')}
              </label>
              <input
                id="sw-search"
                type="search"
                value={filters.query}
                placeholder="e.g. IMD, BMC, desilting, SW-DL-MCD-008"
                onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
              />
            </div>

            <div className="sw-field">
              <label htmlFor="sw-filter-authority">Authority level</label>
              <select
                id="sw-filter-authority"
                value={filters.authorityLevel}
                onChange={(e) => setFilters((prev) => ({ ...prev, authorityLevel: e.target.value }))}
              >
                <option value="all">All levels</option>
                {AUTHORITY_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {AUTHORITY_LEVEL_LABELS[lvl]}
                  </option>
                ))}
              </select>
            </div>

            <div className="sw-field">
              <label htmlFor="sw-filter-local-authority">Local / issuing authority</label>
              <select
                id="sw-filter-local-authority"
                value={filters.localAuthority}
                onChange={(e) => setFilters((prev) => ({ ...prev, localAuthority: e.target.value }))}
              >
                <option value="all">All issuing authorities</option>
                {uniqueAuthorities.map((authName) => (
                  <option key={authName} value={authName}>
                    {authName}
                  </option>
                ))}
              </select>
            </div>

            <div className="sw-field">
              <label htmlFor="sw-filter-state">State / UT</label>
              <select
                id="sw-filter-state"
                value={filters.state}
                onChange={(e) => setFilters((prev) => ({ ...prev, state: e.target.value }))}
              >
                <option value="all">All States / UTs</option>
                {uniqueStates.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="sw-field">
              <label htmlFor="sw-filter-category">Category</label>
              <select
                id="sw-filter-category"
                value={filters.category}
                onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))}
              >
                <option value="all">All categories</option>
                {RECORD_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {RECORD_CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div className="sw-field">
              <label htmlFor="sw-filter-status">Verification status</label>
              <select
                id="sw-filter-status"
                value={filters.verificationStatus}
                onChange={(e) => setFilters((prev) => ({ ...prev, verificationStatus: e.target.value }))}
              >
                <option value="all">All statuses</option>
                {VERIFICATION_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {VERIFICATION_STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>

            <div className="sw-field">
              <label htmlFor="sw-sort-by">Sort order</label>
              <select
                id="sw-sort-by"
                value={filters.sortBy}
                onChange={(e) => setFilters((prev) => ({ ...prev, sortBy: e.target.value }))}
              >
                <option value="relevance">Relevance (verified first)</option>
                <option value="lastVerified">Most recently verified</option>
                <option value="authority">Authority level</option>
                <option value="title">Title (A–Z)</option>
              </select>
            </div>
          </div>

          <div className="sw-active-filters" aria-live="polite">
            <label style={{ display: 'inline-flex', gap: '0.4rem', alignItems: 'center', fontSize: '0.88rem' }}>
              <input
                type="checkbox"
                checked={filters.hideStale}
                onChange={(e) => setFilters((prev) => ({ ...prev, hideStale: e.target.checked }))}
              />
              Hide stale records
            </label>
            <span className="sw-badge">
              Showing {filteredRecords.length} of {catalogRecords.length}
            </span>
            <span className="sw-badge sw-badge--muted">
              Live review overlay: {liveReviewStatus}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                className="sw-btn"
                onClick={handleResetFilters}
              >
                {t('stormwaterAccountability.resetFilters', 'Reset filters')}
              </button>
            )}
          </div>

          {filteredRecords.length === 0 ? (
            <div className="sw-banner" role="status">
              <div style={{ flex: 1 }}>
                <strong>No source records matched your current filters.</strong> Clear or broaden
                your search phrase, authority, state, or verification filter to view official
                channels. Resetting filters keeps your incident draft and checklist intact.{' '}
                {hasActiveFilters && (
                  <button type="button" className="sw-btn" onClick={handleResetFilters}>
                    {t('stormwaterAccountability.resetFilters', 'Reset filters')}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="sw-card-grid">
              {filteredRecords.map((record) => {
                const safeUrl = safeHttpUrl(record.url);
                const safeContactUrl = safeHttpUrl(record.contactDestination);
                const selected = selectedSourceIds.includes(record.id);
                const maxDays = FRESHNESS_MAX_AGE_DAYS[record.freshnessTier] ?? 90;
                const isStale = Boolean(record.freshness?.isStale);
                const cannotVerifyCurrent = !record.canDisplayAsCurrentVerified;

                return (
                  <article key={record.id} className="sw-source-card">
                    <div className="sw-source-card__header">
                      <span className="sw-badge">{record.id}</span>
                      <span className={badgeTone(record.verificationStatus, isStale)}>
                        {isStale
                          ? 'Stale — re-verify'
                          : VERIFICATION_STATUS_LABELS[record.verificationStatus] || record.verificationStatus}
                      </span>
                    </div>

                    <h3>{record.title}</h3>
                    <div className="sw-muted">
                      <strong>Issuing authority:</strong> {record.issuingAuthority} ({AUTHORITY_LEVEL_LABELS[record.authorityLevel]})
                      <br />
                      <strong>Jurisdiction:</strong> {record.jurisdiction?.state}
                      {record.jurisdiction?.district ? ` · ${record.jurisdiction.district}` : ''}
                      {record.jurisdiction?.municipality ? ` · ${record.jurisdiction.municipality}` : ''}
                      {record.jurisdiction?.ward ? ` · ${record.jurisdiction.ward}` : ''}
                      <br />
                      <strong>Publication date:</strong> {record.publicationDate || 'Not confirmed'}
                      <br />
                      <strong>Last verified:</strong> {record.lastVerifiedDate || 'Not confirmed'} (freshness limit: {maxDays}d)
                      <br />
                      <strong>Fees:</strong> {record.fees || 'Unavailable / not confirmed'}
                      <br />
                      <strong>Deadlines:</strong> {record.deadlines || 'Unavailable / not confirmed'}
                      <br />
                      <strong>Contact destination:</strong>{' '}
                      {safeContactUrl ? (
                        <a href={safeContactUrl} target="_blank" rel="noopener noreferrer">
                          {safeContactUrl} (leaves platform)
                        </a>
                      ) : (
                        'Unavailable / not confirmed on this record'
                      )}
                    </div>

                    {cannotVerifyCurrent && record.freshness?.reason && (
                      <div className="sw-banner" role="note" style={{ margin: '0.25rem 0', padding: '0.55rem 0.7rem' }}>
                        <strong>{isStale ? 'Stale source guard:' : 'Verification notice:'}</strong>{' '}
                        {record.freshness.reason}
                      </div>
                    )}

                    {record.conflictingNotes && (
                      <div className="sw-banner" role="note" style={{ margin: '0.25rem 0', padding: '0.55rem 0.7rem' }}>
                        <strong>Conflict notice:</strong> {record.conflictingNotes}
                      </div>
                    )}

                    {record.missingFields?.length > 0 && (
                      <div className="sw-muted">
                        <strong>Explicitly missing fields:</strong> {record.missingFields.join(', ')}
                      </div>
                    )}

                    <div className="sw-details-box">
                      <strong>
                        {isStale
                          ? 'Archived requirements (STALE — confirm on official portal):'
                          : 'Official requirements:'}
                      </strong>
                      <ul className="sw-meta-list">
                        {(record.officialRequirements || []).map((reqItem) => (
                          <li key={reqItem}>{reqItem}</li>
                        ))}
                      </ul>
                    </div>

                    {!lowBandwidth && (
                      <>
                        {record.explanatoryTips?.length > 0 && (
                          <div className="sw-details-box">
                            <strong>Explanatory tips (non-statutory):</strong>
                            <ul className="sw-meta-list">
                              {record.explanatoryTips.map((tip) => (
                                <li key={tip}>{tip}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        <div className="sw-details-box">
                          <strong>Community / user observations (unverified):</strong>
                          {record.userObservations?.length > 0 ? (
                            <ul className="sw-meta-list">
                              {record.userObservations.map((obs) => (
                                <li key={obs}>{obs}</li>
                              ))}
                            </ul>
                          ) : (
                            <div className="sw-muted">None attached to this official source record.</div>
                          )}
                        </div>
                        {record.maintainerNotes?.length > 0 && (
                          <div className="sw-details-box">
                            <strong>Maintainer notes:</strong>
                            <ul className="sw-meta-list">
                              {record.maintainerNotes.map((note) => (
                                <li key={note}>{note}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </>
                    )}

                    <div className="sw-details-box sw-muted">
                      <strong>Match explanation:</strong> {(record.matchReasons || []).join(' · ')}
                      <br />
                      <span>{record.rankingExplanation}</span>
                    </div>

                    <div className="sw-actions-row">
                      <button
                        type="button"
                        className={selected ? 'sw-btn sw-btn--primary' : 'sw-btn'}
                        aria-pressed={selected}
                        onClick={() => toggleSourceSelected(record.id)}
                      >
                        {selected ? <CheckCircle2 size={15} aria-hidden="true" /> : null}
                        {selected ? 'Attached to draft' : 'Attach to draft'}
                      </button>

                      {safeUrl && (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="sw-btn"
                        >
                          Official site (leaves platform)
                          <ExternalLink size={14} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="sw-panel" aria-labelledby="sw-authority-matrix-heading">
          <div className="sw-hero-top">
            <h2 id="sw-authority-matrix-heading">End-to-End Authority Responsibility Map</h2>
            <button
              type="button"
              className="sw-btn"
              onClick={() => openClassificationAppeal('authority_mapping')}
            >
              Appeal authority mapping
            </button>
          </div>
          <p className="sw-muted">
            Distinguishes resident preparation plus all five official tiers (central, state, district,
            municipal, and institutional). Nothing here auto-assigns an unverified ward officer or live helpline.
          </p>
          <div className="sw-card-grid">
            {authoritySteps.map((step) => (
              <div key={step.step} className="sw-authority-step">
                <span className="sw-badge">
                  Step {step.step} ·{' '}
                  {step.isOfficialAuthority
                    ? AUTHORITY_LEVEL_LABELS[step.authorityLevel]
                    : step.authorityTierLabel}
                </span>
                <h3>{step.stage}</h3>
                <p><strong>{step.authorityName}</strong></p>
                <p className="sw-muted">{step.responsibility}</p>
                {step.note && <p className="sw-muted"><em>Note: {step.note}</em></p>}
                {!step.verified && (
                  <span className="sw-badge sw-badge--warn">Confirm locally before filing</span>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* TAB 2: Incident & Evidence */}
      <div
        id="sw-tabpanel-incident"
        role="tabpanel"
        aria-labelledby="sw-tab-incident"
        hidden={activeTab !== 'incident'}
      >
        <section className="sw-panel">
          <h2>
            {plainLanguage
              ? t('stormwaterAccountability.incidentHeadingPlain', 'Note What Happened Safely (Saved Only on This Device)')
              : t('stormwaterAccountability.incidentHeading', 'Incident Observation & Accountability Chain (Private Local Draft)')}
          </h2>
          <p className="sw-muted">{PRIVACY_AND_BOUNDARY_NOTICES.piiWarning}</p>

          {draftPiiScan.hasPii && (
            <div className="sw-banner sw-banner--danger" role="alert">
              <div style={{ flex: 1 }}>
                <strong>Possible personal/sensitive information detected:</strong>{' '}
                {draftPiiScan.findings.map((f) => f.label).join(', ')}. Please remove it before saving or sharing.{' '}
                <button
                  type="button"
                  className="sw-btn"
                  onClick={() => openClassificationAppeal('pii_screening')}
                >
                  Appeal false-positive check
                </button>
              </div>
            </div>
          )}

          <div className="sw-filters">
            <div className="sw-field">
              <label htmlFor="sw-incident-type">Issue category</label>
              <select
                id="sw-incident-type"
                value={draft.incidentType}
                onChange={(e) => setDraft((prev) => ({ ...prev, incidentType: e.target.value }))}
              >
                {INCIDENT_TYPES.map((type) => (
                  <option key={type} value={type}>{INCIDENT_TYPE_LABELS[type]}</option>
                ))}
              </select>
            </div>

            <div className="sw-field">
              <label htmlFor="sw-stage">Accountability stage</label>
              <select
                id="sw-stage"
                value={draft.stage}
                onChange={(e) => setDraft((prev) => ({ ...prev, stage: e.target.value }))}
              >
                {ACCOUNTABILITY_STAGES.map((st) => (
                  <option key={st} value={st}>{ACCOUNTABILITY_STAGE_LABELS[st]}</option>
                ))}
              </select>
            </div>

            <div className="sw-field">
              <label htmlFor="sw-state">State / UT</label>
              <input
                id="sw-state"
                type="text"
                placeholder="e.g. Maharashtra"
                value={draft.state}
                onChange={(e) => setDraft((prev) => ({ ...prev, state: e.target.value }))}
              />
            </div>

            <div className="sw-field">
              <label htmlFor="sw-city">City / local body</label>
              <input
                id="sw-city"
                type="text"
                placeholder="e.g. Municipal corporation"
                value={draft.city}
                onChange={(e) => setDraft((prev) => ({ ...prev, city: e.target.value }))}
              />
            </div>

            <div className="sw-field">
              <label htmlFor="sw-ward">Ward / zone (optional — do not guess)</label>
              <input
                id="sw-ward"
                type="text"
                placeholder="Only if confirmed"
                value={draft.ward}
                onChange={(e) => setDraft((prev) => ({ ...prev, ward: e.target.value }))}
              />
            </div>

            <div className="sw-field">
              <label htmlFor="sw-observed">Observed date &amp; time</label>
              <input
                id="sw-observed"
                type="datetime-local"
                value={draft.observedAt}
                onChange={(e) => setDraft((prev) => ({ ...prev, observedAt: e.target.value }))}
              />
            </div>

            <div className="sw-field">
              <label htmlFor="sw-rainfall">Rainfall context (resident note)</label>
              <select
                id="sw-rainfall"
                value={draft.rainfallContext}
                onChange={(e) => setDraft((prev) => ({ ...prev, rainfallContext: e.target.value }))}
              >
                {RAINFALL_CONTEXT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{RAINFALL_CONTEXT_LABELS[opt]}</option>
                ))}
              </select>
            </div>

            <div className="sw-field">
              <label htmlFor="sw-work-order-state">Work order / desilting status</label>
              <select
                id="sw-work-order-state"
                value={draft.workOrderState}
                onChange={(e) => setDraft((prev) => ({ ...prev, workOrderState: e.target.value }))}
              >
                {WORK_ORDER_STATES.map((st) => (
                  <option key={st} value={st}>{WORK_ORDER_STATE_LABELS[st]}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="sw-two-col">
            <div className="sw-field">
              <label htmlFor="sw-landmark">Nearest public landmark or road (no house number)</label>
              <input
                id="sw-landmark"
                type="text"
                placeholder="e.g. Service lane near metro station pillar"
                value={draft.landmark}
                onChange={(e) => setDraft((prev) => ({ ...prev, landmark: e.target.value }))}
              />
            </div>

            <div className="sw-field">
              <label htmlFor="sw-work-order-ref">Work order / tender ref (optional public ref)</label>
              <input
                id="sw-work-order-ref"
                type="text"
                placeholder="If listed on a public notice"
                value={draft.workOrderRef}
                onChange={(e) => setDraft((prev) => ({ ...prev, workOrderRef: e.target.value }))}
              />
            </div>
          </div>

          <div className="sw-two-col" style={{ marginTop: '0.8rem' }}>
            <div className="sw-field">
              <label htmlFor="sw-complaint-ref">External complaint reference (private note only)</label>
              <input
                id="sw-complaint-ref"
                type="text"
                placeholder="Keep official acknowledgement privately"
                value={draft.complaintRef}
                onChange={(e) => setDraft((prev) => ({ ...prev, complaintRef: e.target.value }))}
              />
            </div>
            <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginTop: '1.2rem' }}>
              <input
                type="checkbox"
                checked={draft.nearHighwayOrRail}
                onChange={(e) => setDraft((prev) => ({ ...prev, nearHighwayOrRail: e.target.checked }))}
              />
              Near highway, railway, metro, or utility corridor (verify asset owner)
            </label>
          </div>

          <div className="sw-field" style={{ marginTop: '0.8rem' }}>
            <label htmlFor="sw-description">Neutral factual observation</label>
            <textarea
              id="sw-description"
              maxLength={1000}
              placeholder="Describe visible obstruction, standing water duration, or missing grate cover. Avoid names or allegations."
              value={draft.description}
              onChange={(e) => setDraft((prev) => ({ ...prev, description: e.target.value }))}
            />
            <span className="sw-muted">{draft.description.length}/1000 characters · Labeled as unverified resident observation</span>
          </div>

          <div className="sw-actions-row">
            <button type="button" className="sw-btn sw-btn--primary" onClick={handleSaveDraft}>
              {t('stormwaterAccountability.saveDraft', 'Save draft locally (no account required)')}
            </button>
            <button type="button" className="sw-btn" onClick={handleClearDraft}>
              <Trash2 size={15} aria-hidden="true" />
              {t('stormwaterAccountability.clearDraft', 'Clear local draft')}
            </button>
            <button
              type="button"
              className="sw-btn"
              onClick={() => openClassificationAppeal('drainage_network_classification')}
            >
              Appeal drainage / network classification
            </button>
          </div>
          {saveMessage && <p className="sw-muted" role="status">{saveMessage}</p>}
        </section>

        <section className="sw-panel" aria-labelledby="sw-evidence-heading">
          <h2 id="sw-evidence-heading">Private Evidence Vault (Browser-Only)</h2>
          <div className="sw-banner sw-banner--info" role="note">
            <div>
              <strong>Privacy, retention &amp; metadata disclosure:</strong>{' '}
              {PRIVACY_AND_BOUNDARY_NOTICES.evidenceDefaultPrivate}{' '}
              {PRIVACY_AND_BOUNDARY_NOTICES.evidenceRetention}{' '}
              {PRIVACY_AND_BOUNDARY_NOTICES.metadataNotice}
            </div>
          </div>

          <div className="sw-two-col">
            <div className="sw-field">
              <label htmlFor="sw-evidence-cat">Evidence category</label>
              <select
                id="sw-evidence-cat"
                value={evidenceCategory}
                onChange={(e) => setEvidenceCategory(e.target.value)}
              >
                {EVIDENCE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{EVIDENCE_CATEGORY_LABELS[cat]}</option>
                ))}
              </select>
            </div>
            <div className="sw-field">
              <label htmlFor="sw-evidence-file">
                Add evidence (JPEG, PNG, WebP, or PDF · max {Math.round(EVIDENCE_POLICY.maxFileBytes / (1024 * 1024))} MB, up to {EVIDENCE_POLICY.maxFiles} files)
              </label>
              <input
                id="sw-evidence-file"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                onChange={handleEvidenceUpload}
              />
            </div>
          </div>

          {evidenceError && (
            <div className="sw-banner sw-banner--danger" role="alert">
              {evidenceError}
            </div>
          )}

          {evidenceItems.length === 0 ? (
            <p className="sw-muted" style={{ marginTop: '0.75rem' }}>
              No local evidence files added yet. Files are never uploaded to Civic Help Setu servers.
            </p>
          ) : (
            <ul className="sw-evidence-list">
              {evidenceItems.map((item) => (
                <li key={item.id} className="sw-evidence-item">
                  <div>
                    <strong>{item.name}</strong> ({formatFileSize(item.cleanedSize)})
                    <div className="sw-muted">
                      {EVIDENCE_CATEGORY_LABELS[item.category]} ·{' '}
                      {item.metadataStripped ? 'EXIF/GPS stripped locally' : 'Metadata NOT stripped automatically'}
                    </div>
                    <div className="sw-muted">{item.privacyNote}</div>
                  </div>
                  <button
                    type="button"
                    className="sw-btn"
                    onClick={() => {
                      revokeEvidencePreviewUrls([item]);
                      setEvidenceItems((prev) => prev.filter((x) => x.id !== item.id));
                    }}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* TAB 3: Summary & Checklist */}
      <div
        id="sw-tabpanel-summary"
        role="tabpanel"
        aria-labelledby="sw-tab-summary"
        hidden={activeTab !== 'summary'}
      >
        <section className="sw-panel">
          <h2>
            {plainLanguage
              ? t('stormwaterAccountability.summaryHeadingPlain', 'Review, Edit, and Copy or Print Your Draft Note')
              : t('stormwaterAccountability.summaryHeading', 'Editable Summary & Source-Preserving Checklist')}
          </h2>
          <p className="sw-muted">
            Review and edit the draft summary carefully before copying, downloading, or printing.
            Official source records attached in Tab 1 are preserved in exported and printed checklists.
          </p>

          {summaryPiiScan.hasPii && (
            <div className="sw-banner sw-banner--danger" role="alert">
              <strong>Prohibited details detected in summary:</strong>{' '}
              {summaryPiiScan.findings.map((f) => f.label).join(', ')}. Copy, download, and print are
              blocked until removed.
            </div>
          )}

          <div className="sw-field">
            <label htmlFor="sw-summary-box">Editable draft summary (not submitted)</label>
            <textarea
              id="sw-summary-box"
              className="sw-summary-textarea"
              value={displayedSummary}
              onChange={(e) => {
                setEditedSummaryText(e.target.value);
                setSummaryEdited(true);
                setReviewConfirmed(false);
              }}
            />
          </div>

          <div className="sw-print-only" aria-hidden="true">
            <pre className="sw-print-pre">{printSnapshot}</pre>
          </div>

          <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', marginTop: '0.85rem' }}>
            <input
              type="checkbox"
              checked={reviewConfirmed}
              onChange={(e) => setReviewConfirmed(e.target.checked)}
            />
            <span>
              I have reviewed this draft summary, confirmed it contains no private personal details
              or unverified allegations, and understand Civic Help Setu does not submit complaints
              to government authorities.
            </span>
          </label>

          <div className="sw-actions-row">
            <button type="button" className="sw-btn sw-btn--primary" onClick={handleCopySummary}>
              <ClipboardCopy size={15} aria-hidden="true" />
              Copy summary &amp; checklist
            </button>
            <button type="button" className="sw-btn" onClick={handleDownloadChecklist}>
              <Download size={15} aria-hidden="true" />
              Download (.txt)
            </button>
            <button type="button" className="sw-btn" onClick={handlePrintChecklist}>
              <Printer size={15} aria-hidden="true" />
              Print
            </button>
            {summaryEdited && (
              <button
                type="button"
                className="sw-btn"
                onClick={() => {
                  setSummaryEdited(false);
                  setEditedSummaryText('');
                  setReviewConfirmed(false);
                }}
              >
                Regenerate from form
              </button>
            )}
          </div>
          {exportStatus && (
            <p className="sw-muted" role="status" style={{ marginTop: '0.5rem' }}>
              {exportStatus}
            </p>
          )}
        </section>

        <section className="sw-panel">
          <h3>Verification &amp; Follow-Up Checklist ({checkedIds.length}/{DEFAULT_CHECKLIST_ITEMS.length})</h3>
          <ul className="sw-checklist">
            {DEFAULT_CHECKLIST_ITEMS.map((item) => {
              const checked = checkedIds.includes(item.id);
              return (
                <li key={item.id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setCheckedIds((prev) =>
                          prev.includes(item.id) ? prev.filter((id) => id !== item.id) : [...prev, item.id]
                        )
                      }
                    />
                    <span>
                      <strong>{item.group}:</strong> {item.label}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {/* TAB 4: Correction & Appeals */}
      <div
        id="sw-tabpanel-correction"
        role="tabpanel"
        aria-labelledby="sw-tab-correction"
        hidden={activeTab !== 'correction'}
      >
        <section className="sw-panel">
          <h2>
            {plainLanguage
              ? t('stormwaterAccountability.correctionHeadingPlain', 'Flag Wrong Information or Disagree With an Auto-Match')
              : t('stormwaterAccountability.correctionHeading', 'Report an Outdated Record or Appeal Automated Classification')}
          </h2>
          <p className="sw-muted">
            Correction requests and automated classification appeals are rate-limited, screened for
            personal data, and queued for maintainer review. They do not file a drainage complaint
            with a municipality.
          </p>

          <form onSubmit={handleCorrectionSubmit}>
            <div className="sw-two-col">
              <div className="sw-field">
                <label htmlFor="sw-corr-kind">Submission type</label>
                <select
                  id="sw-corr-kind"
                  value={corrForm.submissionKind}
                  onChange={(e) => setCorrForm((prev) => ({ ...prev, submissionKind: e.target.value }))}
                >
                  {SUBMISSION_KINDS.map((kind) => (
                    <option key={kind} value={kind}>{SUBMISSION_KIND_LABELS[kind]}</option>
                  ))}
                </select>
              </div>

              {corrForm.submissionKind === 'classification_appeal' ? (
                <div className="sw-field">
                  <label htmlFor="sw-corr-appeal-target">Automated classification being appealed</label>
                  <select
                    id="sw-corr-appeal-target"
                    value={corrForm.appealTarget}
                    onChange={(e) => setCorrForm((prev) => ({ ...prev, appealTarget: e.target.value }))}
                  >
                    {APPEAL_TARGETS.map((target) => (
                      <option key={target} value={target}>{APPEAL_TARGET_LABELS[target]}</option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="sw-field">
                  <label htmlFor="sw-corr-record">Source record ID</label>
                  <select
                    id="sw-corr-record"
                    value={corrForm.recordId}
                    onChange={(e) => setCorrForm((prev) => ({ ...prev, recordId: e.target.value }))}
                  >
                    {catalogRecords.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.id} — {r.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="sw-two-col" style={{ marginTop: '0.8rem' }}>
              <div className="sw-field">
                <label htmlFor="sw-corr-type">Issue type</label>
                <select
                  id="sw-corr-type"
                  value={corrForm.issueType}
                  onChange={(e) => setCorrForm((prev) => ({ ...prev, issueType: e.target.value }))}
                >
                  {CORRECTION_ISSUE_TYPES.map((type) => (
                    <option key={type} value={type}>{CORRECTION_ISSUE_LABELS[type]}</option>
                  ))}
                </select>
              </div>

              {corrForm.submissionKind === 'classification_appeal' ? (
                <div className="sw-field">
                  <label htmlFor="sw-corr-expected">Expected classification or authority (optional, no PII)</label>
                  <input
                    id="sw-corr-expected"
                    type="text"
                    placeholder="e.g. State PWD maintains this arterial culvert"
                    value={corrForm.expectedClassification}
                    onChange={(e) =>
                      setCorrForm((prev) => ({ ...prev, expectedClassification: e.target.value }))
                    }
                  />
                </div>
              ) : (
                <div className="sw-field">
                  <label htmlFor="sw-corr-url">Official HTTPS reference URL (optional)</label>
                  <input
                    id="sw-corr-url"
                    type="url"
                    placeholder="https://..."
                    value={corrForm.referenceUrl}
                    onChange={(e) => setCorrForm((prev) => ({ ...prev, referenceUrl: e.target.value }))}
                  />
                </div>
              )}
            </div>

            {corrForm.submissionKind === 'classification_appeal' && (
              <div className="sw-field" style={{ marginTop: '0.8rem' }}>
                <label htmlFor="sw-corr-url">Official HTTPS reference URL (optional)</label>
                <input
                  id="sw-corr-url"
                  type="url"
                  placeholder="https://..."
                  value={corrForm.referenceUrl}
                  onChange={(e) => setCorrForm((prev) => ({ ...prev, referenceUrl: e.target.value }))}
                />
              </div>
            )}

            <div className="sw-field" style={{ marginTop: '0.8rem' }}>
              <label htmlFor="sw-corr-note">What looks inaccurate, stale, or misclassified? (no PII)</label>
              <textarea
                id="sw-corr-note"
                required
                minLength={15}
                maxLength={800}
                placeholder="Describe the discrepancy neutrally using public source references."
                value={corrForm.note}
                onChange={(e) => setCorrForm((prev) => ({ ...prev, note: e.target.value }))}
              />
            </div>

            <div className="sw-actions-row">
              <button
                type="submit"
                className="sw-btn sw-btn--primary"
                disabled={corrState.status === 'loading'}
              >
                {corrState.status === 'loading'
                  ? 'Submitting…'
                  : corrForm.submissionKind === 'classification_appeal'
                    ? 'Submit classification appeal'
                    : 'Submit correction request'}
              </button>
            </div>
          </form>

          {corrState.status === 'error' && (
            <div className="sw-banner sw-banner--danger" role="alert">
              {corrState.message}
            </div>
          )}
          {corrState.status === 'success' && (
            <div className="sw-banner sw-banner--info" role="status">
              {corrState.message}
            </div>
          )}
        </section>
      </div>

      {/* TAB 5: Maintainer Review */}
      <div
        id="sw-tabpanel-review"
        role="tabpanel"
        aria-labelledby="sw-tab-review"
        hidden={activeTab !== 'review'}
      >
        <StormwaterSourceReviewQueue onAnnounce={announce} onReviewUpdated={handleRefreshCatalog} />
      </div>
    </main>
  );
}

export default function StormwaterAccountabilityWorkspace() {
  const languageCtx = useContext(LanguageContext);
  const auth = useOptionalAuth();
  const userId = auth?.user?.id || auth?.user?.uid || null;

  return (
    <StormwaterAccountabilityInner
      key={userId || 'guest'}
      userId={userId}
      languageCtx={languageCtx}
    />
  );
}
