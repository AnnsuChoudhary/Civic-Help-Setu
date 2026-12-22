import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

const PAGE = {
  title: "Student Income Certificate Application and Renewal Guide",
  purpose: "Prepare and track an income-certificate request for student admissions, hostel support and fee assistance.",
  stages: [
  { id: 'stage-1', title: "Confirm the exact purpose and scheme requesting the certificate", detail: 'Check the current instructions for your selected jurisdiction. Keep a dated copy of the official page and record any question for the issuing office.' },
  { id: 'stage-2', title: "Identify the state, district and competent issuing authority", detail: 'Check the current instructions for your selected jurisdiction. Keep a dated copy of the official page and record any question for the issuing office.' },
  { id: 'stage-3', title: "Read the current authority instructions and income definition", detail: 'Check the current instructions for your selected jurisdiction. Keep a dated copy of the official page and record any question for the issuing office.' },
  { id: 'stage-4', title: "Prepare the document set and check name/address consistency", detail: 'Check the current instructions for your selected jurisdiction. Keep a dated copy of the official page and record any question for the issuing office.' },
  { id: 'stage-5', title: "Submit through the official portal or authorised counter", detail: 'Check the current instructions for your selected jurisdiction. Keep a dated copy of the official page and record any question for the issuing office.' },
  { id: 'stage-6', title: "Save acknowledgement and track the application", detail: 'Check the current instructions for your selected jurisdiction. Keep a dated copy of the official page and record any question for the issuing office.' },
  { id: 'stage-7', title: "Review certificate details, validity and renewal instructions", detail: 'Check the current instructions for your selected jurisdiction. Keep a dated copy of the official page and record any question for the issuing office.' },
  { id: 'stage-8', title: "Use the official correction or escalation channel if delayed or rejected", detail: 'Check the current instructions for your selected jurisdiction. Keep a dated copy of the official page and record any question for the issuing office.' },
  ],
  documents: [
  { id: 'doc-1', label: "Student identity proof accepted by the issuing authority", group: 'Documents' },
  { id: 'doc-2', label: "Current residence or address evidence, where required", group: 'Documents' },
  { id: 'doc-3', label: "Family or household income evidence listed by the authority", group: 'Documents' },
  { id: 'doc-4', label: "Parent or guardian details only when the official process requires them", group: 'Documents' },
  { id: 'doc-5', label: "Purpose or institution request letter, if specified", group: 'Documents' },
  { id: 'doc-6', label: "Recent photograph or prescribed application form, if required", group: 'Documents' },
  ],
  cautions: [
  "Income certificate is not the same as an income-tax return, salary slip or self-declaration.",
  "Do not assume a universal income threshold, document list or validity period.",
  "The authority's definition of household and income sources may differ by scheme.",
  "A certificate issued for one purpose may not automatically satisfy another scheme.",
  ],
};

const STORAGE_KEY = 'civic-help-student-guide-4510';
const LAST_VERIFIED_LABEL = 'Verify on the issuing authority website before applying';

function readSavedState() {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value ? JSON.parse(value) : {};
  } catch {
    return {};
  }
}

function saveState(value) {
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value)); }
  catch { /* Private browsing or storage restrictions: the guide still works in memory. */ }
}

function Section({ title, children, hint }) {
  return <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm" aria-labelledby={title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}>
    <div className="mb-3"><h2 id={title.toLowerCase().replace(/[^a-z0-9]+/g, '-')} className="text-lg font-semibold text-slate-900">{title}</h2>{hint && <p className="mt-1 text-sm text-slate-600">{hint}</p>}</div>
    {children}
  </section>;
}

