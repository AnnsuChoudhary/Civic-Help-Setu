import { useMemo, useState } from 'react';
import './pension-payment-recovery-workspace.css';
import { classifyPaymentProblem, validatePrivateNote } from './pension-payment-recovery-decision-rules.js';
import { findRecoveryScenarios } from './pension-payment-recovery-scenarios.js';

const STAGES = [
  { id: 'bank', title: 'Bank or channel trace', detail: 'Ask the bank or payment operator whether an instruction arrived, whether it was credited, and whether a return reason is available.' },
  { id: 'pension', title: 'Pension authority check', detail: 'Ask the pension disbursing authority whether a payment instruction was issued and whether the beneficiary record requires review.' },
  { id: 'change', title: 'Payment channel change', detail: 'Confirm the scheme-specific change procedure, accepted proof and verification method before submitting any change.' },
  { id: 'followup', title: 'Acknowledgement and escalation', detail: 'Keep complaint references, dates and official responses. Escalate through the authority’s published grievance route.' }
];

const ISSUE_HINTS = {
  'Account closed': 'Bank-side account status first; then ask the pension authority for the official destination-change procedure.',
  'Account dormant or inoperative': 'Ask the bank about reactivation requirements. Do not assume the pension authority can reactivate the account.',
  'Transaction returned': 'Request the return code or trace result from the bank/payment channel before contacting the pension authority.',
  'Payment reversed': 'Ask for the reversal reference and reason. Keep the bank-side and pension-side enquiries separate.',
  'Payment not credited': 'Ask whether a payment instruction was issued and whether the bank can trace it.',
  'Payment channel change': 'Check the current scheme rules and official verification steps before changing the destination.'
};

