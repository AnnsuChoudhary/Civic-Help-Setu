import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock3, Trash2 } from 'lucide-react';
import { getAllServices } from '../../services/serviceCatalog';
import { clearRecentServices, readRecentServices } from '../../services/recentServicesService';

export default function RecentServicesPanel() {
  const [recent, setRecent] = useState([]);
  const [storageAvailable, setStorageAvailable] = useState(true);

  const refresh = () => {
    try {
      const records = readRecentServices();
      const catalogue = getAllServices();
      const byId = new Map(catalogue.map((service) => [service.id, service]));
      setRecent(records.map((record) => ({
        ...record,
        service: byId.get(record.id),
      })).filter((record) => record.service));
      setStorageAvailable(true);
    } catch {
      setRecent([]);
      setStorageAvailable(false);
    }
  };

  useEffect(() => {
    refresh();
    const handleStorage = (event) => {
      if (event.key === null || event.key === 'civicbridge_recent_services_v1') refresh();
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const handleClear = () => {
    if (!clearRecentServices()) {
      setStorageAvailable(false);
      return;
    }
    setRecent([]);
  };

  if (!storageAvailable) {
    return <p role="status">Recent services are unavailable because browser storage is blocked.</p>;
  }

  return (
    <section aria-labelledby="recent-services-heading" className="card" style={{ margin: '1rem 0', padding: '1rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h2 id="recent-services-heading" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '.5rem' }}>
            <Clock3 size={18} aria-hidden="true" /> Recently viewed services
          </h2>
          <p style={{ margin: '.35rem 0 0', color: 'var(--text-secondary)' }}>
            Stored only in this browser. Search terms and personal details are never saved here.
          </p>
        </div>
        {recent.length > 0 && (
          <button type="button" onClick={handleClear} className="btn btn-secondary" aria-label="Clear recently viewed services">
            <Trash2 size={16} aria-hidden="true" /> Clear history
          </button>
        )}
      </div>
      {recent.length === 0 ? (
        <p role="status" style={{ marginBottom: 0 }}>Services you open will appear here on this device.</p>
      ) : (
        <ul style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '.5rem', listStyle: 'none', padding: 0, margin: '1rem 0 0' }}>
          {recent.map(({ id, service, viewedAt }) => (
            <li key={id} style={{ minWidth: 0 }}>
              <Link to={`/services/${encodeURIComponent(id)}`} style={{ display: 'block', padding: '.75rem', border: '1px solid var(--border-main)', borderRadius: '.5rem' }}>
                <strong>{service.name || service.title || id}</strong>
                <span style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '.8rem' }}>
                  Viewed {viewedAt ? new Date(viewedAt).toLocaleDateString() : 'recently'}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
