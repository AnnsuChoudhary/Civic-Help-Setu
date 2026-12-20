import { useMemo, useState } from 'react';
import {
  buildHazardSummary,
  ELECTRICAL_HAZARDS,
  normalizeHazardLocation,
} from '../services/electricalHazardGuideService';
import './ElectricalHazardReportingGuide.css';

export default function ElectricalHazardReportingGuide() {
  const [hazardId, setHazardId] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [summary, setSummary] = useState('');
  const hazard = ELECTRICAL_HAZARDS.find((item) => item.id === hazardId);
  const emergencyVisible = useMemo(() => Boolean(hazard?.urgent), [hazard]);

  function prepare() {
    if (!hazard) {
      setSummary('Select a hazard category first.');
      return;
    }
    if (!normalizeHazardLocation(location)) {
      setSummary('Provide an approximate location without a full address or identifying detail.');
      return;
    }
    setSummary(buildHazardSummary({ hazardId, location, description }));
  }

  return (
    <main className="hazard-guide">
      <header>
        <p className="hazard-guide__kicker">Safety-first public electrical hazard guide</p>
        <h1>Prepare a safe report from a distance</h1>
      </header>
      <aside className="hazard-guide__emergency" role="alert">
        <strong>Immediate danger:</strong> keep away, keep others away, and contact local
        emergency services or the responsible utility. Do not touch, move, climb,
        photograph at close range or attempt repairs.
      </aside>

      <form onSubmit={(event) => { event.preventDefault(); prepare(); }}>
        <fieldset>
          <legend>Choose a hazard category</legend>
          {ELECTRICAL_HAZARDS.map((item) => (
            <label className="hazard-guide__option" key={item.id}>
              <input
                type="radio"
                name="hazard"
                value={item.id}
                checked={hazardId === item.id}
                onChange={(event) => setHazardId(event.target.value)}
              />
              <span>
                <strong>{item.label}</strong>
                <small>{item.instruction}</small>
              </span>
            </label>
          ))}
        </fieldset>
        {emergencyVisible && (
          <p className="hazard-guide__urgent" role="status">
            Urgent route: prioritize emergency/utility contact over report preparation.
          </p>
        )}
        <label htmlFor="hazard-location">Approximate location</label>
        <input
          id="hazard-location"
          value={location}
          maxLength={160}
          onChange={(event) => setLocation(event.target.value)}
          placeholder="Landmark or broad area"
        />
        <p className="hazard-guide__hint">Avoid full addresses or identifiable resident details.</p>

        <label htmlFor="hazard-description">Safe-distance description (optional)</label>
        <textarea
          id="hazard-description"
          value={description}
          maxLength={500}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="What can be seen safely from where you are?"
        />
        <p className="hazard-guide__hint">Do not approach for a better photograph or measurement.</p>
        <button type="submit">Prepare report summary</button>
      </form>

      {summary && (
        <section className="hazard-guide__summary" aria-live="polite">
          <h2>Report summary</h2>
          <pre>{summary}</pre>
        </section>
      )}

      <section className="hazard-guide__sources">
        <h2>Jurisdiction and source provenance</h2>
        <p>
          Utility ownership and emergency channels vary. Verify the responsible
          operator or local authority before using a contact. If sources,
          contacts or authority ownership conflict or are unavailable, use the
          jurisdiction fallback and emergency services rather than guessing.
        </p>
        <dl>
          <dt>Emergency guidance review date</dt>
          <dd>Not recorded; maintainer verification required before publication.</dd>
          <dt>Official source</dt>
          <dd>Official utility/local authority source URL required for each region.</dd>
          <dt>Dispatch status</dt>
          <dd>Civic Help Setu does not dispatch responders.</dd>
        </dl>
      </section>
    </main>
  );
}
