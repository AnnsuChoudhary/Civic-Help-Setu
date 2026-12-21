import { useState } from 'react';
import { Link } from 'react-router-dom';
import { checks, directory, parcels, regions } from './records';
import './commons.css';

function Source({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

function BoundaryReview() {
  const [checked, setChecked] = useState([]);
  return (
    <fieldset>
      <legend>Boundary review checklist</legend>
      <p>
        Use this to prepare questions. Even a completed checklist cannot establish a legal boundary,
        ownership or encroachment.
      </p>
      {checks.map((check, i) => (
        <label key={check}>
          <input
            type="checkbox"
            checked={checked.includes(i)}
            onChange={(e) =>
              setChecked(e.target.checked ? [...checked, i] : checked.filter((n) => n !== i))
            }
          />
          <span>{check}</span>
        </label>
      ))}
      <p role="status">
        {checked.length} of {checks.length} items reviewed. Progress stays on this page.
      </p>
      <button type="button" onClick={() => setChecked([])}>
        Reset checklist
      </button>
    </fieldset>
  );
}

export default function CommonLandGuide() {
  const [area, setArea] = useState('india');
  const [kind, setKind] = useState('common');
  const region = regions[area];
  const parcel = parcels[kind];
  return (
    <section className="section village-commons" aria-labelledby="commons-title">
      <div className="container">
        <Link to="/learn">← Learn</Link>
        <h1 id="commons-title">Village common land and grazing reserves</h1>
        <p>
          Find out how a parcel is recorded, who manages it and what to ask if records disagree.
          This guide does not search a live register, decide title or submit a complaint.
        </p>
        <h2>1. Find the right record</h2>
        <div className="commons-choices">
          <label>
            Location
            <select value={area} onChange={(e) => setArea(e.target.value)}>
              {Object.entries(regions).map(([key, r]) => (
                <option key={key} value={key}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Land use to investigate
            <select value={kind} onChange={(e) => setKind(e.target.value)}>
              {Object.entries(parcels).map(([key, p]) => (
                <option key={key} value={key}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p role="status">
          Showing {parcel.name.toLowerCase()} guidance for {region.name}. Changing either choice
          resets the checklist.
        </p>
        <article>
          <h3>{parcel.name} · What to request</h3>
          <p>{parcel.record}</p>
          <p>{region.lookup}</p>
          <h3>Official sources · {region.name}</h3>
          <ul>
            {region.links.map(([label, url]) => (
              <li key={url}>
                <Source href={url}>{label}</Source>
              </li>
            ))}
          </ul>
          <p>
            Sources reviewed 21 December 2026. Links open in a new tab. Portal coverage and
            procedures vary. If a link fails,{' '}
            {area === 'india' ? (
              'visit the district revenue office'
            ) : (
              <>
                find the revenue office in the{' '}
                <Source href={directory}>national district directory</Source>
              </>
            )}{' '}
            and ask for a dated certified copy or inspection.
          </p>
        </article>
        <h2>2. Separate records from claims</h2>
        <dl>
          <dt>Public records</dt>
          <dd>
            The Record of Rights shows recorded interests and classification. A cadastral map shows
            surveyed parcels. Compare both with the original reservation or allotment order. An
            online view may be older than the office copy.
          </dd>
          <dt>Community accounts</dt>
          <dd>
            Residents may describe years of grazing or a shared path. Record that history separately
            as an account to check. A missing online entry alone cannot settle customary rights.
          </dd>
          <dt>Disputed title</dt>
          <dd>
            A mutation records a change in revenue records. It does not itself confer title. If
            ownership is contested, seek qualified local legal advice about the competent forum. See
            the{' '}
            <Source href="https://api.sci.gov.in/supremecourt/2024/41857/41857_2024_14_1502_67116_Judgement_19-Dec-2025.pdf#page=15">
              Supreme Court of India judgment, 19 December 2025, paragraph 19 (PDF)
            </Source>
            .
          </dd>
        </dl>
        <BoundaryReview key={area + kind} />
        <h2>3. Request a correction or inspection</h2>
        <article>
          <h3>Record appears incorrect</h3>
          <p>
            Identify the entry, issue date and exact discrepancy. Compare it with an earlier
            extract, order or survey sheet. Submit copies through the verified office channel, keep
            originals and request a dated acknowledgement.
          </p>
          <p>{region.correction}</p>
        </article>
        <article>
          <h3>Possible encroachment or blocked access</h3>
          <p>
            Stay in a safe public place. Do not enter the parcel, confront anyone, move markers or
            remove fencing. Avoid publishing names, faces or accusations. If threatened, leave and
            seek local emergency help.
          </p>
          <p>{region.report}</p>
          <h3>Example request for verification</h3>
          <blockquote>
            On [date], I observed [visible change] near [public landmark] in [village], parcel
            [number if known]. Please check the recorded use, relevant orders and boundary, arrange
            an inspection if appropriate and share a reference for follow-up.
          </blockquote>
          <p>
            Use the official channel privately. Keep the acknowledgement and ask for the written
            outcome before deciding whether to follow up with the district office.
          </p>
        </article>
      </div>
    </section>
  );
}
