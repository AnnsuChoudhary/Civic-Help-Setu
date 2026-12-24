import { useMemo, useState } from 'react';

const GUIDE = {
  "title": "Public Land Record Certified Copy Application Preparation Guide",
  "kicker": "LAND RECORDS • CERTIFIED COPIES",
  "authority": "The state revenue department, tehsil/taluk office, record room or registration authority responsible for the specific record type and land location.",
  "summary": "Prepare a focused certified-copy request by identifying the correct record, jurisdiction, parcel identifiers and issuing office, then track the application using its official acknowledgement.",
  "caveat": "Land record names, mutation status, certified-copy channels, fees and evidentiary value vary by state and record type. An online view or downloaded extract is not automatically a certified copy.",
  "steps": [
    "Identify the state, district, tehsil/taluk, village and the record sought, such as Record of Rights, khasra, khatauni, jamabandi or registered deed copy.",
    "Collect available parcel identifiers from existing papers. Do not guess survey, khasra, khata or registration numbers.",
    "Confirm which office maintains the requested record and whether the state provides an online certified-copy application or requires an in-person request.",
    "Check the current official instructions for applicant proof, authorisation, format, fee and delivery method; requirements vary by record type.",
    "Submit through the verified portal or office and retain the dated receipt, application number and copy of the request.",
    "Track the application through the issuing authority. If delayed or refused, ask for the written reason and the published appeal or records-access route."
  ],
  "checklist": [
    "Land location and jurisdiction identified",
    "Exact record type selected",
    "Parcel or registration identifiers checked against existing documents",
    "Record-holding office confirmed",
    "Current copy, fee and authorisation rules checked",
    "Application receipt and follow-up reference retained"
  ],
  "sources": [
    [
      "Department of Land Resources — DILRMP",
      "https://dolr.gov.in/",
      "National land-record modernisation programme information; individual records are maintained by states."
    ],
    [
      "UP Bhulekh",
      "https://upbhulekh.gov.in/",
      "Uttar Pradesh land-record portal; use only if the land is in Uttar Pradesh and confirm certified-copy procedure with the competent office."
    ],
    [
      "India Code",
      "https://www.indiacode.nic.in/",
      "Official legislation repository for applicable land and registration laws."
    ]
  ]
};

const SOURCE_STATES = {
  loading: 'The official page is still loading. Wait for the issuing authority to finish loading before relying on a notice.',
  empty: 'No matching notice or record is visible. Ask the responsible office whether the information is published through another official channel.',
  error: 'The official portal could not be reached or returned an error. Retry later or contact the authority through details published on its official website.',
  unavailable: 'Live source status is not connected to Civic Help Setu. Open the official portal and confirm the current local instructions directly.'
};

