import { useState, useRef } from 'react';
import { areas, citation, status, today } from './catalog';
import { blank, fields, evidence, validate, advice, summary } from './plan';
import { save, privateImage } from './files';

function Preview() {
  const [src, show] = useState('');
  const request = useRef(0);
  async function preview(e) {
    const file = e.target.files[0];
    e.target.value = '';
    const id = ++request.current;
    show('');
    if (!file) return;
    try {
      const result = await privateImage(file);
      if (id === request.current) show(result);
    } catch {
      if (id === request.current) show('error');
    }
  }
  return (
    <details>
      <summary>Preview a redacted PNG locally</summary>
      <p>
        Use a redacted PNG up to 2 MB and 3000 pixels per side. The preview is redrawn without
        original metadata. Faces, plates and visible text remain. No upload or attachment. Clearing
        this form or leaving removes the preview.
      </p>
      <label>
        Redacted image
        <input type="file" accept="image/png" onChange={preview} />
      </label>
      {src === 'error' ? (
        <p role="alert">Unsupported or damaged PNG.</p>
      ) : (
        src && <img src={src} alt="Private evidence preview" />
      )}
      {src && <button onClick={() => show('')}>Remove preview</button>}
    </details>
  );
}

export default function Checklist({ rows, reviews, area }) {
  const pending = useRef(0);
  const [drafts, set] = useState({});
  const [review, confirm] = useState('');
  const [message, say] = useState('');
  const [reset, bump] = useState(0);
  if (!Object.hasOwn(areas, area))
    return <p>Select a supported issuer to prepare your checklist.</p>;
  const d = drafts[area] || { ...blank, area };
  const refs = rows
    .filter((r) => r.area === area)
    .map((r) => citation(r, status(r, reviews[r.id]?.state)));
  const error = validate(d);
  const text = summary(d, refs);
  const ok = !error && review === text;
  function edit(change) {
    pending.current++;
    set({ ...drafts, [area]: { ...d, ...change } });
    confirm('');
    say('');
  }
  async function restore(e) {
    const attempt = ++pending.current;
    const input = e.target;
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    try {
      if (
        !file.name.toLowerCase().endsWith('.json') ||
        file.size > 16384 ||
        !['application/json', ''].includes(file.type)
      )
        throw Error();
      const data = JSON.parse(await file.text());
      if (attempt !== pending.current || !input.isConnected) return;
      if (data) delete data.references;
      if (validate(data) || data.area !== area) throw Error();
      edit(data);
      bump((n) => n + 1);
      say('Checklist restored. Review the current sources again.');
    } catch {
      say('Cannot restore. Use a valid checklist for the selected issuer.');
    }
  }
  return (
    <section className="challan-plan" data-reviewed={ok}>
      <h2>Prepare a private checklist · {areas[area]}</h2>
      <p>
        Keep one draft per issuer in this page until you leave. Do not enter identifying numbers,
        names, addresses or payment credentials. Mark only evidence you have.
      </p>
      <div className="challan-filters">
        {Object.entries({
          issue: 'Issue category',
          offence: 'Offence on notice',
          ownership: 'Vehicle owner comparison',
          location: 'Location comparison',
          signage: 'Signage observed',
          payment: 'Payment status',
          court: 'Court status',
        }).map(([k, label]) => (
          <label key={k}>
            {label}
            <select value={d[k]} onChange={(e) => edit({ [k]: e.target.value })}>
              {fields[k].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        ))}
        {Object.entries({
          incident: 'Incident date',
          notice: 'Notice date',
          paidOn: 'Transaction date',
        }).map(([k, label]) => (
          <label key={k}>
            {label}
            <input
              type="date"
              max={today()}
              value={d[k]}
              onChange={(e) => edit({ [k]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <fieldset>
        <legend>Evidence available</legend>
        {evidence.map((item) => (
          <label key={item}>
            <input
              type="checkbox"
              checked={d.items.includes(item)}
              onChange={(e) =>
                edit({
                  items: e.target.checked ? [...d.items, item] : d.items.filter((i) => i !== item),
                })
              }
            />
            {item}
          </label>
        ))}
      </fieldset>
      <Preview key={area + reset} />
      <label>
        Editable request · observations only
        <textarea
          rows={3}
          maxLength={600}
          value={d.note}
          onChange={(e) => edit({ note: e.target.value })}
        />
      </label>
      <p role="status">
        {error || advice(d).join(' ')} {message}
      </p>
      <h2>Review before saving</h2>
      {!error && (
        <pre
          onCopy={(e) => {
            if (!ok) e.preventDefault();
          }}
        >
          {text}
        </pre>
      )}
      <p>
        Downloads are readable by anyone with the file. Keep them private. Delete them when
        finished. Images are excluded.
      </p>
      <label>
        <input
          type="checkbox"
          disabled={!!error}
          checked={ok}
          onChange={(e) => confirm(e.target.checked ? text : '')}
        />
        I reviewed the details and references and removed identifying information.
      </label>
      <button disabled={!ok} onClick={() => save(text, 'challan-summary.txt', 'text/plain')}>
        Download summary
      </button>
      <button
        disabled={!ok}
        onClick={() =>
          save(
            JSON.stringify({ ...d, references: refs }),
            'challan-checklist.json',
            'application/json',
          )
        }
      >
        Save checklist
      </button>
      <label>
        Replace this draft from a saved JSON checklist
        <input type="file" key={area} accept=".json" onChange={restore} />
      </label>
      <button
        onClick={() => {
          pending.current++;
          set({});
          confirm('');
          bump((n) => n + 1);
          say('All private drafts cleared.');
        }}
      >
        Clear all drafts
      </button>
    </section>
  );
}
