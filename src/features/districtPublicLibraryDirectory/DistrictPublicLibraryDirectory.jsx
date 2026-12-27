import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Building2,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileCheck2,
  Info,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/AsyncStatePanel.jsx';
import {
  CATALOG_REFERENCE_DATE,
  DEPARTMENT_VARIATIONS,
  DISCLAIMER_TEXT,
  FEEDBACK_CATEGORIES,
  OFFICIAL_SYSTEM_REFERENCES,
  PRIVACY_NOTICE_TEXT,
} from './catalog.js';
import {
  DEFAULT_FILTERS,
  UNKNOWN_VALUE_LABEL,
  buildDirectoryRecords,
  buildSourceAuditRows,
  createFeedbackEntry,
  filterDirectoryRecords,
  formatCurrencyOrUnknown,
  formatFeedbackSlip,
  getFilterOptions,
  validateFeedbackDraft,
} from './directoryEngine.js';
import { clearDirectoryState, loadDirectoryState, saveDirectoryState } from './storage.js';
import { safeExternalLink } from './privacy.js';
import './workspace.css';

const TABS = [
  { id: 'directory', label: 'Directory & Details' },
  { id: 'departments', label: 'State & Dept Rules' },
  { id: 'feedback', label: 'Accessibility & Feedback' },
  { id: 'sources', label: 'Official Sources & Audit' },
];

function createEmptyFeedbackForm(defaultLibraryId = '') {
  return {
    libraryId: defaultLibraryId,
    customLibraryName: '',
    customJurisdiction: '',
    category: 'ramp_or_wheelchair_access',
    severity: 'medium',
    locationZone: '',
    description: '',
    userReferenceNote: '',
    evidenceUrl: '',
    observedDate: '',
  };
}

function getFreshnessBadgeClass(status) {
  if (status === 'fresh') return 'dpl-badge dpl-badge--fresh';
  if (status === 'aging') return 'dpl-badge dpl-badge--aging';
  if (status === 'stale' || status === 'overdue') return 'dpl-badge dpl-badge--stale';
  return 'dpl-badge dpl-badge--unavailable';
}

function renderAuditStatusLabel(status) {
  if (status === 'available') return 'Available (Verified)';
  if (status === 'not_reported_available') return 'Not Available (Reported)';
  return 'Unknown (Not Verified)';
}

function renderAuditBadgeClass(status) {
  if (status === 'available') return 'dpl-badge dpl-badge--fresh';
  if (status === 'not_reported_available') return 'dpl-badge dpl-badge--stale';
  return 'dpl-badge dpl-badge--unknown';
}

