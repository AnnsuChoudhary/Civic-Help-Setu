import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CATALOG_REFERENCE_DATE,
  DEPARTMENT_OPTIONS,
  FAKE_DOMAIN_WARNINGS,
  ISSUE_SCENARIOS,
  NATIONAL_REFERENCE_SOURCES,
  NON_SUBMISSION_GUARDRAIL,
  SAMPLE_SCENARIOS,
  STATE_UT_OPTIONS,
  WORKFLOW_STAGES,
} from './catalog.js';
import {
  buildEnquiryDraft,
  buildEscalationPlan,
  evaluateStageChecklist,
  exportDeadlinesToCsv,
  filterDeadlineVersions,
  resolveBoardProfile,
  resolveBoardsForState,
} from './navigatorEngine.js';
import { isSafeAuthorityUrl, maskReferenceCode } from './privacy.js';
import {
  clearNavigatorState,
  loadNavigatorState,
  saveNavigatorState,
} from './storage.js';
import './navigator.css';

const TABS = [
  { id: 'authority', label: '1. Authority & Board Finder' },
  { id: 'workflow', label: '2. Workflow & Documents' },
  { id: 'deadlines', label: '3. Deadline Versions & Sources' },
  { id: 'escalation', label: '4. Error & Fee Escalation' },
  { id: 'draft', label: '5. Enquiry Draft Builder' },
];

function freshnessBadgeClass(status) {
  if (status === 'fresh') return 'sos-badge sos-badge-fresh';
  if (status === 'aging') return 'sos-badge sos-badge-aging';
  if (status === 'stale') return 'sos-badge sos-badge-stale';
  return 'sos-badge sos-badge-unavailable';
}

