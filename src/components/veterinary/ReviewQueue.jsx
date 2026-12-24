import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { observations, places } from './directory.js';

export default function VeterinaryReviewQueue() {
  const { user, getSessionToken } = useAuth();
  return <Queue key={user?.id || 'guest'} getSessionToken={getSessionToken} />;
}

function Queue({ getSessionToken }) {
  const [items, setItems] = useState([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function review(id, decision) {
    setBusy(true);
    setMessage('');
    try {
      const token = await getSessionToken?.();
      if (!token) throw new Error();
      const response = await fetch('/api/veterinary-reports', {
        method: id ? 'PATCH' : 'GET',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: id ? JSON.stringify({ id, decision }) : undefined,
      });
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (id) {
        setItems(previous => previous.filter(item => item.id !== id));
        setMessage('Decision saved privately.');
      } else {
        setItems(result.items);
        setMessage(result.items.length ? 'Showing up to 30 pending reports.' : 'No pending reports.');
      }
    } catch {
      setMessage('Could not confirm the request. Check administrator access and reload the queue.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h3>Veterinary observations · unverified</h3>
      <p>Check the relevant authority independently. Neither decision publishes an outbreak notice.</p>
      <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => review()}>Load pending reports</button>
      <p role="status">{message}</p>
      {items.map(item => (
        <fieldset key={item.id} disabled={busy}>
          <legend>{places[item.place]} · {observations[item.kind]} · {item.createdAt}</legend>
          <button type="button" className="btn btn-secondary" onClick={() => review(item.id, 'reviewed')}>Mark reviewed</button>
          <button type="button" className="btn btn-secondary" onClick={() => review(item.id, 'dismissed')}>Dismiss</button>
        </fieldset>
      ))}
    </section>
  );
}
