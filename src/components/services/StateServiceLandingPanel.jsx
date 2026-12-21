import { Link } from 'react-router-dom';
import './StateServiceLandingPanel.css';
import { MapPin, ShieldCheck, ArrowRight } from 'lucide-react';

const cleanStateName = (value) => (typeof value === 'string' ? value.trim() : '');

const appliesToState = (service, stateName) => {
  const target = cleanStateName(stateName).toLowerCase();
  if (!target) return false;
  const raw = service?.jurisdiction;
  if (typeof raw === 'string') return raw.trim().toLowerCase() === target;
  if (!raw || typeof raw !== 'object') return false;
  const values = [
    ...(Array.isArray(raw.states) ? raw.states : []),
    ...(typeof raw.state === 'string' ? [raw.state] : []),
  ];
  return values.some((value) => typeof value === 'string' && value.trim().toLowerCase() === target);
};

export function getStateLandingSummary(services = [], stateName = '') {
  const state = cleanStateName(stateName);
  const applicable = services.filter((service) => appliesToState(service, state));
  return {
    state,
    services: applicable,
    count: applicable.length,
    departments: [...new Set(applicable.map((service) => service.department).filter(Boolean))],
    categories: [...new Set(applicable.map((service) => service.category).filter(Boolean))],
  };
}

/** State-specific directory landing panel, driven only by existing jurisdiction records. */
export default function StateServiceLandingPanel({ stateName, services = [] }) {
  const summary = getStateLandingSummary(services, stateName);
  if (!summary.state) return null;

  return (
    <section className="state-service-landing" aria-labelledby="state-service-landing-title">
      <header>
        <div className="state-service-landing__eyebrow"><MapPin size={15} aria-hidden="true" /> State service directory</div>
        <h2 id="state-service-landing-title">Government services in {summary.state}</h2>
        <p>Browse service records whose published jurisdiction explicitly includes {summary.state}.</p>
      </header>
      <div className="state-service-landing__metrics">
        <div><strong>{summary.count}</strong><span>listed services</span></div>
        <div><strong>{summary.departments.length}</strong><span>departments recorded</span></div>
        <div><strong>{summary.categories.length}</strong><span>categories recorded</span></div>
      </div>
      {summary.services.length ? (
        <ul className="state-service-landing__list">
          {summary.services.slice(0, 6).map((service) => (
            <li key={service.id}>
              <div>
                <strong>{service.name}</strong>
                <span>{service.department || 'Department not recorded'} · {service.category || 'Category not recorded'}</span>
              </div>
              <Link to={`/services/${service.id}`} aria-label={`View ${service.name} guide`}>
                View guide <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="state-service-landing__empty" role="status">
          No service records are currently mapped to {summary.state}. This is a catalogue gap, not confirmation that the state has no such services.
        </p>
      )}
      <p className="state-service-landing__note">
        Jurisdiction labels are based on catalogue records. Confirm current availability, fees and application dates with the linked official authority.
      </p>
      <Link className="state-service-landing__all" to="/services">Browse the full service directory <ArrowRight size={14} aria-hidden="true" /></Link>
    </section>
  );
}
