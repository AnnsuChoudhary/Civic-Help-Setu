import { SITUATION_GUIDES, STATE_PROFILES } from './catalog.js';
import { getSafeEmergencyHref, getSafeSourceHref } from './privacy.js';
import { DOCUMENT_REQUIREMENTS } from './schema.js';

const REQUIREMENT_LABELS = Object.freeze({
  [DOCUMENT_REQUIREMENTS.REQUIRED]: 'Required',
  [DOCUMENT_REQUIREMENTS.OPTIONAL]: 'Optional',
  [DOCUMENT_REQUIREMENTS.NOT_NEEDED]: 'Not needed',
});

export default function AuthorityPlanner({
  selectedState,
  onStateChange,
  district,
  onDistrictChange,
  situation,
  onSituationChange,
  route,
  onOpenTracker,
}) {
  const activeProfile =
    STATE_PROFILES.find((p) => p.state === selectedState) || STATE_PROFILES[0];

  return (
    <section className="cfsh-panel" aria-labelledby="cfsh-authority-heading">
      <h2 id="cfsh-authority-heading" className="cfsh-section-title">
        Identify the Right Authority, Steps &amp; Documents
      </h2>
      <p className="cfsh-muted">
        Select your coastal state/UT, harbour or district, and situation to view the responsible
        government department, required steps, and official links. This guide does not submit
        applications or confirm eligibility.
      </p>

      <div className="cfsh-form-grid">
        <div className="cfsh-field">
          <label htmlFor="cfsh-route-state">Coastal State / Union Territory</label>
          <select
            id="cfsh-route-state"
            value={selectedState}
            onChange={(e) => onStateChange(e.target.value)}
          >
            {STATE_PROFILES.map((profile) => (
              <option key={profile.state} value={profile.state}>
                {profile.state}
              </option>
            ))}
          </select>
        </div>

        <div className="cfsh-field">
          <label htmlFor="cfsh-route-district">District / Harbour Zone (optional)</label>
          <input
            id="cfsh-route-district"
            type="text"
            list="cfsh-district-suggestions"
            value={district}
            onChange={(e) => onDistrictChange(e.target.value)}
            placeholder="e.g. Ratnagiri, Ernakulam, Paradip"
            maxLength={80}
          />
          <datalist id="cfsh-district-suggestions">
            {activeProfile.sampleDistricts.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
        </div>

        <div className="cfsh-field">
          <label htmlFor="cfsh-route-situation">What do you need help with?</label>
          <select
            id="cfsh-route-situation"
            value={situation}
            onChange={(e) => onSituationChange(e.target.value)}
          >
            {Object.values(SITUATION_GUIDES).map((guide) => (
              <option key={guide.id} value={guide.id}>
                {guide.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {route.usesEmergencyBanner && (
        <div className="cfsh-banner cfsh-banner--danger" role="alert">
          <strong>Immediate Danger at Sea?</strong> Do not use this website to seek rescue. Contact
          official maritime search and rescue (1554) or National Emergency (112) immediately.
        </div>
      )}

      {!route.hasVerifiedStatePortal && (
        <div className="cfsh-banner cfsh-banner--warning" role="status">
          <strong>Official State Portal Not Yet Verified Here:</strong> Use national official
          sources (IMD, INCOIS, NDMA SACHET) below and confirm your local coastal district
          fisheries or port authority office directly.
        </div>
      )}

      <div className="cfsh-card cfsh-route-result">
        <div className="cfsh-card-header">
          <div>
            <span className="cfsh-badge cfsh-badge--accent">{route.coast}</span>
            <h3 className="cfsh-card-title">{route.situationTitle}</h3>
          </div>
          <span className="cfsh-badge cfsh-badge--neutral">{route.district}</span>
        </div>

        <dl className="cfsh-meta-grid">
          <div>
            <dt>Primary Role</dt>
            <dd>{route.authorityRole}</dd>
          </div>
          <div>
            <dt>State Fisheries Dept</dt>
            <dd>{route.fisheriesAuthority}</dd>
          </div>
          <div>
            <dt>Harbour / Port Authority</dt>
            <dd>{route.harbourAuthority}</dd>
          </div>
          <div>
            <dt>Disaster Authority</dt>
            <dd>{route.disasterAuthority}</dd>
          </div>
        </dl>

        <p className="cfsh-note">{route.variationNote}</p>

        <div className="cfsh-two-col">
          <div>
            <h4 className="cfsh-subhead">Recommended Official Steps</h4>
            <ol className="cfsh-steps-list">
              {route.steps.map((step, index) => (
                <li key={`${route.situationTitle}-step-${index}`}>{step}</li>
              ))}
            </ol>
          </div>

          <div>
            <h4 className="cfsh-subhead">Documents / References Checklist</h4>
            <ul className="cfsh-doc-list">
              {route.documents.map((doc, index) => (
                <li key={`${route.situationTitle}-doc-${index}`}>
                  <span
                    className={`cfsh-badge cfsh-badge--doc-${doc.requirement}`}
                  >
                    {REQUIREMENT_LABELS[doc.requirement] || 'Optional'}
                  </span>{' '}
                  <span>{doc.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {route.contacts.length > 0 && (
          <div className="cfsh-inline-section">
            <h4 className="cfsh-subhead">Relevant Authorized Contacts (Confirm Availability)</h4>
            <ul className="cfsh-link-list">
              {route.contacts.map((contact) => {
                const telHref = getSafeEmergencyHref(contact.displayNumber);
                return (
                  <li key={contact.id}>
                    <strong>{contact.label}:</strong>{' '}
                    {telHref ? (
                      <a href={telHref}>{contact.displayNumber}</a>
                    ) : (
                      <span>{contact.displayNumber}</span>
                    )}{' '}
                    <span className="cfsh-muted">(Verified {contact.lastVerifiedDate})</span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className="cfsh-inline-section">
          <h4 className="cfsh-subhead">Official Sources to Verify Directly</h4>
          <ul className="cfsh-link-list">
            {route.sources.map((src) => {
              const href = getSafeSourceHref(src.url);
              if (!href) return null;
              return (
                <li key={src.id}>
                  <a href={href} target="_blank" rel="noopener noreferrer">
                    {src.name}
                  </a>{' '}
                  <span className="cfsh-muted">
                    — {src.jurisdiction} (Last verified: {src.lastVerifiedDate})
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="cfsh-route-footer">
          <p className="cfsh-disclaimer">{route.disclaimer}</p>
          <button
            type="button"
            className="cfsh-btn cfsh-btn--secondary"
            onClick={onOpenTracker}
          >
            Log This Check Privately (Local Only)
          </button>
        </div>
      </div>
    </section>
  );
}
