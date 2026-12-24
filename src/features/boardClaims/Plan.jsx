import { useState, useRef, useEffect } from 'react';
import { validateNoCredentialsOrSensitivePII } from '../../services/bocwBenefitReconciliationService';
import { status, citation, today, validDate } from './catalog';

import {
  personal,
  responses,
  stages,
  benefits,
  startComparison,
  validComparison,
  compare,
  followUp,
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
const blank = (row) => ({
  version: 1,
  ...startComparison(row),
  date: today(),
  note: 'Ask the board which documents or dates need clarification.',
});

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
export default function Plan({ row, state, next, nextState, close }) {
  const [draft, set] = useState(() => blank(row));
  const [confirmed, review] = useState(false);
  const reviewKey = JSON.stringify([state, next?.id, nextState]);
  const safe = validateNoCredentialsOrSensitivePII(draft.note).safe;
  const consistent = validComparison(row, draft);
  const ok =
    consistent && confirmed === reviewKey && safe && validDate(draft.date) && draft.date <= today();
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
      if (
        data.version !== 1 ||
        data.source !== row.id ||
        !validDate(data.date) ||
        data.date > today() ||
        typeof data.note !== 'string' ||
        data.note.length > 1200 ||
        !validateNoCredentialsOrSensitivePII(data.note).safe ||
        !validComparison(row, data)
      )
        throw Error();
      const { date, note, stage, benefit, submitted, reply } = data;
      update({
        date,
        note,
        stage,
        benefit,
        submitted,
        reply,
        evidence: data.evidence.map(({ label, mine, board }) => ({ label, mine, board })),
      });
      preview('');
      say('Draft restored. Check the current reference again.');
    } catch {
      say('Cannot restore. Choose a saved JSON draft for this resource, up to 16 KB.');
    }
  }
  const reference = [citation(row, state), next && citation(next, status(next, nextState))]
    .filter(Boolean)
    .join('\n');
  const summary = [
    'Private plan · unverified personal observations',
    row.topic,
    'Published information · ' + row.fact,
    'Planning tip · ' + row.tip,
    draft.date,
    draft.note,
    'Benefit · ' + draft.benefit,
    'Status · ' + draft.stage,
    'Submitted · ' + (draft.submitted || 'Unknown'),
    'Board response · ' + (draft.reply || 'Unknown'),
    ...draft.evidence.map((item) =>
      [item.label, 'My record: ' + item.mine, 'Board: ' + item.board, compare(item)].join(' · '),
    ),
    'Next step · ' + followUp[draft.stage],
    reference,
    'No application filed.',
  ].join('\n');
  return (
    <section aria-label="Private plan" className="bcr-plan" data-reviewed={ok}>
      <h2 ref={heading} tabIndex={-1}>
        Private plan · {row.title}
      </h2>
      <p>
        Use a safe device. Never use identity files, account details, faces or other personal
        information. Nothing here is sent. Closing the plan clears it. Anyone with a downloaded file
        can read it.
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
      <label>
        Review date
        <input
          type="date"
          max={today()}
          value={draft.date}
          onChange={(e) => update({ date: e.target.value })}
        />
      </label>
      <Choice
        label="Benefit category"
        options={benefits}
        value={draft.benefit}
        change={(benefit) => update({ benefit })}
      />
      <Choice
        label="Application stage"
        options={stages}
        value={draft.stage}
        change={(stage) => update({ stage })}
      />
      <div className="bcr-filters">
        <label>
          Submitted on, if known
          <input
            type="date"
            max={today()}
            value={draft.submitted}
            onChange={(e) => update({ submitted: e.target.value })}
          />
        </label>
        <label>
          Board response, if known
          <input
            type="date"
            max={today()}
            value={draft.reply}
            onChange={(e) => update({ reply: e.target.value })}
          />
        </label>
      </div>
      {!consistent && (
        <p role="alert">
          Check dates. A response cannot precede submission and dates cannot be in the future.
        </p>
      )}
      <p role="status">{followUp[draft.stage]}</p>
      <h3>Compare documents</h3>
      <p>
        These prompts are optional. Use the scheme notice to check which ones apply. Both columns
        are your unverified observations.
      </p>
      {draft.evidence.map((item, i) => {
        function change(field, value) {
          update({
            evidence: draft.evidence.map((entry, j) =>
              i === j ? { ...entry, [field]: value } : entry,
            ),
          });
        }
        return (
          <fieldset key={item.label}>
            <legend>{item.label}</legend>
            <div className="bcr-filters">
              <Choice
                label="My record"
                options={personal}
                value={item.mine}
                change={(value) => change('mine', value)}
              />
              <Choice
                label="Board response"
                options={responses}
                value={item.board}
                change={(value) => change('board', value)}
              />
            </div>
            <p role="status">{compare(item)}</p>
          </fieldset>
        );
      })}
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
        My observations and next steps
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
          disabled={!consistent || !safe || !validDate(draft.date) || draft.date > today()}
          onChange={(e) => review(e.target.checked ? reviewKey : false)}
        />
        I reviewed the text and references and can safely save this file.
      </label>
      <fieldset disabled={!ok}>
        <legend>Save on this device</legend>
        <button onClick={() => save(summary, 'board-plan.txt', 'text/plain')}>
          Download checklist
        </button>
        <button
          onClick={() =>
            save(
              JSON.stringify({ ...draft, source: row.id, reference }),
              'board-plan.json',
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