function safeDownload(content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'pension-payment-recovery-checklist.txt';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export default function PensionPaymentRecoveryWorkspace({ guide }) {
  const [issue, setIssue] = useState('Payment not credited');
  const [channel, setChannel] = useState('Bank account');
  const [scheme, setScheme] = useState('');
  const [reference, setReference] = useState('');
  const [noticed, setNoticed] = useState('');
  const [notes, setNotes] = useState('');
  const [completed, setCompleted] = useState([]);
  const [expanded, setExpanded] = useState('bank');
  const [events, setEvents] = useState([]);
  const [showExport, setShowExport] = useState(false);
  const [message, setMessage] = useState('');
  const [scenarioQuery, setScenarioQuery] = useState('');

  const progress = Math.round((completed.length / STAGES.length) * 100);
  const decision = useMemo(() => classifyPaymentProblem(issue), [issue]);
  const noteReview = useMemo(() => validatePrivateNote(notes), [notes]);
  const matchingScenarios = useMemo(() => findRecoveryScenarios(scenarioQuery).slice(0, 12), [scenarioQuery]);
  const plan = useMemo(() => [
    guide.title,
    '',
    'Scheme: ' + (scheme.trim() || 'Not supplied'),
    'Issue: ' + issue,
    'Payment channel: ' + channel,
    'Date first noticed: ' + (noticed || 'Not supplied'),
    'Masked reference: ' + (reference.trim() || 'Not supplied'),
    '',
    'Preparation stages:',
    ...STAGES.map((stage) => (completed.includes(stage.id) ? '[x] ' : '[ ] ') + stage.title),
    '',
    'Private notes: ' + (notes.trim() || 'None'),
    '',
    'This is a local preparation record only. It is not submitted to a bank or government authority and does not confirm pension eligibility or payment status.'
  ].join('\n'), [guide.title, scheme, issue, channel, noticed, reference, completed, notes]);

  function toggleStage(id) {
    setCompleted((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
    setEvents((current) => [{ id, at: new Date().toISOString(), action: completed.includes(id) ? 'Reopened' : 'Marked prepared' }, ...current]);
  }

  function reset() {
    setIssue('Payment not credited');
    setChannel('Bank account');
    setScheme('');
    setReference('');
    setNoticed('');
    setNotes('');
    setCompleted([]);
    setEvents([]);
    setShowExport(false);
    setMessage('Planner cleared. No information was transmitted.');
  }

  function copyPlan() {
    if (!noteReview.safe) {
      setMessage('Remove sensitive financial or identity information before copying this note.');
      return;
    }
    if (!navigator.clipboard?.writeText) {
      setMessage('Clipboard is unavailable in this browser. Use the download option instead.');
      return;
    }
    navigator.clipboard.writeText(plan).then(
      () => setMessage('Preparation note copied. Review it before sharing.'),
      () => setMessage('Copy failed. Use the download option instead.')
    );
  }

  return (
    <main className="ppr-workspace">
      <section className="ppr-intro">
        <div>
          <span className="ppr-eyebrow">Payment recovery workspace</span>
          <h2>{guide.title}</h2>
          <p>Work out which organisation needs to act, prepare the right questions and keep a private record of follow-up.</p>
        </div>
        <div className="ppr-progress" aria-label={progress + '% complete'}>
          <strong>{progress}%</strong><span>prepared</span>
          <div className="ppr-progress-track"><span style={{ width: progress + '%' }} /></div>
        </div>
      </section>

      <section className="ppr-safety" role="note">
        <strong>Protect your pension and bank details.</strong>
        <span>Never enter an OTP, PIN, password, full account number, card number or banking login. This planner runs locally and does not submit a claim.</span>
      </section>

      <section className="ppr-card">
        <div className="ppr-section-heading"><div><span className="ppr-step">01</span><h3>Describe the payment issue</h3></div><span className="ppr-private">Session only</span></div>
        <div className="ppr-form-grid">
          <label>Scheme or department
            <input value={scheme} maxLength={100} onChange={(event) => setScheme(event.target.value)} placeholder="Name only; no beneficiary ID" />
          </label>
          <label>What happened?
            <select value={issue} onChange={(event) => setIssue(event.target.value)}>
              {Object.keys(ISSUE_HINTS).map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>Payment channel
            <select value={channel} onChange={(event) => setChannel(event.target.value)}>
              {['Bank account', 'Post office', 'Direct benefit transfer', 'Other / not sure'].map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>Date first noticed
            <input type="date" value={noticed} onChange={(event) => setNoticed(event.target.value)} />
          </label>
          <label className="ppr-full">Masked acknowledgement or reference
            <input value={reference} maxLength={24} onChange={(event) => setReference(event.target.value)} placeholder="Optional; enter only a partial reference" />
            <small>Do not enter a full account number, Aadhaar number or other identity number.</small>
          </label>
        </div>
        <div className="ppr-guidance" role="status"><strong>Suggested first step</strong><p>{ISSUE_HINTS[issue]}</p></div>
        <div className="ppr-decision"><h4>Suggested responsibility hand-off</h4><p><strong>First contact:</strong> {decision.firstContact}</p><p><strong>Next contact:</strong> {decision.nextContact}</p><p><strong>Classification:</strong> {decision.classification}</p><ul>{decision.questions.map((question) => <li key={question}>{question}</li>)}</ul><p className="ppr-muted">Confirm responsibility through current official channels. This is not a payment-status determination.</p></div>
      </section>

      <section className="ppr-card">
        <div className="ppr-section-heading"><div><span className="ppr-step">02</span><h3>Follow the correct hand-off</h3></div><span className="ppr-private">Interactive checklist</span></div>
        <p className="ppr-muted">Bank-side remedies and pension-authority responsibilities are different. Complete each stage only after checking the official channel.</p>
        <div className="ppr-stage-list">
          {STAGES.map((stage, index) => {
            const done = completed.includes(stage.id);
            const open = expanded === stage.id;
            return <article className={'ppr-stage' + (done ? ' is-done' : '')} key={stage.id}>
              <button className="ppr-stage-toggle" type="button" aria-expanded={open} onClick={() => setExpanded(open ? '' : stage.id)}>
                <span className="ppr-stage-number">{done ? '✓' : '0' + (index + 1)}</span>
                <span className="ppr-stage-title">{stage.title}</span>
                <span className="ppr-chevron" aria-hidden="true">{open ? '−' : '+'}</span>
              </button>
              {open && <div className="ppr-stage-body"><p>{stage.detail}</p><label className="ppr-check"><input type="checkbox" checked={done} onChange={() => toggleStage(stage.id)} /> I have prepared or verified this step</label></div>}
            </article>;
          })}
        </div>
      </section>

      <section className="ppr-card">
        <div className="ppr-section-heading"><div><span className="ppr-step">03</span><h3>Keep a factual follow-up note</h3></div></div>
        <label className="ppr-notes-label">Private notes
          <textarea value={notes} maxLength={1200} onChange={(event) => setNotes(event.target.value)} placeholder="Record dates, office names and responses. Avoid sensitive identifiers." />
        </label>
        {!noteReview.safe && <p className="ppr-privacy-warning" role="alert">Remove possible sensitive financial or identity information before copying this note.</p>}
        <div className="ppr-actions">
          <button type="button" onClick={() => setShowExport((value) => !value)}>{showExport ? 'Hide preparation note' : 'Preview preparation note'}</button>
          <button type="button" className="ppr-secondary" onClick={copyPlan}>Copy note</button>
          <button type="button" className="ppr-secondary" onClick={() => safeDownload(plan)}>Download</button>
          <button type="button" className="ppr-quiet" onClick={reset}>Reset</button>
        </div>
        {showExport && <pre className="ppr-preview">{plan}</pre>}
        <p className="ppr-status" role="status" aria-live="polite">{message || 'Your entries remain in this page session unless you choose to copy or download them.'}</p>
      </section>

      <section className="ppr-card ppr-scenarios">
        <div className="ppr-section-heading"><div><span className="ppr-step">04</span><h3>Common recovery scenarios</h3></div></div>
        {guide.scenarios?.map((scenario) => <details key={scenario.title}><summary>{scenario.title}</summary><p>{scenario.detail}</p></details>)}
      </section>

      <section className="ppr-card ppr-scenarios">
        <div className="ppr-section-heading"><div><span className="ppr-step">05</span><h3>Search the recovery scenario library</h3></div></div>
        <label className="ppr-notes-label">Search by symptom or situation
          <input value={scenarioQuery} maxLength={80} onChange={(event) => setScenarioQuery(event.target.value)} placeholder="Try returned payment, dormant account or verification" />
        </label>
        <p className="ppr-muted" aria-live="polite">Showing {matchingScenarios.length} matching preparation scenarios (up to 12).</p>
        <div className="ppr-scenario-results">{matchingScenarios.map((scenario) => <article key={scenario.id}>
          <h4>{scenario.title}</h4>
          <p>{scenario.firstCheck}</p>
          <p><strong>First contact:</strong> {scenario.firstResponsible}</p>
          <p><strong>Ask:</strong> {scenario.questionToAsk}</p>
          <p><strong>Keep privately:</strong> {scenario.privateRecordToKeep}</p>
          <p className="ppr-muted">{scenario.privacyAndFraudSafeguard}</p>
        </article>)}</div>
      </section>

      <section className="ppr-card ppr-timeline">
        <h3>Local preparation activity</h3>
        {events.length ? <ol>{events.map((event, index) => <li key={event.id + '-' + index}><strong>{event.action}</strong><span>{STAGES.find((stage) => stage.id === event.id)?.title}</span><time>{new Date(event.at).toLocaleString()}</time></li>)}</ol> : <p className="ppr-muted">Your checklist activity will appear here. Nothing is sent to an authority.</p>}
      </section>
    </main>
  );
}
