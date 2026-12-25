import { useState } from 'react';
import { checked, findProviders, needs, regions, reportText, sourceStale, sources, steps } from './referrals';
import './referral.css';

export default function ReferralDirectory() {
  const [region, setRegion] = useState('Delhi');
  const [need, setNeed] = useState('');
  const [selected, setSelected] = useState('');
  const [done, setDone] = useState([]);
  const [stage, setStage] = useState('Preparing');
  const [report, setReport] = useState('');
  const [ack, setAck] = useState(false);
  const results = findProviders(region, need);
  const provider = results.find(item => item.id === selected);

  function reset() {
    setSelected(''); setDone([]); setStage('Preparing'); setReport(''); setAck(false);
  }

  return <section className="referral-directory" aria-labelledby="referral-heading">
    <h2 id="referral-heading">Community legal aid referrals</h2>
    <p>Choose a broad need and jurisdiction. Browsing requires no case narrative, name or documents.
      The authority decides eligibility and representation. This tool does not make appointments.</p>
    <aside>
      <strong>Immediate danger</strong>
      <p>For an emergency in India, contact local emergency services on 112 if safe to do so.
        <a href={sources.emergency} rel="noreferrer"> Ministry of Home Affairs guidance</a></p>
    </aside>
    <label>State or territory
      <select value={region} onChange={e => { setRegion(e.target.value); reset(); }}>
        {regions.map(item => <option key={item}>{item}</option>)}
      </select>
    </label>
    <label>Broad need
      <select value={need} onChange={e => { setNeed(e.target.value); reset(); }}>
        <option value="">All service types</option>
        {Object.entries(needs).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select>
    </label>
    <p role="status">{results.length} source-linked services. National services may direct you to a local office.</p>
    {region === 'Other or unsure' && <p>Local coverage is unverified. Ask NALSA to identify the appropriate authority.</p>}
    {results.length === 0 && <p>No verified listing for this combination. Use the <a href={sources.faq}>NALSA guidance</a> to find a suitable office.</p>}
    <ul className="referral-list">{results.map(item => <li key={item.id}>
      <h3>{item.name}</h3>
      <p>{item.region} · {item.needs.map(id => needs[id]).join(' / ')}</p>
      <p>{item.detail}</p>
      {item.contact && <p>Published helpline {item.contact}</p>}
      <p><a href={item.source} rel="noreferrer">Official source</a> · Checked {checked} {sourceStale(checked) && <strong>· Recheck with authority</strong>}</p>
      <button className="btn btn-secondary" onClick={() => { reset(); setSelected(item.id); }}>Prepare for {item.name}</button>
      <button className="btn btn-secondary" onClick={() => { setReport(item.id); setAck(false); }}>Report stale contact</button>
      {report === item.id && <div>
        <p>Review this message before sending it through the authority’s official channel. No report is sent here.</p>
        <label>Correction message<textarea readOnly value={reportText(item)} onFocus={e => e.target.select()} /></label>
        <label><input type="checkbox" checked={ack} onChange={e => setAck(e.target.checked)} /> I reviewed the message</label>
        {ack && <a href={item.source} rel="noreferrer">Open official source for contact instructions</a>}
      </div>}
    </li>)}</ul>
    <h3>Eligibility and service boundaries</h3>
    <p>NALSA explains Section 12 eligibility and legal advice options. Ask the authority to assess your circumstances.
      Mediation, counselling and general information have different purposes.
      <a href={sources.faq} rel="noreferrer"> NALSA FAQs</a> · Checked {checked}</p>
    {provider && <section aria-label="Appointment preparation">
      <h3>Prepare for {provider.name}</h3>
      <p>Keep documents with you. Ask which are needed before sharing them. For legal aid, prepare a list of relevant orders, notices or dates if available. For mediation, ask about suitability and safety first.</p>
      {steps.map((step, i) => <label key={step}>
        <input type="checkbox" checked={done.includes(i)} onChange={() => setDone(old =>
          old.includes(i) ? old.filter(n => n !== i) : [...old, i])} /> {step}
      </label>)}
      <label>Your private progress
        <select value={stage} onChange={e => setStage(e.target.value)}>
          {['Preparing', 'Referral requested', 'Acknowledged', 'Appointment confirmed by provider'].map(s => <option key={s}>{s}</option>)}
        </select>
      </label>
      <p role="status">Self-recorded status · {stage}. Only the provider can confirm an appointment.</p>
      <button className="btn btn-secondary" onClick={reset}>Clear preparation</button>
    </section>}
    <p>Selections stay in this page until you leave. No case details are collected or sent.</p>
  </section>;
}
