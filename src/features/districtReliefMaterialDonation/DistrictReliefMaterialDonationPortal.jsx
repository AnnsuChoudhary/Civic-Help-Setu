/**
 * @file DistrictReliefMaterialDonationPortal.jsx
 * @description District Relief Material Donation Acceptance and Inventory Disclosure Portal (#6489).
 *
 * Independent civic-information tool:
 * - Reuses StandardPageHeader and AsyncStatePanel (Loading, Empty, Error/Retry).
 * - Uses official government sources with visible URLs, jurisdictions, and last-verified dates.
 * - Clearly labels illustrative sample data vs official references.
 * - Never submits applications, accepts donations, or verifies receipts/eligibility.
 * - Applies privacy-conscious redaction to all user-entered references and notes.
 */

import { useMemo, useRef, useState } from 'react';
import {
  CITIZEN_STEPS,
  COLLECTION_POINTS,
  FRAUD_RED_FLAGS,
  INVENTORY_NEEDS,
  JURISDICTION_VARIATIONS,
  MATERIAL_SPECIFICATIONS,
  OFFICIAL_SOURCES,
  PLAIN_LANGUAGE_GLOSSARY,
  POLICY_STALE_DAYS,
  PORTAL_REFERENCE_DATE,
  RECEIPT_PRACTICES,
} from './catalog.js';
import {
  assessFraudRisk,
  buildPrintablePrepSummary,
  checkMaterialCompatibility,
  computeInventoryMetrics,
  evaluateFreshness,
  extractFilterOptions,
  getSourceById,
  identifyAuthority,
  matchesFilters,
  summarizeInventory,
} from './engine.js';
import { detectSensitiveRedactions, maskReceiptReference, safeOfficialUrl } from './privacy.js';
import { validatePrepDraft } from './schema.js';
import { clearLocalDraft, loadLocalDraft, saveLocalDraft } from './storage.js';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/AsyncStatePanel.jsx';
import './workspace.css';

const TABS = [
  { id: 'directory', label: 'Collection Points & Authority' },
  { id: 'materials', label: 'Accepted Materials' },
  { id: 'inventory', label: 'Inventory Needs' },
  { id: 'safety', label: 'Receipts & Fraud Check' },
  { id: 'prep', label: 'Prep Sheet & Sources' },
];

const STATUS_BADGES = {
  verified: { glyph: '✓', label: 'Verified', className: 'drm-badge--verified' },
  stale: { glyph: '⚠', label: 'Stale', className: 'drm-badge--stale' },
  conflicting: { glyph: '⚡', label: 'Conflicting', className: 'drm-badge--conflicting' },
  incomplete: { glyph: '◷', label: 'Incomplete', className: 'drm-badge--incomplete' },
  unavailable: { glyph: '✕', label: 'Unavailable', className: 'drm-badge--unavailable' },
  superseded: { glyph: '↺', label: 'Superseded', className: 'drm-badge--superseded' },
  accepted: { glyph: '✓', label: 'Accepted', className: 'drm-badge--verified' },
  restricted: { glyph: '⚠', label: 'Restricted', className: 'drm-badge--stale' },
  not_accepted: { glyph: '✕', label: 'Not Accepted', className: 'drm-badge--unavailable' },
};

function StatusBadge({ status, labelOverride }) {
  const meta = STATUS_BADGES[status] || STATUS_BADGES.incomplete;
  return (
    <span className={`drm-badge ${meta.className}`}>
      <span aria-hidden="true">{meta.glyph}</span>{' '}
      <span>{labelOverride || meta.label}</span>
    </span>
  );
}

function DataKindBadge({ dataKind }) {
  const isOfficial = dataKind === 'official_reference';
  return (
    <span className={`drm-kind ${isOfficial ? 'drm-kind--official' : 'drm-kind--demo'}`}>
      {isOfficial ? 'Official Reference' : 'Illustrative Sample Data'}
    </span>
  );
}

function SourceAttribution({ source, lastVerifiedAt, maxAgeDays = POLICY_STALE_DAYS }) {
  const href = safeOfficialUrl(source?.sourceUrl || '');
  const freshness = evaluateFreshness(
    {
      verificationStatus: source?.verificationStatus || 'unavailable',
      lastVerifiedAt: lastVerifiedAt || source?.lastVerifiedAt,
    },
    { maxAgeDays },
  );

  return (
    <div className="drm-source-meta">
      <div>
        <strong>Source:</strong>{' '}
        {href ? (
          <a href={href} target="_blank" rel="noopener noreferrer" className="drm-link">
            {source.issuingAuthority} ({href})
          </a>
        ) : (
          <span>Source URL unavailable</span>
        )}
      </div>
      <div>
        <strong>Jurisdiction:</strong> {source?.jurisdictionLevel || 'unknown'} — {source?.state || 'Verify locally'}
      </div>
      <div className="drm-source-meta__status">
        <strong>Last verified:</strong> {lastVerifiedAt || source?.lastVerifiedAt || 'Not dated'}{' '}
        <StatusBadge status={freshness.status} labelOverride={freshness.label} />
      </div>
    </div>
  );
}

