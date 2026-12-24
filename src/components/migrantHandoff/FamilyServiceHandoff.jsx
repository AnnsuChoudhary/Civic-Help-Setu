import { useState } from 'react';
import { correctionReasons, eventTypes, handoffServices, handoffSources, handoffSteps } from '../../data/familyServiceHandoff';
import { handoffText } from '../../data/familyServiceHandoffCopy';
import { addHandoffCorrection, addHandoffEvent, buildFamilyGraph, handoffSummary, initialHandoff, removeHandoffEvent, sourceFreshness } from '../../services/familyServiceHandoff';
import './familyHandoff.css';

function download(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url; link.download = name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function FamilyServiceHandoff({ origin, destination, language, state, onChange, consent, onToggleConsent }) {
  const t = handoffText(language);
  const today = new Date().toISOString().slice(0, 10);
  const service = state.service;
  const corridor = { origin, destination, service };
  const graph = buildFamilyGraph({ ...corridor, today, corrections: state.corrections });
  const [member, setMember] = useState('household');
  const [checkMember, setCheckMember] = useState('household');
  const [type, setType] = useState('planned');
  const [date, setDate] = useState(today);
  const [reference, setReference] = useState('');
  const [source, setSource] = useState('');
  const [reason, setReason] = useState('unclear');
  const [error, setError] = useState(false);
  const [notice, setNotice] = useState('');
  const matches = item => item.origin === origin && item.destination === destination && item.service === service;
  const steps = state.progress.filter(matches);
  const summary = handoffSummary({ ...corridor, state, steps, today });
  const valid = graph.status !== 'incomplete';
  const sourceIds = graph.sourceIds || [];
  const selectedSource = sourceIds.includes(source) ? source : sourceIds[0];
  const lines = [
    t('title'), t('intro'), t('privacy'),
    t('origin') + ': ' + origin, t('destination') + ': ' + destination, t('service') + ': ' + t(service),
    t(summary.status), summary.equivalence !== 'unknown' ? t(summary.equivalence) : '',
    t(summary.explanation), t(summary.reuse),
    t('checklist'), ...['household', 'adult', 'dependant'].flatMap(group => [
      t(group), ...handoffSteps.map(step => (steps.some(p => p.step === step && p.member === group) ? '[x] ' : '[ ] ') + t(step)),
    ]),
    t('events'), ...summary.events.map(e => [e.date, t(e.member), t(e.type), e.reference].filter(Boolean).join(' · ')),
    t('sources'), ...summary.sources.map(s => [s.title, s.authority, s.revision, s.date || t('undated'), t('checked') + ' ' + s.checked, s.url].join(' · ')),
    t('audit'), ...summary.sourceChanges.map(c => [c.date, handoffSources[c.source]?.title, c.before, '→', c.after].join(' ')),
    ...summary.corrections.map(c => [c.date, handoffSources[c.source]?.title, t(c.reason)].join(' · ')),
    ...summary.eventCorrections.map(c => [c.correctedOn, t('corrected'), c.date, t(c.member), t(c.type)].join(' · ')),
    t('reviewNote'),
  ].filter(Boolean).join('\n');

  function addEvent(e) {
    e.preventDefault();
    const result = addHandoffEvent(state, { ...corridor, member, type, date, reference });
    if (!result.ok) { setError(true); return; }
    onChange(result.state); setReference(''); setError(false); setNotice('recorded');
  }
  function flag(e) {
    e.preventDefault();
    const result = addHandoffCorrection(state, { ...corridor, source: selectedSource, reason, date: today });
    if (!result.ok) { setError(true); return; }
    onChange(result.state); setError(false); setNotice('flagged');
  }
  function toggleStep(step) {
    const matchesStep = p => matches(p) && p.step === step && p.member === checkMember;
    const existing = state.progress.some(matchesStep);
    const progress = existing ? state.progress.filter(p => !matchesStep(p)) :
      [...state.progress, { ...corridor, step, member: checkMember }];
    onChange({ ...state, progress });
  }
  return <div className="family-handoff" lang={language}>
    <h2>{t('title')}</h2><p>{t('intro')}</p><p>{t('privacy')}</p>
    <label>{t('service')}<select value={service} onChange={e => {
      onChange({ ...state, service: e.target.value }); setNotice(''); setError(false);
    }}>{Object.keys(handoffServices).map(id => <option key={id} value={id}>{t(id)}</option>)}</select></label>
    {!valid ? <p role="status">{t('incomplete')}</p> : <>
      <ol className="family-graph">
        {graph.nodes.map(node => <li key={node.role}>
          <strong>{t(node.role)} · {node.state}</strong>
          {node.officeSource ? <p><a href={handoffSources[node.officeSource].url}>{handoffSources[node.officeSource].authority}</a>
            {' · '}{t('checked')} {handoffSources[node.officeSource].checked}</p> : <p>{t('unknown')}</p>}
        </li>)}
      </ol>
      <p><strong>{t(graph.equivalence)}</strong></p>
      <p role="status"><strong>{t(graph.status)}</strong></p>
      <p>{t(graph.explanation)}{' '}{(graph.rules || []).filter(r => r.layer === 'central').flatMap(r => r.sourceIds)
        .map(id => <a key={id} href={handoffSources[id].url}>[{handoffSources[id].revision}] </a>)}</p>
      <p>{t(graph.reuse)}{' '}{(graph.rules || []).flatMap(r => r.reuseSources || [])
        .map(id => <a key={id} href={handoffSources[id].url}>[{handoffSources[id].title}] </a>)}</p>
      {graph.rules?.filter(r => r.layer === 'state').map(r => <p key={r.id}>{t(r.explanation)}{' '}
        {r.sourceIds.map(id => <a key={id} href={handoffSources[id].url}>[{handoffSources[id].title}] </a>)}</p>)}
      <section><h3>{t('checklist')}</h3>
        <label>{t('member')}<select value={checkMember} onChange={e => setCheckMember(e.target.value)}>
          {['household', 'adult', 'dependant'].map(id => <option key={id} value={id}>{t(id)}</option>)}
        </select></label>
        {handoffSteps.map(step => <label key={step}><input type="checkbox" checked={steps.some(p => p.step === step && p.member === checkMember)}
          onChange={() => toggleStep(step)} /> {t(step)}</label>)}
      </section>
      <section><h3>{t('events')}</h3>
        <form onSubmit={addEvent}>
          <label>{t('member')}<select value={member} onChange={e => setMember(e.target.value)}>
            {['household', 'adult', 'dependant'].map(id => <option key={id} value={id}>{t(id)}</option>)}</select></label>
          <label>{t('type')}<select value={type} onChange={e => setType(e.target.value)}>
            {eventTypes.map(id => <option key={id} value={id}>{t(id)}</option>)}</select></label>
          <label>{t('date')}<input type="date" required value={date} onChange={e => setDate(e.target.value)} /></label>
          <label>{t('reference')}<input value={reference} maxLength={4} pattern="[A-Za-z0-9]{0,4}"
            onChange={e => setReference(e.target.value)} /></label>
          <button>{t('add')}</button>
        </form>
        {summary.events.length ? <ul>{summary.events.map((e, i) => <li key={i}>
          {[e.date, t(e.member), t(e.type), e.reference].filter(Boolean).join(' · ')}
          {' '}<button type="button" onClick={() => {
            const result = removeHandoffEvent(state, e, today);
            if (result.ok) { onChange(result.state); setNotice('corrected'); }
          }}>{t('removeEvent')}</button>
        </li>)}</ul> : <p>{t('empty')}</p>}
      </section>
      <section><h3>{t('sources')}</h3>
        <ul>{sourceIds.map(id => {
          const s = handoffSources[id];
          return <li key={id}><a href={s.url}>{s.title}</a> · {s.authority}
            <small>{t('effective')}: {s.date ? s.date + ' · ' + t(s.dateType) : t('undated')} · {s.revision} · {t('checked')}: {s.checked}
              {sourceFreshness(s, today) !== 'recent' && <strong> · {t('stale')}</strong>}</small></li>;
        })}</ul>
        {sourceIds.length > 0 && <form onSubmit={flag}>
          <label>{t('correction')}<select value={selectedSource} onChange={e => setSource(e.target.value)}>
            {sourceIds.map(id => <option key={id} value={id}>{handoffSources[id].title}</option>)}</select></label>
          <label>{t('reason')}<select value={reason} onChange={e => setReason(e.target.value)}>
            {correctionReasons.map(id => <option key={id} value={id}>{t(id)}</option>)}</select></label>
          <button>{t('flag')}</button>
        </form>}
        <p>{t('reviewNote')}</p>
      </section>
      <section><h3>{t('audit')}</h3>
        {summary.sourceChanges.length + summary.corrections.length + summary.eventCorrections.length ? <ul>
          {summary.sourceChanges.map((c, i) => <li key={'v' + i}>{c.date} · {handoffSources[c.source]?.title} · {c.before} → {c.after}</li>)}
          {summary.corrections.map((c, i) => <li key={'c' + i}>{c.date} · {handoffSources[c.source]?.title} · {t(c.reason)}</li>)}
          {summary.eventCorrections.map((c, i) => <li key={'e' + i}>{c.correctedOn} · {t('corrected')} · {c.date} · {t(c.member)} · {t(c.type)}</li>)}
        </ul> : <p>{t('empty')}</p>}
      </section>
      <div className="family-actions">
        <button onClick={() => window.print()}>{t('print')}</button>
        <button onClick={() => download('family-service-handoff.txt', lines)}>{t('export')}</button>
        <button onClick={onToggleConsent}>{t(consent ? 'stop' : 'save')}</button>
        <button onClick={() => { onChange(initialHandoff()); setNotice(''); }}>{t('clear')}</button>
      </div>
      {error && <p role="alert">{t('invalid')}</p>}
      <p role="status">{notice ? t(notice) : ''}</p>
      <pre className="family-print">{lines}</pre>
    </>}
  </div>;
}
