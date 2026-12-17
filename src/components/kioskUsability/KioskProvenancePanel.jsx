import { AlertTriangle, CheckCircle2, ExternalLink, Info, ShieldAlert } from 'lucide-react';
import { assessSourceCurrency } from '../../services/kioskUsabilityService';

export default function KioskProvenancePanel({ scenario, referenceDate }) {
  const prov = scenario?.provenance;
  if (!prov) return null;

  const currency = assessSourceCurrency(scenario, referenceDate);

  return (
    <section
      className="kiosk-card kiosk-provenance"
      aria-labelledby="kiosk-provenance-heading"
    >
      <div className="kiosk-provenance__header">
        <div>
          <h2 id="kiosk-provenance-heading" className="kiosk-card__title">
            Source Provenance & Legal Currency
          </h2>
          <p className="kiosk-card__muted">
            Traceable standards used to explain kiosk barriers in this fictional scenario.
          </p>
        </div>
        <div className="kiosk-provenance__badges">
          {currency.isStale ? (
            <span className="kiosk-badge kiosk-badge--warning" role="status">
              <AlertTriangle size={14} aria-hidden="true" /> Stale Source Warning
            </span>
          ) : (
            <span className="kiosk-badge kiosk-badge--ok">
              <CheckCircle2 size={14} aria-hidden="true" /> Verified Reference
            </span>
          )}
          {currency.hasUnverifiedContent && (
            <span className="kiosk-badge kiosk-badge--unverified" role="status">
              <ShieldAlert size={14} aria-hidden="true" /> Unverified Content Flagged
            </span>
          )}
        </div>
      </div>

      <dl className="kiosk-provenance__meta">
        <div>
          <dt>Jurisdiction</dt>
          <dd>{prov.jurisdiction}</dd>
        </div>
        <div>
          <dt>Source Version</dt>
          <dd>{prov.sourceVersion}</dd>
        </div>
        <div>
          <dt>Effective Date</dt>
          <dd>{prov.effectiveDate}</dd>
        </div>
        <div>
          <dt>Last Verified</dt>
          <dd>{prov.lastVerified}</dd>
        </div>
      </dl>

      {currency.warnings.length > 0 && (
        <div className="kiosk-alert kiosk-alert--warning" role="alert">
          <AlertTriangle size={16} aria-hidden="true" />
          <div>
            {currency.warnings.map((w) => (
              <p key={w}>{w}</p>
            ))}
          </div>
        </div>
      )}

      <ul className="kiosk-citations" aria-label="Supporting standards and citations">
        {prov.citations.map((cit) => (
          <li key={cit.id} className="kiosk-citations__item">
            <div className="kiosk-citations__top">
              <strong>{cit.title}</strong>
              <span
                className={`kiosk-badge ${
                  cit.verificationStatus === 'verified'
                    ? 'kiosk-badge--ok'
                    : cit.verificationStatus === 'unverified'
                    ? 'kiosk-badge--unverified'
                    : 'kiosk-badge--warning'
                }`}
              >
                {cit.verificationStatus === 'verified'
                  ? 'Verified'
                  : cit.verificationStatus === 'unverified'
                  ? 'Unverified'
                  : 'Stale'}
              </span>
            </div>
            <p className="kiosk-citations__meta">
              Version: {cit.sourceVersion} · Effective: {cit.effectiveDate} · Checked: {cit.lastVerified}
            </p>
            <p className="kiosk-citations__summary">{cit.summary}</p>
            {cit.url && (
              <a
                href={cit.url}
                target="_blank"
                rel="noopener noreferrer"
                className="kiosk-citations__link"
              >
                <Info size={13} aria-hidden="true" /> Reference Portal <ExternalLink size={12} aria-hidden="true" />
              </a>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
