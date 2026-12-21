import { useMemo, useState } from 'react';
import './StateServiceCoverageMatrix.css';
import { MapPin, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { STATES_AND_UTS } from '../../data/issue2468StateUtCoverageData';

const stateNames = (service) => {
  const jurisdiction = service?.jurisdiction;
  if (typeof jurisdiction === 'string') return [jurisdiction.trim()].filter(Boolean);
  if (!jurisdiction || typeof jurisdiction !== 'object') return [];
  const values = [
    ...(Array.isArray(jurisdiction.states) ? jurisdiction.states : []),
    ...(typeof jurisdiction.state === 'string' ? [jurisdiction.state] : []),
  ];
  return [...new Set(values.filter((value) => typeof value === 'string' && value.trim()).map((value) => value.trim().toLowerCase()))];
};

export function buildStateServiceCoverage(services = []) {
  return STATES_AND_UTS.map((place) => {
    const matches = services.filter((service) => stateNames(service).includes(place.name.toLowerCase()));
    return {
      ...place,
      count: matches.length,
      serviceIds: matches.map((service) => service.id),
      categories: [...new Set(matches.map((service) => service.category).filter(Boolean))],
      status: matches.length ? 'recorded' : 'not-recorded',
    };
  });
}

export default function StateServiceCoverageMatrix({ services = [] }) {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('all');
  const rows = useMemo(() => buildStateServiceCoverage(services), [services]);
  const visible = rows.filter((row) =>
    row.name.toLowerCase().includes(query.toLowerCase()) &&
    (kind === 'all' || row.type === kind)
  );
  const mapped = rows.filter((row) => row.count > 0).length;

  return (
    <section className="state-service-coverage" aria-labelledby="state-service-coverage-title">
      <header>
        <div>
          <h2 id="state-service-coverage-title">State and Union Territory service coverage</h2>
          <p>Shows where the current catalogue explicitly records state-level applicability. Unlisted records are not proof that no service exists.</p>
        </div>
        <strong>{mapped} of {rows.length} places have mapped records</strong>
      </header>
      <div className="state-service-coverage__filters">
        <label>
          <Search size={15} aria-hidden="true" />
          <span className="sr-only">Find a state or Union Territory</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a state or UT" />
        </label>
        <label>
          <span className="sr-only">Filter place type</span>
          <select value={kind} onChange={(event) => setKind(event.target.value)}>
            <option value="all">States and UTs</option>
            <option value="state">States</option>
            <option value="ut">Union Territories</option>
          </select>
        </label>
      </div>
      {visible.length ? (
        <div className="state-service-coverage__grid">
          {visible.map((row) => (
            <article key={row.code} className={row.count ? 'has-records' : 'no-records'}>
              <div>
                <MapPin size={15} aria-hidden="true" />
                <h3>{row.name}</h3>
                <span>{row.type === 'ut' ? 'Union Territory' : 'State'}</span>
              </div>
              <strong>{row.count ? `${row.count} catalogue record${row.count === 1 ? '' : 's'}` : 'No state mapping recorded'}</strong>
              {row.categories.length > 0 ? <p>{row.categories.join(' · ')}</p> : <p>Coverage data is not recorded for this place.</p>}
              <Link to={`/services?state=${encodeURIComponent(row.name)}`}>View listed services</Link>
            </article>
          ))}
        </div>
      ) : <p role="status">No states or Union Territories match this search.</p>}
      <p className="state-service-coverage__note">The matrix is based only on jurisdiction fields in the service catalogue. It does not certify local availability, current application windows or eligibility.</p>
    </section>
  );
}
