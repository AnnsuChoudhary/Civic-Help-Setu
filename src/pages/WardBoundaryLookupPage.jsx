import { useMemo, useState } from 'react';
import {
  createWardLookupFixture,
  normalizeLocalityQuery,
  resolveFixtureLocation,
  sanitizeCoordinate,
  WARD_LOOKUP_FIXTURE_NOTICE,
  WARD_LOOKUP_LOCALITIES,
} from '../services/wardLookupService';
import './WardBoundaryLookupPage.css';

export default function WardBoundaryLookupPage() {
  const registry = useMemo(() => createWardLookupFixture(), []);
  const [locality, setLocality] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [accuracy, setAccuracy] = useState('15');
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');
  const [result, setResult] = useState(null);
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionState, setCorrectionState] = useState('');

  const localityMatches = useMemo(() => {
    const query = normalizeLocalityQuery(locality).toLowerCase();
    if (!query) return WARD_LOOKUP_LOCALITIES;
    return WARD_LOOKUP_LOCALITIES.filter((item) =>
      `${item.name} ${item.note}`.toLowerCase().includes(query)
    );
  }, [locality]);

  function chooseLocality(item) {
    setLocality(item.name);
    setLat(String(item.lat));
    setLng(String(item.lng));
    setMessage('Fixture locality selected. Replace these points with verified municipal data for a real lookup.');
  }

  function lookup(event) {
    event?.preventDefault();
    const parsedLat = sanitizeCoordinate(lat, -90, 90);
    const parsedLng = sanitizeCoordinate(lng, -180, 180);
    const parsedAccuracy = sanitizeCoordinate(accuracy, 0, 5000);
    if (parsedLat === null || parsedLng === null) {
      setStatus('error');
      setMessage('Enter valid latitude and longitude coordinates.');
      setResult(null);
      return;
    }
    if (parsedAccuracy === null) {
      setStatus('error');
      setMessage('Location accuracy must be between 0 and 5000 metres.');
      setResult(null);
      return;
    }
    setStatus('loading');
    setMessage('Checking the illustrative boundary registry.');
    window.setTimeout(() => {
      try {
        const resolved = resolveFixtureLocation(registry, parsedLat, parsedLng, parsedAccuracy);
        setResult(resolved);
        setStatus(resolved.status === 'confident' ? 'success' : 'ambiguous');
        setMessage(resolved.explanation);
      } catch (error) {
        setStatus('error');
        setMessage(error instanceof Error ? error.message : 'The lookup could not be completed.');
        setResult(null);
      }
    }, 150);
  }

  function submitCorrection(event) {
    event.preventDefault();
    if (!normalizeLocalityQuery(correctionReason) || correctionReason.trim().length < 10) {
      setCorrectionState('Enter at least 10 characters explaining the correction.');
      return;
    }
    try {
      const submission = registry.submitCorrection(
        { id: 'fixture-citizen', role: 'citizen' },
        `lookup-${Date.now()}`,
        result?.candidates?.[0]?.wardId || 'WARD-UNKNOWN',
        correctionReason
      );
      setCorrectionState(`Correction submitted for review (reference ${submission.id}).`);
    } catch (error) {
      setCorrectionState(error instanceof Error ? error.message : 'Correction could not be submitted.');
    }
  }

  return (
    <main className="ward-lookup">
      <header className="ward-lookup__hero">
        <p className="ward-lookup__eyebrow">Ward and department lookup</p>
        <h1>Find a likely municipal ward</h1>
        <p>
          Enter a locality or coordinates to try the citizen lookup workflow. This
          prototype contains no official public boundary data.
        </p>
      </header>

      <aside className="ward-lookup__notice" role="note">
        <strong>Verification required:</strong> {WARD_LOOKUP_FIXTURE_NOTICE}
      </aside>

      <form className="ward-lookup__form" onSubmit={lookup} noValidate>
        <label htmlFor="ward-locality">Locality</label>
        <input
          id="ward-locality"
          value={locality}
          onChange={(event) => setLocality(event.target.value)}
          placeholder="Search a fixture locality"
          maxLength={120}
        />
        <div className="ward-lookup__localities" aria-label="Fixture locality results">
          {localityMatches.map((item) => (
            <button type="button" key={item.id} onClick={() => chooseLocality(item)}>
              {item.name}
            </button>
          ))}
          {localityMatches.length === 0 && <p>No fixture locality matches. Coordinates may still be entered manually.</p>}
        </div>

        <div className="ward-lookup__coordinates">
          <div>
            <label htmlFor="ward-lat">Latitude</label>
            <input id="ward-lat" inputMode="decimal" value={lat} onChange={(event) => setLat(event.target.value)} />
          </div>
          <div>
            <label htmlFor="ward-lng">Longitude</label>
            <input id="ward-lng" inputMode="decimal" value={lng} onChange={(event) => setLng(event.target.value)} />
          </div>
          <div>
            <label htmlFor="ward-accuracy">GPS accuracy (metres)</label>
            <input id="ward-accuracy" inputMode="numeric" value={accuracy} onChange={(event) => setAccuracy(event.target.value)} />
          </div>
        </div>
        <button className="ward-lookup__submit" type="submit">Look up fixture ward</button>
      </form>

      <section className="ward-lookup__result" aria-live="polite" aria-busy={status === 'loading'}>
        <h2>Lookup result</h2>
        {status === 'idle' && <p>Choose a fixture locality or enter coordinates to begin.</p>}
        {status === 'loading' && <p role="status">Checking boundaries…</p>}
        {(status === 'success' || status === 'ambiguous') && result && (
          <>
            <p>{message}</p>
            {result.candidates.map((candidate) => (
              <article className="ward-lookup__candidate" key={`${candidate.boundaryId}-${candidate.boundaryVersion}`}>
                <h3>{candidate.wardName}</h3>
                <p>
                  Responsible department:{' '}
                  {candidate.department === 'FIXTURE-PUBLIC-WORKS'
                    ? 'Fixture Public Works'
                    : candidate.department === 'FIXTURE-SANITATION'
                      ? 'Fixture Sanitation'
                      : candidate.department}
                </p>
                <p>Boundary: {candidate.boundaryId} · likely, not official</p>
              </article>
            ))}
          </>
        )}
        {status === 'error' && <p role="alert">{message}</p>}
      </section>

      {(status === 'success' || status === 'ambiguous') && (
        <section className="ward-lookup__correction" aria-labelledby="ward-correction-title">
          <h2 id="ward-correction-title">Suggest a correction</h2>
          <p>Corrections are submitted for human review and do not change boundary records.</p>
          <form onSubmit={submitCorrection}>
            <label htmlFor="ward-correction">What appears incorrect?</label>
            <textarea
              id="ward-correction"
              value={correctionReason}
              onChange={(event) => setCorrectionReason(event.target.value)}
              maxLength={500}
            />
            <button type="submit">Submit correction</button>
          </form>
          {correctionState && <p role="status">{correctionState}</p>}
        </section>
      )}

      <section className="ward-lookup__sources">
        <h2>Source and maintenance</h2>
        <p>
          Real deployment data must cite an official issuing authority, source URL,
          jurisdiction, verification date and effective period. This page currently
          uses marked test fixtures only.
        </p>
      </section>
    </main>
  );
}
