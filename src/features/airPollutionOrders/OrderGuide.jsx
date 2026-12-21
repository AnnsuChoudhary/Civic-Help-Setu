import { useState } from 'react';
import { Link } from 'react-router-dom';
import { sources, locations, audiences, checklist } from './orders';
import './orders.css';

export default function OrderGuide() {
  const [date, setDate] = useState('2026-11-10');
  const [place, setPlace] = useState(locations[0]);
  const [role, setRole] = useState(audiences[0]);
  const { status, items } = checklist(date, place, role);
  return (
    <section className="section air-orders" aria-labelledby="order-title">
      <div className="container">
        <Link to="/learn">All learning tools</Link>
        <p>Delhi NCR · Historical guide · November 2026</p>
        <h1 id="order-title">Air-pollution emergency orders</h1>
        <p>
          Review selected Stage III measures from 6–17 November 2026. Both changes took effect on
          issue. This manual snapshot cannot confirm current restrictions. Air quality index (AQI)
          readings alone do not activate these rules.
        </p>
        <a href="https://caqm.nic.in/landingpage/pages/grap/grap-orders">
          Check the latest CAQM orders
        </a>
        <div className="order-controls">
          <label>
            Date in India
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label>
            Activity location
            <select value={place} onChange={(e) => setPlace(e.target.value)}>
              {locations.map((p) => (
                <option key={p}>{p}</option>
              ))}
              <option value="">Outside NCR or unsure</option>
            </select>
          </label>
          <label>
            Checklist for
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              {audiences.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
        </div>
        <div role="status">
          <h2>
            {role} · {place || 'Location unconfirmed'}
          </h2>
          <p>{status}</p>
        </div>
        {items.length > 0 && (
          <fieldset key={JSON.stringify([date, place, role])}>
            <legend>Mark each GRAP action as reviewed</legend>
            {items.map(([title, detail]) => (
              <label key={title}>
                <input type="checkbox" />
                <span>
                  <strong>{title}</strong>
                  {detail}
                </span>
              </label>
            ))}
          </fieldset>
        )}
        <aside>
          <h2>Other orders can overlap</h2>
          <p>
            The 17 November withdrawal (paragraphs 5–7) kept Stages I and II in place. Separate 5–20
            November measures covered dust-generating demolition and outdoor construction with
            exemptions, and office attendance in specified areas. Individual closure orders still
            required express permission to reopen.
          </p>
        </aside>
        <h2>Original orders and schedule</h2>
        <p>
          Commission for Air Quality Management in NCR and Adjoining Areas (CAQM) · Updated{' '}
          <time dateTime="2026-12-21T20:52:00+05:30">21 December 2026, 20:52 IST</time>
        </p>
        <ul>
          {sources.map(({ title, date: issued, id, folder }) => (
            <li key={id}>
              {issued} ·{' '}
              <a
                href={`https://caqm.nic.in/FileUploadDomain/WebsiteDocument/GRAP/GRAP%20${folder}/${id}.pdf`}
              >
                {title} (official PDF)
              </a>{' '}
              ·{' '}
              <a
                href={`/air-pollution-orders/${id}.pdf`}
                download
                aria-label={`Download archived PDF — ${title}`}
              >
                Download archived PDF
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
