import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  buildDraft,
  checklist,
  initial,
  limits,
  problem,
  readNotes,
  storageKey,
  todayLocal,
} from './evidence';
import './adEvidence.css';

function Guidance() {
  return (
    <>
      <h2>What does the ad actually say?</h2>
      <div className="ad-grid">
        <article>
          <h3>Opinion</h3>
          <p>
            “I like this tea best” expresses a personal preference. Check whether the surrounding
            images or wording also suggest a measurable advantage.
          </p>
        </article>
        <article>
          <h3>Puffery</h3>
          <p>
            “A cup that makes you fly” may be obvious comic exaggeration. This depends on viewers
            recognising the joke without taking away a misleading factual impression.
          </p>
        </article>
        <article>
          <h3>Checkable claim</h3>
          <p>
            “50% cheaper than Brand B” can be tested. Compare pack sizes, prices, dates and
            conditions. Unsupported comparisons or omitted limits may warrant review.
          </p>
        </article>
      </div>
      <p>
        These examples illustrate the{' '}
        <a
          href="https://consumeraffairs.gov.in/public/upload/files/CCPA_Notification_1732707665.pdf#page=10"
          target="_blank"
          rel="noopener noreferrer"
        >
          CCPA’s 2022 advertising guidelines, clause 12 (PDF)
        </a>
        . Factual claims should have supporting evidence. A disclaimer or joke needs to be read with
        the whole ad.
      </p>
    </>
  );
}

function Notebook() {
  const [data, setData] = useState(initial);
  const [notice, setNotice] = useState('');
  const [copy, setCopy] = useState('');
  const error = problem(data);
  const draft = buildDraft(data);
  function replace(next, message = '') {
    setData(next);
    setNotice(message);
    setCopy('');
  }
  function change(event) {
    const { name, value } = event.target;
    replace({ ...data, [name]: value });
  }
  function field(name, label, rows) {
    const props = {
      name,
      value: data[name],
      onChange: change,
      maxLength: limits[name],
      autoComplete: 'off',
      spellCheck: false,
    };
    return (
      <label>
        {label}
        {rows ? (
          <textarea {...props} rows={rows} />
        ) : (
          <input {...props} type={name === 'url' ? 'url' : 'text'} />
        )}
      </label>
    );
  }
  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(data));
      setNotice('Notes saved on this device. Save again after editing.');
    } catch {
      setNotice('Could not save. You can still prepare a draft in this tab.');
    }
  }
  function load() {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw === null) {
        setNotice('No saved notes on this device.');
        return;
      }
      replace(readNotes(raw), 'Saved notes loaded.');
    } catch {
      setNotice('Saved notes are unavailable or invalid. Your current entries are unchanged.');
    }
  }
  function clear() {
    replace(initial, 'Form and saved notes cleared.');
    try {
      localStorage.removeItem(storageKey);
    } catch {
      setNotice('Form cleared. Browser storage blocked removal of the saved copy.');
    }
  }
  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(draft);
      setCopy('Draft copied.');
    } catch {
      setCopy('Select the text above and copy it manually.');
    }
  }
  return (
    <>
      <h2>Record what you saw</h2>
      <p>
        Use public details only. Remove sign-in tokens and personal identifiers from links. Do not
        enter passwords, contact details or private file paths. This page never opens the ad or
        uploads evidence.
      </p>
      <div className="ad-grid">
        {field('url', 'Public ad URL (or give the placement below)')}
        <label>
          Date seen
          <input type="date" name="date" value={data.date} onChange={change} max={todayLocal()} />
        </label>
      </div>
      {field('advertiser', 'Advertiser and placement, such as a channel or newspaper')}
      {field('claim', 'Exact claim text', 4)}
      {field(
        'context',
        'Your observations, relevant conditions and who could be affected (optional)',
        4,
      )}
      {field(
        'references',
        'Evidence references only, such as “Screenshot A” or “Video B at 00:15” (optional)',
        3,
      )}
      {error && <p role="alert">{error}</p>}
      <fieldset>
        <legend>Complaint preparation checklist</legend>
        {Object.entries(checklist).map(([key, label]) => (
          <label key={key}>
            <input
              type="checkbox"
              checked={data.checked.includes(key)}
              onChange={(e) =>
                replace({
                  ...data,
                  checked: e.target.checked
                    ? [...data.checked, key]
                    : data.checked.filter((k) => k !== key),
                })
              }
            />{' '}
            {label}
          </label>
        ))}
      </fieldset>
      <p>
        Notes stay in page memory unless you save. Saving replaces the previous copy in this
        browser, including evidence references. Storage is unencrypted. Avoid saving on shared
        devices. Loading replaces the current form.
      </p>
      <button disabled={!!error} onClick={save}>
        Save on this device
      </button>
      <button onClick={load}>Load saved notes</button>
      <button onClick={clear}>Clear form and saved notes</button>
      <p role="status">{notice}</p>
      <h2>Review your draft</h2>
      {draft ? (
        <>
          <p>
            Check every statement and remove private references before sharing. No files are
            attached. Copying puts this text on your clipboard.
          </p>
          <label>
            Complaint draft
            <textarea readOnly spellCheck={false} rows={10} value={draft} />
          </label>
          <button onClick={copyDraft}>Copy draft</button>
          <p role="status">{copy}</p>
        </>
      ) : (
        <p>
          Enter the date, exact wording and either a URL or advertiser and placement to see a draft.
        </p>
      )}
    </>
  );
}

