import { useState } from 'react';
import { accounts, certificateAdvice, disclaimer, empty, initialRoute, issuance, referrals,
  services, steps, summary, verification } from './plan';
import './handoff.css';

function Choice({ label, options, value, onChange, disabled }) {
  return (
    <label>{label}
      <select className="input-field" value={value} disabled={disabled} onChange={event => onChange(event.target.value)}>
        {Object.entries(options).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select>
    </label>
  );
}

export default function CareerHandoff() {
  const [plan, setPlan] = useState(empty);
  const [message, setMessage] = useState('');
  const selected = Object.keys(plan.routes);

  function update(change) {
    setMessage('');
    setPlan({ ...plan, ...change });
  }

  function changeRoute(key, patch) {
    const routes = { ...plan.routes };
    if (patch) routes[key] = { ...routes[key], ...patch };
    else delete routes[key];
    update({ routes });
  }

  function download() {
    try {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([summary(plan)], { type: 'text/plain;charset=utf-8' }));
      link.download = 'career-handoff.txt';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      setMessage('Download requested. Keep your copy private.');
    } catch {
      setMessage('Download unavailable. Copy the summary from the preview.');
    }
  }

  return (
    <section className="card career-handoff" aria-labelledby="handoff-heading">
      <h2 id="handoff-heading">From internship to career services</h2>
      <p>{disclaimer}</p>
      <p>Track your own checks here. This page does not verify credentials, create profiles or send referrals.</p>
      <fieldset>
        <legend>1. Check your evidence</legend>
        <Choice label="Completion certificate" value={plan.certificate} options={issuance}
          onChange={certificate => update({ certificate, check: 'unchecked' })} />
        <Choice label="Certificate verification" value={plan.check} options={verification}
          disabled={plan.certificate !== 'issued'} onChange={check => update({ check })} />
        <p aria-live="polite">{certificateAdvice(plan)}</p>
        <label><input type="checkbox" checked={plan.letter} onChange={e => update({ letter: e.target.checked })} />
          I have an issuer-confirmed supervisor letter listing my tasks</label>
      </fieldset>
      <fieldset>
        <legend>2. Choose optional goals</legend>
        <p>Removing a goal clears its referral details.</p>
        {Object.entries(services).map(([key, service]) =>
          <label key={key}><input type="checkbox" checked={Boolean(plan.routes[key])}
            onChange={e => changeRoute(key, e.target.checked ? initialRoute : null)} /> {service.goal}</label>)}
      </fieldset>
      {selected.map(key => {
        const route = plan.routes[key];
        const service = services[key];
        return (
          <fieldset key={key}>
            <legend>{service.goal}</legend>
            <Choice label="Profile access" options={accounts} value={route.account}
              onChange={account => changeRoute(key, { account })} />
            <Choice label="Referral progress" options={referrals} value={route.referral}
              onChange={referral => changeRoute(key, { referral })} />
            <label><input type="checkbox" checked={route.unavailable}
              onChange={e => changeRoute(key, { unavailable: e.target.checked })} /> Official portal unavailable</label>
            <ul aria-live="polite">{steps(plan, key).map(step => <li key={step}>{step}</li>)}</ul>
            <a href={service.url} target="_blank" rel="noopener noreferrer">{service.name} (opens in new tab)</a>
          </fieldset>
        );
      })}
      <h3>3. Keep a portable summary</h3>
      <p>Selections clear on refresh. The summary excludes learning notes and contact details.
        Deleting the plan leaves downloaded copies and the separate learning record unchanged.</p>
      <details><summary>Preview or copy handoff summary</summary><p style={{ whiteSpace: 'pre-wrap' }}>{summary(plan)}</p></details>
      <div className="button-row">
        <button type="button" className="btn btn-primary" onClick={download}>Export handoff (.txt)</button>
        <button type="button" className="btn btn-secondary" onClick={() => {
          setPlan(empty);
          setMessage('Handoff plan deleted.');
        }}>Delete handoff plan</button>
      </div>
      <p role="status">{message}</p>
    </section>
  );
}
