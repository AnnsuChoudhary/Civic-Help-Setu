import { useState } from 'react';
import { records } from './catalog';

const endpoint = '/api/tree-record-reviews';

export default function ReviewQueue({ auth }) {
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function run(id, decision) {
    setBusy(true);
    try {
      const token = await auth.getSessionToken();
      const res = await fetch(endpoint, {
        method: id ? 'PATCH' : 'GET', credentials: 'omit', cache: 'no-store',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: id ? JSON.stringify({ id, decision }) : undefined
      });
      if (!id && res.ok) {
        const data = await res.json();
        if (!Array.isArray(data.items)) throw Error();
        setItems(data.items);
        setMessage(data.items.length + ' pending checks loaded.');
      } else if (id && res.status === 204) {
        setItems(old => old.filter(item => item.id !== id));
        setMessage('Review recorded. The official record has not changed.');
      } else throw Error();
    } catch { setMessage('Unable to confirm. Refresh to check access and previous decisions.'); }
    finally { setBusy(false); }
  }

  return (
    <details>
      <summary>Administrator review</summary>
      <button disabled={busy} onClick={() => run()}>Load pending source checks</button>
      <p role="status">{message}</p>
      {items.map(item => {
        const record = records.find(r => r.id === item.project);
        return (
          <fieldset key={item.id} disabled={busy}>
            <legend>{record?.name || item.project} · {item.reason} · {item.topic}</legend>
            {record?.revision === item.revision ?
              <p>Compare the <a href={record.url}>document</a> with the <a href={record.index}>authority index</a>.</p> :
              <p>Older source. Retrieve revision {item.revision} before deciding.</p>}
            {['needs-correction', 'unresolved', 'dismissed'].map(value =>
              <button key={value} onClick={() => run(item.id, value)}>{value}</button>)}
          </fieldset>
        );
      })}
    </details>
  );
}
