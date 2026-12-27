/**
 * @file AuthorityChecklist.jsx
 * @description Authority finder, official steps & document checklist, and
 * privacy-safe local reference tracker (#6488).
 *
 * Explicitly clarifies that Civic Help Setu does not submit applications,
 * verify eligibility, or hold official case status.
 */

import { useMemo, useState } from 'react';
import { DEFAULT_AS_OF_DATE } from './catalog.js';
import { resolveAuthorities } from './engine.js';
import { sanitizeReferenceEntry, safeHttpUrl } from './privacy.js';
import { validateReferenceEntry } from './schema.js';

export default function AuthorityChecklist({
  authorities,
  checkedDocs,
  onToggleDoc,
  referenceEntries,
  onAddReference,
  onDeleteReference,
  onPrintSummary,
  storageMode,
}) {
  const states = useMemo(() => [...new Set(authorities.map((a) => a.state))], [authorities]);
  const [selectedState, setSelectedState] = useState('all');
  const [selectedDistrict, setSelectedDistrict] = useState('all');
  const [selectedDepartment, setSelectedDepartment] = useState('all');

  const districts = useMemo(() => {
    const list =
      selectedState === 'all'
        ? authorities
        : authorities.filter((a) => a.state === selectedState);
    return [...new Set(list.map((a) => a.district))];
  }, [authorities, selectedState]);

  const departments = useMemo(() => {
    const list = authorities.filter((a) => {
      if (selectedState !== 'all' && a.state !== selectedState) return false;
      if (selectedDistrict !== 'all' && a.district !== selectedDistrict) return false;
      return true;
    });
    return [...new Set(list.map((a) => a.department))];
  }, [authorities, selectedState, selectedDistrict]);

  const matched = useMemo(
    () =>
      resolveAuthorities(authorities, {
        state: selectedState,
        district: selectedDistrict,
        department: selectedDepartment,
      }),
    [authorities, selectedState, selectedDistrict, selectedDepartment],
  );

  const [form, setForm] = useState({
    state: states[0] || 'Uttarakhand',
    district: authorities[0]?.district || 'Chamoli',
    corridorLabel: '',
    observedDate: DEFAULT_AS_OF_DATE,
    referenceCode: '',
    authorityNote: '',
    observationNote: '',
    officialStatus: 'local_unverified_note',
  });
  const [formErrors, setFormErrors] = useState([]);
  const [formNotice, setFormNotice] = useState('');

  const formDistrictOptions = useMemo(() => {
    const list = authorities.filter((a) => a.state === form.state);
    return [...new Set(list.map((a) => a.district))];
  }, [authorities, form.state]);

  function handleFormSubmit(event) {
    event.preventDefault();
    const validation = validateReferenceEntry(form);
    if (!validation.valid) {
      setFormErrors(validation.errors);
      setFormNotice('');
      return;
    }

    const sanitizedResult = sanitizeReferenceEntry({
      ...form,
      id: `ref-${Date.now()}`,
      officialStatus: 'local_unverified_note',
      savedAt: new Date().toISOString(),
    });

    onAddReference(sanitizedResult.entry);
    setFormErrors([]);
    if (sanitizedResult.hadSensitiveData) {
      setFormNotice(
        `Saved locally. Sensitive data was automatically redacted: ${sanitizedResult.redactedKinds.join(', ')}.`,
      );
    } else {
      setFormNotice('Saved locally on this device only. No government submission was sent.');
    }

    setForm((prev) => ({
      ...prev,
      corridorLabel: '',
      referenceCode: '',
      authorityNote: '',
      observationNote: '',
    }));
  }

  return (
    <div className="lrc-authority-wrap">
      <section className="lrc-card" aria-labelledby="lrc-finder-heading">
        <h2 id="lrc-finder-heading" className="lrc-section-title">
          Identify the Correct Authority &amp; Required Documents
        </h2>
        <p className="lrc-muted">
          Road closure powers depend on your state, district, and road category. Select a
          location below to see who issues official orders, what steps to follow, and which
          documents to keep ready.
        </p>

        <div className="lrc-filter-grid">
          <div className="lrc-field">
            <label htmlFor="lrc-auth-state">State</label>
            <select
              id="lrc-auth-state"
              value={selectedState}
              onChange={(e) => {
                setSelectedState(e.target.value);
                setSelectedDistrict('all');
                setSelectedDepartment('all');
              }}
            >
              <option value="all">All states</option>
              {states.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="lrc-field">
            <label htmlFor="lrc-auth-district">District</label>
            <select
              id="lrc-auth-district"
              value={selectedDistrict}
              onChange={(e) => {
                setSelectedDistrict(e.target.value);
                setSelectedDepartment('all');
              }}
            >
              <option value="all">All districts</option>
              {districts.map((dist) => (
                <option key={dist} value={dist}>
                  {dist}
                </option>
              ))}
            </select>
          </div>

          <div className="lrc-field">
            <label htmlFor="lrc-auth-dept">Department / Road Authority</label>
            <select
              id="lrc-auth-dept"
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
            >
              <option value="all">All departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>
        </div>

        {matched.length === 0 ? (
          <p className="lrc-callout lrc-callout--warning" role="status">
            No matching authority card for this combination. Try resetting one of the filters.
          </p>
        ) : (
          <div className="lrc-card-grid">
            {matched.map((item) => {
              const primaryHref = safeHttpUrl(item.portalUrl);
              const secondaryHref = safeHttpUrl(item.secondaryUrl);
              const escalationHref = safeHttpUrl(item.escalationUrl);
              return (
                <article key={item.id} className="lrc-subcard">
                  <div className="lrc-card-top">
                    <span className="lrc-chip">{item.state} · {item.district}</span>
                    <span className="lrc-chip lrc-chip--outline">{item.jurisdiction}</span>
                  </div>
                  <h3>{item.roadClass}</h3>
                  <p className="lrc-meta-line">
                    <strong>Issuing authority:</strong> {item.issuingAuthority}
                  </p>
                  <p className="lrc-meta-line">
                    <strong>Last verified:</strong> {item.lastVerifiedAt}
                  </p>
                  <p>{item.plainLanguageScope}</p>

                  <h4>Required steps before travelling or escalating</h4>
                  <ol className="lrc-steps-list">
                    {item.requiredSteps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>

                  <h4>Documents &amp; details checklist (saved locally)</h4>
                  <ul className="lrc-checklist">
                    {item.requiredDocuments.map((doc) => {
                      const docKey = `${item.id}::${doc}`;
                      const checked = checkedDocs.includes(docKey);
                      return (
                        <li key={docKey}>
                          <label className="lrc-check-label">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => onToggleDoc(docKey)}
                            />
                            <span>{doc}</span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="lrc-link-row">
                    {primaryHref && (
                      <a href={primaryHref} target="_blank" rel="noopener noreferrer" className="lrc-btn lrc-btn--secondary">
                        Primary Portal
                      </a>
                    )}
                    {secondaryHref && (
                      <a href={secondaryHref} target="_blank" rel="noopener noreferrer" className="lrc-btn lrc-btn--ghost">
                        Related Notice Portal
                      </a>
                    )}
                    {escalationHref && (
                      <a href={escalationHref} target="_blank" rel="noopener noreferrer" className="lrc-btn lrc-btn--ghost">
                        Escalation / Alerts
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="lrc-card" aria-labelledby="lrc-ref-heading">
        <div className="lrc-section-head">
          <div>
            <h2 id="lrc-ref-heading" className="lrc-section-title">
              Privacy-Safe Personal Reference Log (Local Only)
            </h2>
            <p className="lrc-muted">
              Keep track of an official notice ID or your own road-check note in your browser
              ({storageMode === 'localStorage' ? 'saved on this device' : 'session memory only'}).
              This tool <strong>does not submit applications, grievances, or verify eligibility</strong>.
            </p>
          </div>
          <button type="button" className="lrc-btn lrc-btn--secondary" onClick={onPrintSummary}>
            Print Redacted Summary
          </button>
        </div>

        <div className="lrc-callout lrc-callout--info" role="note">
          <strong>Privacy guard:</strong> Do not enter Aadhaar, PAN, phone numbers, emails, OTPs,
          passwords, bank details, or vehicle number plates. Any matching patterns are automatically
          redacted before saving.
        </div>

        <form className="lrc-form" onSubmit={handleFormSubmit} noValidate>
          <div className="lrc-filter-grid">
            <div className="lrc-field">
              <label htmlFor="lrc-ref-state">State *</label>
              <select
                id="lrc-ref-state"
                value={form.state}
                onChange={(e) => {
                  const nextState = e.target.value;
                  const firstDist = authorities.find((a) => a.state === nextState)?.district || '';
                  setForm((prev) => ({ ...prev, state: nextState, district: firstDist }));
                }}
              >
                {states.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="lrc-field">
              <label htmlFor="lrc-ref-district">District *</label>
              <select
                id="lrc-ref-district"
                value={form.district}
                onChange={(e) => setForm((prev) => ({ ...prev, district: e.target.value }))}
              >
                {formDistrictOptions.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist}
                  </option>
                ))}
              </select>
            </div>

            <div className="lrc-field">
              <label htmlFor="lrc-ref-date">Observed Date (YYYY-MM-DD) *</label>
              <input
                id="lrc-ref-date"
                type="date"
                value={form.observedDate}
                onChange={(e) => setForm((prev) => ({ ...prev, observedDate: e.target.value }))}
              />
            </div>
          </div>

          <div className="lrc-filter-grid lrc-filter-grid--two">
            <div className="lrc-field">
              <label htmlFor="lrc-ref-corridor">Road / Corridor Label *</label>
              <input
                id="lrc-ref-corridor"
                type="text"
                placeholder="e.g. Valley Link Road Km 4 near culvert"
                value={form.corridorLabel}
                onChange={(e) => setForm((prev) => ({ ...prev, corridorLabel: e.target.value }))}
              />
            </div>

            <div className="lrc-field">
              <label htmlFor="lrc-ref-code">Official Notice / Order Ref (optional)</label>
              <input
                id="lrc-ref-code"
                type="text"
                placeholder="e.g. DDMA-ORD-2026-14"
                value={form.referenceCode}
                onChange={(e) => setForm((prev) => ({ ...prev, referenceCode: e.target.value }))}
              />
            </div>
          </div>

          <div className="lrc-field">
            <label htmlFor="lrc-ref-note">Personal Observation Note (optional, redacted before save)</label>
            <textarea
              id="lrc-ref-note"
              rows={3}
              maxLength={600}
              placeholder="Describe signage or notice gap without personal contact or vehicle details."
              value={form.observationNote}
              onChange={(e) => setForm((prev) => ({ ...prev, observationNote: e.target.value }))}
            />
          </div>

          {formErrors.length > 0 && (
            <div className="lrc-callout lrc-callout--danger" role="alert">
              <strong>Please fix before saving:</strong>
              <ul>
                {formErrors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {formNotice && (
            <p className="lrc-callout lrc-callout--success" role="status" aria-live="polite">
              {formNotice}
            </p>
          )}

          <div className="lrc-link-row">
            <button type="submit" className="lrc-btn lrc-btn--primary">
              Save Local Note (Not Submitted)
            </button>
          </div>
        </form>

        <div className="lrc-subsection">
          <h3 className="lrc-subheading">Saved Local Reference Notes ({referenceEntries.length})</h3>
          {referenceEntries.length === 0 ? (
            <p className="lrc-muted">No local notes saved yet.</p>
          ) : (
            <ul className="lrc-saved-list">
              {referenceEntries.map((entry) => (
                <li key={entry.id} className="lrc-saved-item">
                  <div>
                    <div className="lrc-card-top">
                      <strong>{entry.corridorLabel}</strong>
                      <span className="lrc-badge lrc-badge--local">
                        Local unverified note
                      </span>
                    </div>
                    <p className="lrc-meta-line">
                      {entry.state} · {entry.district} · Observed {entry.observedDate}
                      {entry.referenceCode ? ` · Ref: ${entry.referenceCode}` : ''}
                    </p>
                    {entry.observationNote && <p>{entry.observationNote}</p>}
                  </div>
                  <button
                    type="button"
                    className="lrc-btn lrc-btn--ghost"
                    onClick={() => onDeleteReference(entry.id)}
                    aria-label={`Remove local note for ${entry.corridorLabel}`}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
