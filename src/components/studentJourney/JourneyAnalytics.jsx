import { useState } from 'react';
import { fields, signals, validReport } from './metrics';
import './journey.css';

const endpoint = '/api/student-journey';
const options = { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' };
const initial = { service: '', region: 'unspecified', stage: '', event: '', consent: false };

export default function JourneyAnalytics() {
  const [report, setReport] = useState(initial);
  const [rows, setRows] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const blocked = typeof navigator !== 'undefined' && navigator.globalPrivacyControl === true;

  function reset(text) {
    setReport(initial);
    setMessage(text);
  }

  async function request(send) {
    if (busy || (send && (blocked || !validReport(report)))) return;
    setBusy(true);
    setMessage('Working…');
    if (!send) setRows(null);
    try {
      const response = await fetch(endpoint, send ? {
        ...options, method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(report)
      } : options);
      if (!response.ok) throw new Error();
      if (send) {
        reset('Report counted. Sharing is off again.');
      } else {
        const data = await response.json();
        if (!Array.isArray(data.rows)) throw new Error();
        setRows(data.rows);
        setMessage(data.rows.length ? 'Weekly counts loaded.' : 'No groups meet the publication threshold.');
      }
    } catch {
      reset('Could not confirm the request. Check your connection. Nothing is queued.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card student-journey" aria-labelledby="journey-title">
      <h2 id="journey-title">Where do students get stuck?</h2>
      <p>Optional feedback. Choose one experience. No application details, cookies or student IDs are sent with this report.
        Only weekly counts are kept, expiring 28 days after the UTC week starts. A counted report cannot be individually removed.</p>
      {blocked ? <p>Sharing is off under Global Privacy Control.</p> : <>
        <label><input type="checkbox" checked={report.consent} disabled={busy}
          onChange={e => e.target.checked ? setReport({ ...initial, consent: true }) : reset('Sharing off. Draft cleared.')} />
          I agree to share one report when I press Send report</label>
        {report.consent && <fieldset disabled={busy}>
          <legend>Uncheck consent to opt out and clear selections</legend>
          {Object.entries(fields).map(([key, choices]) => (
            <label key={key}>
              {{ service: 'Benefit service', region: 'Broad region in India', stage: 'Journey stage', event: 'Experience' }[key]}
              <select value={report[key]} onChange={e => setReport({
                ...report, [key]: e.target.value, ...(key === 'stage' ? { event: '' } : {})
              })}>
                <option value="">Choose…</option>
                {Object.entries(choices).map(([value, label]) =>
                  value === 'waiting' && report.stage !== 'follow' ? null :
                    <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          ))}
          <button type="button" disabled={!validReport(report)} onClick={() => request(true)}>Send report</button>
        </fieldset>}
      </>}
      <h3>Possible bottlenecks</h3>
      <p>Last three completed weeks, starting Monday UTC. Each group needs 10 reports. Counts round down to multiples of five.
        Voluntary responses can be biased or repeated. They count reports, not students. Guide drop-off does not establish
        application abandonment. Office waits are self-reported and cannot establish official delays or eligibility.</p>
      <button type="button" disabled={busy} onClick={() => request(false)}>Load weekly counts</button>
      <p role="status">{message}</p>
      {rows?.length > 0 && <ul>{rows.map(({ service, region, stage, event, week, count }) =>
        <li key={[week, service, region, stage, event].join('|')}>
          <strong>{signals[event] || 'Guide activity'} · {count}+ reports</strong>
          <br />Week of {week} · {fields.service[service]} · {fields.region[region]} · {fields.stage[stage]} · {fields.event[event]}
        </li>)}</ul>}
    </section>
  );
}
