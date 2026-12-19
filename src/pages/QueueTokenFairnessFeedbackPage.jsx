import { useMemo, useReducer, useState } from 'react';
import { Printer, Copy, Download, ShieldCheck, ExternalLink, AlertTriangle } from 'lucide-react';
import { CIVIC_OFFICES } from '../data/locationOffices.js';
import { safeHttpUrl } from '../utils/safeContent.js';
import {
  ACCESSIBILITY_BARRIERS,
  AGGREGATE_VISIBILITY_STATES,
  FEEDBACK_WORKFLOW_STATES,
  MAX_BARRIER_NOTE_LENGTH,
  MAX_CUSTOM_OFFICE_LENGTH,
  MIN_PRIVACY_THRESHOLD,
  PRIVACY_BOUNDARY_NOTICE,
  QUEUE_SERVICE_COUNTERS,
  TOKEN_PROCESS_OPTIONS,
  WAIT_BANDS,
  buildPrintableVisitNote,
  computeAggregatedTrends,
  createInitialWorkflowState,
  detectQueueFeedbackPII,
  feedbackWorkflowReducer,
  getOfficialFeedbackChannel,
  loadStoredFeedbackRecords,
  saveAnonymousFeedbackRecord,
  validateQueueFeedbackInput,
} from '../services/queueTokenFairnessFeedbackService.js';
import './QueueTokenFairnessFeedbackPage.css';

function getTodayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

