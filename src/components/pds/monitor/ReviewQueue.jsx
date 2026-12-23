import './monitor.css';
import { useState } from 'react';
import { useOptionalAuth } from '../../../context/AuthContext';
import { VERIFIED_PDS_SHOPS } from '../../../data/pdsShops';
import { locate } from './model';

export default function ReviewQueue() {
  const auth = useOptionalAuth();
  const [items, setItems] = useState([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  if (!auth?.user?.isClerk || auth.user.role !== 'admin') return null;

  async function review(id, decision) {
    setBusy(true);
    try {
      const token = await auth.getSessionToken();
      const response = await fetch('/api/pds-review', {
        method: id ? 'PATCH' : 'GET', credentials: 'omit', cache: 'no-store',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: id ? JSON.stringify({ id, decision }) : undefined
      });
      if (id && response.status === 204) {
        setItems(old => old.filter(item => item.id !== id));
        setMessage('Review recorded. Directory unchanged.');
      } else if (!id && response.ok) {
        const data = await response.json();
        if (!Array.isArray(data.items)) throw Error();
        setItems(data.items);
        setMessage(data.items.length + ' pending reports loaded (up to 40).');
      } else throw Error();
    } catch {
      setMessage('Review unavailable or already handled. Reload before retrying.');
    } finally { setBusy(false); }
  }

  return (
    <section className="card pds-monitor" aria-label="Shop disclosure review">
      <h3>Shop disclosure review</h3>
      <p>Compare the district, FPS code, month and dated notice. Mark unclear reports unresolved.
        A decision records a directory check only. Submit documented data changes through code review.</p>
      <button disabled={busy} onClick={() => review()}>Load disclosure queue</button>
      <p role="status">{message}</p>
      {items.map(item => {
        const { shop, nfsa } = locate(VERIFIED_PDS_SHOPS, item.shopId);
        return (
          <fieldset key={item.id}>
            <legend>{shop?.name || 'Unknown shop'} · {item.month} · {item.category} · {item.reason}</legend>
            {shop && <p>{shop.state} / {shop.district} / {shop.fpsId} · <a href={nfsa} target="_blank" rel="noreferrer">Official directory</a></p>}
            {['confirmed', 'rejected', 'unresolved'].map(decision =>
              <button key={decision} disabled={busy || (!shop && decision === 'confirmed')} onClick={() => review(item.id, decision)}>{decision}</button>)}
          </fieldset>
        );
      })}
    </section>
  );
}
