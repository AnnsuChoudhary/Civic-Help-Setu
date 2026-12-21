import { useState } from 'react';
import './GovernmentResponsibilityExplainer.css';
import { Building2, ChevronDown, Info, Landmark } from 'lucide-react';

/**
 * Plain-language overview of government levels. It intentionally avoids
 * deciding jurisdiction for an individual service; each service record's
 * own jurisdiction and official source remain authoritative.
 */
export default function GovernmentResponsibilityExplainer() {
  const [expanded, setExpanded] = useState(false);
  return (
    <section className="government-responsibility" aria-labelledby="government-responsibility-title">
      <button
        type="button"
        className="government-responsibility__toggle"
        aria-expanded={expanded}
        aria-controls="government-responsibility-content"
        onClick={() => setExpanded((value) => !value)}
      >
        <Info size={17} aria-hidden="true" />
        <span>
          <strong id="government-responsibility-title">Central, State and Local Government: who does what?</strong>
          <small>A quick guide to the levels shown in service records</small>
        </span>
        <ChevronDown size={17} aria-hidden="true" />
      </button>
      {expanded && (
        <div id="government-responsibility-content" className="government-responsibility__content">
          <article>
            <Landmark size={19} aria-hidden="true" />
            <div>
              <h3>Central Government</h3>
              <p>Union ministries and departments administer national programmes, central documents and services that operate across India.</p>
            </div>
          </article>
          <article>
            <Building2 size={19} aria-hidden="true" />
            <div>
              <h3>State Government</h3>
              <p>State departments and agencies administer state-level services, rules and programmes within their jurisdiction.</p>
            </div>
          </article>
          <article>
            <Building2 size={19} aria-hidden="true" />
            <div>
              <h3>Local Government</h3>
              <p>Municipal corporations, municipalities, panchayats and other local bodies may deliver place-based services and certificates.</p>
            </div>
          </article>
          <p className="government-responsibility__caution">
            Some services are shared, delegated or delivered through multiple levels. This overview is not a legal determination. Check the individual service's jurisdiction field and linked official source before applying.
          </p>
        </div>
      )}
    </section>
  );
}
