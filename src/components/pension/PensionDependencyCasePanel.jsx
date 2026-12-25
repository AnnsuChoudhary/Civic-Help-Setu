import { useMemo, useState } from 'react';
import {
  DEPENDENCY_RELATIONSHIPS,
  DEPENDENCY_STATUSES,
  getDependencySummary
} from '../../services/pensionClaimWorkspaceService';

const STATUS_LABELS = {
  'not-reviewed': 'Not reviewed',
  'documents-to-check': 'Documents to check',
  'ready-to-discuss': 'Ready to discuss',
  'referred-to-authority': 'Referred to authority',
  closed: 'Closed'
};

export default function PensionDependencyCasePanel({ records, onAdd, onStatusChange, onRemove }) {
  const [label, setLabel] = useState('');
  const [relationship, setRelationship] = useState(DEPENDENCY_RELATIONSHIPS[0]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const summary = useMemo(() => getDependencySummary(records), [records]);

  const submit = (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    try {
      onAdd({ label, relationship });
      setLabel('');
      setNotice('A local preparation record was added. It does not establish legal dependency.');
    } catch (caught) {
      setError(caught.message || 'Unable to add this preparation record.');
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5" aria-labelledby="dependency-case-panel-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-indigo-700">Family preparation</p>
          <h3 id="dependency-case-panel-title" className="mt-1 text-lg font-bold text-slate-900">Dependency case register</h3>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
            Keep neutral labels and track which family questions need attention. The pension authority alone
            determines whether a person qualifies as a dependent and which evidence is acceptable.
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
          {summary.total} local record{summary.total === 1 ? '' : 's'}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5" aria-label="Dependency preparation status counts">
        {DEPENDENCY_STATUSES.map((status) => (
          <div key={status} className="rounded-lg bg-slate-50 p-3">
            <strong className="block text-xl text-slate-900">{summary[status] || 0}</strong>
            <span className="text-xs text-slate-600">{STATUS_LABELS[status]}</span>
          </div>
        ))}
      </div>

      <form onSubmit={submit} className="mt-5 grid gap-3 rounded-lg border border-slate-200 p-4 md:grid-cols-[1.4fr_1fr_auto] md:items-end">
        <div>
          <label htmlFor="dependency-case-label" className="block text-xs font-semibold text-slate-700">Non-sensitive display label</label>
          <input
            id="dependency-case-label"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            maxLength={60}
            placeholder="Family member A"
            required
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="dependency-case-relationship" className="block text-xs font-semibold text-slate-700">Relationship category</label>
          <select
            id="dependency-case-relationship"
            value={relationship}
            onChange={(event) => setRelationship(event.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          >
            {DEPENDENCY_RELATIONSHIPS.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>
        <button type="submit" className="min-h-10 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800">
          Add record
        </button>
      </form>

      {error && <p role="alert" className="mt-3 text-sm font-medium text-red-700">{error}</p>}
      {notice && <p role="status" className="mt-3 text-sm text-emerald-800">{notice}</p>}

      <div className="mt-4 space-y-3">
        {records.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 p-5 text-center">
            <p className="font-semibold text-slate-700">No dependency preparation records</p>
            <p className="mt-1 text-sm text-slate-500">Add a neutral label only if you need to organise a family discussion.</p>
          </div>
        ) : records.map((record) => (
          <article key={record.id} className="grid gap-3 rounded-lg border border-slate-200 p-4 md:grid-cols-[1fr_1fr_auto] md:items-center">
            <div>
              <h4 className="font-semibold text-slate-900">{record.label}</h4>
              <p className="text-xs text-slate-500">{record.relationship} · Added {new Date(record.createdAt).toLocaleDateString()}</p>
            </div>
            <label className="text-xs font-semibold text-slate-600">
              Preparation status
              <select
                value={record.status}
                onChange={(event) => onStatusChange(record.id, event.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-2 py-2 text-sm font-normal text-slate-800"
              >
                {DEPENDENCY_STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}
              </select>
            </label>
            <button type="button" onClick={() => onRemove(record.id)} className="text-left text-xs font-semibold text-red-700 underline md:text-right">
              Remove local record
            </button>
          </article>
        ))}
      </div>
      <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900">
        Do not store names, dates of birth, identity numbers, addresses, medical details, certificates or scans here.
        This register is a private preparation aid, not a dependency claim or eligibility decision.
      </p>
    </section>
  );
}
