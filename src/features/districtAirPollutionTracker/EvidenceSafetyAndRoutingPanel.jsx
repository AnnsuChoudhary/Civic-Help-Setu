/**
 * @file EvidenceSafetyAndRoutingPanel.jsx
 * @description Authority router showing state, district, NCR/CAQM, and department
 * variations alongside practical evidence safety guidance and required document checklist.
 */

import { useMemo, useState } from 'react';
import {
  EVIDENCE_SAFETY_GUIDE,
  POLLUTION_CATEGORIES,
  REQUIRED_DOCUMENT_CHECKLIST,
  STATE_AUTHORITY_DIRECTORY,
} from './catalog.js';
import { resolveAuthorityRoute } from './engine.js';
import { safeHttpUrl } from './privacy.js';

export default function EvidenceSafetyAndRoutingPanel() {
  const [selectedState, setSelectedState] = useState('Maharashtra');
  const [selectedDistrict, setSelectedDistrict] = useState('Pune');
  const [selectedCategory, setSelectedCategory] = useState('stack_smoke');
  const [noPriorResponse, setNoPriorResponse] = useState(false);

  const stateEntry = useMemo(
    () => STATE_AUTHORITY_DIRECTORY.find((item) => item.state === selectedState) || STATE_AUTHORITY_DIRECTORY[0],
    [selectedState],
  );

  const route = useMemo(
    () =>
      resolveAuthorityRoute({
        state: selectedState,
        district: selectedDistrict,
        category: selectedCategory,
        noPriorResponse,
      }),
    [selectedState, selectedDistrict, selectedCategory, noPriorResponse],
  );

  const handleStateChange = (nextState) => {
    setSelectedState(nextState);
    const entry = STATE_AUTHORITY_DIRECTORY.find((item) => item.state === nextState);
    setSelectedDistrict(entry?.districts?.[0] || '');
  };

  return (
    <div className="dapt-stack">
      <section className="dapt-card" aria-labelledby="dapt-router-heading">
        <h2 id="dapt-router-heading" className="dapt-section-title">
          Identify the Right Regulator (State, District &amp; Department Routing)
        </h2>
        <p className="dapt-muted">
          Choose your state, district, and observed pollution type to view the applicable statutory authority,
          state/department variations, and official portal links. No data leaves your browser.
        </p>

        <div className="dapt-filter-grid">
          <div className="dapt-field">
            <label htmlFor="route-state">State / UT</label>
            <select
              id="route-state"
              value={selectedState}
              onChange={(e) => handleStateChange(e.target.value)}
            >
              {STATE_AUTHORITY_DIRECTORY.map((item) => (
                <option key={item.id} value={item.state}>
                  {item.state} ({item.boardCode})
                </option>
              ))}
            </select>
          </div>

          <div className="dapt-field">
            <label htmlFor="route-district">District</label>
            <select
              id="route-district"
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
            >
              {(stateEntry?.districts || []).map((district) => (
                <option key={district} value={district}>
                  {district}
                </option>
              ))}
            </select>
          </div>

          <div className="dapt-field">
            <label htmlFor="route-category">Observed pollution type</label>
            <select
              id="route-category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              {POLLUTION_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div className="dapt-field dapt-checkbox-wrap">
            <label htmlFor="route-escalation" className="dapt-checkbox-label">
              <input
                id="route-escalation"
                type="checkbox"
                checked={noPriorResponse}
                onChange={(e) => setNoPriorResponse(e.target.checked)}
              />
              <span>Previous complaint has no published action/inspection update</span>
            </label>
          </div>
        </div>

        {route.emergency && (
          <div className="dapt-alert dapt-alert--critical" role="alert">
            <strong>Immediate safety alert:</strong> Acute chemical odour or suspected gas release requires
            immediate evacuation/moving upwind and contacting emergency services (<strong>112</strong>) before
            documenting anything online.
          </div>
        )}

        <div className="dapt-route-summary">
          <div className="dapt-route-meta">
            <div>
              <span className="dapt-meta-label">Primary regulator</span>
              <p className="dapt-meta-value">{route.primaryAuthority}</p>
            </div>
            <div>
              <span className="dapt-meta-label">CAQM / NCR jurisdiction</span>
              <p className="dapt-meta-value">
                {route.inNcr ? 'Yes — Regional airshed rules apply' : 'No (outside NCR notified zone)'}
              </p>
            </div>
            <div>
              <span className="dapt-meta-label">Source verified date</span>
              <p className="dapt-meta-value">{stateEntry?.lastVerifiedAt || '2026-12-27'}</p>
            </div>
          </div>

          <p className="dapt-detail-note">
            <strong>Department &amp; local-body variation:</strong> {route.departmentVariation}
          </p>
          <p className="dapt-detail-note">
            <strong>Where disclosures appear:</strong> {route.disclosureChannel}
          </p>
          <p className="dapt-detail-note">
            <strong>Helpful details to prepare:</strong> {route.requiredDocsHint}
          </p>

          <ol className="dapt-route-steps" aria-label="Recommended escalation pathway">
            {route.steps.map((step) => {
              const safeUrl = safeHttpUrl(step.url);
              return (
                <li key={`${step.order}-${step.role}`} className="dapt-route-step">
                  <div className="dapt-route-step-head">
                    <span className="dapt-pill">{step.role}</span>
                    <strong>{step.authority}</strong>
                  </div>
                  <p>{step.reason}</p>
                  {safeUrl && (
                    <a href={safeUrl} target="_blank" rel="noopener noreferrer" className="dapt-link">
                      Open official portal: {safeUrl}
                    </a>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section className="dapt-card" aria-labelledby="dapt-safety-heading">
        <h2 id="dapt-safety-heading" className="dapt-section-title">
          Evidence Safety &amp; Complainant Protection Guidance
        </h2>
        <p className="dapt-muted">
          Follow safe, lawful observation practices. Your physical safety and household privacy come before
          collecting documentation.
        </p>
        <div className="dapt-grid-2">
          {EVIDENCE_SAFETY_GUIDE.map((item) => (
            <article
              key={item.id}
              className={`dapt-safety-card dapt-safety-card--${item.severity}`}
            >
              <div className="dapt-safety-head">
                <span className="dapt-badge" data-severity={item.severity}>
                  {item.severity === 'critical'
                    ? '[SAFETY FIRST]'
                    : item.severity === 'high'
                      ? '[PROTECT]'
                      : '[BEST PRACTICE]'}
                </span>
                <span className="dapt-meta-label">{item.category}</span>
              </div>
              <h3>{item.title}</h3>
              <p>{item.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="dapt-card" aria-labelledby="dapt-docs-heading">
        <h2 id="dapt-docs-heading" className="dapt-section-title">
          What to Gather Before Filing on an Official Portal
        </h2>
        <ul className="dapt-checklist">
          {REQUIRED_DOCUMENT_CHECKLIST.map((doc) => (
            <li key={doc.id}>
              <span className="dapt-pill">{doc.required ? 'Recommended' : 'Optional'}</span>
              <span>{doc.label}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
