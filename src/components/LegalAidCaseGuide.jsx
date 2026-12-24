import { useState } from 'react';
import {
  addGuideEvent, CATEGORY_SECTIONS, exportGuideTimeline, findLegalAidRoute,
  GUIDE_OFFICES, GUIDE_SOURCES, TIMELINE_TYPES,
} from '../services/legalAidCaseGuide';
import { INDIAN_STATES_AND_UTS } from '../data/jurisdictions';
import { legalAidCopy } from './legalAidGuideCopy';
import './LegalAidCaseGuide.css';

const levels = ['district', 'state', 'taluk', 'high', 'supreme'];

function SourceLink({ source, copy }) {
  const item = GUIDE_SOURCES[source];
  return <span className="lag-source">
    <a href={item.url}>{item.title} · {item.authority}</a> · {copy.checked} {item.checked}
  </span>;
}

function downloadTimeline(events) {
  const url = URL.createObjectURL(new Blob([exportGuideTimeline(events)], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'private-legal-aid-timeline.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function LegalAidCaseGuide({ language = 'en' }) {
  const copy = legalAidCopy(language);
  const [state, setState] = useState('');
  const [district, setDistrict] = useState('');
  const [level, setLevel] = useState('district');
  const [checked, setChecked] = useState([]);
  const [type, setType] = useState('applied');
  const [date, setDate] = useState('');
  const [events, setEvents] = useState([]);
  const [error, setError] = useState('');
  const route = findLegalAidRoute({ state, district, level });
  const districts = Object.keys(GUIDE_OFFICES[state]?.districts || {});

  function addEvent(event) {
    event.preventDefault();
    const result = addGuideEvent(events, type, date);
    if (!result.ok) { setError(copy.invalid); return; }
    setEvents(result.events);
    setDate('');
    setError('');
  }

  return <div className="legal-aid-case-guide" lang={language}>
    <h2>{copy.title}</h2>
    <p>{copy.intro}</p>
    <section>
      <h3>{copy.rules}</h3>
      <p>{copy.ruleNote}</p>
      <ul>{CATEGORY_SECTIONS.map(([section], index) => <li key={section}>12({section}) · {copy.categories[index]}</li>)}</ul>
      <SourceLink source="act" copy={copy} />
    </section>
    <section>
      <h3>{copy.route}</h3>
      <div className="lag-fields">
        <label>{copy.state}
          <select value={state} onChange={e => { setState(e.target.value); setDistrict(''); }}>
            <option value="">{copy.choose}</option>
            {INDIAN_STATES_AND_UTS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label>{copy.level}
          <select value={level} onChange={e => setLevel(e.target.value)}>
            {levels.map((v, i) => <option key={v} value={v}>{copy.levels[i]}</option>)}
          </select>
        </label>
        {state && level === 'district' && <label>{copy.district}
          <select value={district} onChange={e => setDistrict(e.target.value)}>
            <option value="">{copy.otherDistrict}</option>
            {districts.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>}
      </div>
      <div className="lag-route" role="status">
        <p>{copy.routes[route.kind]}</p>
        {route.phone && <p>{copy.call}: {route.phone}</p>}
        <SourceLink source={route.source} copy={copy} />
      </div>
      <p>{copy.national}: <a href="tel:15100">15100</a> · <SourceLink source="faq" copy={copy} /></p>
      <p>{copy.fallback}</p>
    </section>
    <section>
      <h3>{copy.prepare}</h3>
      {copy.steps.map((step, i) => <label className="lag-check" key={step}>
        <input type="checkbox" checked={checked.includes(i)} onChange={e => {
          const selected = e.target.checked;
          setChecked(old => selected ? [...old, i] : old.filter(n => n !== i));
        }} /> {step}
      </label>)}
      <SourceLink source="nalsa" copy={copy} />
    </section>
    <section>
      <h3>{copy.applyTitle}</h3>
      <p>{copy.applyText}</p>
      <SourceLink source="nalsa" copy={copy} /> · <SourceLink source="online" copy={copy} /> · <SourceLink source="faq" copy={copy} />
    </section>
    <section>
      <h3>{copy.timeline}</h3>
      <p>{copy.warning}</p>
      <form onSubmit={addEvent} className="lag-fields">
        <label>{copy.event}
          <select value={type} onChange={e => setType(e.target.value)}>
            {TIMELINE_TYPES.map((v, i) => <option key={v} value={v}>{copy.events[i]}</option>)}
          </select>
        </label>
        <label>{copy.date}<input type="date" required value={date} onChange={e => setDate(e.target.value)} /></label>
        <button type="submit">{copy.add}</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {events.length ? <ol>{events.map(e => <li key={e.type + e.date}>
        {e.date} · {copy.events[TIMELINE_TYPES.indexOf(e.type)]}
      </li>)}</ol> : <p>{copy.noEvents}</p>}
      <div className="lag-actions">
        <button type="button" disabled={!events.length} onClick={() => downloadTimeline(events)}>{copy.export}</button>
        <button type="button" disabled={!events.length} onClick={() => { setEvents([]); setError(''); }}>{copy.clear}</button>
      </div>
    </section>
    <section>
      <h3>{copy.glossary}</h3>
      <ul>{copy.terms.map(term => <li key={term}>{term}</li>)}</ul>
      <SourceLink source="faq" copy={copy} />
    </section>
  </div>;
}
