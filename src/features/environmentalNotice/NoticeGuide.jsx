import { useState } from 'react';
import { Link } from 'react-router-dom';
import { extract, headings, maxLength } from './extract';
import './notice.css';

const checklist = [
  'Full notice, signed order, reference numbers, annexures and any later amendments.',
  'Envelope, email headers or portal receipt showing when the papers were received.',
  'Cited provisions, inspection report, sampling results and photographs referred to in the notice.',
  'Compensation worksheet, stated period, inputs, rates and any payment receipts.',
  'Permits, consents, operating records and dated evidence of corrective work, if applicable.',
  'Earlier replies, hearing notes, correspondence and acknowledgements.',
  'Relevant review clause, named forum and current filing instructions. Verify any form, fee, authorisation and service requirements.',
];

function Findings({ result }) {
  return (
    <section aria-labelledby="ec-results">
      <h2 id="ec-results">Check these passages against the originals</h2>
      <p>
        These are keyword matches from the supplied text. A line can mention another authority, deny
        a remedy or describe a past action. Read the surrounding paragraphs.
      </p>
      <article className="ec-flags">
        <h3>Missing or uncertain information</h3>
        <ul>
          {result.flags.map((flag) => (
            <li key={flag}>{flag}</li>
          ))}
        </ul>
      </article>
      {Object.entries(headings).map(([key, title]) => (
        <article key={key}>
          <h3>{title}</h3>
          {result.rows[key].length ? (
            <ul>
              {result.rows[key].map(({ source, number, line, values }) => (
                <li key={source + number}>
                  <strong>
                    {source} · line {number}
                  </strong>
                  {values && <span> · {values.join(' · ')}</span>}
                  <blockquote>{line}</blockquote>
                </li>
              ))}
            </ul>
          ) : (
            <p>No candidate found. Verify manually.</p>
          )}
        </article>
      ))}
    </section>
  );
}

function Reader() {
  const [notice, setNotice] = useState('');
  const [order, setOrder] = useState('');
  const [result, setResult] = useState(null);
  function edit(setter, value) {
    setter(value);
    setResult(null);
  }
  function clear() {
    setNotice('');
    setOrder('');
    setResult(null);
  }
  const tooLong = notice.length > maxLength || order.length > maxLength;
  return (
    <>
      <h2>Compare the documents</h2>
      <p>
        Paste redacted English text only. Remove names, addresses, signatures and account details.
        Keep the headings and original line breaks. The tool uses page memory only. It does not
        upload or save the text.
      </p>
      <div className="ec-grid">
        <label>
          Notice text
          <textarea
            autoComplete="off"
            spellCheck={false}
            value={notice}
            onChange={(e) => edit(setNotice, e.target.value)}
            rows={7}
          />
        </label>
        <label>
          Governing order text, if available
          <textarea
            autoComplete="off"
            spellCheck={false}
            value={order}
            onChange={(e) => edit(setOrder, e.target.value)}
            rows={7}
          />
        </label>
      </div>
      <p>
        Up to 30,000 characters per document. Scans, tables and split sentences may require manual
        review.
      </p>
      {tooLong && (
        <p role="alert">
          Text exceeds the limit. Use shorter extracts and check omitted pages separately.
        </p>
      )}
      <button
        type="button"
        disabled={tooLong || !(notice.trim() || order.trim())}
        onClick={() => setResult(extract(notice, order))}
      >
        Find passages
      </button>
      <button type="button" onClick={clear}>
        Clear both documents
      </button>
      <p role="status">
        {result ? 'Passages ready. Check the warnings and original lines below.' : ''}
      </p>
      {result && <Findings result={result} />}
    </>
  );
}

function Checklist() {
  const [items, setItems] = useState([]);
  return (
    <fieldset>
      <legend>Documents to gather</legend>
      <p>
        Keep originals privately. Confirm which copies the receiving office requires. No files are
        collected here.
      </p>
      {checklist.map((item) => (
        <label key={item}>
          <input
            type="checkbox"
            checked={items.includes(item)}
            onChange={(e) =>
              setItems(e.target.checked ? [...items, item] : items.filter((i) => i !== item))
            }
          />
          {item}
        </label>
      ))}
      <p role="status">
        {items.length} of {checklist.length} items reviewed. This is not a filing readiness
        assessment.
      </p>
      <button type="button" onClick={() => setItems([])}>
        Reset checklist
      </button>
    </fieldset>
  );
}

export default function NoticeGuide() {
  return (
    <section className="section ec-guide" aria-labelledby="ec-title">
      <div className="container">
        <Link to="/learn">← Learn</Link>
        <h1 id="ec-title">Environmental compensation notice review and appeal preparation</h1>
        <p>
          For small establishments and affected parties in India. This guide helps organise papers.
          It provides no legal representation, assessment of liability or prediction of appeal
          success. Nothing is filed.
        </p>
        <h2>Read the notice in three parts</h2>
        <ol>
          <li>
            <strong>Who issued it?</strong> Match the letterhead, file number and signature to the
            authority. Separate the issuer from offices copied on the letter.
          </li>
          <li>
            <strong>What is being asserted?</strong> Locate the alleged event, inspection dates,
            cited provisions and calculation sheet. Check whether the amount is proposed or already
            directed in a signed order.
          </li>
          <li>
            <strong>What is requested?</strong> Read the operative paragraphs for a reply, hearing,
            corrective step or payment direction. Record the recipient, delivery method and exact
            timing separately from any appeal clause.
          </li>
        </ol>
        <Reader />
        <h2>Verify the route before acting</h2>
        <p>
          A show-cause reply explains your position to the office requesting it. A review or appeal
          asks a designated authority to examine a decision. Do not assume one replaces the other or
          pauses a deadline.
        </p>
        <p>
          Locate the clause in the complete governing order. Note the exact decision covered, forum,
          bench, filing method, time limit and event that starts it. Compare the cited law and later
          orders. If anything is missing or inconsistent, promptly request a signed copy and written
          clarification from the issuing office. Seek qualified legal advice where timing or
          jurisdiction is uncertain.
        </p>
        <article>
          <h3>Official references for India</h3>
          <p>
            Section 16 of the{' '}
            <a
              href="https://www.greentribunal.gov.in/ngt-act"
              target="_blank"
              rel="noopener noreferrer"
            >
              National Green Tribunal Act, 2010
            </a>{' '}
            lists specific appealable decisions. The words “environmental compensation” alone do not
            establish a route to the National Green Tribunal (NGT).
          </p>
          <p>
            If the papers cite an NGT order, check its bench, case number and date in{' '}
            <a
              href="https://www.greentribunal.gov.in/judgementOrder/zonalbenchwise"
              target="_blank"
              rel="noopener noreferrer"
            >
              NGT judgments and orders
            </a>
            . Use{' '}
            <a href="https://ngtonline.nic.in/efiling" target="_blank" rel="noopener noreferrer">
              NGT e-filing
            </a>{' '}
            only after independently confirming that forum and procedure. For a different named
            authority, verify its own registry instructions.
          </p>
          <p>
            Official links checked 21 December 2026. No link or pasted text is used to determine
            your rights.
          </p>
        </article>
        <Checklist />
      </div>
    </section>
  );
}