function RoutesGuide() {
  return (
    <>
      <h2>Choose an official reporting route</h2>
      <article>
        <h3>Concern affecting consumers as a group</h3>
        <p>
          For an ad that could affect a wider group, section 17 allows a written or electronic
          complaint to the District Collector, the Commissioner of a regional office or the Central
          Consumer Protection Authority (CCPA). Explain the shared concern and verify the current
          recipient before sending.
        </p>
        <a
          href="https://www.ccpa.doca.gov.in/contact-us.php"
          target="_blank"
          rel="noopener noreferrer"
        >
          CCPA contact details
        </a>{' '}
        ·{' '}
        <a
          href="https://www.indiacode.nic.in/bitstream/123456789/12808/1/the_consumer_protection_act%2C_2019_no._35_of_2019_date_09.08.2019.pdf#page=13"
          target="_blank"
          rel="noopener noreferrer"
        >
          Consumer Protection Act 2019, section 17 (PDF)
        </a>
      </article>
      <article>
        <h3>Individual purchase or refund grievance</h3>
        <p>
          The{' '}
          <a href="https://www.ccpa.doca.gov.in/" target="_blank" rel="noopener noreferrer">
            CCPA
          </a>{' '}
          directs individual grievances to the{' '}
          <a
            href="https://consumerhelpline.gov.in/public/"
            target="_blank"
            rel="noopener noreferrer"
          >
            National Consumer Helpline
          </a>
          . Keep your transaction evidence and any complaint reference.
        </p>
      </article>
      <p>
        India · Official sources checked 21 December 2026. External sites have their own privacy
        policies.
      </p>
    </>
  );
}
export default function AdEvidence() {
  return (
    <section className="section ad-evidence" aria-labelledby="ad-heading">
      <div className="container">
        <Link to="/learn">← Learn</Link>
        <h1 id="ad-heading">Advertisement evidence and CCPA complaint preparation</h1>
        <p>
          Document a potentially misleading claim for review. This tool makes no legal finding and
          sends no complaint.
        </p>
        <p>
          For interface behaviour such as a hidden checkout fee or a preselected option, use the{' '}
          <Link to="/dark-patterns-workspace">dark patterns workspace</Link>.
        </p>
        <Guidance />
        <Notebook />
        <RoutesGuide />
      </div>
    </section>
  );
}