export default function LandRecordCertifiedCopyGuide() {
  const [completed, setCompleted] = useState([]);
  const [sourceState, setSourceState] = useState('unavailable');
  const [notes, setNotes] = useState('');
  const progress = useMemo(() => Math.round((completed.length / GUIDE.checklist.length) * 100), [completed.length]);
  const toggle = (item) => setCompleted((current) => current.includes(item)
    ? current.filter((entry) => entry !== item)
    : [...current, item]);

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 text-slate-900" aria-labelledby="guide-title">
      <header className="space-y-3 border-b border-slate-200 pb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">{GUIDE.kicker}</p>
        <h1 id="guide-title" className="text-3xl font-bold leading-tight">{GUIDE.title}</h1>
        <p className="max-w-3xl text-base leading-7 text-slate-700">{GUIDE.summary}</p>
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950"><strong>Jurisdiction note: </strong>{GUIDE.caveat}</p>
      </header>

      <section aria-labelledby="authority-title" className="rounded-xl border border-slate-200 p-5">
        <h2 id="authority-title" className="text-xl font-semibold">Who is responsible?</h2>
        <p className="mt-2 leading-7 text-slate-700">{GUIDE.authority}</p>
        <p className="mt-3 text-sm text-slate-600">Civic Help Setu provides preparation guidance only. Applications, inspections, approvals, records and final decisions remain with the responsible official authority.</p>
      </section>

      <section aria-labelledby="steps-title" className="space-y-3">
        <h2 id="steps-title" className="text-xl font-semibold">Step-by-step process</h2>
        <ol className="space-y-3">
          {GUIDE.steps.map((step, index) => <li key={step} className="flex gap-3 rounded-lg border border-slate-200 p-4">
            <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-900">{index + 1}</span>
            <p className="leading-7 text-slate-700">{step}</p>
          </li>)}
        </ol>
      </section>

      <section aria-labelledby="checklist-title" className="space-y-3 rounded-xl border border-slate-200 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="checklist-title" className="text-xl font-semibold">Preparation checklist</h2>
          <span className="text-sm font-medium tabular-nums" aria-live="polite">{completed.length} of {GUIDE.checklist.length} complete ({progress}%)</span>
        </div>
        <progress className="h-2 w-full accent-indigo-700" value={completed.length} max={GUIDE.checklist.length} aria-label="Checklist completion" />
        <ul className="space-y-2">
          {GUIDE.checklist.map((item) => <li key={item}>
            <label className="flex cursor-pointer items-start gap-3 rounded-md p-2 hover:bg-slate-50">
              <input type="checkbox" checked={completed.includes(item)} onChange={() => toggle(item)} className="mt-1 h-4 w-4" />
              <span className={completed.includes(item) ? 'text-slate-500 line-through' : 'text-slate-800'}>{item}</span>
            </label>
          </li>)}
        </ul>
        {completed.length === 0 && <p className="text-sm text-slate-600">Tick items as you prepare. This checklist does not submit an application or complaint.</p>}
      </section>

      <section aria-labelledby="source-status-title" className="space-y-3 rounded-xl border border-slate-200 p-5">
        <h2 id="source-status-title" className="text-xl font-semibold">Official source status</h2>
        <label htmlFor="source-state" className="block text-sm font-medium">What happened when you opened the official source?</label>
        <select id="source-state" value={sourceState} onChange={(event) => setSourceState(event.target.value)} className="w-full max-w-xl rounded-md border border-slate-300 bg-white p-2">
          <option value="loading">Still loading</option>
          <option value="empty">No notice or record found</option>
          <option value="error">Portal error or unavailable</option>
          <option value="unavailable">Live status not connected</option>
        </select>
        <p role={sourceState === 'error' ? 'alert' : 'status'} aria-live="polite" className="rounded-md bg-slate-50 p-3 text-sm leading-6 text-slate-700">{SOURCE_STATES[sourceState]}</p>
        <p className="text-xs leading-5 text-slate-500">This is a user-selected note, not a live check performed by the app. Confirm current dates and instructions on the authority's own website.</p>
      </section>

      <section aria-labelledby="sources-title" className="space-y-3">
        <h2 id="sources-title" className="text-xl font-semibold">Official sources and freshness</h2>
        <ul className="grid gap-3 md:grid-cols-2">
          {GUIDE.sources.map(([name, url, scope]) => <li key={url} className="rounded-lg border border-slate-200 p-4">
            <a href={url} target="_blank" rel="noreferrer" className="font-semibold text-indigo-800 underline underline-offset-2">{name}</a>
            <p className="mt-2 text-sm leading-6 text-slate-700">{scope}</p>
            <p className="mt-2 text-xs text-slate-500">Jurisdiction: verify the responsible local or programme authority.</p>
            <p className="text-xs text-slate-500">Last verified locally: not yet verified. Guide reviewed: 24 December 2026.</p>
          </li>)}
        </ul>
      </section>

      <section aria-labelledby="followup-title" className="space-y-3 rounded-xl border border-slate-200 p-5">
        <h2 id="followup-title" className="text-xl font-semibold">Enquiry and follow-up notes</h2>
        <p className="text-sm leading-6 text-slate-700">Keep the official acknowledgement, submission date, office and next action in your own records. Do not enter passwords, OTPs, full identity numbers, bank credentials or unnecessary sensitive information here.</p>
        <label htmlFor="private-notes" className="block text-sm font-medium">Optional preparation notes (remain on this page only)</label>
        <textarea id="private-notes" value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} maxLength={500} placeholder="Add a question to ask or a reminder for your follow-up." className="w-full rounded-md border border-slate-300 p-3" />
        <p className="text-xs text-slate-500">{notes.length}/500 characters. Notes are not submitted or saved by this guide.</p>
        <button type="button" onClick={() => window.print()} className="rounded-md border border-slate-400 px-4 py-2 text-sm font-semibold hover:bg-slate-50">Print this guide</button>
      </section>
      <p className="border-t border-slate-200 pt-4 text-sm leading-6 text-slate-600">Privacy reminder: use verified official channels, share only the minimum required information and never disclose passwords or OTPs.</p>
    </main>
  );
}
