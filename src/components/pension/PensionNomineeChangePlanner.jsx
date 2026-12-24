import { useMemo, useState } from 'react';
import {
  NOMINEE_PREPARATION_TASKS,
  NOMINEE_STAGES,
  getNomineeProgress
} from '../../services/pensionClaimWorkspaceService';

const STAGE_LABELS = {
  'not-started': 'Not started',
  'instructions-reviewed': 'Instructions reviewed',
  'form-prepared': 'Form prepared',
  'submitted-by-user': 'Submitted by user',
  'acknowledgement-retained': 'Acknowledgement retained',
  'authority-confirmed': 'Authority confirmation obtained',
  'needs-follow-up': 'Needs follow-up'
};

export default function PensionNomineeChangePlanner({ cases, onAdd, onTaskChange, onStageChange }) {
  const [label, setLabel] = useState('Nominee update preparation');
  const [error, setError] = useState('');
  const totalProgress = useMemo(() => {
    const totals = cases.reduce((result, item) => {
      const progress = getNomineeProgress(item);
      result.done += progress.completed;
      result.total += progress.total;
      return result;
    }, { done: 0, total: 0 });
    return totals.total ? Math.round((totals.done / totals.total) * 100) : 0;
  }, [cases]);

  const submit = (event) => {
    event.preventDefault();
    setError('');
    try {
      onAdd(label);
      setLabel('Nominee update preparation');
    } catch (caught) {
      setError(caught.message || 'Unable to create a preparation case.');
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5" aria-labelledby="nominee-planner-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-indigo-700">Nomination workflow</p>
          <h3 id="nominee-planner-title" className="mt-1 text-lg font-bold text-slate-900">Nominee change preparation planner</h3>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
            Work through the steps for locating current instructions, preparing the right form and following up.
            A checked item is only a personal reminder; it is not proof that a nominee has been changed.
          </p>
        </div>
        <div className="min-w-28 rounded-lg bg-indigo-50 p-3 text-center">
          <strong className="block text-2xl text-indigo-900">{totalProgress}%</strong>
          <span className="text-xs text-indigo-800">Checklist progress</span>
        </div>
      </div>

      <form onSubmit={submit} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <label htmlFor="nominee-case-label" className="sr-only">Preparation case label</label>
        <input
          id="nominee-case-label"
          value={label}
          onChange={(event) => setLabel(event.target.value)}
          maxLength={60}
          required
          className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
        <button type="submit" className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800">
          Create preparation case
        </button>
      </form>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}

      <div className="mt-5 space-y-4">
        {cases.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 p-5 text-center text-sm text-slate-500">
            No nominee preparation cases yet. Create one to begin the checklist.
          </p>
        ) : cases.map((item) => {
          const progress = getNomineeProgress(item);
          return (
            <article key={item.id} className="rounded-lg border border-slate-200 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h4 className="font-semibold text-slate-900">{item.label}</h4>
                  <p className="text-xs text-slate-500">{progress.completed} of {progress.total} preparation steps checked</p>
                </div>
                <label className="text-xs font-semibold text-slate-600">
                  Case stage
                  <select
                    value={item.stage}
                    onChange={(event) => onStageChange(item.id, event.target.value)}
                    className="mt-1 block rounded-md border border-slate-300 px-2 py-2 text-sm font-normal text-slate-800"
                  >
                    {NOMINEE_STAGES.map((stage) => <option key={stage} value={stage}>{STAGE_LABELS[stage]}</option>)}
                  </select>
                </label>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label={`${item.label} checklist progress`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={progress.percent}>
                <div className="h-full rounded-full bg-indigo-600" style={{ width: `${progress.percent}%` }} />
              </div>
              <ul className="mt-4 grid gap-2 md:grid-cols-2">
                {NOMINEE_PREPARATION_TASKS.map((task) => (
                  <li key={task.id} className="rounded-md bg-slate-50 p-3">
                    <label className="flex cursor-pointer items-start gap-2">
                      <input
                        type="checkbox"
                        checked={(item.completedTasks || []).includes(task.id)}
                        onChange={(event) => onTaskChange(item.id, task.id, event.target.checked)}
                        className="mt-1 h-4 w-4"
                      />
                      <span>
                        <strong className="block text-sm text-slate-800">{task.title}</strong>
                        <span className="mt-1 block text-xs leading-5 text-slate-600">{task.detail}</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
      <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900">
        Never enter a nominee's identity information or attach documents here. For legal requirements,
        current forms, submission channels and final confirmation, contact the pension disbursing authority.
      </p>
    </section>
  );
}