export default function QueueTokenFairnessFeedbackPage({
  initialRecords = null,
  storage = undefined,
}) {
  const defaultOfficeId = CIVIC_OFFICES[0]?.id || 'other';

  const [officeId, setOfficeId] = useState(defaultOfficeId);
  const [customOfficeName, setCustomOfficeName] = useState('');
  const [serviceCounter, setServiceCounter] = useState(QUEUE_SERVICE_COUNTERS[0]?.id || 'certificates');
  const [visitDate, setVisitDate] = useState(getTodayIsoDate);
  const [waitBand, setWaitBand] = useState('15_30');
  const [tokenProcess, setTokenProcess] = useState(TOKEN_PROCESS_OPTIONS[0].id);
  const [accessibilityIssues, setAccessibilityIssues] = useState([]);
  const [barrierNote, setBarrierNote] = useState('');

  const [trendOfficeFilter, setTrendOfficeFilter] = useState('all');
  const [trendCounterFilter, setTrendCounterFilter] = useState('all');

  const [printStatus, setPrintStatus] = useState('');
  const [copyStatus, setCopyStatus] = useState('');

  const initialStore = useMemo(() => {
    if (Array.isArray(initialRecords)) {
      return { ok: true, records: initialRecords, storageAvailable: true };
    }
    return loadStoredFeedbackRecords(storage);
  }, [initialRecords, storage]);

  const [records, setRecords] = useState(initialStore.records);
  const [storeReadError] = useState(initialStore.ok ? '' : initialStore.error || '');

  const [workflow, dispatch] = useReducer(
    feedbackWorkflowReducer,
    undefined,
    createInitialWorkflowState
  );

  const livePiiWarnings = useMemo(() => {
    const noteCheck = detectQueueFeedbackPII(barrierNote);
    const customOfficeCheck =
      officeId === 'other'
        ? detectQueueFeedbackPII(customOfficeName)
        : { hasSensitiveData: false, issues: [] };
    return [...new Set([...noteCheck.issues, ...customOfficeCheck.issues])];
  }, [barrierNote, customOfficeName, officeId]);

  const activeOfficialChannel = useMemo(
    () => getOfficialFeedbackChannel(officeId, customOfficeName),
    [officeId, customOfficeName]
  );

  const trends = useMemo(
    () =>
      computeAggregatedTrends(
        records,
        { officeId: trendOfficeFilter, serviceCounter: trendCounterFilter },
        MIN_PRIVACY_THRESHOLD
      ),
    [records, trendOfficeFilter, trendCounterFilter]
  );

  const markFieldChanged = () => {
    setPrintStatus('');
    setCopyStatus('');
    if (workflow.status !== FEEDBACK_WORKFLOW_STATES.EDITING) {
      dispatch({ type: 'FIELD_CHANGED' });
    }
  };

  const toggleAccessibilityIssue = (issueId) => {
    markFieldChanged();
    setAccessibilityIssues((current) => {
      if (issueId === 'none_observed') {
        return current.includes('none_observed') ? [] : ['none_observed'];
      }
      const withoutNone = current.filter((item) => item !== 'none_observed');
      return withoutNone.includes(issueId)
        ? withoutNone.filter((item) => item !== issueId)
        : [...withoutNone, issueId];
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setPrintStatus('');
    setCopyStatus('');
    dispatch({ type: 'SUBMIT_START' });

    const payload = {
      officeId,
      customOfficeName: officeId === 'other' ? customOfficeName : '',
      serviceCounter,
      visitDate,
      waitBand,
      tokenProcess,
      accessibilityIssues,
      barrierNote,
    };

    const validation = validateQueueFeedbackInput(payload);
    if (!validation.valid) {
      dispatch({
        type: 'SUBMIT_VALIDATION_FAILED',
        isPii: validation.isPii,
        errors: validation.errors,
        fieldErrors: validation.fieldErrors,
      });
      return;
    }

    const officialChannel = getOfficialFeedbackChannel(
      validation.sanitized.officeId,
      validation.sanitized.officeName
    );
    const printableNote = buildPrintableVisitNote(validation.sanitized, officialChannel);

    if (Array.isArray(initialRecords) && storage === undefined) {
      const next = [
        ...records,
        {
          officeId: validation.sanitized.officeId,
          officeName: validation.sanitized.officeName,
          serviceCounter: validation.sanitized.serviceCounter,
          visitMonth: validation.sanitized.visitMonth,
          waitBand: validation.sanitized.waitBand,
          tokenProcess: validation.sanitized.tokenProcess,
          accessibilityIssues: validation.sanitized.accessibilityIssues,
        },
      ];
      setRecords(next);
      dispatch({ type: 'SUBMIT_SUCCEEDED', printableNote, officialChannel });
      setBarrierNote('');
      return;
    }

    const saved = saveAnonymousFeedbackRecord(validation.sanitized, storage);
    if (!saved.ok) {
      dispatch({
        type: 'SUBMIT_STORAGE_FAILED',
        error: saved.error,
        printableNote,
        officialChannel,
      });
      return;
    }

    setRecords(saved.records);
    dispatch({ type: 'SUBMIT_SUCCEEDED', printableNote, officialChannel });
    setBarrierNote('');
  };

  const handleReset = () => {
    setAccessibilityIssues([]);
    setBarrierNote('');
    setPrintStatus('');
    setCopyStatus('');
    dispatch({ type: 'RESET' });
  };

  const handlePrintNote = () => {
    setPrintStatus('');
    try {
      if (typeof window !== 'undefined' && typeof window.print === 'function') {
        window.print();
        setPrintStatus('Print dialog opened for your anonymous visit note.');
        return;
      }
    } catch {
      // Fall through to manual print guidance
    }
    setPrintStatus(
      'Automatic print is unavailable in this browser. Use Ctrl+P (or Cmd+P) or download the text note.'
    );
  };

  const handleCopyNote = async () => {
    if (!workflow.submittedNote?.plainText) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(workflow.submittedNote.plainText);
        setCopyStatus('Anonymous visit note copied to clipboard.');
        return;
      }
    } catch {
      // Fall through to fallback guidance
    }
    setCopyStatus('Clipboard access unavailable. Use the Download note button instead.');
  };

  const handleDownloadNote = () => {
    if (!workflow.submittedNote?.plainText || typeof Blob === 'undefined') return;
    const blob = new Blob([workflow.submittedNote.plainText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `anonymous-queue-visit-note-${workflow.submittedNote.visitDate}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const displayedNote = workflow.submittedNote;
  const displayedChannel = workflow.officialChannel || activeOfficialChannel;

  return (
    <main className="qtf-page" aria-labelledby="qtf-page-title">
      <header className="qtf-header qtf-no-print">
        <p className="qtf-eyebrow">Anonymous Queue Fairness &amp; Accessibility Tool</p>
        <h1 id="qtf-page-title" className="qtf-title">
          Government Office Queue Token Fairness &amp; Accessibility Feedback
        </h1>
        <p className="qtf-subtitle">
          Document queue wait bands, token-handling barriers, and accessibility gaps anonymously. No login,
          name, face photo, or token number is required.
        </p>
      </header>

      <div role="note" className="qtf-privacy-banner qtf-no-print">
        <ShieldCheck size={20} aria-hidden="true" style={{ flexShrink: 0, marginTop: '0.1rem' }} />
        <div>
          <strong>Privacy Boundary:</strong> {PRIVACY_BOUNDARY_NOTICE}
        </div>
      </div>

      {storeReadError && (
        <div role="alert" className="qtf-alert-warning qtf-no-print" style={{ marginBottom: '1rem' }}>
          {storeReadError}
        </div>
      )}

      <div className="qtf-layout-grid">
        <section className="qtf-card qtf-no-print" aria-labelledby="qtf-form-heading">
          <h2 id="qtf-form-heading">Submit Anonymous Queue &amp; Accessibility Feedback</h2>
          <p className="qtf-help" style={{ marginBottom: '1rem' }}>
            All submissions are anonymous. Exact dates and optional notes stay on your printable visit note and
            are omitted from shared aggregate trends.
          </p>

          {livePiiWarnings.length > 0 && (
            <div role="alert" className="qtf-alert-error" style={{ marginBottom: '1rem' }}>
              <AlertTriangle size={16} aria-hidden="true" style={{ verticalAlign: 'text-bottom', marginRight: '0.35rem' }} />
              <strong>Personal details or token number detected:</strong> {livePiiWarnings.join(' ')}
            </div>
          )}

          {workflow.errors.length > 0 && (
            <div role="alert" aria-live="assertive" className="qtf-alert-error" style={{ marginBottom: '1rem' }}>
              <strong>Could not submit feedback:</strong>
              <ul style={{ margin: '0.4rem 0 0', paddingLeft: '1.2rem' }}>
                {workflow.errors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {workflow.status === FEEDBACK_WORKFLOW_STATES.SUBMITTED && (
            <div role="status" aria-live="polite" className="qtf-alert-status" style={{ marginBottom: '1rem' }}>
              Anonymous queue feedback recorded. Your printable visit note and official feedback channels are ready.
            </div>
          )}

          {workflow.status === FEEDBACK_WORKFLOW_STATES.STORAGE_ERROR && workflow.storageWarning && (
            <div role="alert" aria-live="polite" className="qtf-alert-warning" style={{ marginBottom: '1rem' }}>
              {workflow.storageWarning}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="qtf-form" aria-label="Anonymous queue feedback form">
            <div className="qtf-field">
              <label htmlFor="qtf-office">Public Office *</label>
              <select
                id="qtf-office"
                value={officeId}
                onChange={(e) => {
                  markFieldChanged();
                  setOfficeId(e.target.value);
                }}
                aria-invalid={Boolean(workflow.fieldErrors.officeId)}
                aria-describedby={workflow.fieldErrors.officeId ? 'qtf-office-error' : undefined}
              >
                {CIVIC_OFFICES.map((office) => (
                  <option key={office.id} value={office.id}>
                    {office.name} ({office.district}, {office.state})
                  </option>
                ))}
                <option value="other">Other public office (not listed above)</option>
              </select>
              {workflow.fieldErrors.officeId && (
                <p id="qtf-office-error" className="qtf-field-error">
                  {workflow.fieldErrors.officeId}
                </p>
              )}
            </div>

            {officeId === 'other' && (
              <div className="qtf-field">
                <label htmlFor="qtf-custom-office">Public Office Name &amp; City *</label>
                <input
                  id="qtf-custom-office"
                  type="text"
                  maxLength={MAX_CUSTOM_OFFICE_LENGTH}
                  value={customOfficeName}
                  onChange={(e) => {
                    markFieldChanged();
                    setCustomOfficeName(e.target.value);
                  }}
                  placeholder="e.g. Municipal Ward Office, Zone 3"
                  aria-invalid={Boolean(workflow.fieldErrors.customOfficeName)}
                  aria-describedby={
                    workflow.fieldErrors.customOfficeName ? 'qtf-custom-office-error' : undefined
                  }
                />
                {workflow.fieldErrors.customOfficeName && (
                  <p id="qtf-custom-office-error" className="qtf-field-error">
                    {workflow.fieldErrors.customOfficeName}
                  </p>
                )}
              </div>
            )}

            <div className="qtf-field-row">
              <div className="qtf-field">
                <label htmlFor="qtf-counter">Service Counter *</label>
                <select
                  id="qtf-counter"
                  value={serviceCounter}
                  onChange={(e) => {
                    markFieldChanged();
                    setServiceCounter(e.target.value);
                  }}
                  aria-invalid={Boolean(workflow.fieldErrors.serviceCounter)}
                >
                  {QUEUE_SERVICE_COUNTERS.map((counter) => (
                    <option key={counter.id} value={counter.id}>
                      {counter.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="qtf-field">
                <label htmlFor="qtf-visit-date">Visit Date *</label>
                <input
                  id="qtf-visit-date"
                  type="date"
                  max={getTodayIsoDate()}
                  value={visitDate}
                  onChange={(e) => {
                    markFieldChanged();
                    setVisitDate(e.target.value);
                  }}
                  aria-invalid={Boolean(workflow.fieldErrors.visitDate)}
                  aria-describedby={workflow.fieldErrors.visitDate ? 'qtf-visit-date-error' : undefined}
                />
                {workflow.fieldErrors.visitDate && (
                  <p id="qtf-visit-date-error" className="qtf-field-error">
                    {workflow.fieldErrors.visitDate}
                  </p>
                )}
              </div>
            </div>

            <div className="qtf-field-row">
              <div className="qtf-field">
                <label htmlFor="qtf-wait-band">Approximate Wait Band *</label>
                <select
                  id="qtf-wait-band"
                  value={waitBand}
                  onChange={(e) => {
                    markFieldChanged();
                    setWaitBand(e.target.value);
                  }}
                  aria-invalid={Boolean(workflow.fieldErrors.waitBand)}
                >
                  {WAIT_BANDS.map((band) => (
                    <option key={band.id} value={band.id}>
                      {band.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="qtf-field">
                <label htmlFor="qtf-token-process">Token &amp; Queue Process *</label>
                <select
                  id="qtf-token-process"
                  value={tokenProcess}
                  onChange={(e) => {
                    markFieldChanged();
                    setTokenProcess(e.target.value);
                  }}
                  aria-invalid={Boolean(workflow.fieldErrors.tokenProcess)}
                >
                  {TOKEN_PROCESS_OPTIONS.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <fieldset className="qtf-fieldset">
              <legend>Accessibility Issues Observed *</legend>
              <p className="qtf-help">
                Select all barriers experienced during the wait, or choose &ldquo;No accessibility barriers observed&rdquo;.
              </p>
              <div className="qtf-checkbox-list">
                {ACCESSIBILITY_BARRIERS.map((barrier) => (
                  <label key={barrier.id} className="qtf-checkbox-label">
                    <input
                      type="checkbox"
                      checked={accessibilityIssues.includes(barrier.id)}
                      onChange={() => toggleAccessibilityIssue(barrier.id)}
                    />
                    <span>{barrier.label}</span>
                  </label>
                ))}
              </div>
              {workflow.fieldErrors.accessibilityIssues && (
                <p className="qtf-field-error" style={{ marginTop: '0.45rem' }}>
                  {workflow.fieldErrors.accessibilityIssues}
                </p>
              )}
            </fieldset>

            <div className="qtf-field">
              <label htmlFor="qtf-barrier-note">
                Optional Barrier Note (no names, phones, or token numbers)
              </label>
              <textarea
                id="qtf-barrier-note"
                maxLength={MAX_BARRIER_NOTE_LENGTH}
                value={barrierNote}
                onChange={(e) => {
                  markFieldChanged();
                  setBarrierNote(e.target.value);
                }}
                placeholder="e.g. Ground-floor seating was full and announcements were not audible outside the hall."
                aria-invalid={Boolean(workflow.fieldErrors.barrierNote)}
                aria-describedby="qtf-note-help"
              />
              <p id="qtf-note-help" className="qtf-help">
                {barrierNote.length}/{MAX_BARRIER_NOTE_LENGTH} characters. Do not include token numbers or personal details.
              </p>
              {workflow.fieldErrors.barrierNote && (
                <p className="qtf-field-error">{workflow.fieldErrors.barrierNote}</p>
              )}
            </div>

            <div className="qtf-actions">
              <button
                type="submit"
                className="qtf-btn qtf-btn-primary"
                disabled={workflow.status === FEEDBACK_WORKFLOW_STATES.SUBMITTING}
              >
                Submit Anonymously &amp; Create Visit Note
              </button>
              <button type="button" className="qtf-btn qtf-btn-secondary" onClick={handleReset}>
                Clear Form
              </button>
            </div>
          </form>
        </section>

        <div className="qtf-stack">
          <section className="qtf-card" aria-labelledby="qtf-note-heading">
            <h2 id="qtf-note-heading">Printable Visit Note</h2>
            {!displayedNote ? (
              <p className="qtf-help">
                Submit the anonymous form to generate a printable visit note summarizing the office, counter,
                wait band, token process, and accessibility barriers without personal details.
              </p>
            ) : (
              <>
                <article className="qtf-printable-note" aria-label="Printable anonymous visit note">
                  <h3 style={{ marginTop: 0, marginBottom: '0.35rem', fontSize: '1.05rem' }}>
                    {displayedNote.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: '#334155' }}>
                    Anonymous visit record — no names, photos/faces, contact numbers, or token numbers included.
                  </p>
                  <dl className="qtf-note-dl">
                    <div>
                      <dt>Office</dt>
                      <dd>
                        {displayedNote.officeName} ({displayedNote.jurisdiction})
                      </dd>
                    </div>
                    <div>
                      <dt>Service Counter</dt>
                      <dd>{displayedNote.counterLabel}</dd>
                    </div>
                    <div>
                      <dt>Visit Date</dt>
                      <dd>{displayedNote.visitDate}</dd>
                    </div>
                    <div>
                      <dt>Approximate Wait Band</dt>
                      <dd>{displayedNote.waitLabel}</dd>
                    </div>
                    <div>
                      <dt>Token Process</dt>
                      <dd>{displayedNote.tokenLabel}</dd>
                    </div>
                    <div>
                      <dt>Accessibility Barriers</dt>
                      <dd>
                        <ul style={{ margin: '0.2rem 0 0', paddingLeft: '1.1rem' }}>
                          {displayedNote.barrierLabels.map((label) => (
                            <li key={label}>{label}</li>
                          ))}
                        </ul>
                      </dd>
                    </div>
                    {displayedNote.barrierNote && (
                      <div>
                        <dt>Additional Barrier Note</dt>
                        <dd>{displayedNote.barrierNote}</dd>
                      </div>
                    )}
                    <div>
                      <dt>Official Feedback Channel</dt>
                      <dd>
                        Helpline: {displayedNote.officialChannel.helpline}
                        {displayedNote.officialChannel.portalUrl
                          ? ` | Portal: ${displayedNote.officialChannel.portalUrl}`
                          : ''}
                      </dd>
                    </div>
                  </dl>
                </article>

                <div className="qtf-actions qtf-no-print" style={{ marginTop: '0.9rem' }}>
                  <button type="button" className="qtf-btn qtf-btn-primary" onClick={handlePrintNote}>
                    <Printer size={16} aria-hidden="true" />
                    Print Visit Note
                  </button>
                  <button type="button" className="qtf-btn qtf-btn-secondary" onClick={handleCopyNote}>
                    <Copy size={16} aria-hidden="true" />
                    Copy Note
                  </button>
                  <button type="button" className="qtf-btn qtf-btn-secondary" onClick={handleDownloadNote}>
                    <Download size={16} aria-hidden="true" />
                    Download .txt
                  </button>
                </div>

                {(printStatus || copyStatus) && (
                  <p role="status" aria-live="polite" className="qtf-help qtf-no-print" style={{ marginTop: '0.6rem' }}>
                    {printStatus || copyStatus}
                  </p>
                )}
              </>
            )}
          </section>

          <section className="qtf-card qtf-no-print" aria-labelledby="qtf-channel-heading">
            <h2 id="qtf-channel-heading">Official Feedback Channels</h2>
            <p className="qtf-help">
              Use official government channels below to file formal complaints or accessibility requests.
              Civic Help Setu is independent and does not forward submissions directly to offices.
            </p>
            <ul className="qtf-channel-list">
              <li className="qtf-channel-item">
                <strong>{displayedChannel.officeName}</strong> ({displayedChannel.jurisdiction})
                <br />
                <span>Helpline: {displayedChannel.helpline}</span>
                {' · '}
                <span>Phone: {displayedChannel.officePhone}</span>
                <br />
                <span>Hours: {displayedChannel.officeHours}</span>
                {safeHttpUrl(displayedChannel.portalUrl) && (
                  <>
                    <br />
                    <a
                      href={safeHttpUrl(displayedChannel.portalUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="qtf-channel-link"
                    >
                      Official Office Portal <ExternalLink size={13} aria-hidden="true" />
                    </a>
                  </>
                )}
              </li>
              {displayedChannel.nationalChannels.map((channel) => (
                <li key={channel.id} className="qtf-channel-item">
                  <strong>{channel.name}</strong>
                  <p className="qtf-help" style={{ marginTop: '0.2rem', marginBottom: '0.3rem' }}>
                    {channel.scope}
                  </p>
                  {safeHttpUrl(channel.url) && (
                    <a
                      href={safeHttpUrl(channel.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="qtf-channel-link"
                    >
                      {channel.url} <ExternalLink size={13} aria-hidden="true" />
                    </a>
                  )}
                </li>
              ))}
            </ul>
            <p className="qtf-help" style={{ marginTop: '0.75rem' }}>
              Directory verification: {displayedChannel.sourceAttribution}
            </p>
          </section>
        </div>
      </div>

      <section
        className="qtf-card qtf-no-print"
        aria-labelledby="qtf-trends-heading"
        style={{ marginTop: '1.5rem' }}
      >
        <h2 id="qtf-trends-heading">Aggregated Queue &amp; Accessibility Trends</h2>
        <p className="qtf-help" style={{ marginBottom: '1rem' }}>
          Minimum privacy threshold: <strong>{MIN_PRIVACY_THRESHOLD} anonymous reports</strong> required per
          view before any pattern is shown. Individual visits, dates, and notes are never displayed.
        </p>

        <div className="qtf-field-row" style={{ marginBottom: '1rem' }}>
          <div className="qtf-field">
            <label htmlFor="qtf-trend-office">Filter Trends by Office</label>
            <select
              id="qtf-trend-office"
              value={trendOfficeFilter}
              onChange={(e) => setTrendOfficeFilter(e.target.value)}
            >
              <option value="all">All Public Offices</option>
              {CIVIC_OFFICES.map((office) => (
                <option key={office.id} value={office.id}>
                  {office.name}
                </option>
              ))}
              <option value="other">Other unlisted offices</option>
            </select>
          </div>

          <div className="qtf-field">
            <label htmlFor="qtf-trend-counter">Filter Trends by Counter</label>
            <select
              id="qtf-trend-counter"
              value={trendCounterFilter}
              onChange={(e) => setTrendCounterFilter(e.target.value)}
            >
              <option value="all">All Service Counters</option>
              {QUEUE_SERVICE_COUNTERS.map((counter) => (
                <option key={counter.id} value={counter.id}>
                  {counter.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div role="status" aria-live="polite">
          {trends.visibilityState !== AGGREGATE_VISIBILITY_STATES.VISIBLE ? (
            <div className="qtf-alert-warning">
              <strong>Privacy Threshold Not Met ({trends.reportCountDisplay}):</strong> {trends.notice}
            </div>
          ) : (
            <div>
              <p className="qtf-alert-status" style={{ marginBottom: '1rem' }}>
                {trends.notice}
              </p>
              <div className="qtf-docs-grid" style={{ marginTop: 0 }}>
                <div>
                  <h3 style={{ fontSize: '1rem', marginTop: 0 }}>Approximate Wait Bands</h3>
                  <ul className="qtf-trend-bars">
                    {trends.waitBandBreakdown.map((item) => (
                      <li key={item.id} className="qtf-trend-row">
                        <div className="qtf-trend-meta">
                          <span>{item.label}</span>
                          <strong>
                            {item.count} ({item.percentage}%)
                          </strong>
                        </div>
                        <div className="qtf-trend-track" aria-hidden="true">
                          <div className="qtf-trend-fill" style={{ width: `${item.percentage}%` }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 style={{ fontSize: '1rem', marginTop: 0 }}>Token &amp; Queue Processes</h3>
                  <ul className="qtf-trend-bars">
                    {trends.tokenProcessBreakdown.map((item) => (
                      <li key={item.id} className="qtf-trend-row">
                        <div className="qtf-trend-meta">
                          <span>{item.label}</span>
                          <strong>
                            {item.count} ({item.percentage}%)
                          </strong>
                        </div>
                        <div className="qtf-trend-track" aria-hidden="true">
                          <div className="qtf-trend-fill" style={{ width: `${item.percentage}%` }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 style={{ fontSize: '1rem', marginTop: 0 }}>Reported Accessibility Issues</h3>
                  <ul className="qtf-trend-bars">
                    {trends.barrierBreakdown.map((item) => (
                      <li key={item.id} className="qtf-trend-row">
                        <div className="qtf-trend-meta">
                          <span>{item.label}</span>
                          <strong>
                            {item.count} ({item.percentage}%)
                          </strong>
                        </div>
                        <div className="qtf-trend-track" aria-hidden="true">
                          <div className="qtf-trend-fill" style={{ width: `${item.percentage}%` }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="qtf-docs-grid qtf-no-print" aria-label="Data sources, privacy boundaries, and failure states">
        <article className="qtf-card">
          <h2>Data Sources</h2>
          <p className="qtf-help">
            Office metadata, helplines, and official portal URLs come from the curated Civic Help Setu office
            directory. Queue fairness and accessibility entries are anonymous, user-provided observations stored
            locally in your browser.
          </p>
        </article>
        <article className="qtf-card">
          <h2>Privacy Boundaries</h2>
          <p className="qtf-help">
            No account, name, photo, phone, Aadhaar/PAN, or token number is collected or accepted. Shared trend
            storage drops exact visit dates and free-text notes, and hides counts/breakdowns below {MIN_PRIVACY_THRESHOLD}{' '}
            reports.
          </p>
        </article>
        <article className="qtf-card">
          <h2>Failure States</h2>
          <p className="qtf-help">
            PII or token numbers are blocked before saving; unreadable or full browser storage still builds your
            printable visit note; and unavailable print/clipboard APIs offer text download and keyboard shortcuts.
          </p>
        </article>
      </section>
    </main>
  );
}
