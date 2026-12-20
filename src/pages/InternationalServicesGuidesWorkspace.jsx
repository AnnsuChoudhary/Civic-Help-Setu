import { useMemo, useState } from 'react';
import { INTERNATIONAL_GUIDES } from '../data/internationalServicesGuidesData';
import { getGuideProgress, getInternationalGuides } from '../services/internationalServicesGuidesService';
import './InternationalServicesGuidesWorkspace.css';

export default function InternationalServicesGuidesWorkspace() {
  const [query, setQuery] = useState('');
  const [jurisdiction, setJurisdiction] = useState('all');
  const [selectedId, setSelectedId] = useState(INTERNATIONAL_GUIDES[0]?.id ?? '');
  const [completed, setCompleted] = useState({});
  const guides = useMemo(() => getInternationalGuides({ query, jurisdiction }), [query, jurisdiction]);
  const selected = guides.find((guide) => guide.id === selectedId) ?? guides[0] ?? null;
  const progress = selected ? getGuideProgress(selected, completed[selected.id] ?? []) : null;
  const toggle = (index) => setCompleted((current) => {
    const values = new Set(current[selected.id] ?? []);
    values.has(index) ? values.delete(index) : values.add(index);
    return { ...current, [selected.id]: [...values] };
  });

  return <main className="international-guides page-container" aria-labelledby="international-guides-title">
    <header className="international-guides__header">
      <p className="international-guides__eyebrow">International services • practical preparation</p>
      <h1 id="international-guides-title">International Services Guides</h1>
      <p>Plain-language preparation guides for overseas exams, scholarships, research, charities, disaster donations, family support, elections, visas and identity records.</p>
      <p className="international-guides__notice" role="note">Information only. Rules change by country and date. Always confirm requirements, fees and deadlines with the linked authority before acting.</p>
    </header>
    <section className="international-guides__filters" aria-label="Find a guide">
      <label>Search guides<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search topic, authority or task" /></label>
      <label>Jurisdiction<select value={jurisdiction} onChange={(event) => setJurisdiction(event.target.value)}>
        <option value="all">All jurisdictions</option>
        {[...new Set(INTERNATIONAL_GUIDES.flatMap((guide) => guide.authorities.map((item) => item.jurisdiction)))].sort().map((value) => <option key={value} value={value}>{value}</option>)}
      </select></label>
    </section>
    <div className="international-guides__layout">
      <nav className="international-guides__list" aria-label="Available guides">
        <h2>Guides ({guides.length})</h2>
        {guides.length ? guides.map((guide) => <button className={selected?.id === guide.id ? 'is-active' : ''} key={guide.id} type="button" onClick={() => setSelectedId(guide.id)} aria-current={selected?.id === guide.id ? 'page' : undefined}>
          <span>{guide.title}</span><small>Issue #{guide.issue}</small>
        </button>) : <p role="status">No guides match these filters. Try a broader search.</p>}
      </nav>
      {selected ? <article className="international-guides__detail">
        <p className="international-guides__eyebrow">Guide • issue #{selected.issue}</p>
        <h2>{selected.title}</h2><p>{selected.summary}</p>
        <section aria-labelledby="guide-authorities"><h3 id="guide-authorities">Official starting points</h3>
          <ul>{selected.authorities.map((authority) => <li key={authority.url}><a href={authority.url} target="_blank" rel="noreferrer">{authority.name}</a> <span>— {authority.jurisdiction}</span></li>)}</ul>
          <p className="international-guides__muted">Links are official starting points, not a live verification of current rules. Check the authority’s latest notice and record the date you checked it.</p>
        </section>
        <section aria-labelledby="guide-checklist"><h3 id="guide-checklist">Preparation checklist</h3>
          <p>{progress.completed} of {progress.total} completed ({progress.percent}%).</p>
          <div className="international-guides__progress" role="progressbar" aria-label="Checklist completion" aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.completed}><span style={{ width: progress.percent + '%' }} /></div>
          <ul className="international-guides__checks">{selected.checklist.map((item, index) => <li key={item}><label><input type="checkbox" checked={(completed[selected.id] ?? []).includes(index)} onChange={() => toggle(index)} />{item}</label></li>)}</ul>
        </section>
        <aside className="international-guides__warning" role="note"><strong>Important:</strong> {selected.warning}</aside>
        <p className="international-guides__privacy">Privacy: this checklist stays in the current page session. Do not enter identity numbers, passwords, payment details or private document contents.</p>
      </article> : <section className="international-guides__empty" role="status">Choose a guide to view its preparation steps.</section>}
    </div>
  </main>;
}