export default function StudentIncomeCertificateGuide() {
  const [saved, setSaved] = useState(readSavedState);
  const [jurisdiction, setJurisdiction] = useState(saved.jurisdiction || '');
  const [purpose, setPurpose] = useState(saved.purpose || '');
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState('checklist');
  const [showHelp, setShowHelp] = useState(false);
  const [sourceStatus, setSourceStatus] = useState('not-checked');
  const [notes, setNotes] = useState(saved.notes || '');
  const [completed, setCompleted] = useState(saved.completed || {});
  const [checkedDocs, setCheckedDocs] = useState(saved.checkedDocs || {});
  const [lastUpdated, setLastUpdated] = useState(saved.lastUpdated || '');

  const allTasks = useMemo(() => [...PAGE.stages.map(x => ({ ...x, kind: 'stage' })), ...PAGE.documents.map(x => ({ ...x, kind: 'document' }))], []);
  const total = allTasks.length;
  const done = Object.values(completed).filter(Boolean).length + Object.values(checkedDocs).filter(Boolean).length;
  const progress = Math.round((done / total) * 100);
  const filteredDocuments = PAGE.documents.filter(item => item.label.toLowerCase().includes(query.toLowerCase()));

  const persist = (patch) => {
    const next = { ...saved, jurisdiction, purpose, notes, completed, checkedDocs, ...patch, lastUpdated: new Date().toISOString() };
    setSaved(next); saveState(next); setLastUpdated(next.lastUpdated);
  };

  const toggleStage = (id) => {
    const next = { ...completed, [id]: !completed[id] };
    setCompleted(next); persist({ completed: next });
  };

  const toggleDocument = (id) => {
    const next = { ...checkedDocs, [id]: !checkedDocs[id] };
    setCheckedDocs(next); persist({ checkedDocs: next });
  };

  const updateJurisdiction = (value) => { setJurisdiction(value); persist({ jurisdiction: value }); };
  const updatePurpose = (value) => { setPurpose(value); persist({ purpose: value }); };

  const exportSummary = () => {
    const lines = [PAGE.title, '', 'Jurisdiction: ' + (jurisdiction || 'Not selected'), 'Purpose: ' + (purpose || 'Not selected'), 'Progress: ' + progress + '%', '', 'Process checkpoints:'];
    PAGE.stages.forEach(item => lines.push((completed[item.id] ? '[x] ' : '[ ] ') + item.title));
    lines.push('', 'Document readiness:');
    PAGE.documents.forEach(item => lines.push((checkedDocs[item.id] ? '[x] ' : '[ ] ') + item.label));
    lines.push('', 'Private notes:', notes || 'None', '', 'Reminder: confirm current rules with the official issuing authority.');
    const blob = new Blob([lines.join('\\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob); const anchor = document.createElement('a');
    anchor.href = url; anchor.download = 'student-guide-4510-checklist.txt'; anchor.click(); URL.revokeObjectURL(url);
  };

  const resetProgress = () => {
    const next = { ...saved, completed: {}, checkedDocs: {}, lastUpdated: new Date().toISOString() };
    setCompleted({}); setCheckedDocs({}); setSaved(next); saveState(next); setLastUpdated(next.lastUpdated);
  };

  const sourceMessage = sourceStatus === 'unavailable'
    ? 'The source could not be opened. Try the authority homepage or contact its helpdesk.'
    : sourceStatus === 'checked'
      ? 'You marked the authority information as reviewed. Recheck it before submission.'
      : 'No live source validation is performed by this guide. Verify the current rules directly.';

  return (
    <main className="mx-auto max-w-5xl space-y-5 px-4 py-6" aria-labelledby="student-guide-title">
      <nav className="text-sm text-slate-500" aria-label="Breadcrumb"><Link to="/" className="underline">Home</Link><span aria-hidden="true"> / </span><Link to="/services" className="underline">Services</Link><span aria-hidden="true"> / </span><span aria-current="page">Student Income Certificate Guide</span></nav>
      <header className="rounded-2xl bg-slate-900 p-6 text-white">
        <p className="text-sm font-medium uppercase tracking-wide text-sky-200">Student civic-service guide · Issue #4510</p>
        <h1 id="student-guide-title" className="mt-2 text-2xl font-bold sm:text-3xl">{PAGE.title}</h1>
        <p className="mt-3 max-w-3xl text-slate-200">{PAGE.purpose}</p>
        <div className="mt-5 flex flex-wrap gap-2"><span className="rounded-full bg-white/10 px-3 py-1 text-sm">Jurisdiction-aware</span><span className="rounded-full bg-white/10 px-3 py-1 text-sm">Private local checklist</span><span className="rounded-full bg-white/10 px-3 py-1 text-sm">No automatic eligibility decision</span></div>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-4"><p className="text-sm text-slate-500">Checklist progress</p><p className="mt-1 text-2xl font-bold">{progress}%</p><div className="mt-2 h-2 rounded bg-slate-100"><div className="h-2 rounded bg-emerald-600" style={{ width: progress + '%' }} /></div><p className="mt-1 text-xs text-slate-500">{done} of {total} items marked complete</p></div>
        <div className="rounded-xl border bg-white p-4"><p className="text-sm text-slate-500">Selected jurisdiction</p><p className="mt-1 font-semibold">{jurisdiction || 'Not selected'}</p><p className="mt-1 text-xs text-slate-500">Rules must be confirmed for this location.</p></div>
        <div className="rounded-xl border bg-white p-4"><p className="text-sm text-slate-500">Last local save</p><p className="mt-1 font-semibold">{lastUpdated ? new Date(lastUpdated).toLocaleString() : 'Not saved yet'}</p><p className="mt-1 text-xs text-slate-500">Saved only in this browser when storage is available.</p></div>
      </div>

      <Section title="Start with your context" hint="Do not enter certificate numbers, full identity numbers, bank details or other sensitive personal information.">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="block text-sm font-medium text-slate-700">State or Union Territory
            <input value={jurisdiction} onChange={event => updateJurisdiction(event.target.value)} placeholder="Enter your state or UT" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" autoComplete="off" />
          </label>
          <label className="block text-sm font-medium text-slate-700">Why do you need this service?
            <select value={purpose} onChange={event => updatePurpose(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"><option value="">Select purpose</option><option>College or university admission</option><option>Scholarship or fee assistance</option><option>Hostel or student welfare support</option><option>Public recruitment or examination</option><option>Renewal or correction</option><option>Other / not sure</option></select>
          </label>
        </div>
        <p className="mt-3 text-sm text-slate-600">The selected location helps you organise research; it does not automatically fetch or certify local rules.</p>
      </Section>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Guide sections">
        {['checklist', 'process', 'sources', 'notes'].map(tab => <button key={tab} type="button" role="tab" aria-selected={activeTab === tab} onClick={() => setActiveTab(tab)} className={`rounded-lg px-4 py-2 text-sm font-medium capitalize ${activeTab === tab ? 'bg-slate-900 text-white' : 'border bg-white text-slate-700'}`}>{tab === 'sources' ? 'Sources & verification' : tab}</button>)}
      </div>

      {activeTab === 'checklist' && <div className="space-y-4">
        <Section title="Document readiness" hint="Treat this as a preparation list, not a universal mandatory-document list. The issuing authority's current checklist takes priority.">
          <label className="mb-3 block text-sm font-medium">Filter document items<input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search document types" className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
          <div className="space-y-2">{filteredDocuments.map(item => <label key={item.id} className="flex items-start gap-3 rounded-lg border p-3"><input type="checkbox" checked={Boolean(checkedDocs[item.id])} onChange={() => toggleDocument(item.id)} className="mt-1 h-4 w-4" /><span className={checkedDocs[item.id] ? 'text-slate-400 line-through' : 'text-slate-800'}>{item.label}</span></label>)}</div>
          {filteredDocuments.length === 0 && <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">No document items match this search.</p>}
        </Section>
        <Section title="Before-you-submit checks">
          <div className="space-y-2">{PAGE.stages.slice(0, 4).map(item => <label key={item.id} className="flex gap-3 rounded-lg border p-3"><input type="checkbox" checked={Boolean(completed[item.id])} onChange={() => toggleStage(item.id)} className="mt-1 h-4 w-4" /><span>{item.title}</span></label>)}</div>
        </Section>
      </div>}

      {activeTab === 'process' && <Section title="Application and follow-up journey" hint="The exact sequence, portal and service timeline are controlled by the relevant authority.">
        <ol className="space-y-3">{PAGE.stages.map((item, index) => <li key={item.id} className="rounded-lg border p-4"><div className="flex items-start gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold">{index + 1}</span><div className="min-w-0 flex-1"><label className="flex items-start gap-2 font-semibold"><input type="checkbox" checked={Boolean(completed[item.id])} onChange={() => toggleStage(item.id)} className="mt-1 h-4 w-4" />{item.title}</label><p className="mt-2 text-sm text-slate-600">{item.detail}</p></div></div></li>)}</ol>
      </Section>}

      {activeTab === 'sources' && <div className="space-y-4">
        <Section title="Official source verification" hint="Add or open only official government, regulator, transport-operator or institution pages relevant to your jurisdiction.">
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><strong>Source status:</strong> {sourceMessage}</div>
          <div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={() => setSourceStatus('checked')} className="rounded-lg bg-slate-900 px-3 py-2 text-sm text-white">I reviewed the official source</button><button type="button" onClick={() => setSourceStatus('unavailable')} className="rounded-lg border px-3 py-2 text-sm">Source unavailable</button><button type="button" onClick={() => setSourceStatus('not-checked')} className="rounded-lg border px-3 py-2 text-sm">Reset source status</button></div>
          <p className="mt-3 text-xs text-slate-500">{LAST_VERIFIED_LABEL}. This page intentionally does not invent a universal portal URL or legal rule.</p>
        </Section>
        <Section title="What to verify on the official page">
          <ul className="list-disc space-y-2 pl-5 text-sm text-slate-700"><li>Authority name, jurisdiction and service coverage.</li><li>Current application form, portal and offline counter options.</li><li>Document list, acceptable formats and attestation rules.</li><li>Applicable definitions, validity and renewal requirements.</li><li>Fees, service timelines and escalation/helpdesk contacts.</li><li>Publication or update date, and whether the instructions apply to your purpose.</li></ul>
        </Section>
      </div>}

      {activeTab === 'notes' && <Section title="Private preparation notes" hint="Notes stay in this browser's local storage where available. Do not record sensitive identity or financial details.">
        <textarea value={notes} onChange={event => { setNotes(event.target.value); persist({ notes: event.target.value }); }} rows={8} maxLength={4000} placeholder="Record questions for the issuing office, missing document categories or follow-up reminders..." className="w-full rounded-lg border border-slate-300 p-3" />
        <p className="mt-1 text-right text-xs text-slate-500">{notes.length}/4000 characters</p>
      </Section>}

      <Section title="Important distinctions and safeguards">
        <ul className="list-disc space-y-2 pl-5 text-sm text-slate-700">{PAGE.cautions.map(item => <li key={item}>{item}</li>)}</ul>
        <div className="mt-4 rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm text-sky-950"><strong>Privacy reminder:</strong> This checklist is a local preparation aid. It does not submit an application, verify identity, determine eligibility or store documents on a server. Use only official channels for submission.</div>
      </Section>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4">
        <div className="flex flex-wrap gap-2"><button type="button" onClick={exportSummary} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Download checklist</button><button type="button" onClick={resetProgress} className="rounded-lg border px-4 py-2 text-sm">Reset progress</button></div>
        <button type="button" onClick={() => setShowHelp(value => !value)} aria-expanded={showHelp} className="text-sm font-medium text-blue-700 underline">How to use this guide</button>
      </div>
      {showHelp && <aside className="rounded-xl bg-slate-50 p-4 text-sm text-slate-700"><p>Choose your jurisdiction and purpose, review the official instructions, then mark preparation steps as complete. Save the exported checklist for your own reference. If a rule is unclear, ask the issuing office rather than relying on a general checklist.</p></aside>}
      <footer className="border-t pt-4 text-xs leading-5 text-slate-500"><p>Information design note: jurisdiction-specific rules can change. This guide is not legal advice and is not an issuing authority. Confirm all current requirements, fees, deadlines and appeal routes with the responsible official office.</p><p className="mt-1">Related: <Link to="/services" className="underline">Browse civic services</Link> · <Link to="/nearby" className="underline">Find nearby centres</Link></p></footer>
    </main>
  );
}

// Reference prompts help students ask precise questions without sharing sensitive records.
export const StudentIncomeCertificateGuideHelpPrompts = [
  "Which office is competent for this service in my district?",
  "Where is the current official application form published?",
  "Which document formats and attestations are accepted?",
  "Does the institution require a particular certificate format?",
  "How can I obtain an acknowledgement for an offline application?",
  "Where can I check the application status without sharing credentials?",
  "Which official channel handles corrections to an issued certificate?",
  "What is the published process for a delayed application?",
  "Where are the current fees and service standards published?",
  "Does this rule apply to my admission year and purpose?",
  "Are parent or guardian records required in my circumstances?",
  "How can I verify whether a portal is operated by the government?",
  "What should I do if the official website is temporarily unavailable?",
  "Which documents should I carry for an in-person visit?",
  "How can I request an accessible or assisted application process?",
];

export const StudentIncomeCertificateGuidePrivacyPrinciples = [
  "Collect no Aadhaar number, certificate number, OTP or payment credential in this guide.",
  "Use official portals and counters for application submission.",
  "Keep copies of acknowledgements and receipts in a secure personal location.",
  "Share only the documents explicitly requested by the competent authority.",
  "Check the recipient and purpose before uploading any personal record.",
];
