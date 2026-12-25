import { useState } from 'react';
import { citations, fields, freshness, readList, records } from '../../data/libraryAccessRecords';
import './accessComparison.css';

function download(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function AccessComparison() {
  const [saved, setSaved] = useState([]);
  const [query, setQuery] = useState('');
  const [field, setField] = useState('');
  const [onlySaved, setOnlySaved] = useState(false);
  const [message, setMessage] = useState('');
  const visible = records.filter(item =>
    (!onlySaved || saved.includes(item.id)) && (!field || item.facts[field]) &&
    [item.name, ...Object.values(item.facts).map(([text]) => text)]
      .some(value => value.toLowerCase().includes(query.trim().toLowerCase())));

  function reset() {
    setQuery('');
    setField('');
    setOnlySaved(false);
  }

  function toggle(id) {
    setSaved(saved.includes(id) ? saved.filter(key => key !== id) : [...saved, id]);
    setMessage('');
  }

  async function restore(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    try {
      if (file.size > 1024) throw new Error();
      setSaved(readList(await file.text()));
      reset();
      setOnlySaved(true);
      setMessage('Saved list opened on this device.');
    } catch {
      setMessage('Cannot open this file. Choose an unmodified library list exported here.');
    }
  }

  return <details className="library-access">
    <summary>Compare library memberships, borrowing and digital access</summary>
    <p>This selection covers published services only. Unconfirmed details may still be available. Check with each institution before relying on another library’s card.</p>
    <div className="access-tools">
      <label>Search libraries and services
        <input type="search" autoComplete="off" value={query} onChange={e => setQuery(e.target.value)} />
      </label>
      <label>Published details required
        <select value={field} onChange={e => setField(e.target.value)}>
          <option value="">Any service</option>
          {Object.entries(fields).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
        </select>
      </label>
      <label><input type="checkbox" checked={onlySaved} onChange={e => setOnlySaved(e.target.checked)} /> Saved only ({saved.length})</label>
      <button className="btn btn-secondary" onClick={reset}>Reset filters</button>
    </div>
    <p role="status">{visible.length ? visible.length + (visible.length === 1 ? ' result.' : ' results. Scroll across to compare.') : 'No matching records. Try resetting filters.'}</p>
    {visible.length > 0 && <div role="region" aria-label="Library comparison" tabIndex={0} className="access-table">
      <table>
        <caption>Published terms by institution</caption>
        <thead><tr><th scope="col">Service</th>{visible.map(item =>
          <th scope="col" key={item.id}>{item.name}
            <small>{freshness(item.checked)} · Last verified {item.checked}</small>
            <button className="btn btn-secondary" aria-pressed={saved.includes(item.id)}
              aria-label={'Save ' + item.name} onClick={() => toggle(item.id)}>
              {saved.includes(item.id) ? 'Saved' : 'Save'}
            </button>
          </th>)}</tr></thead>
        <tbody>
          {Object.entries(fields).map(([key, label]) =>
            <tr key={key}><th scope="row">{label}</th>{visible.map(item => {
              const fact = item.facts[key];
              return <td key={item.id}>{fact ? <>
                {fact[0]} <a href={item.sources[fact[1]]} rel="noreferrer"
                  aria-label={item.name + ' — ' + label + ' source'}>Source</a>
              </> : 'Unconfirmed'}</td>;
            })}</tr>)}
          <tr><th scope="row">Institution-confirmed corrections</th>
            {visible.map(item => <td key={item.id}>{item.corrections.length ?
              item.corrections.map(change => <p key={change.id}><a href={change.url} rel="noreferrer">{change.date} · {change.summary}</a></p>)
              : 'None recorded'}</td>)}
          </tr>
        </tbody>
      </table>
    </div>}
    <p>Selections disappear when you leave. List files contain only library IDs. Citation files include the visible libraries and sources. Keep downloads private. Opening a list replaces your selection locally.</p>
    <div className="access-tools">
      <button className="btn btn-secondary" disabled={!saved.length} onClick={() => download('libraries.json', JSON.stringify(saved))}>Download saved list</button>
      <button className="btn btn-secondary" disabled={!saved.length} onClick={() => {
        setSaved([]);
        setOnlySaved(false);
        setMessage('Selection cleared. Delete downloaded files separately.');
      }}>Clear saved list</button>
      <button className="btn btn-secondary" disabled={!visible.length} onClick={() => download('citations.txt', citations(visible))}>Export visible citations</button>
      <label>Open saved list<input type="file" accept=".json" onChange={restore} /></label>
    </div>
    <p role="status">{message}</p>
  </details>;
}
