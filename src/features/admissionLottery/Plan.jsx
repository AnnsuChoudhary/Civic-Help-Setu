import { useState, useRef, useEffect } from 'react';
import { status, citation, today } from './catalog';
import {
  blank,
  purposes,
  templates,
  checks,
  fields,
  decisions,
  evidence,
  questions,
  results,
  rounds,
  safeNote,
  validRecord,
} from './compare';
function Choice({ label, options, value, change }) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => change(e.target.value)}>
        {options.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
}
async function privateImage(file) {
  if (
    !file ||
    file.type !== 'image/png' ||
    !file.name.toLowerCase().endsWith('.png') ||
    file.size > 2000000 ||
    file.size < 33
  )
    throw Error();
  const header = new DataView(await file.slice(0, 24).arrayBuffer());
  if (
    header.getUint32(0) !== 0x89504e47 ||
    header.getUint32(4) !== 0x0d0a1a0a ||
    header.getUint32(12) !== 0x49484452 ||
    header.getUint32(16) > 3000 ||
    header.getUint32(20) > 3000
  )
    throw Error();
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext('2d').drawImage(bitmap, 0, 0);
    return canvas.toDataURL('image/png');
  } finally {
    bitmap.close();
  }
}
function save(content, name, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export default function Plan({ row, state, next, nextState, legal, legalState, close }) {
  const [draft, set] = useState(blank);
  const [confirmed, review] = useState(false);
  const reference = [
    citation(row, state),
    next && citation(next, status(next, nextState)),
    legal && citation(legal, status(legal, legalState)),
  ]
    .filter(Boolean)
    .join('\n');
  const consistent = validRecord(draft);
  const safe = safeNote(draft.note);
  const ok = consistent && confirmed === reference;
  const heading = useRef(null);
  useEffect(() => {
    heading.current.focus();
  }, []);
  const [image, preview] = useState('');
  const [notice, say] = useState('');
  function update(change) {
    set({ ...draft, ...change });
    review(false);
    say('');
  }
  async function restore(file) {
    try {
      if (
        !file ||
        !file.name.endsWith('.json') ||
        file.type !== 'application/json' ||
        file.size > 16000
      )
        throw Error();
      const data = JSON.parse(await file.text());
      if (data.source !== row.id || data.cycle !== row.cycle || !validRecord(data)) throw Error();
      update(Object.fromEntries(Object.keys(blank()).map((key) => [key, data[key]])));
      preview('');
      say('Draft restored. Check the current reference again.');
    } catch {
      say('Cannot restore. Choose a saved JSON draft for this resource, up to 16 KB.');
    }
  }
  const summary = [
    'Private admission enquiry · unverified family observations',
    row.title,
    row.cycle,
    'Review date · ' + draft.date,
    'Receipt date · ' + (draft.submitted || 'Unknown'),
    'Result date · ' + (draft.published || 'Unknown'),
    draft.round,
    draft.result,
    draft.decision,
    'Evidence held · ' + (draft.evidence.join(', ') || 'None recorded'),
    ...fields.map((label, i) => label + ' · ' + draft.checks[i]),
    draft.purpose,
    'Decision date · ' + (draft.decided || 'Unknown'),
    draft.note,
    ...questions(draft),
    'Published guidance · ' + row.fact,
    'Planning tip · ' + row.tip,
    reference,
    'No filing made.',
  ].join('\n');
  return (
    <section aria-label="Private plan" className="lottery-plan" data-reviewed={ok}>
      <h2 ref={heading} tabIndex={-1}>
        Private plan · {row.title}
      </h2>
      <p>
        Use a safe device. Never include names, application numbers, child photos, result lists or
        other personal information. Nothing here is sent. Closing the plan clears it. Anyone with a
        downloaded file can read it.
      </p>
      <label>
        Restore a private draft
        <input
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            restore(e.target.files[0]);
            e.target.value = '';
          }}
        />
      </label>
      <div className="lottery-filters">
        {Object.entries({
          date: 'Review date',
          submitted: 'Receipt date, if known',
          published: 'Result date, if known',
          decided: 'Written response date, if known',
        }).map(([key, label]) => (
          <label key={key}>
            {label}
            <input
              type="date"
              max={today()}
              value={draft[key]}
              onChange={(e) => update({ [key]: e.target.value })}
            />
          </label>
        ))}
      </div>
      {!consistent && safe && (
        <p role="alert">
          Check the dates. Receipt must precede or match the result and response dates. Neither can
          be after the review date or today.
        </p>
      )}
      <div className="lottery-filters">
        <Choice
          label="List round"
          options={rounds}
          value={draft.round}
          change={(round) => update({ round })}
        />
        <Choice
          label="Result observed"
          options={results}
          value={draft.result}
          change={(result) => update({ result })}
        />
        <Choice
          label="Written response"
          options={decisions}
          value={draft.decision}
          change={(decision) => {
            const reset = decision !== decisions[2] && draft.purpose === purposes[2];
            update({
              decision,
              ...(reset
                ? {
                    purpose: purposes[0],
                    note: templates.includes(draft.note) ? templates[0] : draft.note,
                  }
                : {}),
            });
          }}
        />
      </div>
      <fieldset>
        <legend>Prepare the right request</legend>
        <Choice
          label="Request type"
          options={draft.decision === decisions[2] ? purposes : purposes.slice(0, 2)}
          value={draft.purpose}
          change={(purpose) =>
            update({
              purpose,
              note: templates.includes(draft.note)
                ? templates[purposes.indexOf(purpose)]
                : draft.note,
            })
          }
        />
        <p>
          Choose appeal preparation only for a written decision on an RTE complaint by the local
          authority. Confirm jurisdiction before filing. Changing the request type keeps any custom
          wording.
        </p>
      </fieldset>
      <fieldset>
        <legend>Evidence held privately</legend>
        {evidence.map((label) => (
          <label key={label}>
            <input
              type="checkbox"
              checked={draft.evidence.includes(label)}
              onChange={(e) =>
                update({
                  evidence: e.target.checked
                    ? [...draft.evidence, label]
                    : draft.evidence.filter((x) => x !== label),
                })
              }
            />
            {label}
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>Compare your receipt and dated result</legend>
        <div className="lottery-filters">
          {fields.map((label, i) => (
            <Choice
              key={label}
              label={label}
              options={checks}
              value={draft.checks[i]}
              change={(value) =>
                update({ checks: draft.checks.map((v, j) => (i === j ? value : v)) })
              }
            />
          ))}
        </div>
      </fieldset>
      <div role="status">
        <h3>Suggested follow-up</h3>
        <ul>
          {questions(draft).map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
      </div>
      <p>
        Optional local preview only. A PNG up to 2 MB and 3000 pixels per side is redrawn to remove
        metadata. Visible faces and text remain. The image is never saved in your export or sent.
      </p>
      <label>
        Preview PNG
        <input
          type="file"
          accept="image/png"
          onChange={async (e) => {
            const input = e.target;
            const file = input.files[0];
            input.value = '';
            preview('');
            try {
              preview(await privateImage(file));
              say('Local preview ready.');
            } catch {
              say('Unsupported or damaged image. Use a small PNG.');
            }
          }}
        />
      </label>
      {image && (
        <div>
          <img src={image} alt="Private evidence preview" />
          <button onClick={() => preview('')}>Remove preview</button>
        </div>
      )}
      <label>
        Edit your request · omit identifying details
        <textarea
          rows="4"
          maxLength={1200}
          value={draft.note}
          onChange={(e) => update({ note: e.target.value })}
        />
      </label>
      {!safe && <p role="alert">Remove personal identifiers or credentials to continue.</p>}
      {safe && <pre>{summary}</pre>}
      <label>
        <input
          type="checkbox"
          checked={ok}
          disabled={!consistent}
          onChange={(e) => review(e.target.checked ? reference : false)}
        />
        I reviewed the text and references and can safely save this file.
      </label>
      <fieldset disabled={!ok}>
        <legend>Save on this device</legend>
        <button onClick={() => save(summary, 'lottery-plan.txt', 'text/plain')}>
          Download checklist
        </button>
        <button
          onClick={() =>
            save(
              JSON.stringify({ ...draft, source: row.id, cycle: row.cycle, reference }),
              'lottery-plan.json',
              'application/json',
            )
          }
        >
          Save draft
        </button>
      </fieldset>
      <p role="status">{notice}</p>
      <button onClick={close}>Clear and close plan</button>
    </section>
  );
}
