import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

const PrivacyInfoLink = () => (
  <div className="footer-privacy-summary" style={{ display: 'grid', gap: '0.35rem' }}>
    <Link
      to="/privacy"
      aria-label="Read privacy information and data controls"
      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
    >
      <ShieldCheck size={15} aria-hidden="true" />
      <span>Privacy information</span>
    </Link>
    <p style={{ margin: 0, maxWidth: '34ch', color: 'var(--text-secondary)', fontSize: '0.78rem', lineHeight: 1.5 }}>
      Review the platform's privacy information, consent options, data export,
      and available data-management controls before using personal features.
    </p>
  </div>
);

export default PrivacyInfoLink;
