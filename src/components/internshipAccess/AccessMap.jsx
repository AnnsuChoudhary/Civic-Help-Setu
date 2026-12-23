import { useState } from 'react';
import { band, calculate, fields, radii, reviewText } from './metrics';
import { notices, sourceDate, trainingSource } from './snapshot';
import './accessMap.css';

function PointMap({ rows, selected }) {
  return (
    <svg viewBox="0 0 420 260" aria-hidden="true">
      <text x="385" y="28">↑ N</text>
      {rows.map(({ place, nearby }) => (
        <g key={place.name} transform={`translate(${48 + (place.lon - 78) * 142},${35 + (30.5 - place.lat) * 164})`}>
          {place.name === selected && <circle r="17" fill="none" stroke="#152944" strokeWidth="2" />}
          <circle r="12" fill={nearby.length ? '#126054' : '#93451c'} />
          <text y="5" textAnchor="middle" fill="white">{nearby.length}</text>
          <text y="-23" textAnchor="middle">{place.name}</text>
        </g>
      ))}
    </svg>
  );
}

export default function AccessMap() {
  const [radius, setRadius] = useState(50);
  const [selected, setSelected] = useState('Almora');
  let rows;
  try {
    rows = calculate(radius);
  } catch {
    return <p role="alert">Map data failed validation. Use the official sources below while the data is reviewed.</p>;
  }
  const current = rows.find(row => row.place.name === selected);
  const { place, nearest, nearby } = current;
  const worksheet = reviewText(rows, radius);
  return (
    <section className="card internship-access" aria-labelledby="access-map-title">
      <h2 id="access-map-title">Internship access across Uttarakhand</h2>
      <p><strong>Historical pilot · 2025</strong> — Two DRDO notices and four town reference points.
        These are not current vacancies. A zero means no listing in this sample. Other opportunities may exist.</p>
      <label>Search radius around each town
        <select className="input-field" value={radius} onChange={e => setRadius(Number(e.target.value))}>
          {radii.map(km => <option key={km} value={km}>{km} km</option>)}
        </select>
      </label>
      <div className="access-grid">
        <div>
          <PointMap rows={rows} selected={selected} />
          <p>Numbers show nearby notice sites. The ring marks your selection. Distances are straight lines, not road routes.</p>
        </div>
        <div>
          <h3>Compare town catchments</h3>
          {rows.map(({ place: town, nearby: matches, density }) => (
            <button key={town.name} type="button" aria-pressed={selected === town.name}
              onClick={() => setSelected(town.name)}>
              <strong>{town.name}</strong> · {matches.length} sites · {density.toFixed(2)} per 10,000 km²
            </button>
          ))}
        </div>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <h3>{selected} · {radius} km radius</h3>
        <p>{nearby.length ? nearby.length + ' matching notice sites.' : 'No sites listed within this radius.'}
          {nearest && <> Nearest sampled site · {nearest.town}, about {nearest.km.toFixed(1)} km ({band(nearest.km)}).</>}</p>
        <p>{place.rail} <a href={place.transport}>District transport guidance</a></p>
        <p>{place.district} district · {place.centres.length} sampled industrial training institutes (ITIs) · {place.centres.join(', ')}.
          {' '}<a href={trainingSource}>State training directory</a></p>
        <h4>Participation information gaps</h4>
        {!nearby.length && <p>Cannot assess language, disability access or remote options without a matching listing.</p>}
        {nearby.map(item => (
          <div key={item.url}>
            <a href={item.url}>{item.title} · {item.town} notice (PDF)</a>
            <ul>{Object.entries(fields).map(([key, label]) =>
              <li key={key}>{label} — {item[key] || 'Unverified in this dataset'}</li>)}</ul>
          </div>
        ))}
      </div>
      <details>
        <summary>Methods, sources and limitations</summary>
        <p>Sources checked {sourceDate}. Each distinct DRDO notice URL and host town counts once.
          Only the Uttarakhand site of a multi-state notice is included. Counts measure listings, not seats or people.
          No personal locations, applicant counts or small demographic groups are collected or displayed.</p>
        <p>Use the Haversine formula with Earth radius 6,371 km between town points.
          Include unrounded distances up to the selected radius. Divide the count by π × radius², then multiply by 10,000.
          Circles can overlap or cross borders. Do not sum results. The north-up diagram uses a local equirectangular projection.</p>
        <p>Hill roads, village connections, fares, timetables and internet quality are unmeasured.
          District ITIs are selected examples outside the density calculation. Missing details do not imply inaccessible services.
          Confirm current conditions with the host.</p>
        <ul>{notices.map(item => <li key={item.url}><a href={item.url}>{item.title} · DRDO notice</a></li>)}</ul>
        <p>Town points from Wikipedia contributors (latitude, longitude in degrees) · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></p>
        <ul>{rows.map(({ place: town }) => <li key={town.name}>
          <a href={'https://en.wikipedia.org/wiki/' + town.name}>{town.name}</a> · {town.lat}, {town.lon}
        </li>)}</ul>
      </details>
      <details>
        <summary>Agency and institution gap review</summary>
        <p>Check the four areas for omitted listings, missing participation details and transport changes.
          Download the worksheet for the selected radius. Record dated public evidence and submit corrections through
          the <a href="https://github.com/GoldRay19/Civic-Help-Setu/issues/4599">project issue</a> for maintainer review.
          Keep personal information out of public comments.</p>
        <a download="internship-access-review.txt" href={'data:text/plain;charset=utf-8,' + encodeURIComponent(worksheet)}>Download review worksheet</a>
      </details>
    </section>
  );
}