function downloadFile(filename, content, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function SafeExternalLink({ url, label, checkOverride = null }) {
  const check = checkOverride ?? isSafeAuthorityUrl(url);
  if (!check.valid) {
    return (
      <span className="sos-badge sos-badge-unavailable">
        Link unavailable ({check.status})
      </span>
    );
  }
  return (
    <a
      href={check.normalizedUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="sos-link"
    >
      {label || check.normalizedUrl}
    </a>
  );
}

export default function StateOpenSchoolNavigator() {
  const [activeTab, setActiveTab] = useState('authority');
  const [announcement, setAnnouncement] = useState('');
  const tabRefs = useRef([]);

  // Shared jurisdiction / freshness context
  const [selectedState, setSelectedState] = useState('All States & UTs');
  const [selectedBoardId, setSelectedBoardId] = useState('nios');
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [districtInput, setDistrictInput] = useState('');
  const [referenceDate, setReferenceDate] = useState(CATALOG_REFERENCE_DATE);
  const [simulateUnavailable, setSimulateUnavailable] = useState(false);

  // Tab 2: Workflow stage & checklist
  const [activeStageId, setActiveStageId] = useState(WORKFLOW_STAGES[0].id);

  // Tab 3: Deadline version filters
  const [deadlineBoardFilter, setDeadlineBoardFilter] = useState('all');
  const [deadlineStageFilter, setDeadlineStageFilter] = useState('all');
  const [deadlineFreshnessFilter, setDeadlineFreshnessFilter] = useState('all');
  const [deadlineVersionFilter, setDeadlineVersionFilter] = useState('all');
  const [deadlineSearch, setDeadlineSearch] = useState('');

  // Tab 4: Escalation triage
  const [selectedScenarioId, setSelectedScenarioId] = useState(ISSUE_SCENARIOS[0].id);

  // Local-only persisted state (loaded once; written ONLY on explicit user action)
  const initialStored = useMemo(() => loadNavigatorState('workspace').state || {}, []);
  const [checkedDocIds, setCheckedDocIds] = useState(() =>
    Array.isArray(initialStored.checkedDocIds) ? initialStored.checkedDocIds : [],
  );

  // Tab 5: Draft builder
  const [draftCycleLabel, setDraftCycleLabel] = useState(() =>
    typeof initialStored.draftCycleLabel === 'string' ? initialStored.draftCycleLabel : '',
  );
  const [draftReference, setDraftReference] = useState('');
  const [draftSummary, setDraftSummary] = useState(() =>
    typeof initialStored.draftSummary === 'string' ? initialStored.draftSummary : '',
  );
  const [draftIsSample, setDraftIsSample] = useState(false);
  const [draftSubmittedAttempt, setDraftSubmittedAttempt] = useState(false);

  const availableBoards = useMemo(
    () => resolveBoardsForState(selectedState),
    [selectedState],
  );

  useEffect(() => {
    if (!availableBoards.some((b) => b.id === selectedBoardId)) {
      const next = availableBoards[0]?.id ?? 'nios';
      setSelectedBoardId(next);
    }
  }, [availableBoards, selectedBoardId]);

  const activeBoard = useMemo(
    () => resolveBoardProfile(selectedBoardId, referenceDate, { simulateUnavailable }),
    [selectedBoardId, referenceDate, simulateUnavailable],
  );

  const activeStage = useMemo(
    () => WORKFLOW_STAGES.find((s) => s.id === activeStageId) ?? WORKFLOW_STAGES[0],
    [activeStageId],
  );

  const checklistStatus = useMemo(
    () => evaluateStageChecklist(activeStage.id, checkedDocIds),
    [activeStage.id, checkedDocIds],
  );

  const filteredDeadlines = useMemo(
    () =>
      filterDeadlineVersions({
        boardId: deadlineBoardFilter,
        stageId: deadlineStageFilter,
        freshness: deadlineFreshnessFilter,
        versionStatus: deadlineVersionFilter,
        search: deadlineSearch,
        referenceDate,
        simulateUnavailable,
      }),
    [
      deadlineBoardFilter,
      deadlineStageFilter,
      deadlineFreshnessFilter,
      deadlineVersionFilter,
      deadlineSearch,
      referenceDate,
      simulateUnavailable,
    ],
  );

  const escalationPlan = useMemo(
    () =>
      buildEscalationPlan({
        scenarioId: selectedScenarioId,
        boardId: selectedBoardId,
        district: districtInput,
        referenceDate,
        simulateUnavailable,
      }),
    [selectedScenarioId, selectedBoardId, districtInput, referenceDate, simulateUnavailable],
  );

  const draftOutput = useMemo(
    () =>
      buildEnquiryDraft(
        {
          state: selectedState,
          boardId: selectedBoardId,
          district: districtInput,
          cycleLabel: draftCycleLabel,
          issueId: selectedScenarioId,
          reference: draftReference,
          summary: draftSummary,
          isSample: draftIsSample,
        },
        referenceDate,
        { simulateUnavailable },
      ),
    [
      selectedState,
      selectedBoardId,
      districtInput,
      draftCycleLabel,
      selectedScenarioId,
      draftReference,
      draftSummary,
      draftIsSample,
      referenceDate,
      simulateUnavailable,
    ],
  );

  const visibleDepartmentEntries = useMemo(() => {
    const map = [
      { key: 'admission', label: 'Admission & Enrolment Wing', value: activeBoard.departmentContacts.admission },
      { key: 'subjectChange', label: 'Academic / Subject Correction Wing', value: activeBoard.departmentContacts.subjectChange },
      { key: 'practical', label: 'Examination & Practical Conduct Wing', value: activeBoard.departmentContacts.practical },
      { key: 'fees', label: 'Accounts & Fee Reconciliation Wing', value: activeBoard.departmentContacts.fees },
      { key: 'certificate', label: 'Evaluation & Certification Wing', value: activeBoard.departmentContacts.certificate },
    ];
    if (selectedDepartment === 'all') return map;
    return map.filter((item) => item.key === selectedDepartment);
  }, [activeBoard, selectedDepartment]);

  const boardSpecificRuleForStage = useMemo(() => {
    if (activeStage.id === 'admission') return activeBoard.admissionStreams;
    if (activeStage.id === 'subject_change') return activeBoard.subjectRulesSummary;
    if (activeStage.id === 'practical_exam') return activeBoard.practicalSummary;
    if (activeStage.id === 'fee_receipt') return activeBoard.feeAndReceiptNote;
    return activeBoard.digilockerNote;
  }, [activeStage.id, activeBoard]);

  function announce(msg) {
    setAnnouncement(msg);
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

  function toggleDocCheck(docId) {
    setCheckedDocIds((prev) => {
      const exists = prev.includes(docId);
      const next = exists ? prev.filter((id) => id !== docId) : [...prev, docId];
      announce(exists ? 'Document unchecked.' : 'Document marked ready.');
      return next;
    });
  }

  function handleSaveLocalProgress() {
    saveNavigatorState('workspace', {
      checkedDocIds,
      draftCycleLabel,
      draftSummary,
    });
    announce('Progress saved locally in this browser. No data was sent externally.');
  }

  function handleClearLocalData() {
    clearNavigatorState('workspace');
    setCheckedDocIds([]);
    setDraftCycleLabel('');
    setDraftReference('');
    setDraftSummary('');
    setDraftIsSample(false);
    setDraftSubmittedAttempt(false);
    announce('Cleared all locally saved checklists and draft notes.');
  }

  function handleLoadSample(sample) {
    setSelectedState(sample.state);
    setSelectedBoardId(sample.boardId);
    setDistrictInput(sample.district);
    setActiveStageId(sample.stageId);
    setSelectedScenarioId(sample.issueId);
    setDraftCycleLabel(sample.cycleLabel);
    setDraftReference(sample.maskedReference);
    setDraftSummary(sample.summary);
    setDraftIsSample(true);
    setDraftSubmittedAttempt(false);
    setActiveTab('draft');
    announce(`Loaded privacy-safe demo scenario: ${sample.label}.`);
  }

  function handleCopyDraft() {
    setDraftSubmittedAttempt(true);
    if (!draftOutput.validation.valid) {
      announce('Please fix the highlighted draft validation errors before copying.');
      return;
    }
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(draftOutput.text).catch(() => {});
    }
    announce('Privacy-safe enquiry draft copied for manual submission on the official portal.');
  }

  function handleDownloadDraft() {
    setDraftSubmittedAttempt(true);
    if (!draftOutput.validation.valid) {
      announce('Please fix the highlighted draft validation errors before downloading.');
      return;
    }
    downloadFile('open-school-enquiry-draft.txt', draftOutput.text);
    announce('Downloaded privacy-safe enquiry draft text file.');
  }

  function handleExportCsv() {
    if (filteredDeadlines.length === 0) {
      announce('No deadline records match the current filters to export.');
      return;
    }
    const csv = exportDeadlinesToCsv(filteredDeadlines);
    downloadFile('open-school-deadline-versions.csv', csv, 'text/csv;charset=utf-8');
    announce(`Exported ${filteredDeadlines.length} deadline version rows to CSV.`);
  }

  function handleResetDeadlineFilters() {
    setDeadlineBoardFilter('all');
    setDeadlineStageFilter('all');
    setDeadlineFreshnessFilter('all');
    setDeadlineVersionFilter('all');
    setDeadlineSearch('');
    announce('Reset all deadline version filters.');
  }

  const maskedPreview = draftReference.trim()
    ? maskReferenceCode(draftReference)
    : 'None entered';

  return (
    <main className="sos-page" aria-labelledby="sos-page-title">
      <div className="sos-sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <nav aria-label="Breadcrumb">
        <Link to="/learn" className="sos-breadcrumb">
          ← Back to Learn guides
        </Link>
      </nav>

      <header className="sos-header">
        <span className="sos-kicker">Education Rights &amp; Open Schooling • Issue #6491</span>
        <h1 id="sos-page-title">
          State Open School Admission, Subject Change and Practical Examination Navigator
        </h1>
        <p className="sos-subtitle">
          Plain-language guide for NIOS and recognised State Open School admissions, subject
          corrections, practical exam rules, fee receipts, certificate issuance, versioned
          official deadlines, and portal or study-centre error escalations.
        </p>
      </header>

      <section
        className="sos-banner sos-banner-danger"
        aria-label="Important non-submission and non-verification notice"
      >
        <strong>{NON_SUBMISSION_GUARDRAIL.headline}</strong>
        <p>{NON_SUBMISSION_GUARDRAIL.body}</p>
        <div className="sos-chip-row">
          <span className="sos-chip">Official HTTPS Sources Only</span>
          <span className="sos-chip">Catalog Ref Date: {referenceDate}</span>
          <span className="sos-chip">Local-Only Storage (No Remote Upload)</span>
          <span className="sos-chip">Masked References Only</span>
        </div>
      </section>

      {simulateUnavailable && (
        <section className="sos-banner" role="alert">
          <strong>Offline / Unavailable Source Mode Enabled</strong>
          <p>
            Official URLs and verification dates are intentionally simulated as unavailable so
            you can verify how this navigator warns learners before relying on unverified data.
            Uncheck the toggle below to restore catalog entries.
          </p>
        </section>
      )}

      {/* Persistent Jurisdiction & Source Context Bar */}
      <section className="sos-context-bar" aria-label="Jurisdiction and source context">
        <div className="sos-field">
          <label htmlFor="sos-state-select">State / UT</label>
          <select
            id="sos-state-select"
            value={selectedState}
            onChange={(e) => {
              setSelectedState(e.target.value);
              announce(`Filtered boards for ${e.target.value}.`);
            }}
          >
            {STATE_UT_OPTIONS.map((stateName) => (
              <option key={stateName} value={stateName}>
                {stateName}
              </option>
            ))}
          </select>
        </div>

        <div className="sos-field">
          <label htmlFor="sos-board-select">Open-School Board</label>
          <select
            id="sos-board-select"
            value={selectedBoardId}
            onChange={(e) => {
              setSelectedBoardId(e.target.value);
              announce('Updated active open-school board profile.');
            }}
          >
            {availableBoards.map((board) => (
              <option key={board.id} value={board.id}>
                {board.shortName} — {board.name}
              </option>
            ))}
          </select>
        </div>

        <div className="sos-field">
          <label htmlFor="sos-dept-select">Department / Wing</label>
          <select
            id="sos-dept-select"
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
          >
            {DEPARTMENT_OPTIONS.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.label}
              </option>
            ))}
          </select>
        </div>

        <div className="sos-field">
          <label htmlFor="sos-district-input">District / Regional Zone (optional)</label>
          <input
            id="sos-district-input"
            type="text"
            value={districtInput}
            onChange={(e) => setDistrictInput(e.target.value)}
            placeholder="e.g., Pune / Bhopal / Patna"
            maxLength={80}
          />
        </div>

        <div className="sos-field">
          <label htmlFor="sos-ref-date">Reference Date (freshness check)</label>
          <input
            id="sos-ref-date"
            type="date"
            value={referenceDate}
            onChange={(e) => setReferenceDate(e.target.value || CATALOG_REFERENCE_DATE)}
          />
          <div className="sos-toggle-row">
            <input
              id="sos-sim-unavailable"
              type="checkbox"
              checked={simulateUnavailable}
              onChange={(e) => {
                setSimulateUnavailable(e.target.checked);
                announce(
                  e.target.checked
                    ? 'Simulated unavailable source data enabled.'
                    : 'Restored catalog source metadata.',
                );
              }}
            />
            <label htmlFor="sos-sim-unavailable">Simulate unavailable source data</label>
          </div>
        </div>
      </section>

      {/* Accessible Tablist */}
      <div className="sos-tablist" role="tablist" aria-label="Open school navigator sections">
        {TABS.map((tab, index) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              id={`sos-tab-${tab.id}`}
              type="button"
              role="tab"
              className="sos-tab"
              aria-selected={isSelected}
              aria-controls={`sos-panel-${tab.id}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: AUTHORITY & BOARD FINDER */}
      {activeTab === 'authority' && (
        <section
          id="sos-panel-authority"
          role="tabpanel"
          aria-labelledby="sos-tab-authority"
          className="sos-panel"
        >
          <article className="sos-card">
            <div className="sos-card-header">
              <div>
                <h2>
                  {activeBoard.name} ({activeBoard.shortName})
                </h2>
                <p className="sos-field-hint">
                  Jurisdiction: {activeBoard.jurisdictionType} • Governing body:{' '}
                  {activeBoard.governingBody}
                </p>
              </div>
              <span className={freshnessBadgeClass(activeBoard.freshness.status)}>
                {activeBoard.freshness.label}
              </span>
            </div>

            {activeBoard.freshness.needsManualCheck && (
              <div className="sos-banner" role="alert">
                <strong>Manual verification required</strong>
                <p>
                  This board record is marked <strong>{activeBoard.freshness.status}</strong>{' '}
                  {activeBoard.lastVerifiedDate
                    ? `(last verified ${activeBoard.lastVerifiedDate}).`
                    : '(no verified date stored offline).'}{' '}
                  Always open the official portal or COBSE before paying any fee or acting on
                  dates.
                </p>
              </div>
            )}

            <p>{activeBoard.recognitionNote}</p>

            <dl className="sos-meta-list">
              <div className="sos-meta-item">
                <dt>Official Website</dt>
                <dd>
                  <SafeExternalLink
                    url={activeBoard.officialUrl}
                    checkOverride={activeBoard.officialUrlCheck}
                  />
                </dd>
              </div>
              <div className="sos-meta-item">
                <dt>Learner / Admission Portal</dt>
                <dd>
                  <SafeExternalLink
                    url={activeBoard.learnerPortalUrl}
                    checkOverride={activeBoard.learnerPortalCheck}
                  />
                </dd>
              </div>
              <div className="sos-meta-item">
                <dt>Results / Verification Link</dt>
                <dd>
                  {activeBoard.resultsUrl ? (
                    <SafeExternalLink
                      url={activeBoard.resultsUrl}
                      checkOverride={activeBoard.resultsUrlCheck}
                    />
                  ) : (
                    <span>Verify directly on board / State Education Dept portal</span>
                  )}
                </dd>
              </div>
              <div className="sos-meta-item">
                <dt>Last-Verified Date</dt>
                <dd>{activeBoard.lastVerifiedDate || 'Unavailable — verify manually'}</dd>
              </div>
              <div className="sos-meta-item">
                <dt>DigiLocker / NAD Status</dt>
                <dd>
                  {activeBoard.digilockerSupported ? 'Supported (verify year): ' : 'Verify manually: '}
                  {activeBoard.digilockerNote}
                </dd>
              </div>
              <div className="sos-meta-item">
                <dt>District / Regional Variation</dt>
                <dd>{activeBoard.districtVariationNote}</dd>
              </div>
            </dl>

            <h3 style={{ marginTop: '1rem' }}>
              Relevant Department / Wing Contacts ({districtInput.trim() || 'State / Regional Level'})
            </h3>
            <ul className="sos-list">
              {visibleDepartmentEntries.map((entry) => (
                <li key={entry.key}>
                  <strong>{entry.label}:</strong> {entry.value}
                </li>
              ))}
            </ul>
            <p className="sos-field-hint" style={{ marginTop: '0.6rem' }}>
              {activeBoard.helplineNote}
            </p>
          </article>

          <article className="sos-card">
            <div className="sos-card-header">
              <h2>Privacy-Safe Demo Scenarios</h2>
              <span className="sos-badge sos-badge-aging">SAMPLE DATA — NON-PERSONAL</span>
            </div>
            <p>
              Try a synthetic masked example to explore subject changes, pending fee receipts, or
              stale-source warnings without entering any personal learner ID.
            </p>
            <div className="sos-btn-row" style={{ marginTop: '0.75rem' }}>
              {SAMPLE_SCENARIOS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  className="sos-btn"
                  onClick={() => handleLoadSample(sample)}
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </article>

          <article className="sos-card">
            <h2>Fake / Lookalike Domain Safety Warnings</h2>
            <p>
              Verify domains ending in official government or statutory suffixes before entering
              personal data or paying fees:
            </p>
            <div className="sos-grid" style={{ marginTop: '0.75rem' }}>
              {FAKE_DOMAIN_WARNINGS.map((item) => (
                <div key={item.region} className="sos-meta-item">
                  <dt>{item.region}</dt>
                  <dd>
                    {item.warning}{' '}
                    <SafeExternalLink url={item.officialCheckUrl} label="Official portal" />
                  </dd>
                </div>
              ))}
            </div>
          </article>

          <article className="sos-card">
            <h2>National Recognition, Digital Record &amp; Grievance Portals</h2>
            <div className="sos-grid" style={{ marginTop: '0.75rem' }}>
              {NATIONAL_REFERENCE_SOURCES.map((src) => (
                <div key={src.id} className="sos-meta-item">
                  <dt>{src.name}</dt>
                  <dd>
                    <p style={{ marginTop: 0 }}>{src.purpose}</p>
                    <p className="sos-field-hint">
                      Last verified: {src.lastVerifiedDate} •{' '}
                      <SafeExternalLink url={src.url} label={src.url} />
                    </p>
                  </dd>
                </div>
              ))}
            </div>
          </article>
        </section>
      )}

      {/* TAB 2: WORKFLOW & DOCUMENTS */}
      {activeTab === 'workflow' && (
        <section
          id="sos-panel-workflow"
          role="tabpanel"
          aria-labelledby="sos-tab-workflow"
          className="sos-panel"
        >
          <article className="sos-card">
            <h2>Select a Workflow Stage</h2>
            <div className="sos-stage-strip" role="group" aria-label="Open schooling workflow stages">
              {WORKFLOW_STAGES.map((stage) => (
                <button
                  key={stage.id}
                  type="button"
                  className="sos-stage-btn"
                  aria-pressed={activeStage.id === stage.id}
                  onClick={() => {
                    setActiveStageId(stage.id);
                    announce(`Showing workflow stage ${stage.order}: ${stage.title}.`);
                  }}
                >
                  {stage.order}. {stage.shortLabel}
                </button>
              ))}
            </div>
          </article>

          <article className="sos-card">
            <div className="sos-card-header">
              <div>
                <h2>
                  Stage {activeStage.order}: {activeStage.title}
                </h2>
                <p className="sos-field-hint">
                  Responsible wing: {activeStage.department} • Active board:{' '}
                  {activeBoard.shortName}
                </p>
              </div>
              <span className={freshnessBadgeClass(activeBoard.freshness.status)}>
                {activeBoard.freshness.label}
              </span>
            </div>

            <p>{activeStage.plainSummary}</p>

            <div className="sos-banner sos-banner-info" style={{ marginTop: '0.8rem' }}>
              <strong>{activeBoard.shortName} Board-Specific Note</strong>
              <p>{boardSpecificRuleForStage}</p>
            </div>

            <h3>Key Rules to Check</h3>
            <ul className="sos-list">
              {activeStage.keyRules.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
            <p className="sos-field-hint" style={{ marginTop: '0.6rem' }}>
              Official verification rule: {activeStage.officialCheckNote}
            </p>
          </article>

          <article className="sos-card">
            <div className="sos-card-header">
              <div>
                <h2>Document Preparation Checklist</h2>
                <p className="sos-field-hint">
                  Required ready: {checklistStatus.requiredCompleted} of{' '}
                  {checklistStatus.requiredTotal} ({checklistStatus.percentRequired}%) • Optional
                  ready: {checklistStatus.optionalCompleted} of {checklistStatus.optionalTotal}
                </p>
              </div>
              <span
                className={
                  checklistStatus.isReadyToPrepare
                    ? 'sos-badge sos-badge-fresh'
                    : 'sos-badge sos-badge-aging'
                }
              >
                {checklistStatus.isReadyToPrepare
                  ? 'Required checklist complete'
                  : `${checklistStatus.missingRequired.length} required pending`}
              </span>
            </div>

            <div
              className="sos-progress"
              role="progressbar"
              aria-label="Required document readiness"
              aria-valuenow={checklistStatus.percentRequired}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div style={{ width: `${checklistStatus.percentRequired}%` }} />
            </div>

            <ul className="sos-checklist">
              {activeStage.documents.map((doc) => (
                <li key={doc.id}>
                  <label className="sos-checkbox">
                    <input
                      type="checkbox"
                      checked={checkedDocIds.includes(doc.id)}
                      onChange={() => toggleDocCheck(doc.id)}
                    />
                    <span>
                      <strong>{doc.label}</strong>{' '}
                      <span className="sos-badge">
                        {doc.required ? 'Required' : 'If applicable'}
                      </span>
                      <br />
                      <span className="sos-field-hint">{doc.note}</span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>

            <div className="sos-btn-row" style={{ marginTop: '0.9rem' }}>
              <button type="button" className="sos-btn sos-btn-primary" onClick={handleSaveLocalProgress}>
                Save progress locally
              </button>
              <button type="button" className="sos-btn sos-btn-danger" onClick={handleClearLocalData}>
                Clear local data
              </button>
            </div>
          </article>
        </section>
      )}

      {/* TAB 3: DEADLINE VERSIONS & SOURCES */}
      {activeTab === 'deadlines' && (
        <section
          id="sos-panel-deadlines"
          role="tabpanel"
          aria-labelledby="sos-tab-deadlines"
          className="sos-panel"
        >
          <article className="sos-card">
            <div className="sos-card-header">
              <div>
                <h2>Versioned Official Deadline &amp; Notice Registry</h2>
                <p className="sos-field-hint">
                  Compare current, superseded, stale, and unavailable deadline versions relative to{' '}
                  <strong>{referenceDate}</strong>.
                </p>
              </div>
              <div className="sos-btn-row">
                <button type="button" className="sos-btn" onClick={handleResetDeadlineFilters}>
                  Reset filters
                </button>
                <button type="button" className="sos-btn sos-btn-primary" onClick={handleExportCsv}>
                  Export CSV
                </button>
              </div>
            </div>

            <div className="sos-context-bar" style={{ marginBottom: '0.9rem' }}>
              <div className="sos-field">
                <label htmlFor="sos-dl-board">Filter by Board</label>
                <select
                  id="sos-dl-board"
                  value={deadlineBoardFilter}
                  onChange={(e) => setDeadlineBoardFilter(e.target.value)}
                >
                  <option value="all">All Boards</option>
                  <option value="nios">NIOS</option>
                  <option value="rsos">RSOS</option>
                  <option value="mpsos">MPSOS</option>
                  <option value="bbose">BBOSE</option>
                  <option value="scole_kerala">SCOLE-Kerala</option>
                  <option value="aposs">APOSS</option>
                  <option value="toss">TOSS</option>
                  <option value="cgsos">CGSOS</option>
                  <option value="wbcros">WBCROS</option>
                  <option value="hos_bseh">HOS (BSEH)</option>
                  <option value="msbos">MSBOS (MSBSHSE)</option>
                  <option value="bosse">BOSSE (Sikkim)</option>
                  <option value="other_state_ut">Other State / UT</option>
                </select>
              </div>

              <div className="sos-field">
                <label htmlFor="sos-dl-stage">Filter by Stage</label>
                <select
                  id="sos-dl-stage"
                  value={deadlineStageFilter}
                  onChange={(e) => setDeadlineStageFilter(e.target.value)}
                >
                  <option value="all">All Stages</option>
                  {WORKFLOW_STAGES.map((stage) => (
                    <option key={stage.id} value={stage.id}>
                      {stage.shortLabel}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sos-field">
                <label htmlFor="sos-dl-freshness">Freshness State</label>
                <select
                  id="sos-dl-freshness"
                  value={deadlineFreshnessFilter}
                  onChange={(e) => setDeadlineFreshnessFilter(e.target.value)}
                >
                  <option value="all">All Freshness States</option>
                  <option value="fresh">Fresh (≤ 45 days)</option>
                  <option value="aging">Aging (46–90 days)</option>
                  <option value="stale">Stale / Superseded (&gt; 90 days)</option>
                  <option value="unavailable">Unavailable</option>
                </select>
              </div>

              <div className="sos-field">
                <label htmlFor="sos-dl-version">Version Status</label>
                <select
                  id="sos-dl-version"
                  value={deadlineVersionFilter}
                  onChange={(e) => setDeadlineVersionFilter(e.target.value)}
                >
                  <option value="all">All Versions</option>
                  <option value="current">Current</option>
                  <option value="superseded">Superseded</option>
                  <option value="stale">Stale</option>
                  <option value="unavailable">Unavailable</option>
                </select>
              </div>

              <div className="sos-field">
                <label htmlFor="sos-dl-search">Search notices</label>
                <input
                  id="sos-dl-search"
                  type="search"
                  value={deadlineSearch}
                  onChange={(e) => setDeadlineSearch(e.target.value)}
                  placeholder="e.g., TMA, practical, Block I"
                />
              </div>
            </div>

            {filteredDeadlines.length === 0 ? (
              <div className="sos-empty" role="status">
                <strong>No deadline versions match your filters.</strong>
                <p>Try resetting filters or selecting another board/freshness state.</p>
              </div>
            ) : (
              <div className="sos-table-wrap">
                <table className="sos-table" aria-label="Versioned open-school deadline sources">
                  <thead>
                    <tr>
                      <th scope="col">Board &amp; Jurisdiction</th>
                      <th scope="col">Cycle &amp; Version</th>
                      <th scope="col">Rule / Window Summary</th>
                      <th scope="col">Freshness &amp; Last Verified</th>
                      <th scope="col">Official Source</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDeadlines.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <strong>{item.boardLabel}</strong>
                          <br />
                          <span className="sos-field-hint">{item.jurisdiction}</span>
                        </td>
                        <td>
                          <strong>{item.cycleLabel}</strong>
                          <br />
                          <span className="sos-badge">{item.versionLabel}</span>
                        </td>
                        <td>{item.windowSummary}</td>
                        <td>
                          <span className={freshnessBadgeClass(item.freshness.status)}>
                            {item.freshness.label}
                          </span>
                          <br />
                          <span className="sos-field-hint">
                            Date: {item.lastVerifiedDate || 'Unavailable'}
                          </span>
                        </td>
                        <td>
                          <SafeExternalLink
                            url={item.officialUrl}
                            label={item.sourceTitle}
                            checkOverride={item.urlCheck}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </article>
        </section>
      )}

      {/* TAB 4: ERROR & FEE ESCALATION */}
      {activeTab === 'escalation' && (
        <section
          id="sos-panel-escalation"
          role="tabpanel"
          aria-labelledby="sos-tab-escalation"
          className="sos-panel"
        >
          <article className="sos-card">
            <h2>Escalation Guide for Portal, Practical, Fee &amp; Certificate Errors</h2>
            <div className="sos-field" style={{ maxWidth: '640px', marginTop: '0.6rem' }}>
              <label htmlFor="sos-issue-select">Select the issue you are facing</label>
              <select
                id="sos-issue-select"
                value={selectedScenarioId}
                onChange={(e) => {
                  setSelectedScenarioId(e.target.value);
                  announce('Updated escalation plan for the selected issue.');
                }}
              >
                {ISSUE_SCENARIOS.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {sc.label}
                  </option>
                ))}
              </select>
            </div>

            {escalationPlan.freshnessWarning && (
              <div className="sos-banner" role="alert" style={{ marginTop: '0.85rem' }}>
                <strong>Source Freshness Warning</strong>
                <p>{escalationPlan.freshnessWarning}</p>
              </div>
            )}

            <dl className="sos-meta-list" style={{ marginTop: '0.85rem' }}>
              <div className="sos-meta-item">
                <dt>Severity</dt>
                <dd>
                  <span
                    className={
                      escalationPlan.scenario.severity === 'urgent'
                        ? 'sos-badge sos-badge-urgent'
                        : 'sos-badge sos-badge-aging'
                    }
                  >
                    {escalationPlan.scenario.severity.toUpperCase()}
                  </span>
                </dd>
              </div>
              <div className="sos-meta-item">
                <dt>Competent Wing ({escalationPlan.board.shortName})</dt>
                <dd>{escalationPlan.primaryDepartmentContact}</dd>
              </div>
              <div className="sos-meta-item">
                <dt>District / Regional Context</dt>
                <dd>{escalationPlan.districtLabel}</dd>
              </div>
            </dl>

            <h3 style={{ marginTop: '1rem' }}>Immediate Safe Action</h3>
            <p>{escalationPlan.scenario.immediateAction}</p>

            <h3 style={{ marginTop: '1rem' }}>Evidence to Keep Ready (Redact Personal Data)</h3>
            <ul className="sos-list">
              {escalationPlan.scenario.evidenceNeeded.map((ev) => (
                <li key={ev}>{ev}</li>
              ))}
            </ul>
          </article>

          <article className="sos-card">
            <h2>4-Tier Escalation Ladder</h2>
            <div className="sos-grid" style={{ marginTop: '0.7rem' }}>
              {escalationPlan.tiers.map((tier) => (
                <div
                  key={tier.tier}
                  className={
                    tier.isRecommendedStart
                      ? 'sos-tier-card sos-tier-recommended'
                      : 'sos-tier-card'
                  }
                >
                  <div className="sos-card-header">
                    <h3>{tier.title}</h3>
                    {tier.isRecommendedStart && (
                      <span className="sos-badge sos-badge-fresh">Recommended start</span>
                    )}
                  </div>
                  <p>{tier.scope}</p>
                  <p className="sos-field-hint" style={{ marginTop: '0.45rem' }}>
                    {tier.typicalTimeline}
                  </p>
                  <p className="sos-field-hint" style={{ marginTop: '0.25rem' }}>
                    Tip: {tier.actionTip}
                  </p>
                </div>
              ))}
            </div>
          </article>

          <article className="sos-card">
            <h2>Relevant External Oversight Channels</h2>
            <div className="sos-grid" style={{ marginTop: '0.6rem' }}>
              {escalationPlan.externalChannels.map((src) => (
                <div key={src.id} className="sos-meta-item">
                  <dt>{src.name}</dt>
                  <dd>
                    <p style={{ marginTop: 0 }}>{src.purpose}</p>
                    <SafeExternalLink
                      url={src.url}
                      label={src.url}
                      checkOverride={src.urlCheck}
                    />
                  </dd>
                </div>
              ))}
            </div>
            <div className="sos-btn-row" style={{ marginTop: '0.85rem' }}>
              <button
                type="button"
                className="sos-btn sos-btn-primary"
                onClick={() => {
                  setActiveTab('draft');
                  announce('Opened privacy-safe enquiry draft builder.');
                }}
              >
                Prepare escalation draft for this issue
              </button>
            </div>
          </article>
        </section>
      )}

      {/* TAB 5: ENQUIRY DRAFT BUILDER */}
      {activeTab === 'draft' && (
        <section
          id="sos-panel-draft"
          role="tabpanel"
          aria-labelledby="sos-tab-draft"
          className="sos-panel"
        >
          <article className="sos-card">
            <div className="sos-card-header">
              <div>
                <h2>Privacy-Safe Enquiry / Escalation Draft Builder</h2>
                <p className="sos-field-hint">
                  Drafts stay inside your browser memory unless you explicitly copy, download, or
                  save locally. Do NOT enter passwords, OTPs, Aadhaar numbers, or bank account
                  numbers.
                </p>
              </div>
              {draftIsSample && (
                <span className="sos-badge sos-badge-aging">SAMPLE DATA — NON-PERSONAL</span>
              )}
            </div>

            <div className="sos-grid" style={{ marginTop: '0.7rem' }}>
              <div className="sos-field">
                <label htmlFor="sos-draft-cycle">Admission Block / Exam Session *</label>
                <input
                  id="sos-draft-cycle"
                  type="text"
                  value={draftCycleLabel}
                  onChange={(e) => {
                    setDraftCycleLabel(e.target.value);
                    setDraftIsSample(false);
                  }}
                  placeholder="e.g., Stream 1 Block I (2026-27)"
                  aria-invalid={Boolean(draftSubmittedAttempt && draftOutput.validation.errors.cycleLabel)}
                  aria-describedby={
                    draftSubmittedAttempt && draftOutput.validation.errors.cycleLabel
                      ? 'sos-draft-cycle-err'
                      : undefined
                  }
                />
                {draftSubmittedAttempt && draftOutput.validation.errors.cycleLabel && (
                  <p id="sos-draft-cycle-err" className="sos-field-error">
                    {draftOutput.validation.errors.cycleLabel}
                  </p>
                )}
              </div>

              <div className="sos-field">
                <label htmlFor="sos-draft-ref">
                  Enrolment / Roll / Receipt Reference (auto-masked)
                </label>
                <input
                  id="sos-draft-ref"
                  type="text"
                  value={draftReference}
                  onChange={(e) => {
                    setDraftReference(e.target.value);
                    setDraftIsSample(false);
                  }}
                  placeholder="Optional — enter last 4 chars only"
                  autoComplete="off"
                />
                <p className="sos-field-hint">Masked preview in draft: {maskedPreview}</p>
              </div>
            </div>

            <div className="sos-field" style={{ marginTop: '0.85rem' }}>
              <label htmlFor="sos-draft-summary">Factual Issue Summary *</label>
              <textarea
                id="sos-draft-summary"
                rows={4}
                value={draftSummary}
                onChange={(e) => {
                  setDraftSummary(e.target.value);
                  setDraftIsSample(false);
                }}
                placeholder="Describe dates, subject codes, portal error wording, or study-centre response factually (minimum 15 characters)..."
                aria-invalid={Boolean(draftSubmittedAttempt && draftOutput.validation.errors.summary)}
                aria-describedby={
                  draftSubmittedAttempt && draftOutput.validation.errors.summary
                    ? 'sos-draft-summary-err'
                    : undefined
                }
              />
              {draftSubmittedAttempt && draftOutput.validation.errors.summary && (
                <p id="sos-draft-summary-err" className="sos-field-error">
                  {draftOutput.validation.errors.summary}
                </p>
              )}
            </div>

            {draftOutput.validation.privacyWarnings.length > 0 && (
              <div className="sos-banner sos-banner-danger" role="alert" style={{ marginTop: '0.85rem' }}>
                <strong>Privacy Protection Active (Auto-Redaction)</strong>
                {draftOutput.validation.privacyWarnings.map((w) => (
                  <p key={w}>{w}</p>
                ))}
              </div>
            )}

            {draftOutput.validation.unsafeClaimWarnings.length > 0 && (
              <div className="sos-banner" role="alert" style={{ marginTop: '0.85rem' }}>
                <strong>Non-Submission / Non-Guarantee Guardrail</strong>
                {draftOutput.validation.unsafeClaimWarnings.map((w) => (
                  <p key={w}>{w}</p>
                ))}
              </div>
            )}

            <div className="sos-btn-row" style={{ marginTop: '0.9rem' }}>
              <button type="button" className="sos-btn sos-btn-primary" onClick={handleCopyDraft}>
                Copy masked draft
              </button>
              <button type="button" className="sos-btn" onClick={handleDownloadDraft}>
                Download .txt draft
              </button>
              <button type="button" className="sos-btn" onClick={handleSaveLocalProgress}>
                Save notes locally
              </button>
              <button type="button" className="sos-btn sos-btn-danger" onClick={handleClearLocalData}>
                Clear local data
              </button>
            </div>

            <h3 style={{ marginTop: '1.1rem' }}>Generated Masked Draft Preview</h3>
            <pre className="sos-pre" aria-label="Generated privacy-safe draft text">
              {draftOutput.text}
            </pre>
          </article>
        </section>
      )}
    </main>
  );
}
