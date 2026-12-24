import { useMemo, useState } from 'react';
import {
  PAYMENT_STATUSES,
  exportPaymentCsv,
  getPaymentSummary
} from '../../services/pensionClaimWorkspaceService';

const STATUS_LABELS = {
  unreviewed: 'Unreviewed',
  'matches-expectation': 'Matches expectation',
  'short-credit': 'Short credit',
  'excess-credit': 'Excess credit',
  'no-credit-recorded': 'No credit recorded',
  'query-raised': 'Query raised',
  resolved: 'Resolved'
};
const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(value || 0);

export default function PensionPaymentReconciliationPanel({ records, onAdd, onStatusChange, onRemove }) {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [expected, setExpected] = useState('');
  const [received, setReceived] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const summary = useMemo(() => getPaymentSummary(records), [records]);

  const submit = (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    try {
      onAdd({ month, expected, received });
      setExpected('');
      setReceived('');
      setNotice('Comparison saved locally. Check the official statement before raising a query.');
    } catch (caught) {
      setError(caught.message || 'Unable to save this comparison.');
    }
  };

  const exportCsv = () => {
    const csv = exportPaymentCsv(records);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'pension-payment-comparisons.csv';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5" aria-labelledby="payment-ledger-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-indigo-700">Payment review</p>
          <h3 id="payment-ledger-title" className="mt-1 text-lg font-bold text-slate-900">Pension payment reconciliation ledger</h3>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
            Compare an expected monthly amount with the amount you observed. This ledger does not read bank data,
            confirm a credit, calculate entitlement or determine whether a deduction is lawful.
          </p>
        </div>
        <button type="button" onClick={exportCsv} disabled={records.length === 0} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40">
          Export CSV
        </button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg bg-slate-50 p-3"><span className="text-xs text-slate-600">Expected total</span><strong className="mt-1 block text-lg text-slate-900">{money(summary.expected)}</strong></div>
        <div className="rounded-lg bg-slate-50 p-3"><span className="text-xs text-slate-600">Observed total</span><strong className="mt-1 block text-lg text-slate-900">{money(summary.observed)}</strong></div>
        <div className="rounded-lg bg-slate-50 p-3"><span className="text-xs text-slate-600">Net difference</span><strong className="mt-1 block text-lg text-slate-900">{money(summary.variance)}</strong></div>
      </div>

      <form onSubmit={submit} className="mt-5 grid gap-3 rounded-lg border border-slate-200 p-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
        <div>
          <label htmlFor="ledger-month" className="block text-xs font-semibold text-slate-700">Payment month</label>
          <input id="ledger-month" type="month" value={month} onChange={(event) => setMonth(event.target.value)} required className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="ledger-expected" className="block text-xs font-semibold text-slate-700">Expected amount (₹)</label>
          <input id="ledger-expected" type="number" min="0" max="100000000" step="0.01" value={expected} onChange={(event) => setExpected(event.target.value)} required className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="ledger-observed" className="block text-xs font-semibold text-slate-700">Observed amount (₹)</label>
          <input id="ledger-observed" type="number" min="0" max="100000000" step="0.01" value={received} onChange={(event) => setReceived(event.target.value)} required className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <button type="submit" className="min-h-10 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800">Add month</button>
      </form>
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="mt-3 text-sm text-emerald-800">{notice}</p>}

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <caption className="sr-only">Monthly expected and observed pension payment comparisons</caption>
          <thead><tr className="border-b text-xs text-slate-600"><th className="p-2">Month</th><th className="p-2">Expected</th><th className="p-2">Observed</th><th className="p-2">Difference</th><th className="p-2">Review state</th><th className="p-2">Action</th></tr></thead>
          <tbody>
            {records.length === 0 ? <tr><td colSpan="6" className="p-5 text-center text-slate-500">No monthly comparisons recorded.</td></tr> : records.map((record) => (
              <tr key={record.id} className="border-b border-slate-100">
                <td className="p-2 font-medium text-slate-800">{record.month}</td>
                <td className="p-2">{money(record.expected)}</td>
                <td className="p-2">{money(record.received)}</td>
                <td className="p-2 font-semibold">{money(record.variance)}</td>
                <td className="p-2">
                  <label className="sr-only" htmlFor={`payment-status-${record.id}`}>Review state for {record.month}</label>
                  <select id={`payment-status-${record.id}`} value={record.status} onChange={(event) => onStatusChange(record.id, event.target.value)} className="rounded border border-slate-300 px-2 py-1 text-xs">
                    {PAYMENT_STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}
                  </select>
                </td>
                <td className="p-2"><button type="button" onClick={() => onRemove(record.id)} className="text-xs font-semibold text-red-700 underline">Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900">
        Do not enter bank account numbers, transaction IDs, UTRs, statement screenshots or credentials.
        Contact your bank or pension disbursing authority for an official explanation of any difference.
      </p>
    </section>
  );
}
