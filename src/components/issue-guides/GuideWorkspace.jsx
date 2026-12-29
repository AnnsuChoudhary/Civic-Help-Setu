import { useEffect, useMemo, useState } from 'react';
import './GuideWorkspace.guidance.css';

const STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir',
  'Ladakh', 'Lakshadweep', 'Puducherry'
];

function readWorkspace(storageKey) {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(storageKey) || '{}');
    return {
      done: Array.isArray(parsed.done) ? parsed.done.filter(Number.isInteger) : [],
      notes: typeof parsed.notes === 'string' ? parsed.notes : '',
      sources: Array.isArray(parsed.sources) ? parsed.sources.filter(
        (source) => source && typeof source.title === 'string' &&
          typeof source.url === 'string' && source.url.startsWith('https://')
      ) : [],
      region: typeof parsed.region === 'string' ? parsed.region : 'Select state / UT'
    };
  } catch {
    return { done: [], notes: '', sources: [], region: 'Select state / UT' };
  }
}

function downloadText(filename, text, type) {
  const blob = new Blob([text], { type });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}

export default function GuideWorkspace({ config, storageKey }) {
  const saved = useMemo(() => readWorkspace(storageKey), [storageKey]);
  const [region, setRegion] = useState(saved.region);
  const [done, setDone] = useState(saved.done);
  const [notes, setNotes] = useState(saved.notes);
  const [sources, setSources] = useState(saved.sources);
  const [sourceTitle, setSourceTitle] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [sourceError, setSourceError] = useState('');
  const [query, setQuery] = useState('');
  const [pendingOnly, setPendingOnly] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  const progress = Math.round((done.length / config.steps.length) * 100);
  const visibleSteps = config.steps
    .map((step, index) => ({ step, index }))
    .filter(({ step, index }) => {
      const matchesQuery = step.toLowerCase().includes(query.trim().toLowerCase());
      const matchesStatus = !pendingOnly || !done.includes(index);
      return matchesQuery && matchesStatus;
    });

  const persist = (patch = {}) => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({
        region,
        done,
        notes,
        sources,
        ...patch,
        updatedAt: new Date().toISOString()
      }));
      setSaveMessage('Saved in this browser.');
    } catch {
      setSaveMessage('Browser storage is unavailable; changes remain only for this page view.');
    }
  };

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key !== storageKey || !event.newValue) return;
      const next = readWorkspace(storageKey);
      setRegion(next.region);
      setDone(next.done);
      setNotes(next.notes);
      setSources(next.sources);
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [storageKey]);

  const toggleStep = (index) => {
    const next = done.includes(index)
      ? done.filter((item) => item !== index)
      : [...done, index];
    setDone(next);
    persist({ done: next });
  };

  const addSource = (event) => {
    event.preventDefault();
    let parsedUrl;
    try {
      parsedUrl = new URL(sourceUrl);
    } catch {
      parsedUrl = null;
    }

    if (!sourceTitle.trim() || !parsedUrl || parsedUrl.protocol !== 'https:') {
      setSourceError('Enter a source title and a valid HTTPS address from the responsible authority.');
      return;
    }

    if (sources.some((source) => source.url === parsedUrl.href)) {
      setSourceError('That source URL is already in this register.');
      return;
    }

    const nextSources = [...sources, {
      id: `${Date.now()}-${sources.length}`,
      title: sourceTitle.trim(),
      url: parsedUrl.href,
      addedAt: new Date().toISOString().slice(0, 10)
    }];
    setSources(nextSources);
    persist({ sources: nextSources });
    setSourceTitle('');
    setSourceUrl('');
    setSourceError('');
  };

  const removeSource = (sourceId) => {
    const nextSources = sources.filter((source) => source.id !== sourceId);
    setSources(nextSources);
    persist({ sources: nextSources });
  };

  const exportCsv = () => {
    const rows = [
      ['Checklist item', 'Status'],
      ...config.steps.map((step, index) => [
        step,
        done.includes(index) ? 'Completed' : 'Pending'
      ])
    ];
    const csv = rows.map((row) => row
      .map((value) => `"${String(value).replaceAll('"', '""')}"`)
      .join(',')
    ).join('\n');
    downloadText('civic-guide-checklist.csv', csv, 'text/csv;charset=utf-8');
  };

  const exportSources = () => {
    const payload = {
      guide: config.title,
      issue: config.issue,
      jurisdiction: region,
      sources,
      note: 'User-added links; not independently verified.'
    };
    downloadText(
      'civic-guide-source-register.json',
      JSON.stringify(payload, null, 2),
      'application/json'
    );
  };

  const updateNotes = (value) => {
    setNotes(value);
    persist({ notes: value });
  };

  const updateRegion = (value) => {
    setRegion(value);
    persist({ region: value });
  };

  const resetWorkspace = () => {
    if (!window.confirm('Clear this local checklist, notes and source register?')) return;
    setDone([]);
    setNotes('');
    setSources([]);
    setRegion('Select state / UT');
    try {
      window.localStorage.removeItem(storageKey);
      setSaveMessage('Local workspace cleared.');
    } catch {
      setSaveMessage('Could not clear browser storage.');
    }
  };

  return (
    <main className="container mx-auto max-w-5xl px-4 py-8" aria-labelledby="guide-title">
      <header className="mb-8">
        <p className="mb-2 text-sm font-semibold uppercase text-blue-700">
          Civic Help Setu · Issue #{config.issue}
        </p>
        <h1 id="guide-title" className="mb-3 text-3xl font-bold">{config.title}</h1>
        <p className="max-w-3xl leading-7 text-gray-700">{config.intro}</p>
      </header>

      <aside className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-4">
        <h2 className="font-semibold">Verify with the responsible authority</h2>
        <p className="mt-1 text-sm">
          Rules vary by state, district, institution and provider. This guide does not decide
          eligibility, submit forms or guarantee an outcome. Confirm the current official notice.
        </p>
      </aside>

      <section className="mb-6 rounded-xl border p-5">
        <label htmlFor="guide-region" className="mb-2 block font-semibold">
          State / Union Territory
        </label>
        <select
          id="guide-region"
          value={region}
          onChange={(event) => updateRegion(event.target.value)}
          className="w-full rounded-lg border p-3"
        >
          <option>Select state / UT</option>
          {STATES.map((state) => <option key={state}>{state}</option>)}
        </select>
        <p className="mt-2 text-sm text-gray-600">
          Planning filter only; confirm territorial competence with the authority.
        </p>
        <p className="mt-2 rounded bg-blue-50 p-3 text-sm text-blue-900" role="status">
          {region === 'Select state / UT'
            ? 'Choose a state or Union Territory to set the jurisdiction for your own preparation.'
            : `Selected jurisdiction: ${region}. State-specific rules are not preloaded here; check the responsible department's current notice and add that source below.`}
        </p>
      </section>

      <section className="mb-6 rounded-xl border p-5" aria-labelledby="checklist-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="guide-workspace__citizen-heading"><span className="guide-workspace__type-label">Citizen preparation · planning aid</span><h2 id="checklist-title" className="text-xl font-semibold">Citizen preparation checklist</h2></div>
            <p className="text-sm text-gray-600">
              Use these steps to organise your preparation. They are not official instructions or a decision on eligibility. {done.length} of {config.steps.length} completed · {progress}%
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={exportCsv} className="rounded border px-3 py-2 text-sm">
              Export CSV
            </button>
            <button type="button" onClick={() => window.print()} className="rounded border px-3 py-2 text-sm">
              Print
            </button>
            <button type="button" onClick={resetWorkspace} className="rounded border px-3 py-2 text-sm">
              Reset
            </button>
          </div>
        </div>

        <div
          className="my-4 h-2 rounded-full bg-gray-100"
          role="progressbar"
          aria-label="Checklist completion"
          aria-valuemin="0"
          aria-valuemax="100"
          aria-valuenow={progress}
        >
          <div className="h-2 rounded-full bg-blue-700" style={{ width: `${progress}%` }} />
        </div>

        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <label>
            Search steps
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="mt-1 w-full rounded border p-2"
              placeholder="Search checklist steps"
            />
          </label>
          <label className="flex items-end gap-2">
            <input
              type="checkbox"
              checked={pendingOnly}
              onChange={(event) => setPendingOnly(event.target.checked)}
            />
            Show pending only
          </label>
        </div>

        <ol className="space-y-3">
          {visibleSteps.map(({ step, index }) => (
            <li key={index} className="rounded-lg border p-3">
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={done.includes(index)}
                  onChange={() => toggleStep(index)}
                  className="mt-1"
                />
                <span className={done.includes(index) ? 'line-through text-gray-500' : ''}>
                  {step}
                </span>
              </label>
            </li>
          ))}
        </ol>
        {visibleSteps.length === 0 && (
          <p role="status" className="mt-3 rounded bg-gray-50 p-3 text-sm">
            No matching steps. Clear the search or pending-only filter.
          </p>
        )}
        <p className="mt-3 text-xs text-gray-500" aria-live="polite">{saveMessage}</p>
      </section>

      <section className="mb-6 rounded-xl border p-5">
        <h2 className="mb-3 text-xl font-semibold">Service areas to verify</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {config.topics.map((topic) => (
            <p key={topic} className="rounded bg-gray-50 p-3 text-sm">{topic}</p>
          ))}
        </div>
      </section>

      <section className="mb-6 rounded-xl border p-5">
        <div className="guide-workspace__official-heading"><span className="guide-workspace__type-label">Authority reference · verify directly</span><h2 className="mb-2 text-xl font-semibold">Official source register</h2></div>
        <p className="mb-3 text-sm text-gray-600">
          Add only sources personally checked on the responsible authority's website.
          None are pre-filled or claimed to be verified.
        </p>
        <form onSubmit={addSource} className="grid gap-3 sm:grid-cols-2">
          <label>
            Source / notice title
            <input
              required
              value={sourceTitle}
              onChange={(event) => setSourceTitle(event.target.value)}
              className="mt-1 w-full rounded border p-2"
            />
          </label>
          <label>
            Official HTTPS URL
            <input
              required
              type="url"
              value={sourceUrl}
              onChange={(event) => setSourceUrl(event.target.value)}
              className="mt-1 w-full rounded border p-2"
              placeholder="https://"
            />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className="rounded bg-blue-700 px-4 py-2 text-white">
              Add source record
            </button>
            <button type="button" onClick={exportSources} className="rounded border px-3 py-2 text-sm">
              Export sources
            </button>
          </div>
          {sourceError && <p role="alert" className="text-sm text-red-700">{sourceError}</p>}
        </form>

        <ul className="mt-4 space-y-2">
          {sources.map((source) => (
            <li key={source.id} className="flex flex-wrap justify-between gap-2 rounded bg-gray-50 p-3">
              <div>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-blue-700 underline"
                >
                  {source.title}
                </a>
                <p className="text-xs text-gray-600">
                  Added {source.addedAt} · User-added; not independently verified
                </p>
              </div>
              <button
                type="button"
                onClick={() => removeSource(source.id)}
                className="rounded border px-2"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
        {sources.length === 0 && (
          <p className="mt-3 text-sm text-gray-600">No source records added yet.</p>
        )}
      </section>

      <section className="mb-6 rounded-xl border p-5">
        <label htmlFor="private-notes" className="mb-2 block text-xl font-semibold">
          Private preparation notes
        </label>
        <textarea
          id="private-notes"
          value={notes}
          onChange={(event) => updateNotes(event.target.value)}
          rows="4"
          maxLength="1500"
          className="w-full rounded border p-3"
          placeholder="Non-sensitive reminders only. Do not enter identity, bank, medical or case identifiers."
        />
        <p className="mt-1 text-xs text-gray-600">
          Saved locally in this browser. Avoid identifiers, credentials, OTPs and confidential documents.
        </p>
      </section>

      <footer className="border-t pt-4 text-sm text-gray-600">
        <p>
          Checklist, notes and source records are stored locally. Do not store sensitive records here.
        </p>
        <p className="mt-2">
          User-added links are not automatically tested. Verify authority, publication/effective date
          and current status before relying on them.
        </p>
      </footer>
    </main>
  );
}
