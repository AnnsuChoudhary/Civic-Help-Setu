import { useState } from 'react';
import {
  exportPensionWorkspaceSummary,
  getUpcomingFollowUps
} from '../../services/pensionClaimWorkspaceService';

export default function PensionFollowUpAndExportPanel({ workspace, onAdd, onToggle, onClear }) {
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState('authority');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const upcoming = getUpcomingFollowUps(workspace.followUps);

  const submit = (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    try {
      onAdd({ title, dueDate, category });
      setTitle('');
      setNotice('Follow-up added to this browser workspace.');
    } catch (caught) {
      setError(caught.message || 'Unable to add follow-up.');
    }
  };

  const exportSummary = () => {
    const content = exportPensionWorkspaceSummary(workspace);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'pension-preparation-summary.txt';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5" aria-labelledby="pension-follow-up-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-indigo-700">Next actions</p>
          <h3 id="pension-follow-up-title" className="mt-1 text-lg font-bold text-slate-900">Follow-up planner and records export</h3>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
            Record a non-sensitive reminder to contact an office or review an update. Export a concise preparation
            summary to print or share with a trusted helper after checking its contents.
          </p>
        </div>
        <button type="button" onClick={exportSummary} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700">
          Export summary
        </button>
      </div>

      <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_auto] lg:items-end">
        <div>
          <label htmlFor="pension-followup-title" className="block text-xs font-semibold text-slate-700">Follow-up title (no personal details)</label>
          <input id="pension-followup-title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={90} required placeholder="Ask the pension office about a payment difference" className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="pension-followup-date" className="block text-xs font-semibold text-slate-700">Reminder date</label>
          <input id="pension-followup-date" type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} required className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="pension-followup-category" className="block text-xs font-semibold text-slate-700">Category</label>
          <select id="pension-followup-category" value={category} onChange={(event) => setCategory(event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
            <option value="authority">Contact authority</option>
            <option value="documents">Review document checklist</option>
            <option value="payment">Payment follow-up</option>
            <option value="nominee">Nominee follow-up</option>
            <option value="family">Family discussion</option>
          </select>
        </div>
        <button type="submit" className="min-h-10 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white">Add reminder</button>
      </form>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="mt-2 text-sm text-emerald-800">{notice}</p>}

      <div className="mt-5">
        <h4 className="font-semibold text-slate-900">Open follow-ups (including overdue)</h4>
        {upcoming.length === 0 ? (
          <p className="mt-2 rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-500">No upcoming open reminders.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {upcoming.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
                <div><strong className="block text-sm text-slate-800">{item.title}</strong><span className="text-xs text-slate-500">{item.category} · Due {item.dueDate}</span></div>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input type="checkbox" checked={item.completed} onChange={(event) => onToggle(item.id, event.target.checked)} />
                  Completed
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <p className="text-xs leading-5 text-slate-500">All entries remain in this browser unless you export them. Clearing removes this workspace from this browser.</p>
        <button type="button" onClick={() => { if (window.confirm("Clear all locally saved pension preparation records from this browser?")) onClear(); }} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50">
          Clear local workspace
        </button>
      </div>
    </section>
  );
}