export default function DistrictPublicLibraryDirectory({
  libraries = undefined,
  sampleLibraries = undefined,
  referenceDate = CATALOG_REFERENCE_DATE,
  initialLoading = false,
  initialError = '',
  onRetryLoad = null,
  storage = undefined,
} = {}) {
  const [activeTab, setActiveTab] = useState('directory');
  const [isLoading, setIsLoading] = useState(Boolean(initialLoading));
  const [loadError, setLoadError] = useState(initialError || '');

  const records = useMemo(() => {
    try {
      return buildDirectoryRecords({
        baseLibraries: libraries,
        sampleLibraries,
        referenceDate,
      });
    } catch {
      return [];
    }
  }, [libraries, sampleLibraries, referenceDate]);

  const filterOptions = useMemo(() => getFilterOptions(records), [records]);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  const filteredRecords = useMemo(
    () => filterDirectoryRecords(records, filters),
    [records, filters],
  );

  const [selectedLibraryId, setSelectedLibraryId] = useState(() => records[0]?.id || '');

  const activeLibrary =
    filteredRecords.find((item) => item.id === selectedLibraryId) ||
    filteredRecords[0] ||
    null;

  const sourceAuditRows = useMemo(
    () => buildSourceAuditRows(records, OFFICIAL_SYSTEM_REFERENCES, referenceDate),
    [records, referenceDate],
  );

  // Storage & feedback state
  const [initialLoaded] = useState(() => loadDirectoryState(storage));
  const [storageWarning, setStorageWarning] = useState(initialLoaded.ok ? '' : initialLoaded.error);
  const [consentGranted, setConsentGranted] = useState(initialLoaded.state.consentGranted);
  const [feedbackDrafts, setFeedbackDrafts] = useState(initialLoaded.state.feedbackDrafts);

  const [feedbackForm, setFeedbackForm] = useState(() =>
    createEmptyFeedbackForm(records[0]?.id || 'custom'),
  );
  const [editingDraftId, setEditingDraftId] = useState('');
  const [validationResult, setValidationResult] = useState(null);
  const [latestSlip, setLatestSlip] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');

  const errorSummaryRef = useRef(null);
  const tabRefs = useRef([]);

  const handleTabKeyDown = (event, currentIndex) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const nextIndex = (currentIndex + delta + TABS.length) % TABS.length;
    setActiveTab(TABS[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  };

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleAccessibilityToggle = (key) => {
    setFilters((prev) => ({
      ...prev,
      accessibility: {
        ...prev.accessibility,
        [key]: !prev.accessibility[key],
      },
    }));
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const handleOpenFeedbackForLibrary = (libId) => {
    setFeedbackForm((prev) => ({
      ...prev,
      libraryId: libId,
    }));
    setActiveTab('feedback');
    setStatusMessage('');
  };

  const persistIfConsented = (nextConsent, nextDrafts) => {
    setConsentGranted(nextConsent);
    setFeedbackDrafts(nextDrafts);
    const saved = saveDirectoryState(
      { consentGranted: nextConsent, feedbackDrafts: nextDrafts },
      storage,
    );
    if (!saved.ok && saved.storageMode === 'memory') {
      setStorageWarning('Browser storage is unavailable; drafts are kept only for this session.');
    } else {
      setStorageWarning('');
    }
  };

  const handleConsentToggle = (checked) => {
    setStatusMessage('');
    if (!checked) {
      clearDirectoryState(storage);
      setConsentGranted(false);
      setFeedbackDrafts([]);
      setStatusMessage('Local storage consent withdrawn and all saved drafts cleared.');
      return;
    }
    persistIfConsented(true, feedbackDrafts);
    setStatusMessage('On-device draft saving enabled. Sensitive identifiers are always redacted.');
  };

  const handleFeedbackSubmit = (event) => {
    event.preventDefault();
    setStatusMessage('');

    const others = editingDraftId
      ? feedbackDrafts.filter((d) => d.id !== editingDraftId)
      : feedbackDrafts;
    const result = validateFeedbackDraft(feedbackForm, others);
    setValidationResult(result);

    if (!result.valid) {
      setTimeout(() => {
        errorSummaryRef.current?.focus();
      }, 0);
      return;
    }

    const targetLib = records.find((r) => r.id === result.sanitizedDraft.libraryId) || null;
    const entry = createFeedbackEntry(
      result.sanitizedDraft,
      targetLib,
      `${referenceDate}T00:00:00Z`,
    );

    const slipText = formatFeedbackSlip(entry, targetLib);
    setLatestSlip({ entry, slipText });

    if (consentGranted) {
      const nextDrafts = editingDraftId
        ? feedbackDrafts.map((d) => (d.id === editingDraftId ? { ...entry, id: editingDraftId } : d))
        : [entry, ...feedbackDrafts];
      persistIfConsented(true, nextDrafts);
      setStatusMessage(
        editingDraftId
          ? `Local draft updated (${entry.previewCode}). Not submitted to any government portal.`
          : `Local draft saved on this device (${entry.previewCode}). Not submitted to any government portal.`,
      );
    } else {
      setStatusMessage(
        `Feedback slip prepared (${entry.previewCode}). Enable on-device saving if you want to keep a local draft.`,
      );
    }

    setEditingDraftId('');
  };

  const handleEditDraft = (draft) => {
    setEditingDraftId(draft.id);
    setFeedbackForm({
      libraryId: draft.libraryId,
      customLibraryName: draft.libraryId === 'custom' ? draft.libraryName : '',
      customJurisdiction: draft.libraryId === 'custom' ? draft.jurisdictionLabel : '',
      category: draft.category,
      severity: draft.severity,
      locationZone: draft.locationZone,
      description: draft.description,
      userReferenceNote: draft.userReferenceNote || '',
      evidenceUrl: draft.evidenceUrl || '',
      observedDate: draft.observedDate || '',
    });
    setValidationResult(null);
    setStatusMessage(`Editing local draft ${draft.previewCode}.`);
  };

  const handleDeleteDraft = (draftId) => {
    const nextDrafts = feedbackDrafts.filter((d) => d.id !== draftId);
    persistIfConsented(consentGranted, nextDrafts);
    if (editingDraftId === draftId) setEditingDraftId('');
    setStatusMessage('Local draft deleted.');
  };

  const handleCopySlip = async () => {
    if (!latestSlip?.slipText) return;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(latestSlip.slipText);
        setStatusMessage('Plain-text feedback draft copied to clipboard.');
      } else {
        setStatusMessage('Clipboard API unavailable — select and copy the draft text below.');
      }
    } catch {
      setStatusMessage('Could not copy automatically — select and copy the draft text below.');
    }
  };

  const handleRetry = () => {
    setLoadError('');
    setIsLoading(false);
    if (typeof onRetryLoad === 'function') {
      onRetryLoad();
    }
  };

  return (
    <main className="dpl-page" aria-label="District Public Library Membership, Digital Resource Access and Facility Audit Directory">
      <div className="dpl-container">
        <StandardPageHeader
          eyebrow="Public Knowledge & Accessibility Directory"
          eyebrowIcon={<BookOpen size={15} aria-hidden="true" />}
          breadcrumbs={[
            { label: 'Home', to: '/' },
            { label: 'Learn', to: '/learn' },
            { label: 'District Public Library Directory' },
          ]}
          title="District Public Library Membership, Digital Resource Access & Facility Audit"
          subtitle="Find the right public library authority, check membership steps and document rules, inspect digital catalogues, opening notices, and accessible facilities, or prepare a privacy-safe local feedback draft for inaccessible services."
          badgeText="Independent Guide"
          badgeType="accent"
        />

        <div className="dpl-banner dpl-banner--notice" role="note" aria-label="Scope and non-submission notice">
          <Info size={20} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
          <p>
            <strong>Important:</strong> {DISCLAIMER_TEXT} Live reading-hall seat counts are never estimated or displayed.
          </p>
        </div>

        <div className="dpl-banner dpl-banner--privacy" role="note" aria-label="Privacy notice">
          <ShieldCheck size={20} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
          <p>{PRIVACY_NOTICE_TEXT}</p>
        </div>

        {storageWarning && (
          <div className="dpl-banner dpl-banner--warning" role="alert">
            <AlertTriangle size={20} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
            <p>{storageWarning}</p>
          </div>
        )}

        <div className="dpl-tablist" role="tablist" aria-label="Library directory sections">
          {TABS.map((tab, index) => (
            <button
              key={tab.id}
              ref={(el) => { tabRefs.current[index] = el; }}
              id={`tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls={`panel-${tab.id}`}
              tabIndex={activeTab === tab.id ? 0 : -1}
              className="dpl-tab"
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'directory' && (
          <section
            id="panel-directory"
            role="tabpanel"
            aria-labelledby="tab-directory"
          >
            {isLoading && (
              <LoadingState
                title="Loading library directory"
                message="Preparing official public library records and accessibility audit entries..."
              />
            )}

            {!isLoading && loadError && (
              <ErrorState
                title="Unable to load library directory"
                message={loadError}
                onRetry={handleRetry}
                retryLabel="Retry Loading Directory"
              />
            )}

            {!isLoading && !loadError && (
              <>
                <div className="dpl-panel" aria-label="Directory filters">
                  <h2 style={{ fontSize: '1.1rem', marginBottom: '0.75rem' }}>Filter Public Libraries</h2>
                  <div className="dpl-filters-grid">
                    <div className="dpl-field">
                      <label htmlFor="dpl-search">Search library, authority, or resource</label>
                      <input
                        id="dpl-search"
                        type="search"
                        className="dpl-input"
                        placeholder="e.g. Delhi, Braille, NDLI, Karnataka..."
                        value={filters.query}
                        onChange={(e) => handleFilterChange('query', e.target.value)}
                      />
                    </div>

                    <div className="dpl-field">
                      <label htmlFor="dpl-state">State / UT</label>
                      <select
                        id="dpl-state"
                        className="dpl-select"
                        value={filters.state}
                        onChange={(e) => handleFilterChange('state', e.target.value)}
                      >
                        <option value="">All states &amp; UTs</option>
                        {filterOptions.states.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </div>

                    <div className="dpl-field">
                      <label htmlFor="dpl-district">District</label>
                      <select
                        id="dpl-district"
                        className="dpl-select"
                        value={filters.district}
                        onChange={(e) => handleFilterChange('district', e.target.value)}
                      >
                        <option value="">All districts</option>
                        {filterOptions.districts.map((dist) => (
                          <option key={dist} value={dist}>{dist}</option>
                        ))}
                      </select>
                    </div>

                    <div className="dpl-field">
                      <label htmlFor="dpl-dept">Department / Authority Type</label>
                      <select
                        id="dpl-dept"
                        className="dpl-select"
                        value={filters.departmentType}
                        onChange={(e) => handleFilterChange('departmentType', e.target.value)}
                      >
                        <option value="all">All department types</option>
                        {filterOptions.departments.map((dept) => (
                          <option key={dept.id} value={dept.id}>{dept.label}</option>
                        ))}
                      </select>
                    </div>

                    <div className="dpl-field">
                      <label htmlFor="dpl-freshness">Source Verification Status</label>
                      <select
                        id="dpl-freshness"
                        className="dpl-select"
                        value={filters.freshness}
                        onChange={(e) => handleFilterChange('freshness', e.target.value)}
                      >
                        <option value="all">All records</option>
                        <option value="fresh">Recently verified (&le;180 days)</option>
                        <option value="stale_or_overdue">Stale / audit overdue (&gt;180 days)</option>
                        <option value="unavailable">Source unavailable</option>
                      </select>
                    </div>

                    <div className="dpl-field">
                      <label htmlFor="dpl-datakind">Record Type</label>
                      <select
                        id="dpl-datakind"
                        className="dpl-select"
                        value={filters.dataKind}
                        onChange={(e) => handleFilterChange('dataKind', e.target.value)}
                      >
                        <option value="all">Official &amp; illustrative samples</option>
                        <option value="official_reference">Official verified references only</option>
                        <option value="illustrative_sample">Illustrative sample demos only</option>
                      </select>
                    </div>
                  </div>

                  <div className="dpl-checkbox-row" role="group" aria-label="Accessibility and digital resource filters">
                    <label className="dpl-checkbox-label">
                      <input
                        type="checkbox"
                        checked={filters.accessibility.wheelchair}
                        onChange={() => handleAccessibilityToggle('wheelchair')}
                      />
                      Wheelchair / ramp access
                    </label>
                    <label className="dpl-checkbox-label">
                      <input
                        type="checkbox"
                        checked={filters.accessibility.braille}
                        onChange={() => handleAccessibilityToggle('braille')}
                      />
                      Braille section
                    </label>
                    <label className="dpl-checkbox-label">
                      <input
                        type="checkbox"
                        checked={filters.accessibility.screenReader}
                        onChange={() => handleAccessibilityToggle('screenReader')}
                      />
                      Screen-reader stations
                    </label>
                    <label className="dpl-checkbox-label">
                      <input
                        type="checkbox"
                        checked={filters.accessibility.accessibleRestrooms}
                        onChange={() => handleAccessibilityToggle('accessibleRestrooms')}
                      />
                      Accessible restrooms
                    </label>
                    <label className="dpl-checkbox-label">
                      <input
                        type="checkbox"
                        checked={filters.digitalOnly}
                        onChange={() => handleFilterChange('digitalOnly', !filters.digitalOnly)}
                      />
                      Has digital catalogue / e-resources
                    </label>
                    <button type="button" className="dpl-btn" onClick={handleResetFilters}>
                      Reset Filters
                    </button>
                  </div>
                </div>

                {filteredRecords.length === 0 ? (
                  <EmptyState
                    title="No matching public libraries found"
                    message="No library entries match the current state, district, department, accessibility, or freshness filters."
                    actionLabel="Reset All Filters"
                    onAction={handleResetFilters}
                    provenanceNote="Showing only records with published provenance or clearly marked illustrative samples."
                  />
                ) : (
                  <div className="dpl-split">
                    <div>
                      <p className="dpl-card-meta" style={{ marginTop: 0 }}>
                        Showing <strong>{filteredRecords.length}</strong> of {records.length} library records (as of {referenceDate}).
                      </p>
                      <ul className="dpl-list" aria-label="Matching public libraries">
                        {filteredRecords.map((lib) => {
                          const isSelected = activeLibrary?.id === lib.id;
                          return (
                            <li key={lib.id}>
                              <button
                                type="button"
                                className={`dpl-card-btn${isSelected ? ' dpl-card-btn--active' : ''}`}
                                aria-pressed={isSelected}
                                onClick={() => setSelectedLibraryId(lib.id)}
                              >
                                <span className="dpl-card-title">{lib.name}</span>
                                <span className="dpl-card-meta">
                                  {lib.jurisdictionLabel} &middot; {lib.libraryTypeLabel}
                                </span>
                                <span className="dpl-badges">
                                  <span className={getFreshnessBadgeClass(lib.freshness.status)}>
                                    {lib.freshness.label}
                                  </span>
                                  {lib.dataKind === 'illustrative_sample' && (
                                    <span className="dpl-badge dpl-badge--sample">Illustrative Sample</span>
                                  )}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>

                    {activeLibrary && (
                      <article className="dpl-panel" aria-label={`Details for ${activeLibrary.name}`}>
                        <div className="dpl-badges" style={{ marginBottom: '0.5rem' }}>
                          <span className={getFreshnessBadgeClass(activeLibrary.freshness.status)}>
                            {activeLibrary.freshness.label}
                          </span>
                          <span className="dpl-badge dpl-badge--unknown">
                            {activeLibrary.departmentProfile.label}
                          </span>
                          {activeLibrary.dataKind === 'illustrative_sample' && (
                            <span className="dpl-badge dpl-badge--sample">Illustrative Sample Record</span>
                          )}
                        </div>

                        <h2>{activeLibrary.name}</h2>
                        <p className="dpl-card-meta" style={{ marginTop: '-0.35rem' }}>
                          Jurisdiction: <strong>{activeLibrary.jurisdictionLabel}</strong> &middot; Managed by{' '}
                          <strong>{activeLibrary.managingAuthority}</strong>
                        </p>

                        {activeLibrary.freshness.warning && (
                          <div
                            className={`dpl-banner ${
                              activeLibrary.freshness.status === 'unavailable'
                                ? 'dpl-banner--danger'
                                : 'dpl-banner--warning'
                            }`}
                            role="alert"
                          >
                            <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
                            <p>{activeLibrary.freshness.warning}</p>
                          </div>
                        )}

                        <div className="dpl-kv-grid">
                          <div className="dpl-kv-item">
                            <span className="dpl-kv-label">Official Source URL</span>
                            <span className="dpl-kv-value">
                              {activeLibrary.auditMetadata.sourceUrl ? (
                                <a
                                  href={activeLibrary.auditMetadata.sourceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="dpl-link"
                                >
                                  {activeLibrary.auditMetadata.sourceUrl}
                                  <ExternalLink size={14} aria-hidden="true" />
                                </a>
                              ) : (
                                UNKNOWN_VALUE_LABEL
                              )}
                            </span>
                          </div>
                          <div className="dpl-kv-item">
                            <span className="dpl-kv-label">Last Verified Date</span>
                            <span className="dpl-kv-value">
                              {activeLibrary.auditMetadata.lastVerified || 'Not recorded'}
                            </span>
                          </div>
                          <div className="dpl-kv-item">
                            <span className="dpl-kv-label">Operating Hours (Notified)</span>
                            <span className="dpl-kv-value">
                              {activeLibrary.operatingHours.hours || UNKNOWN_VALUE_LABEL}
                            </span>
                          </div>
                          <div className="dpl-kv-item">
                            <span className="dpl-kv-label">Official OPAC / Catalogue</span>
                            <span className="dpl-kv-value">
                              {activeLibrary.contact.opacUrl ? (
                                <a
                                  href={activeLibrary.contact.opacUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="dpl-link"
                                >
                                  Open official OPAC
                                  <ExternalLink size={14} aria-hidden="true" />
                                </a>
                              ) : (
                                UNKNOWN_VALUE_LABEL
                              )}
                            </span>
                          </div>
                        </div>

                        <div className="dpl-actions-row">
                          <button
                            type="button"
                            className="dpl-btn dpl-btn--primary"
                            onClick={() => handleOpenFeedbackForLibrary(activeLibrary.id)}
                          >
                            Report Inaccessible or Non-Functional Service
                          </button>
                          {activeLibrary.officialFormsUrl && (
                            <a
                              href={activeLibrary.officialFormsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="dpl-btn"
                            >
                              Official Rules / Forms
                              <ExternalLink size={14} aria-hidden="true" />
                            </a>
                          )}
                        </div>

                        <div className="dpl-section-block">
                          <h3>How to Apply &mdash; Authority &amp; Plain-Language Steps</h3>
                          <ol className="dpl-steps-list">
                            {activeLibrary.authoritySteps.map((s) => (
                              <li key={s.step}>
                                <strong>{s.title}:</strong> {s.detail}
                              </li>
                            ))}
                          </ol>
                        </div>

                        <div className="dpl-section-block">
                          <h3>Membership Categories, Fees &amp; Caution Deposits</h3>
                          {activeLibrary.membershipCategories.length === 0 ? (
                            <p className="dpl-card-meta">{UNKNOWN_VALUE_LABEL}</p>
                          ) : (
                            <div className="dpl-table-wrap">
                              <table className="dpl-table">
                                <thead>
                                  <tr>
                                    <th scope="col">Category</th>
                                    <th scope="col">Annual Fee</th>
                                    <th scope="col">Deposit</th>
                                    <th scope="col">Loan Limit</th>
                                    <th scope="col">Eligibility</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {activeLibrary.membershipCategories.map((cat) => (
                                    <tr key={cat.category}>
                                      <td><strong>{cat.label}</strong></td>
                                      <td>{formatCurrencyOrUnknown(cat.annualFee)}</td>
                                      <td>{formatCurrencyOrUnknown(cat.cautionDeposit)}</td>
                                      <td>
                                        {typeof cat.maxBooksAllowed === 'number'
                                          ? `${cat.maxBooksAllowed} books / ${cat.loanPeriodDays ?? '?'} days`
                                          : 'Unknown'}
                                      </td>
                                      <td>{cat.eligibility}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>

                        <div className="dpl-section-block">
                          <h3>Required &amp; Conditional Documents</h3>
                          {activeLibrary.requiredDocuments.length === 0 ? (
                            <p className="dpl-card-meta">{UNKNOWN_VALUE_LABEL}</p>
                          ) : (
                            <ul className="dpl-steps-list">
                              {activeLibrary.requiredDocuments.map((doc) => (
                                <li key={doc.name}>
                                  <FileCheck2 size={14} aria-hidden="true" style={{ marginRight: '0.35rem', verticalAlign: 'middle' }} />
                                  <strong>{doc.name}</strong> ({doc.type}): {doc.condition}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        <div className="dpl-section-block">
                          <h3>Accessible Facilities Audit</h3>
                          <div className="dpl-audit-grid">
                            {activeLibrary.accessibilityAudit.map((item) => (
                              <div key={item.key} className="dpl-audit-card">
                                <strong>{item.label}</strong>
                                <span className={renderAuditBadgeClass(item.status)}>
                                  {renderAuditStatusLabel(item.status)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="dpl-section-block">
                          <h3>Digital Learning Resources &amp; Catalogues</h3>
                          {activeLibrary.digitalLearningResources.length === 0 ? (
                            <p className="dpl-card-meta">No digital resource links published in verified source.</p>
                          ) : (
                            <ul className="dpl-steps-list">
                              {activeLibrary.digitalLearningResources.map((res) => {
                                const safeUrl = safeExternalLink(res.url);
                                return (
                                  <li key={res.name}>
                                    <strong>{res.name}</strong> ({res.provider} &middot; {res.accessType.replace('_', ' ')}):{' '}
                                    {res.description}{' '}
                                    {safeUrl && (
                                      <a
                                        href={safeUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="dpl-link"
                                      >
                                        Open resource
                                        <ExternalLink size={13} aria-hidden="true" />
                                      </a>
                                    )}
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </div>

                        <div className="dpl-section-block">
                          <h3>Opening Notices &amp; Public Resource Availability</h3>
                          {activeLibrary.openingNotices.map((notice, idx) => (
                            <div
                              key={`${notice.title}-${idx}`}
                              className={`dpl-banner ${
                                notice.status === 'unavailable'
                                  ? 'dpl-banner--danger'
                                  : notice.status === 'stale'
                                    ? 'dpl-banner--warning'
                                    : 'dpl-banner--notice'
                              }`}
                            >
                              <div>
                                <strong>{notice.title}</strong>
                                {notice.effectiveDate && <span> &middot; Dated {notice.effectiveDate}</span>}
                                <p>{notice.detail}</p>
                                {notice.sourceUrl && (
                                  <a
                                    href={notice.sourceUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="dpl-link"
                                  >
                                    Verify notice source
                                    <ExternalLink size={13} aria-hidden="true" />
                                  </a>
                                )}
                              </div>
                            </div>
                          ))}
                          <ul className="dpl-steps-list">
                            {activeLibrary.publicResourceAvailability.map((entry) => (
                              <li key={entry.resource}>
                                <strong>{entry.resource}:</strong>{' '}
                                <span className="dpl-badge dpl-badge--unknown">
                                  {entry.availability.replace('_', ' ')}
                                </span>{' '}
                                {entry.note}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="dpl-section-block">
                          <h3>Official Contact &amp; Escalation Path</h3>
                          <p style={{ margin: '0 0 0.35rem' }}>
                            <strong>Escalation:</strong> {activeLibrary.escalationChannel}
                          </p>
                          <div className="dpl-badges">
                            {activeLibrary.contact.portalUrl && (
                              <a
                                href={activeLibrary.contact.portalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="dpl-link"
                              >
                                Official Portal <ExternalLink size={13} aria-hidden="true" />
                              </a>
                            )}
                            {activeLibrary.contact.emailHref && (
                              <a href={activeLibrary.contact.emailHref} className="dpl-link">
                                {activeLibrary.contact.email}
                              </a>
                            )}
                            {activeLibrary.contact.phones.map((p) => (
                              <a key={p.href} href={p.href} className="dpl-link">
                                {p.value}
                              </a>
                            ))}
                          </div>
                        </div>
                      </article>
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {activeTab === 'departments' && (
          <section id="panel-departments" role="tabpanel" aria-labelledby="tab-departments" className="dpl-panel">
            <h2>State, District &amp; Department Variations</h2>
            <p className="dpl-card-meta">
              Public library governance in India varies by jurisdiction. Compare who sets membership rules, guarantor requirements, digital catalogues, and grievance channels before applying.
            </p>
            <div className="dpl-dept-grid">
              {Object.values(DEPARTMENT_VARIATIONS).map((dept) => {
                const portalUrl = safeExternalLink(dept.officialPortalUrl);
                return (
                  <article key={dept.id} className="dpl-kv-item">
                    <div className="dpl-badges" style={{ marginBottom: '0.4rem' }}>
                      <Building2 size={16} aria-hidden="true" />
                      <strong>{dept.label}</strong>
                    </div>
                    <p><strong>Jurisdiction:</strong> {dept.jurisdictionLevel}</p>
                    <p><strong>Framework:</strong> {dept.governingFramework}</p>
                    <p><strong>Authority:</strong> {dept.typicalAuthority}</p>
                    <p><strong>Membership Model:</strong> {dept.membershipModel}</p>
                    <p><strong>Guarantor / ID Rule:</strong> {dept.guarantorRule}</p>
                    <p><strong>Digital Access:</strong> {dept.digitalAccessRule}</p>
                    <p><strong>Escalation Path:</strong> {dept.grievancePath}</p>
                    <p className="dpl-card-meta">
                      Last verified: {dept.lastVerified}{' '}
                      {portalUrl && (
                        <>
                          &middot;{' '}
                          <a href={portalUrl} target="_blank" rel="noopener noreferrer" className="dpl-link">
                            Official reference <ExternalLink size={12} aria-hidden="true" />
                          </a>
                        </>
                      )}
                    </p>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {activeTab === 'feedback' && (
          <section id="panel-feedback" role="tabpanel" aria-labelledby="tab-feedback">
            <div className="dpl-panel">
              <h2>Structured Feedback for Inaccessible or Non-Functional Services</h2>
              <p className="dpl-card-meta">
                Use this form to prepare a clean, privacy-safe plain-text feedback draft for the responsible library authority. Nothing is transmitted to a government server by this tool.
              </p>

              <label className="dpl-checkbox-label" style={{ marginBottom: '1rem' }}>
                <input
                  type="checkbox"
                  checked={consentGranted}
                  onChange={(e) => handleConsentToggle(e.target.checked)}
                />
                Save redacted feedback drafts locally on this device (optional; withdraw anytime to wipe all drafts).
              </label>

              {statusMessage && (
                <div className="dpl-banner dpl-banner--privacy" role="status" aria-live="polite">
                  <CheckCircle2 size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <p>{statusMessage}</p>
                </div>
              )}

              {validationResult && !validationResult.valid && (
                <div
                  ref={errorSummaryRef}
                  tabIndex={-1}
                  role="alert"
                  className="dpl-banner dpl-banner--danger"
                >
                  <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div>
                    <strong>Please fix the following before preparing your feedback draft:</strong>
                    <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.25rem' }}>
                      {Object.values(validationResult.errors).map((msg) => (
                        <li key={msg}>{msg}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {validationResult?.redactions?.length > 0 && (
                <div className="dpl-banner dpl-banner--warning" role="status">
                  <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <p>
                    Privacy protection automatically redacted sensitive pattern(s):{' '}
                    <strong>{validationResult.redactions.join(', ')}</strong>.
                  </p>
                </div>
              )}

              {validationResult?.duplicate && (
                <div className="dpl-banner dpl-banner--warning" role="status">
                  <Info size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <p>
                    A similar local draft already exists (<strong>{validationResult.duplicate.previewCode}</strong>) for this library, category, and area.
                  </p>
                </div>
              )}

              <form onSubmit={handleFeedbackSubmit} noValidate>
                <div className="dpl-filters-grid">
                  <div className="dpl-field">
                    <label htmlFor="fb-library">Library</label>
                    <select
                      id="fb-library"
                      className="dpl-select"
                      value={feedbackForm.libraryId}
                      aria-invalid={Boolean(validationResult?.errors?.libraryId)}
                      onChange={(e) => setFeedbackForm((prev) => ({ ...prev, libraryId: e.target.value }))}
                    >
                      {records.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name} ({r.state})
                        </option>
                      ))}
                      <option value="custom">Unlisted / Custom Public Library</option>
                    </select>
                    {validationResult?.errors?.libraryId && (
                      <p className="dpl-field-error">{validationResult.errors.libraryId}</p>
                    )}
                  </div>

                  {feedbackForm.libraryId === 'custom' && (
                    <>
                      <div className="dpl-field">
                        <label htmlFor="fb-custom-name">Custom Library Name</label>
                        <input
                          id="fb-custom-name"
                          type="text"
                          className="dpl-input"
                          value={feedbackForm.customLibraryName}
                          aria-invalid={Boolean(validationResult?.errors?.customLibraryName)}
                          onChange={(e) => setFeedbackForm((prev) => ({ ...prev, customLibraryName: e.target.value }))}
                        />
                        {validationResult?.errors?.customLibraryName && (
                          <p className="dpl-field-error">{validationResult.errors.customLibraryName}</p>
                        )}
                      </div>
                      <div className="dpl-field">
                        <label htmlFor="fb-custom-jurisdiction">District / State (optional)</label>
                        <input
                          id="fb-custom-jurisdiction"
                          type="text"
                          className="dpl-input"
                          value={feedbackForm.customJurisdiction}
                          onChange={(e) => setFeedbackForm((prev) => ({ ...prev, customJurisdiction: e.target.value }))}
                        />
                      </div>
                    </>
                  )}

                  <div className="dpl-field">
                    <label htmlFor="fb-category">Issue Category</label>
                    <select
                      id="fb-category"
                      className="dpl-select"
                      value={feedbackForm.category}
                      onChange={(e) => setFeedbackForm((prev) => ({ ...prev, category: e.target.value }))}
                    >
                      {FEEDBACK_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>{c.label}</option>
                      ))}
                    </select>
                  </div>

                  <div className="dpl-field">
                    <label htmlFor="fb-severity">Impact Level</label>
                    <select
                      id="fb-severity"
                      className="dpl-select"
                      value={feedbackForm.severity}
                      onChange={(e) => setFeedbackForm((prev) => ({ ...prev, severity: e.target.value }))}
                    >
                      <option value="high">High (blocks access completely)</option>
                      <option value="medium">Medium (partial barrier / degraded service)</option>
                      <option value="low">Low (minor signage or info mismatch)</option>
                    </select>
                  </div>

                  <div className="dpl-field">
                    <label htmlFor="fb-zone">Affected Area / Digital Page</label>
                    <input
                      id="fb-zone"
                      type="text"
                      className="dpl-input"
                      placeholder="e.g. North entrance ramp, OPAC search page"
                      value={feedbackForm.locationZone}
                      aria-invalid={Boolean(validationResult?.errors?.locationZone)}
                      aria-describedby={validationResult?.errors?.locationZone ? 'fb-zone-err' : undefined}
                      onChange={(e) => setFeedbackForm((prev) => ({ ...prev, locationZone: e.target.value }))}
                    />
                    {validationResult?.errors?.locationZone && (
                      <p id="fb-zone-err" className="dpl-field-error">{validationResult.errors.locationZone}</p>
                    )}
                  </div>

                  <div className="dpl-field">
                    <label htmlFor="fb-date">Observed Date (optional)</label>
                    <input
                      id="fb-date"
                      type="date"
                      className="dpl-input"
                      value={feedbackForm.observedDate}
                      onChange={(e) => setFeedbackForm((prev) => ({ ...prev, observedDate: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="dpl-field" style={{ marginBottom: '0.85rem' }}>
                  <label htmlFor="fb-description">Plain-language description (no personal data or book titles)</label>
                  <textarea
                    id="fb-description"
                    className="dpl-textarea"
                    placeholder="Describe the barrier or non-functional service clearly..."
                    value={feedbackForm.description}
                    aria-invalid={Boolean(validationResult?.errors?.description)}
                    aria-describedby={validationResult?.errors?.description ? 'fb-desc-err' : undefined}
                    onChange={(e) => setFeedbackForm((prev) => ({ ...prev, description: e.target.value }))}
                  />
                  {validationResult?.errors?.description && (
                    <p id="fb-desc-err" className="dpl-field-error">{validationResult.errors.description}</p>
                  )}
                </div>

                <div className="dpl-filters-grid">
                  <div className="dpl-field">
                    <label htmlFor="fb-ref-note">Non-identifying reference note (optional)</label>
                    <input
                      id="fb-ref-note"
                      type="text"
                      className="dpl-input"
                      placeholder="e.g. Ground-floor notice board dated Nov"
                      value={feedbackForm.userReferenceNote}
                      onChange={(e) => setFeedbackForm((prev) => ({ ...prev, userReferenceNote: e.target.value }))}
                    />
                  </div>
                  <div className="dpl-field">
                    <label htmlFor="fb-evidence-url">Public page / notice URL (optional)</label>
                    <input
                      id="fb-evidence-url"
                      type="url"
                      className="dpl-input"
                      placeholder="https://..."
                      value={feedbackForm.evidenceUrl}
                      aria-invalid={Boolean(validationResult?.errors?.evidenceUrl)}
                      onChange={(e) => setFeedbackForm((prev) => ({ ...prev, evidenceUrl: e.target.value }))}
                    />
                    {validationResult?.errors?.evidenceUrl && (
                      <p className="dpl-field-error">{validationResult.errors.evidenceUrl}</p>
                    )}
                  </div>
                </div>

                <div className="dpl-actions-row">
                  <button type="submit" className="dpl-btn dpl-btn--primary">
                    {editingDraftId ? 'Update Local Feedback Draft' : 'Prepare Redacted Feedback Slip'}
                  </button>
                  {editingDraftId && (
                    <button
                      type="button"
                      className="dpl-btn"
                      onClick={() => {
                        setEditingDraftId('');
                        setFeedbackForm(createEmptyFeedbackForm(records[0]?.id || 'custom'));
                      }}
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
              </form>
            </div>

            {latestSlip && (
              <div className="dpl-panel" aria-label="Generated feedback draft slip">
                <h3>Generated Plain-Text Feedback Slip (Local Draft Only)</h3>
                <p className="dpl-card-meta">
                  Copy this summary and submit it directly through the managing authority&rsquo;s official contact or grievance portal.
                </p>
                <pre className="dpl-pre">{latestSlip.slipText}</pre>
                <div className="dpl-actions-row">
                  <button type="button" className="dpl-btn" onClick={handleCopySlip}>
                    <Copy size={15} aria-hidden="true" /> Copy Feedback Slip
                  </button>
                </div>
              </div>
            )}

            <div className="dpl-panel" aria-label="Saved local feedback drafts">
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.5rem', alignItems: 'center' }}>
                <h3 style={{ margin: 0 }}>Saved Local Drafts ({feedbackDrafts.length})</h3>
                {feedbackDrafts.length > 0 && (
                  <button
                    type="button"
                    className="dpl-btn dpl-btn--danger"
                    onClick={() => handleConsentToggle(false)}
                  >
                    <Trash2 size={15} aria-hidden="true" /> Wipe All Local Drafts
                  </button>
                )}
              </div>
              {feedbackDrafts.length === 0 ? (
                <p className="dpl-card-meta" style={{ marginTop: '0.6rem' }}>
                  No local drafts saved yet. Drafts are stored only when you opt in above.
                </p>
              ) : (
                <ul className="dpl-list" style={{ marginTop: '0.85rem' }}>
                  {feedbackDrafts.map((draft) => (
                    <li key={draft.id} className="dpl-kv-item">
                      <div className="dpl-badges" style={{ marginBottom: '0.35rem' }}>
                        <strong>{draft.previewCode}</strong>
                        <span className="dpl-badge dpl-badge--unknown">Local draft only</span>
                      </div>
                      <p style={{ margin: '0.2rem 0' }}>
                        <strong>{draft.libraryName}</strong> &mdash; {draft.categoryLabel} ({draft.locationZone})
                      </p>
                      <p className="dpl-card-meta" style={{ margin: '0.2rem 0' }}>{draft.description}</p>
                      <div className="dpl-actions-row">
                        <button type="button" className="dpl-btn" onClick={() => handleEditDraft(draft)}>
                          Edit
                        </button>
                        <button
                          type="button"
                          className="dpl-btn dpl-btn--danger"
                          onClick={() => handleDeleteDraft(draft.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}

        {activeTab === 'sources' && (
          <section id="panel-sources" role="tabpanel" aria-labelledby="tab-sources" className="dpl-panel">
            <h2>Official Sources, Jurisdictions &amp; Freshness Audit</h2>
            <p className="dpl-card-meta">
              Freshness thresholds evaluated against <strong>{referenceDate}</strong>:
              Recently Verified (&le;90d), Review Soon (91&ndash;180d), Stale (181&ndash;365d), Audit Overdue (&gt;365d), or Source Unavailable.
            </p>
            <div className="dpl-table-wrap">
              <table className="dpl-table">
                <thead>
                  <tr>
                    <th scope="col">Resource / Library</th>
                    <th scope="col">Authority &amp; Jurisdiction</th>
                    <th scope="col">Source URL</th>
                    <th scope="col">Last Verified</th>
                    <th scope="col">Status &amp; Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {sourceAuditRows.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <strong>{row.title}</strong>
                        {row.dataKind === 'illustrative_sample' && (
                          <div>
                            <span className="dpl-badge dpl-badge--sample">Illustrative Sample</span>
                          </div>
                        )}
                      </td>
                      <td>
                        {row.authority}
                        <div className="dpl-card-meta">{row.jurisdiction}</div>
                      </td>
                      <td>
                        {row.sourceUrl ? (
                          <a href={row.sourceUrl} target="_blank" rel="noopener noreferrer" className="dpl-link">
                            {row.sourceUrl}
                            <ExternalLink size={12} aria-hidden="true" />
                          </a>
                        ) : (
                          'Unavailable'
                        )}
                      </td>
                      <td>{row.lastVerified || 'Missing'}</td>
                      <td>
                        <span className={getFreshnessBadgeClass(row.freshness.status)}>
                          {row.freshness.label}
                        </span>
                        <div className="dpl-card-meta" style={{ marginTop: '0.25rem' }}>{row.note}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
