import { useMemo, useState } from 'react';
import './SchemeDeadlineTracker.css';
import { CalendarDays, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getApplicationWindow } from '../../services/applicationWindowTracker';

const STATUS_LABELS = {
  ongoing: 'Ongoing',
  upcoming: 'Upcoming',
  closed: 'Closed',
  unknown: 'Dates unknown',
};

export default function SchemeDeadlineTracker({ services = [] }) {
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [query, setQuery] = useState('');
  const rows = useMemo(() => services.map((service) => ({
    service,
    window: getApplicationWindow(service),
  })), [services]);
  const categories = [...new Set(services.map((service) => service.category).filter(Boolean))].sort();
  const visible = rows.filter(({ service, window }) =>
    (statusFilter === 'all' || window.status === statusFilter) &&
    (categoryFilter === 'all' || service.category === categoryFilter) &&
    `${service.name} ${service.category || ''}`.toLowerCase().includes(query.toLowerCase())
  ).sort((a, b) => {
    const left = a.window.endDate?.getTime() ?? Number.MAX_SAFE_INTEGER;
    const right = b.window.endDate?.getTime() ?? Number.MAX_SAFE_INTEGER;
    return left - right;
  });

  return (
    <section className="scheme-deadline-tracker" aria-labelledby="scheme-deadline-tracker-title">
      <header>
        <div>
          <h2 id="scheme-deadline-tracker-title">Scheme deadlines and application windows</h2>
          <p>Dates appear only when they are explicitly recorded in a service's application-window fields.</p>
        </div>
        <CalendarDays size={22} aria-hidden="true" />
      </header>
      <div className="scheme-deadline-tracker__filters">
        <label>
          <Search size={14} aria-hidden="true" />
          <span className="sr-only">Search tracked services</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search schemes" />
        </label>
        <label>
          <span className="sr-only">Application status</span>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="all">All statuses</option>
            <option value="ongoing">Ongoing</option>
            <option value="upcoming">Upcoming</option>
            <option value="closed">Closed</option>
            <option value="unknown">Dates unknown</option>
          </select>
        </label>
        <label>
          <span className="sr-only">Service category</span>
          <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
            <option value="all">All categories</option>
            {categories.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
        </label>
      </div>
      {visible.length ? (
        <ul className="scheme-deadline-tracker__list">
          {visible.map(({ service, window }) => (
            <li key={service.id}>
              <div className="scheme-deadline-tracker__record">
                <strong>{service.name}</strong>
                <span className={`scheme-deadline-tracker__status scheme-deadline-tracker__status--${window.status}`}>
                  {STATUS_LABELS[window.status]}
                </span>
              </div>
              <p>{window.startDate ? `Opens: ${window.startLabel}` : 'Opening date not recorded'} · {window.endDate ? `Closes: ${window.endLabel}` : 'Closing date not recorded'}</p>
              <Link to={`/services/${service.id}`}>View service details</Link>
            </li>
          ))}
        </ul>
      ) : <p role="status">No service records match these tracker filters.</p>}
      <p className="scheme-deadline-tracker__note">“Dates unknown” means the catalogue does not contain a usable application-window date. Do not treat it as open or closed; verify with the official source.</p>
    </section>
  );
}
