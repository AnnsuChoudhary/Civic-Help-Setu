import { useRef, useState } from 'react';
import {
  createCommentDraft, DOCUMENT_KINDS, EIA_REFERENCES, IMPACT_TOPICS, passageLink, referenceLabel,
  validateEvidence, validateHearingRecord, validatePassage,
} from '../../services/environmentalCommentWorkspace';
import './SourceCommentWorkspace.css';

const blankPassage = { title: '', kind: 'notice', url: '', page: '', section: '', pdfPage: '', quote: '' };
const blankEvidence = { label: '', page: '', section: '' };
const blankHearing = { kind: 'notice', url: '', date: '', channel: '', acknowledgement: '' };

function downloadText(text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'environmental-comment-draft.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function ReferenceFields({ value, update, context }) {
  return <>
    <label>{context} page number (optional if section provided)
      <input inputMode="numeric" value={value.page} onChange={e => update({ page: e.target.value })} />
    </label>
    <label>{context} section or annexure (optional if page provided)
      <input value={value.section} maxLength={240} onChange={e => update({ section: e.target.value })} />
    </label>
  </>;
}

export default function SourceCommentWorkspace() {
  const [passage, setPassage] = useState(blankPassage);
  const [passages, setPassages] = useState([]);
  const [selected, setSelected] = useState('');
  const [evidenceInput, setEvidenceInput] = useState(blankEvidence);
  const [file, setFile] = useState(null);
  const fileInput = useRef(null);
  const [evidence, setEvidence] = useState([]);
  const [hearing, setHearing] = useState(blankHearing);
  const [hearings, setHearings] = useState([]);
  const [topic, setTopic] = useState('water');
  const [concern, setConcern] = useState('');
  const [question, setQuestion] = useState('');
  const [draft, setDraft] = useState('');
  const [savedDrafts, setSavedDrafts] = useState([]);
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const change = (setter, patch) => setter(old => ({ ...old, ...patch }));
  const report = (message, isError = false) => {
    setError(isError ? message : '');
    setNotice(isError ? '' : message);
  };
  const current = selected === '' ? null : passages[Number(selected)];
  const mayReplaceDraft = () => !draft || window.confirm('Replace the current draft? Save or download it first if needed.');
  function selectPassage(value) {
    if (!mayReplaceDraft()) return;
    setSelected(value); setDraft(''); setEditing(null); setConcern(''); setQuestion('');
  }

  function addPassage(event) {
    event.preventDefault();
    const result = validatePassage(passage);
    if (!result.ok) return report(result.error, true);
    if (!mayReplaceDraft()) return;
    setPassages(old => [...old, result.value]);
    setSelected(String(passages.length));
    setDraft(''); setEditing(null); setConcern(''); setQuestion('');
    setPassage(blankPassage);
    report('Source passage added as user-provided text.');
  }
  function addEvidence(event) {
    event.preventDefault();
    const result = validateEvidence(evidenceInput);
    if (!result.ok) return report(result.error, true);
    if (!current) return report('Select a source passage first.', true);
    setEvidence(old => [...old, { ...result.value, passage: selected, file }]);
    setEvidenceInput(blankEvidence);
    setFile(null);
    event.target.reset();
    report('Private evidence reference added.');
  }
  function generate(event) {
    event.preventDefault();
    if (!mayReplaceDraft()) return;
    const refs = evidence.filter(e => e.passage === selected);
    const result = createCommentDraft({ passage: current, topic, concern, question, evidence: refs });
    if (!result.ok) return report(result.error, true);
    setDraft(result.text);
    setEditing(null);
    report('Editable draft prepared. Review it before saving or exporting.');
  }
  function saveDraft() {
    if (!current || !draft.trim()) return report('Select a passage and enter draft text.', true);
    const record = { text: draft, passage: selected, topic, updatedAt: new Date().toISOString() };
    setSavedDrafts(old => editing === null ? [...old, record] :
      old.map((item, i) => i === editing ? record : item));
    if (editing === null) setEditing(savedDrafts.length);
    report('Draft saved in this session only.');
  }
  function addHearing(event) {
    event.preventDefault();
    const result = validateHearingRecord(hearing);
    if (!result.ok) return report(result.error, true);
    setHearings(old => [...old, result.value]);
    setHearing(blankHearing);
    report('Notice details recorded locally for confirmation.');
  }
  function loadDraft(index) {
    if (!mayReplaceDraft()) return;
    const item = savedDrafts[index];
    setDraft(item.text); setSelected(item.passage); setTopic(item.topic); setEditing(index);
    report('Draft opened for editing.');
  }
  function clearSession() {
    if (!window.confirm('Clear all passages, drafts and private references in this workspace?')) return;
    setPassage(blankPassage); setPassages([]); setSelected(''); setEvidenceInput(blankEvidence);
    setEvidence([]); setFile(null); setHearing(blankHearing); setHearings([]); setTopic('water');
    if (fileInput.current) fileInput.current.value = '';
    setConcern(''); setQuestion(''); setDraft(''); setSavedDrafts([]); setEditing(null);
    report('Workspace cleared.');
  }

  return <div className="source-comment-workspace">
    <h2>Source comment workspace</h2>
    <p>Prepare your own questions using passages from a project notice, EIA summary or report.
      Text and dates you enter remain unverified until you check the original notice.</p>
    <p className="scw-note">This workspace runs in this tab. It does not upload files or submit comments.
      Avoid names, contact details, identity numbers and confidential records. Refreshing or leaving the page
      can discard this workspace. Download your draft if you need a copy.</p>
    <details>
      <summary>Understand the documents and authority roles</summary>
      <p>A project notice identifies the proposal and published participation instructions. An EIA summary
        outlines the assessment. The concerned pollution control board or UT committee may conduct a hearing.
        The relevant clearance authority considers the proposal. Check the current notice and amendments
        for the particular project.</p>
      <ul>{EIA_REFERENCES.map(ref => <li key={ref.url}><a href={ref.url}>{ref.title}</a> — {ref.note}</li>)}</ul>
    </details>
    <details>
      <summary>EIA glossary</summary>
      <dl>
        <dt>EIA</dt><dd>Environmental Impact Assessment, a study of potential impacts.</dd>
        <dt>EMP</dt><dd>Environmental Management Plan, measures proposed to manage impacts.</dd>
        <dt>Corrigendum</dt><dd>A published correction to an earlier notice.</dd>
        <dt>SPCB / UTPCC</dt><dd>State Pollution Control Board / Union Territory Pollution Control Committee.</dd>
        <dt>Mitigation</dt><dd>A measure intended to reduce an impact.</dd>
      </dl>
    </details>
    <section>
      <h3>1. Add a source passage</h3>
      <form onSubmit={addPassage}>
        <label>Document title<input required maxLength={200} value={passage.title}
          onChange={e => change(setPassage, { title: e.target.value })} /></label>
        <label>Document type<select value={passage.kind} onChange={e => change(setPassage, { kind: e.target.value })}>
          {DOCUMENT_KINDS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
        <label>Official document HTTPS link<input type="url" required value={passage.url}
          onChange={e => change(setPassage, { url: e.target.value })} /></label>
        <ReferenceFields context="Source" value={passage} update={patch => change(setPassage, patch)} />
        <label>PDF viewer page (optional, if different from the printed page)
          <input inputMode="numeric" value={passage.pdfPage} onChange={e => change(setPassage, { pdfPage: e.target.value })} />
        </label>
        <label>Exact source passage<textarea required rows={5} maxLength={20000} value={passage.quote}
          onChange={e => change(setPassage, { quote: e.target.value })} /></label>
        <button>Add passage</button>
      </form>
      {passages.length > 0 && <label>Passage for comment
        <select value={selected} onChange={e => selectPassage(e.target.value)}>
          {passages.map((p, i) => <option key={i} value={i}>{p.title} · {referenceLabel(p)}</option>)}
        </select>
      </label>}
      {current && <article className="scw-passage">
        <strong>User-provided passage · {referenceLabel(current)}</strong>
        <p><a href={passageLink(current)}>{current.title}</a></p>
        <blockquote>{current.quote}</blockquote>
      </article>}
    </section>
    <section>
      <h3>2. Organise private evidence references</h3>
      <p>References are optional. A selected file stays in memory and its contents are never read or uploaded.
        Draft exports use the label and citation only.</p>
      <form onSubmit={addEvidence}>
        <label>Private evidence label<input required maxLength={160} value={evidenceInput.label}
          onChange={e => change(setEvidenceInput, { label: e.target.value })} /></label>
        <ReferenceFields context="Evidence" value={evidenceInput} update={patch => change(setEvidenceInput, patch)} />
        <label>Local file reference (optional)<input ref={fileInput} type="file" onChange={e => setFile(e.target.files?.[0] || null)} /></label>
        <button disabled={!current}>Add private reference</button>
      </form>
      <ul>{evidence.map((item, i) => item.passage === selected && <li key={i}>
        {item.label} · {referenceLabel(item)} {item.file && '(local file attached)'}{' '}
        <button onClick={() => setEvidence(old => old.filter((_, n) => n !== i))}>Remove reference</button>
      </li>)}</ul>
    </section>
    <section>
      <h3>3. Prepare an editable comment</h3>
      <form onSubmit={generate}>
        <label>Impact topic<select value={topic} onChange={e => setTopic(e.target.value)}>
          {IMPACT_TOPICS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
        <label>Your concern<textarea required maxLength={4000} value={concern} onChange={e => setConcern(e.target.value)} /></label>
        <label>Your question for the authority<textarea required maxLength={4000} value={question}
          onChange={e => setQuestion(e.target.value)} /></label>
        <button disabled={!current}>Prepare editable draft</button>
      </form>
      {draft && <div>
        <label>Your editable draft<textarea rows={10} value={draft} onChange={e => setDraft(e.target.value)} /></label>
        <p>Review private references before saving or sharing. The text is your draft.</p>
        <div className="scw-actions">
          <button onClick={saveDraft}>Save draft in session</button>
          <button onClick={() => downloadText(draft)}>Download draft</button>
        </div>
      </div>}
      {savedDrafts.length > 0 && <ul>{savedDrafts.map((d, i) => <li key={i}>
        {passages[Number(d.passage)]?.title} · {d.updatedAt.slice(0, 10)}{' '}
        <button onClick={() => loadDraft(i)}>Edit draft {i + 1}</button>
      </li>)}</ul>}
    </section>
    <section>
      <h3>4. Track hearing and submission details</h3>
      <p>No hearing or submission channel has been confirmed here. Check the latest notice and any corrigendum.
        Record only details you find or an acknowledgement you received.</p>
      <form onSubmit={addHearing}>
        <label>Notice type<select value={hearing.kind} onChange={e => change(setHearing, { kind: e.target.value })}>
          <option value="notice">Project or hearing notice</option><option value="corrigendum">Corrigendum</option>
        </select></label>
        <label>Notice HTTPS link<input type="url" required value={hearing.url}
          onChange={e => change(setHearing, { url: e.target.value })} /></label>
        <label>Hearing date if published<input type="date" value={hearing.date}
          onChange={e => change(setHearing, { date: e.target.value })} /></label>
        <label>Published submission channel, if any<input maxLength={300} value={hearing.channel}
          onChange={e => change(setHearing, { channel: e.target.value })} /></label>
        <label>Private acknowledgement note, if received<input maxLength={300} value={hearing.acknowledgement}
          onChange={e => change(setHearing, { acknowledgement: e.target.value })} /></label>
        <button>Record notice details</button>
      </form>
      <ul>{hearings.map((h, i) => <li key={i}>
        <a href={h.url}>User-provided notice {i + 1}</a> · Hearing {h.date || 'not recorded'} ·
        Channel {h.channel || 'not recorded'} · Acknowledgement {h.acknowledgement || 'not recorded'}
        {' '}<button onClick={() => setHearings(old => old.filter((_, n) => n !== i))}>Remove record</button>
      </li>)}</ul>
    </section>
    <button onClick={clearSession}>Clear workspace session</button>
    {error && <p role="alert" className="scw-note">{error}</p>}
    <p role="status" aria-live="polite">{notice}</p>
  </div>;
}
