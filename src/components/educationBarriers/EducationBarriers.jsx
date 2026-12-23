import { useState } from 'react';
import { services, stages, barriers, statuses, notes, validReport } from './catalog';
import './educationBarriers.css';

const empty = { service: '', barrier: '', stage: '', consent: false };
const fields = [['service', 'Education service', services], ['stage', 'What were you doing?', stages],
  ['barrier', 'Which barrier did you encounter?', barriers]];

function ReviewChecklist() {
  return (
    <details>
      <summary>Manual review checklist · WCAG 2.2</summary>
      <p>Repeat the affected task. Record what happened for each check. These private notes clear when you leave.
        For centres, use these checks for digital materials and kiosks only. Automated checks cannot prove full accessibility.</p>
      {Object.entries(barriers).map(([id, [name, criterion, anchor, prompt]]) => (
        <div key={id}>
          <a href={'https://www.w3.org/TR/WCAG22/#' + anchor}>{criterion} · {name}</a>
          <label>{prompt}
            <select defaultValue="">
              <option value="">Not tested</option><option>Yes</option><option>No</option><option>Not applicable</option>
            </select>
          </label>
        </div>
      ))}
      <label>Manual review notes (optional, device only)
        <textarea maxLength={500} autoComplete="off" placeholder="Tool, steps, expected and observed behaviour. Omit personal details." />
      </label>
    </details>
  );
}

function Summary({ group }) {
  const { service, stage, barrier, count, history } = group;
  return (
    <article>
      <h4>{services[service][0]} · {barriers[barrier][0]} · {stages[stage]}</h4>
      <p>{count}+ reports · {statuses[history.at(-1).status]}</p>
      <details>
        <summary>Moderated status history</summary>
        <ol>{history.map(({ date, status, note }, index) => (
          <li key={index}>{date} · {statuses[status]} · {notes[note]}</li>
        ))}</ol>
      </details>
    </article>
  );
}

export default function EducationBarriers() {
  const [draft, setDraft] = useState(empty);
  const [groups, setGroups] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const owner = services[draft.service];

  async function request(send) {
    if (busy || (send && !validReport(draft))) return;
    setBusy(true);
    setMessage('Working…');
    if (!send) setGroups([]);
    try {
      const response = await fetch('/api/education-barriers', {
        credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store',
        ...(send ? { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(draft) } : {})
      });
      if (send && response.status === 202) {
        setDraft(empty);
        setMessage('Received for moderation. No complaint was filed with the service owner.');
      } else if (!send && response.ok) {
        const data = await response.json();
        if (!Array.isArray(data.groups)) throw Error();
        setGroups(data.groups);
        setMessage(data.groups.length ? 'Reviewed groups loaded.' : 'No reviewed groups to display yet.');
      } else throw Error();
    } catch {
      setMessage('Could not confirm the request. Check your connection. Nothing is queued for retry.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card education-barriers" aria-labelledby="education-title">
      <h2 id="education-title">Student education accessibility reports</h2>
      <p>Report one barrier at a public portal or service centre. Only the three categories are counted.
        There is no individual record to withdraw. No names, contact details or attachments are needed.</p>
      <form onSubmit={event => { event.preventDefault(); request(true); }}>
        {fields.map(([key, label, choices]) => (
          <label key={key}>{label}
            <select required disabled={busy} value={draft[key]}
              onChange={event => setDraft({ ...draft, [key]: event.target.value, consent: false })}>
              <option value="">Choose…</option>
              {Object.entries(choices).map(([value, item]) =>
                <option key={value} value={value}>{Array.isArray(item) ? item[0] : item}</option>)}
            </select>
          </label>
        ))}
        {owner && <p>Service owner · {owner[2] ? <a href={owner[2]}>{owner[1]}</a> : owner[1]}</p>}
        {draft.barrier && <p>Consider this check before reporting. {barriers[draft.barrier][3]}</p>}
        <label><input type="checkbox" required checked={draft.consent} disabled={busy}
          onChange={event => setDraft({ ...draft, consent: event.target.checked })} />
          I agree to include these categories in moderated public counts.</label>
        <button type="submit" disabled={busy} className="btn btn-primary">Send barrier report</button>
      </form>
      <p role="status">{message}</p>
      <h3>Recurring barriers</h3>
      <p>Moderators publish batches of five or more similar reports. Counts round down to five and may include repeat
        submissions. Updates reflect moderator review of the reported step only. Other portals and centres are grouped together by type.</p>
      <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => request(false)}>Load reviewed reports</button>
      {groups.map(group => <Summary key={[group.service, group.stage, group.barrier].join('-')} group={group} />)}
      <ReviewChecklist />
    </section>
  );
}