const DEFAULT_DRAFT = {
  state: 'Kerala',
  district: 'Wayanad',
  department: 'Revenue & Disaster Management',
  collectionPointId: 'cp-kl-01',
  materialId: 'drinking-water',
  estimatedUnits: '10',
  receiptRef: '',
  notes: '',
};

export default function DistrictReliefMaterialDonationPortal({
  initialLoadState = 'ready',
  sources = OFFICIAL_SOURCES,
  jurisdictions = JURISDICTION_VARIATIONS,
  collectionPoints = COLLECTION_POINTS,
  materials = MATERIAL_SPECIFICATIONS,
  inventoryNeeds = INVENTORY_NEEDS,
  referenceDate = PORTAL_REFERENCE_DATE,
}) {
  const [activeTab, setActiveTab] = useState('directory');
  const [loadState, setLoadState] = useState(initialLoadState);
  const [retryCount, setRetryCount] = useState(0);
  const [simulateUnavailable, setSimulateUnavailable] = useState(false);

  const [stateFilter, setStateFilter] = useState('All States');
  const [districtFilter, setDistrictFilter] = useState('All Districts');
  const [departmentFilter, setDepartmentFilter] = useState('All Departments');
  const [query, setQuery] = useState('');
  const [includeSuperseded, setIncludeSuperseded] = useState(false);
  const [materialFilter, setMaterialFilter] = useState('all');

  const [checkedRedFlags, setCheckedRedFlags] = useState([]);
  const [draft, setDraft] = useState(() => loadLocalDraft() || DEFAULT_DRAFT);
  const [draftErrors, setDraftErrors] = useState([]);
  const [draftStatus, setDraftStatus] = useState('');
  const [printableText, setPrintableText] = useState('');

  const tabRefs = useRef([]);

  const filterOptions = useMemo(
    () => extractFilterOptions(jurisdictions, collectionPoints),
    [jurisdictions, collectionPoints],
  );

  const activeFilters = useMemo(
    () => ({
      state: stateFilter,
      district: districtFilter,
      department: departmentFilter,
      query,
      includeSuperseded,
    }),
    [stateFilter, districtFilter, departmentFilter, query, includeSuperseded],
  );

  const visiblePoints = useMemo(() => {
    const base = collectionPoints.filter((cp) => matchesFilters(cp, activeFilters));
    if (simulateUnavailable) {
      return base.map((cp) => ({
        ...cp,
        verificationStatus: 'unavailable',
        intakeHours: 'Unavailable — check official state portal directly',
      }));
    }
    return base;
  }, [collectionPoints, activeFilters, simulateUnavailable]);

  const visibleInventory = useMemo(() => {
    const base = inventoryNeeds.filter((inv) => matchesFilters(inv, activeFilters));
    if (simulateUnavailable) {
      return base.map((inv) => ({
        ...inv,
        verificationStatus: 'unavailable',
      }));
    }
    return base;
  }, [inventoryNeeds, activeFilters, simulateUnavailable]);

  const activeAuthority = useMemo(
    () => identifyAuthority(jurisdictions, activeFilters),
    [jurisdictions, activeFilters],
  );

  const visibleMaterials = useMemo(() => {
    if (materialFilter === 'all') return materials;
    return materials.filter((item) => item.status === materialFilter);
  }, [materials, materialFilter]);

  const inventorySummary = useMemo(
    () => summarizeInventory(visibleInventory, referenceDate),
    [visibleInventory, referenceDate],
  );

  const fraudAssessment = useMemo(
    () => assessFraudRisk(FRAUD_RED_FLAGS, checkedRedFlags),
    [checkedRedFlags],
  );

  const draftNotesCheck = useMemo(
    () => detectSensitiveRedactions(draft.notes),
    [draft.notes],
  );

  const selectedDraftPoint = useMemo(
    () => collectionPoints.find((cp) => cp.id === draft.collectionPointId) || null,
    [collectionPoints, draft.collectionPointId],
  );

  const selectedDraftMaterial = useMemo(
    () => materials.find((m) => m.id === draft.materialId) || null,
    [materials, draft.materialId],
  );

  const compatibility = useMemo(
    () => checkMaterialCompatibility(selectedDraftPoint, selectedDraftMaterial),
    [selectedDraftPoint, selectedDraftMaterial],
  );

  function resetFilters() {
    setStateFilter('All States');
    setDistrictFilter('All Districts');
    setDepartmentFilter('All Departments');
    setQuery('');
    setIncludeSuperseded(false);
    setSimulateUnavailable(false);
  }

  function handleTabKeyDown(event, index) {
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
  }

  function toggleRedFlag(flagId) {
    setCheckedRedFlags((prev) =>
      prev.includes(flagId) ? prev.filter((id) => id !== flagId) : [...prev, flagId],
    );
  }

  function handleDraftChange(field, value) {
    setDraft((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'state') {
        const matchedJur = jurisdictions.find((j) => j.state === value);
        if (matchedJur) {
          next.district = matchedJur.district;
          next.department = matchedJur.department;
          const matchedPoint = collectionPoints.find(
            (cp) => cp.state === value && cp.verificationStatus !== 'superseded',
          );
          next.collectionPointId = matchedPoint ? matchedPoint.id : '';
        }
      }
      return next;
    });
    setDraftErrors([]);
    setDraftStatus('');
  }

  function handleSaveDraft(event) {
    event.preventDefault();
    const validation = validatePrepDraft(draft);
    if (!validation.valid) {
      setDraftErrors(validation.errors);
      setDraftStatus('');
      return;
    }

    const saved = saveLocalDraft(draft);
    const point = collectionPoints.find((cp) => cp.id === saved.collectionPointId) || null;
    const mat = materials.find((m) => m.id === saved.materialId) || null;
    const jur = jurisdictions.find((j) => j.district === saved.district) || null;
    const src = getSourceById(sources, point?.sourceId || jur?.sourceId || mat?.sourceId);

    setDraft((prev) => ({
      ...prev,
      notes: saved.notes,
      receiptRef: saved.receiptRef,
    }));
    setDraftErrors([]);
    setDraftStatus('Saved redacted preparation sheet locally in your browser. Nothing was sent to any server.');
    setPrintableText(
      buildPrintablePrepSummary({
        draft: saved,
        authority: jur,
        collectionPoint: point,
        materialSpec: mat,
        source: src,
        referenceDate,
      }),
    );
  }

  function handleClearDraft() {
    clearLocalDraft();
    setDraft(DEFAULT_DRAFT);
    setDraftErrors([]);
    setPrintableText('');
    setDraftStatus('Local draft cleared from this browser.');
  }

  function handleRetry() {
    setRetryCount((prev) => prev + 1);
    setLoadState('ready');
    setSimulateUnavailable(false);
  }

  const stateOptions = filterOptions.states;
  const districtOptions = useMemo(() => {
    if (stateFilter === 'All States') return filterOptions.districts;
    const narrowed = new Set(['All Districts']);
    for (const item of [...jurisdictions, ...collectionPoints]) {
      if (item.state === stateFilter && item.district !== 'All Districts') {
        narrowed.add(item.district);
      }
    }
    return [...narrowed];
  }, [stateFilter, filterOptions.districts, jurisdictions, collectionPoints]);

  return (
    <div className="drm-workspace">
      <a href="#drm-main-content" className="drm-skip-link drm-no-print">
        Skip to portal content
      </a>

      <StandardPageHeader
        eyebrow="Disaster Preparedness & Accountability"
        badgeText="Independent Guide"
        badgeType="warning"
        title="District Relief Material Donation & Inventory Portal"
        subtitle="Plain-language public directory for authorized relief collection points, accepted material specifications, receipt practices, published inventory needs, and safeguards against fraudulent drives."
      >
        <div className="drm-toolbar drm-no-print" role="group" aria-label="Source state preview controls">
          <button
            type="button"
            className={`drm-btn ${!simulateUnavailable && loadState === 'ready' ? 'drm-btn--primary' : ''}`}
            onClick={() => {
              setSimulateUnavailable(false);
              setLoadState('ready');
            }}
          >
            Normal Directory
          </button>
          <button
            type="button"
            className={`drm-btn ${simulateUnavailable ? 'drm-btn--warning' : ''}`}
            onClick={() => {
              setLoadState('ready');
              setSimulateUnavailable((prev) => !prev);
            }}
          >
            {simulateUnavailable ? 'Exit Unavailable Feed Preview' : 'Preview Unavailable Source Data'}
          </button>
          <button
            type="button"
            className="drm-btn"
            onClick={() => setLoadState('error')}
          >
            Preview Error State
          </button>
        </div>
      </StandardPageHeader>

      <div className="drm-banner drm-banner--warning" role="note">
        <div>
          <strong>Independent Civic-Information Notice:</strong>{' '}
          Civic Help Setu is an independent civic-information platform. This portal does{' '}
          <strong>not</strong> accept donations, submit applications, authenticate physical receipts,
          or certify tax/80G eligibility. Always confirm live drop-off addresses and urgent needs on an
          official <code>.gov.in</code>, <code>.nic.in</code>, or SDMA website before traveling.
          Reference date shown: <strong>{referenceDate}</strong>.
        </div>
      </div>

      {simulateUnavailable && (
        <div className="drm-banner drm-banner--danger" role="alert">
          <div>
            <strong>Upstream Source Data Unavailable (Preview):</strong>{' '}
            Live district bulletins could not be reached. Every collection point and inventory item
            is marked <em>Unavailable</em> so you do not act on outdated records. Check your state
            SDMA portal directly before donating materials.
          </div>
        </div>
      )}

      <section className="drm-filters drm-no-print" aria-label="Filter by location, department, and keyword">
        <div className="drm-filters__grid">
          <label className="drm-field">
            <span>State</span>
            <select
              className="drm-select"
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setDistrictFilter('All Districts');
              }}
            >
              {stateOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>

          <label className="drm-field">
            <span>District</span>
            <select
              className="drm-select"
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
            >
              {districtOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>

          <label className="drm-field">
            <span>Department</span>
            <select
              className="drm-select"
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
            >
              {filterOptions.departments.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>

          <label className="drm-field">
            <span>Search</span>
            <input
              type="search"
              className="drm-input"
              placeholder="Hub name, water, tarpaulin..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        </div>

        <div className="drm-filters__actions">
          <label className="drm-checkbox">
            <input
              type="checkbox"
              checked={includeSuperseded}
              onChange={(e) => setIncludeSuperseded(e.target.checked)}
            />
            <span>Show superseded (archived) notices for audit history</span>
          </label>
          <button type="button" className="drm-btn" onClick={resetFilters}>
            Reset Filters
          </button>
        </div>
      </section>

      <div className="drm-tabs drm-no-print" role="tablist" aria-label="Portal sections">
        {TABS.map((tab, idx) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              id={`drm-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`drm-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              className={`drm-tab ${selected ? 'drm-tab--active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <main id="drm-main-content" className="drm-main">
        {loadState === 'loading' && (
          <LoadingState
            title="Loading relief directory"
            message="Checking cached official references and sample district records..."
          />
        )}

        {loadState === 'error' && (
          <ErrorState
            title="Unable to load district relief directory"
            errorCode="UPSTREAM_BULLETIN_OFFLINE"
            message="The simulated district bulletin feed failed to respond. No local drafts were lost."
            retryCount={retryCount}
            onRetry={handleRetry}
            retryLabel="Restore Offline Directory"
            fallbackContent={
              <p className="drm-fallback-note">
                Meanwhile, verify active notices directly at{' '}
                <a href="https://ndma.gov.in" target="_blank" rel="noopener noreferrer" className="drm-link">
                  ndma.gov.in
                </a>{' '}
                or{' '}
                <a href="https://ndmindia.mha.gov.in" target="_blank" rel="noopener noreferrer" className="drm-link">
                  ndmindia.mha.gov.in
                </a>
                .
              </p>
            }
          />
        )}

        {loadState === 'ready' && (
          <>
            {activeTab === 'directory' && (
              <section
                id="drm-panel-directory"
                role="tabpanel"
                aria-labelledby="drm-tab-directory"
                className="drm-panel"
              >
                <h2 className="drm-section-title">Authorized Collection Points & Responsible Authority</h2>

                {activeAuthority ? (
                  <article className="drm-card drm-card--accent">
                    <div className="drm-card__header">
                      <div>
                        <h3>{activeAuthority.leadAuthority}</h3>
                        <p className="drm-muted">
                          {activeAuthority.state} · {activeAuthority.district} · {activeAuthority.department}
                        </p>
                      </div>
                      <DataKindBadge dataKind={activeAuthority.dataKind} />
                    </div>
                    <p>{activeAuthority.policyNote}</p>
                    <dl className="drm-dl">
                      <div>
                        <dt>Secondary Desk</dt>
                        <dd>{activeAuthority.secondaryAuthority}</dd>
                      </div>
                      <div>
                        <dt>Expected Receipt Standard</dt>
                        <dd>{activeAuthority.receiptStandard}</dd>
                      </div>
                      <div>
                        <dt>Escalation Channel</dt>
                        <dd>{activeAuthority.escalationChannel}</dd>
                      </div>
                    </dl>
                    <SourceAttribution
                      source={getSourceById(sources, activeAuthority.sourceId)}
                      lastVerifiedAt={activeAuthority.lastVerifiedAt}
                    />
                  </article>
                ) : (
                  <EmptyState
                    title="No matching district authority"
                    message="Broaden your filters or check your official state SDMA portal listed under Prep Sheet & Sources."
                    actionLabel="Reset Filters"
                    onAction={resetFilters}
                  />
                )}

                <div className="drm-grid">
                  {visiblePoints.length === 0 ? (
                    <EmptyState
                      title="No collection points match your filters"
                      message="Try clearing the search box, selecting All Districts, or enabling superseded notices."
                      actionLabel="Reset Filters"
                      onAction={resetFilters}
                    />
                  ) : (
                    visiblePoints.map((point) => {
                      const freshness = evaluateFreshness(point, {
                        referenceDate,
                        maxAgeDays: 7,
                      });
                      const source = getSourceById(sources, point.sourceId);

                      return (
                        <article key={point.id} className="drm-card">
                          <div className="drm-card__header">
                            <div>
                              <h3>{point.name}</h3>
                              <p className="drm-muted">
                                {point.state} · {point.district} · Version {point.version}
                              </p>
                            </div>
                            <div className="drm-badge-row">
                              <StatusBadge status={freshness.status} labelOverride={freshness.label} />
                              <DataKindBadge dataKind={point.dataKind} />
                            </div>
                          </div>

                          <p>
                            <strong>Authority:</strong> {point.authorityName}
                          </p>
                          <p>
                            <strong>Location note:</strong> {point.addressNote}
                          </p>
                          <p>
                            <strong>Intake hours:</strong>{' '}
                            {point.intakeHours || 'Not provided — verify with district office before visiting'}
                          </p>
                          <p>
                            <strong>Receipt practice:</strong>{' '}
                            {point.receiptPractice || 'Not specified in this incomplete record'}
                          </p>

                          {point.conflictNote && (
                            <p className="drm-inline-alert" role="note">
                              <strong>Conflict flag:</strong> {point.conflictNote}
                            </p>
                          )}

                          {point.supersededById && (
                            <p className="drm-inline-alert" role="note">
                              This archived notice was replaced by newer record <code>{point.supersededById}</code>.
                            </p>
                          )}

                          {point.acceptedCategories.length > 0 && (
                            <div className="drm-chip-row">
                              <span className="drm-muted">Accepted:</span>
                              {point.acceptedCategories.map((cat) => (
                                <span key={cat} className="drm-chip drm-chip--ok">
                                  {cat}
                                </span>
                              ))}
                            </div>
                          )}

                          {point.restrictedCategories.length > 0 && (
                            <div className="drm-chip-row">
                              <span className="drm-muted">Restricted / Not accepted:</span>
                              {point.restrictedCategories.map((cat) => (
                                <span key={cat} className="drm-chip drm-chip--no">
                                  {cat}
                                </span>
                              ))}
                            </div>
                          )}

                          {point.accessibilityFeatures.length > 0 && (
                            <p className="drm-muted">
                              <strong>Accessibility:</strong> {point.accessibilityFeatures.join(' · ')}
                            </p>
                          )}

                          <SourceAttribution
                            source={source}
                            lastVerifiedAt={point.lastVerifiedAt}
                            maxAgeDays={7}
                          />
                        </article>
                      );
                    })
                  )}
                </div>
              </section>
            )}

            {activeTab === 'materials' && (
              <section
                id="drm-panel-materials"
                role="tabpanel"
                aria-labelledby="drm-tab-materials"
                className="drm-panel"
              >
                <div className="drm-section-header">
                  <h2 className="drm-section-title">Accepted & Restricted Material Specifications</h2>
                  <div className="drm-chip-filter" role="group" aria-label="Filter material status">
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'accepted', label: 'Accepted' },
                      { id: 'restricted', label: 'Restricted' },
                      { id: 'not_accepted', label: 'Not Accepted' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className={`drm-btn ${materialFilter === opt.id ? 'drm-btn--primary' : ''}`}
                        onClick={() => setMaterialFilter(opt.id)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="drm-grid">
                  {visibleMaterials.map((item) => (
                    <article key={item.id} className="drm-card">
                      <div className="drm-card__header">
                        <h3>{item.category}</h3>
                        <StatusBadge status={item.status} />
                      </div>
                      <p>
                        <strong>Examples:</strong> {item.examples}
                      </p>
                      <p>
                        <strong>Packaging rule:</strong> {item.packagingRule}
                      </p>
                      <p>
                        <strong>Shelf life / condition:</strong> {item.expiryRule}
                      </p>
                      <p>
                        <strong>Why this matters:</strong> {item.reasonPlainLanguage}
                      </p>
                      <SourceAttribution
                        source={getSourceById(sources, item.sourceId)}
                        lastVerifiedAt={item.lastVerifiedAt}
                      />
                    </article>
                  ))}
                </div>
              </section>
            )}

            {activeTab === 'inventory' && (
              <section
                id="drm-panel-inventory"
                role="tabpanel"
                aria-labelledby="drm-tab-inventory"
                className="drm-panel"
              >
                <h2 className="drm-section-title">Published Inventory Needs & Update Timestamps</h2>
                <p className="drm-muted">
                  All figures below are <strong>illustrative sample records</strong> demonstrating how
                  transparent public inventory disclosure tracks <code>Balance = Received − Dispatched</code>{' '}
                  and flags entries older than 7 days as stale.
                </p>

                <div className="drm-kpi-grid" aria-live="polite">
                  <div className="drm-kpi">
                    <span className="drm-kpi__value">{inventorySummary.totalEntries}</span>
                    <span className="drm-kpi__label">Disclosed line items</span>
                  </div>
                  <div className="drm-kpi">
                    <span className="drm-kpi__value">{inventorySummary.urgentCount}</span>
                    <span className="drm-kpi__label">Urgent needs</span>
                  </div>
                  <div className="drm-kpi">
                    <span className="drm-kpi__value">{inventorySummary.staleCount}</span>
                    <span className="drm-kpi__label">Stale or unavailable (&gt;7d)</span>
                  </div>
                  <div className="drm-kpi">
                    <span className="drm-kpi__value">{inventorySummary.deficitAuditCount}</span>
                    <span className="drm-kpi__label">Deficit audit alerts</span>
                  </div>
                </div>

                {visibleInventory.length === 0 ? (
                  <EmptyState
                    title="No inventory entries match your filters"
                    message="Reset filters to view sample published inventory needs across Kerala, Odisha, and Assam."
                    actionLabel="Reset Filters"
                    onAction={resetFilters}
                  />
                ) : (
                  <div className="drm-table-wrap">
                    <table className="drm-table">
                      <thead>
                        <tr>
                          <th scope="col">Item & Location</th>
                          <th scope="col">Target</th>
                          <th scope="col">Received</th>
                          <th scope="col">Dispatched</th>
                          <th scope="col">Depot Balance</th>
                          <th scope="col">Status & Updated</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleInventory.map((entry) => {
                          const metrics = computeInventoryMetrics(entry, referenceDate);
                          const src = getSourceById(sources, entry.sourceId);
                          const srcUrl = safeOfficialUrl(src?.sourceUrl || '');
                          return (
                            <tr key={entry.id}>
                              <td>
                                <strong>{entry.itemName}</strong>
                                <div className="drm-muted">
                                  {entry.state} · {entry.district} ({entry.unit})
                                </div>
                                <div className="drm-muted">
                                  Priority: <strong>{entry.priority}</strong> · <DataKindBadge dataKind={entry.dataKind} />
                                </div>
                                {srcUrl && (
                                  <div className="drm-muted">
                                    <a href={srcUrl} target="_blank" rel="noopener noreferrer" className="drm-link">
                                      {src.issuingAuthority}
                                    </a>
                                  </div>
                                )}
                              </td>
                              <td>{entry.targetQty}</td>
                              <td>{entry.receivedQty}</td>
                              <td>{entry.dispatchedQty}</td>
                              <td>
                                <strong>{metrics.depotBalance}</strong>
                                {metrics.auditFlag === 'DEFICIT_AUDIT_REQUIRED' && (
                                  <div className="drm-inline-alert">
                                    ⚠ DEFICIT_AUDIT_REQUIRED
                                  </div>
                                )}
                              </td>
                              <td>
                                <StatusBadge
                                  status={metrics.freshness.status}
                                  labelOverride={metrics.freshness.label}
                                />
                                <div className="drm-muted">
                                  Verified: {entry.lastVerifiedAt}
                                </div>
                                <div className="drm-progress" aria-label={`Fulfillment ${metrics.fulfillmentPct}%`}>
                                  <div
                                    className="drm-progress__bar"
                                    style={{ width: `${metrics.fulfillmentPct}%` }}
                                  />
                                </div>
                                <span className="drm-muted">{metrics.fulfillmentPct}% of target received</span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {activeTab === 'safety' && (
              <section
                id="drm-panel-safety"
                role="tabpanel"
                aria-labelledby="drm-tab-safety"
                className="drm-panel"
              >
                <h2 className="drm-section-title">Receipt Practices & Anti-Fraud Safeguards</h2>

                <div className="drm-grid drm-grid--two">
                  <article className="drm-card">
                    <h3>What a Legitimate Material Receipt Should Show</h3>
                    <p className="drm-muted">
                      Educational checklist only — Civic Help Setu cannot authenticate physical receipts.
                    </p>
                    <ul className="drm-list">
                      {RECEIPT_PRACTICES.map((item) => (
                        <li key={item.id}>
                          <strong>
                            {item.mustCheck ? 'Required check: ' : 'Transparency practice: '}
                            {item.title}
                          </strong>
                          <p className="drm-muted">{item.description}</p>
                        </li>
                      ))}
                    </ul>
                  </article>

                  <article className="drm-card">
                    <h3>Fraudulent Drive Self-Check</h3>
                    <p className="drm-muted">
                      Tick any warning signs you noticed in a donation appeal or social media message.
                      Nothing leaves your browser.
                    </p>
                    <div className="drm-checklist">
                      {FRAUD_RED_FLAGS.map((flag) => (
                        <label key={flag.id} className="drm-checklist__item">
                          <input
                            type="checkbox"
                            checked={checkedRedFlags.includes(flag.id)}
                            onChange={() => toggleRedFlag(flag.id)}
                          />
                          <span>
                            <strong>[{flag.severity.toUpperCase()}]</strong> {flag.label}
                          </span>
                        </label>
                      ))}
                    </div>

                    <div
                      className={`drm-risk-box drm-risk-box--${fraudAssessment.riskLevel}`}
                      role="status"
                      aria-live="polite"
                    >
                      <strong>Risk Level: {fraudAssessment.riskLevel.toUpperCase()}</strong>
                      <p>{fraudAssessment.headline}</p>
                      {fraudAssessment.triggeredFlags.length > 0 && (
                        <ul className="drm-list">
                          {fraudAssessment.triggeredFlags.map((flag) => (
                            <li key={flag.id}>
                              <span>{flag.guidance}</span>{' '}
                              <a
                                href={safeOfficialUrl(flag.officialActionUrl)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="drm-link"
                              >
                                {flag.officialActionLabel}
                              </a>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </article>
                </div>
              </section>
            )}

            {activeTab === 'prep' && (
              <section
                id="drm-panel-prep"
                role="tabpanel"
                aria-labelledby="drm-tab-prep"
                className="drm-panel"
              >
                <h2 className="drm-section-title">Citizen Checklist, Local Prep Sheet & Official Sources</h2>

                <article className="drm-card">
                  <h3>5-Step Safe Material Donation Journey</h3>
                  <ol className="drm-steps">
                    {CITIZEN_STEPS.map((item) => (
                      <li key={item.step}>
                        <strong>{item.title}</strong>
                        <p>{item.detail}</p>
                        <p className="drm-muted">
                          <strong>Documents / notes:</strong> {item.requiredDocs.join(' ')}
                        </p>
                      </li>
                    ))}
                  </ol>
                </article>

                <article className="drm-card">
                  <h3>Privacy-Safe Local Preparation Sheet (Offline Only)</h3>
                  <p className="drm-muted">
                    Use this form to check material rules before traveling and print a checklist.{' '}
                    <strong>Do not enter Aadhaar, PAN, bank accounts, or OTPs.</strong> Sensitive
                    patterns and receipt references are automatically redacted before local storage.
                  </p>

                  <form className="drm-form" onSubmit={handleSaveDraft} noValidate>
                    <div className="drm-filters__grid">
                      <label className="drm-field">
                        <span>State</span>
                        <select
                          className="drm-select"
                          value={draft.state}
                          onChange={(e) => handleDraftChange('state', e.target.value)}
                        >
                          {jurisdictions.map((j) => (
                            <option key={j.id} value={j.state}>
                              {j.state}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="drm-field">
                        <span>Collection Point (Sample Directory)</span>
                        <select
                          className="drm-select"
                          value={draft.collectionPointId}
                          onChange={(e) => handleDraftChange('collectionPointId', e.target.value)}
                        >
                          <option value="">Select a collection point...</option>
                          {collectionPoints
                            .filter((cp) => cp.verificationStatus !== 'superseded')
                            .map((cp) => (
                              <option key={cp.id} value={cp.id}>
                                {cp.name} ({cp.district})
                              </option>
                            ))}
                        </select>
                      </label>

                      <label className="drm-field">
                        <span>Material Category</span>
                        <select
                          className="drm-select"
                          value={draft.materialId}
                          onChange={(e) => handleDraftChange('materialId', e.target.value)}
                        >
                          {materials.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.category}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="drm-field">
                        <span>Estimated Units</span>
                        <input
                          type="number"
                          min="1"
                          max="10000"
                          className="drm-input"
                          value={draft.estimatedUnits}
                          onChange={(e) => handleDraftChange('estimatedUnits', e.target.value)}
                        />
                      </label>
                    </div>

                    <div className="drm-inline-compat" role="status" aria-live="polite">
                      <strong>Compatibility check:</strong> {compatibility.message}
                    </div>

                    <div className="drm-filters__grid drm-grid--two">
                      <label className="drm-field">
                        <span>Optional Receipt / Challan Reference (auto-masked)</span>
                        <input
                          type="text"
                          className="drm-input"
                          placeholder="e.g. RCPT-2026-0042"
                          value={draft.receiptRef}
                          onChange={(e) => handleDraftChange('receiptRef', e.target.value)}
                        />
                        {draft.receiptRef && (
                          <small className="drm-muted">
                            Stored masked preview: <code>{maskReceiptReference(draft.receiptRef)}</code>
                          </small>
                        )}
                      </label>

                      <label className="drm-field">
                        <span>Local Notes (max 500 chars)</span>
                        <textarea
                          className="drm-textarea"
                          placeholder="Packing notes only — avoid personal phone/ID numbers"
                          value={draft.notes}
                          onChange={(e) => handleDraftChange('notes', e.target.value)}
                        />
                        {draftNotesCheck.changed && (
                          <small className="drm-inline-alert">
                            Sensitive data detected — it will be redacted automatically on save.
                          </small>
                        )}
                      </label>
                    </div>

                    {draftErrors.length > 0 && (
                      <div className="drm-banner drm-banner--danger" role="alert">
                        <ul>
                          {draftErrors.map((err) => (
                            <li key={err}>{err}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {draftStatus && (
                      <div className="drm-banner drm-banner--ok" role="status" aria-live="polite">
                        {draftStatus}
                      </div>
                    )}

                    <div className="drm-toolbar drm-no-print">
                      <button type="submit" className="drm-btn drm-btn--primary">
                        Save Redacted Local Sheet
                      </button>
                      <button
                        type="button"
                        className="drm-btn"
                        onClick={() => {
                          if (typeof window !== 'undefined' && typeof window.print === 'function') {
                            window.print();
                          }
                        }}
                      >
                        Print Sheet
                      </button>
                      <button type="button" className="drm-btn" onClick={handleClearDraft}>
                        Clear Local Draft
                      </button>
                    </div>
                  </form>

                  {printableText && (
                    <pre className="drm-printable-preview" aria-label="Redacted printable preparation summary">
                      {printableText}
                    </pre>
                  )}
                </article>

                <article className="drm-card">
                  <h3>Official Government & Statutory Source Directory</h3>
                  <div className="drm-table-wrap">
                    <table className="drm-table">
                      <thead>
                        <tr>
                          <th scope="col">Authority & Portal</th>
                          <th scope="col">Jurisdiction</th>
                          <th scope="col">URL</th>
                          <th scope="col">Last Verified</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sources.map((src) => {
                          const href = safeOfficialUrl(src.sourceUrl);
                          const freshness = evaluateFreshness(src, { referenceDate });
                          return (
                            <tr key={src.id}>
                              <td>
                                <strong>{src.title}</strong>
                                <div className="drm-muted">{src.summary}</div>
                              </td>
                              <td>
                                {src.jurisdictionLevel} ({src.state})
                              </td>
                              <td>
                                {href ? (
                                  <a href={href} target="_blank" rel="noopener noreferrer" className="drm-link">
                                    {href}
                                  </a>
                                ) : (
                                  'Unavailable'
                                )}
                              </td>
                              <td>
                                <div>{src.lastVerifiedAt}</div>
                                <StatusBadge status={freshness.status} labelOverride={freshness.label} />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </article>

                <article className="drm-card">
                  <h3>Plain-Language Glossary</h3>
                  <dl className="drm-dl drm-dl--stacked">
                    {PLAIN_LANGUAGE_GLOSSARY.map((entry) => (
                      <div key={entry.term}>
                        <dt>{entry.term}</dt>
                        <dd>{entry.meaning}</dd>
                      </div>
                    ))}
                  </dl>
                </article>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
