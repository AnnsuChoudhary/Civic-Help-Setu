/**
 * @file AuthorityAndMeasuresPanel.jsx
 * @description State, department, and issue-type finder showing applicable
 * dust-control measures, responsible authorities, ordered steps, document
 * checklists, official portal links, and last-verified dates.
 */

import { useMemo, useState } from 'react';
import {
  ISSUE_TYPE_OPTIONS,
  STATE_OPTIONS,
} from './catalog.js';
import { findAuthoritiesAndMeasures } from './engine.js';
import { DEPARTMENT_ROLES } from './schema.js';

const DEPARTMENT_OPTIONS = [
  { id: 'all', label: 'All departments' },
  { id: DEPARTMENT_ROLES.MUNICIPAL_ULB, label: 'Municipal / ULB (debris, roads, drains)' },
  { id: DEPARTMENT_ROLES.POLLUTION_CONTROL, label: 'SPCB / PCC (air directives, burning)' },
  { id: DEPARTMENT_ROLES.BUILDING_WORKS, label: 'Building / Town Planning / Works' },
  { id: DEPARTMENT_ROLES.GRIEVANCE_ESCALATION, label: 'Grievance escalation portals' },
];

export default function AuthorityAndMeasuresPanel({ asOfDate, copy, statusBadgeClass }) {
  const [stateId, setStateId] = useState('DL');
  const [departmentRole, setDepartmentRole] = useState('all');
  const [issueType, setIssueType] = useState('uncovered_stockpile');

  const result = useMemo(
    () => findAuthoritiesAndMeasures({ stateId, departmentRole, issueType, asOfDate }),
    [stateId, departmentRole, issueType, asOfDate],
  );

  return (
    <section aria-labelledby="ucdm-finder-heading" className="ucdm-stack">
      <div className="ucdm-card">
        <h2 id="ucdm-finder-heading">Dust-control measures &amp; authority finder</h2>
        <p className="ucdm-muted">
          Choose your state/UT, department role, and dust issue category to see which official
          rules and complaint channels apply. This tool does not submit complaints or confirm site
          violations.
        </p>

        <div className="ucdm-filters-grid">
          <div className="ucdm-field">
            <label htmlFor="ucdm-finder-state">State / UT</label>
            <select
              id="ucdm-finder-state"
              value={stateId}
              onChange={(event) => setStateId(event.target.value)}
            >
              {STATE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="ucdm-field">
            <label htmlFor="ucdm-finder-department">Department role</label>
            <select
              id="ucdm-finder-department"
              value={departmentRole}
              onChange={(event) => setDepartmentRole(event.target.value)}
            >
              {DEPARTMENT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="ucdm-field">
            <label htmlFor="ucdm-finder-issue">Issue category</label>
            <select
              id="ucdm-finder-issue"
              value={issueType}
              onChange={(event) => setIssueType(event.target.value)}
            >
              <option value="all">All dust &amp; debris categories</option>
              {ISSUE_TYPE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {result.usedFallback && (
          <div className="ucdm-banner ucdm-banner--warning" role="status">
            <strong>National baseline fallback shown.</strong>{' '}
            Local ward portals for this state or department filter are not yet indexed here. Check
            your municipality (ULB) and State PCB/PCC directly via CPCB or CPGRAMS below.
          </div>
        )}
      </div>

      <div className="ucdm-stack">
        <h3>Applicable dust-control measures ({result.measures.length})</h3>
        <div className="ucdm-grid">
          {result.measures.map((measure) => (
            <article key={measure.id} className="ucdm-card">
              <div className="ucdm-card-head">
                <span className="ucdm-chip">Tier: {measure.tier}</span>
                {measure.freshness && (
                  <span className={statusBadgeClass(measure.freshness.status)}>
                    {copy.statusLabels[measure.freshness.status] || measure.freshness.status}
                  </span>
                )}
              </div>
              <h4>{measure.title}</h4>
              <p className="ucdm-muted"><strong>Applies to:</strong> {measure.appliesTo}</p>
              <p>{measure.plainExplanation}</p>
              {measure.freshness?.warning && (
                <p className="ucdm-warning-text">{measure.freshness.warning}</p>
              )}
              <div className="ucdm-meta-row">
                <span>Last verified: {measure.lastVerifiedAt || 'unconfirmed'}</span>
                {measure.sourceUrl && (
                  <a href={measure.sourceUrl} target="_blank" rel="noopener noreferrer">
                    {measure.sourceTitle}
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>

      <div className="ucdm-stack">
        <h3>Official complaint channels &amp; preparation steps ({result.authorities.length})</h3>
        <div className="ucdm-grid">
          {result.authorities.map((authority) => (
            <article key={authority.id} className="ucdm-card">
              <div className="ucdm-card-head">
                <span className="ucdm-chip">Role: {authority.departmentRole}</span>
                {authority.freshness && (
                  <span className={statusBadgeClass(authority.freshness.status)}>
                    {copy.statusLabels[authority.freshness.status] || authority.freshness.status}
                  </span>
                )}
              </div>
              <h4>{authority.name}</h4>
              <p>{authority.handles}</p>
              {authority.freshness?.warning && (
                <p className="ucdm-warning-text">{authority.freshness.warning}</p>
              )}

              <h5>Recommended steps</h5>
              <ol className="ucdm-list">
                {authority.steps.map((step, index) => (
                  <li key={`${authority.id}-step-${index}`}>{step}</li>
                ))}
              </ol>

              <h5>Documents / details to keep ready</h5>
              <ul className="ucdm-list">
                {authority.documents.map((doc, index) => (
                  <li key={`${authority.id}-doc-${index}`}>
                    {doc.label}{' '}
                    <span className="ucdm-muted">
                      ({doc.required ? 'recommended' : 'optional'})
                    </span>
                  </li>
                ))}
              </ul>

              <div className="ucdm-meta-row">
                <span>Last verified: {authority.lastVerifiedAt || 'unconfirmed'}</span>
                {authority.sourceUrl ? (
                  <a href={authority.sourceUrl} target="_blank" rel="noopener noreferrer">
                    Open official portal
                  </a>
                ) : (
                  <span className="ucdm-muted">Link unavailable</span>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
