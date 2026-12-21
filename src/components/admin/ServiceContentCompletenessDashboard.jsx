import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Search } from 'lucide-react';
import { Link } from 'react-router-dom';

const CHECKS = [
  { key: 'overview', label: 'Overview', test: (s) => Boolean(String(s.shortDescription || s.description || '').trim()) },
  { key: 'eligibility', label: 'Eligibility', test: (s) => Array.isArray(s.eligibility) && s.eligibility.some((v) => typeof v === 'string' && v.trim()) },
  { key: 'documents', label: 'Documents', test: (s) => Array.isArray(s.documents) && s.documents.some((v) => typeof v === 'string' && v.trim()) },
  { key: 'steps', label: 'Application steps', test: (s) => Array.isArray(s.steps) && s.steps.length > 0 },
  { key: 'officialSource', label: 'Official source URL', test: (s) => Array.isArray(s.officialSources) && s.officialSources.some((v) => typeof v?.url === 'string' && /^https?:\/\//i.test(v.url.trim())) },
  { key: 'reviewDate', label: 'Review date', test: (s) => Boolean(String(s.lastVerified || s.lastVerifiedDate || '').trim()) },
];

export function assessServiceCompleteness(service) {
  const checks = CHECKS.map((check) => ({ key: check.key, label: check.label, present: check.test(service || {}) }));
  const completed = checks.filter((item) => item.present).length;
  return {
    serviceId: service?.id || '',
    serviceName: service?.name || 'Unnamed service',
    checks,
    completed,
    total: checks.length,
    percent: Math.round((completed / checks.length) * 100),
    missing: checks.filter((item) => !item.present).map((item) => item.label),
  };
}

export default function ServiceContentCompletenessDashboard({ services = [] }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('incomplete');
  const assessments = useMemo(() => services.map(assessServiceCompleteness), [services]);
  const visible = assessments.filter((item) => {
    const matchesQuery = `${item.serviceName} ${item.serviceId}`.toLowerCase().includes(query.toLowerCase());
    const matchesFilter = filter === 'all' || (filter === 'incomplete' && item.percent < 100) || (filter === 'complete' && item.percent === 100);
    return matchesQuery && matchesFilter;
  });
  const average = assessments.length
    ? Math.round(assessments.reduce((sum, item) => sum + item.percent, 0) / assessments.length)
    : 0;
  const incomplete = assessments.filter((item) => item.percent < 100).length;

  return (
    <section className="service-completeness" aria-labelledby="service-completeness-title">
      <header className="service-completeness__header">
        <div>
          <h2 id="service-completeness-title">Service content completeness</h2>
          <p>Checks whether key catalogue fields are present. Completeness does not prove factual accuracy.</p>
        </div>
        <div className="service-completeness__summary" aria-live="polite">
          <strong>{average}%</strong><span>average completeness</span>
          <strong>{incomplete}</strong><span>records need content review</span>
        </div>
      </header>
      <div className="service-completeness__controls">
        <label>
          <Search size={15} aria-hidden="true" />
          <span className="sr-only">Search services</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search service records" />
        </label>
        <label>
          <span className="sr-only">Completeness filter</span>
          <select value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="incomplete">Needs review</option>
            <option value="complete">Complete fields</option>
            <option value="all">All records</option>
          </select>
        </label>
      </div>
      {visible.length === 0 ? (
        <p role="status">No service records match this filter.</p>
      ) : (
        <ul className="service-completeness__list">
          {visible.map((item) => (
            <li key={item.serviceId}>
              <div className="service-completeness__record-heading">
                <strong>{item.serviceName}</strong>
                <span>{item.completed}/{item.total} fields · {item.percent}%</span>
              </div>
              <div className="service-completeness__track" role="progressbar" aria-label={`${item.serviceName} content completeness`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={item.percent}>
                <span style={{ width: `${item.percent}%` }} />
              </div>
              <div className="service-completeness__checks">
                {item.checks.map((check) => (
                  <span key={check.key} className={check.present ? 'is-present' : 'is-missing'}>
                    {check.present ? <CheckCircle2 size={13} aria-hidden="true" /> : <AlertCircle size={13} aria-hidden="true" />}
                    {check.label}
                  </span>
                ))}
              </div>
              {item.missing.length > 0 ? (
                <p className="service-completeness__missing">Missing: {item.missing.join(', ')}</p>
              ) : (
                <p className="service-completeness__complete">All tracked fields are present.</p>
              )}
              <Link to={`/admin/services?edit=${encodeURIComponent(item.serviceId)}`}>Review record</Link>
            </li>
          ))}
        </ul>
      )}
      <p className="service-completeness__note">
        A missing field is a prompt for editorial review, not proof that the service itself is unavailable or inaccurate.
      </p>
    </section>
  );
}
