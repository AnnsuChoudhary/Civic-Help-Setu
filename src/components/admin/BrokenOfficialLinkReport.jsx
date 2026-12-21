import { useState } from 'react';
import './BrokenOfficialLinkReport.css';
import { AlertTriangle, CheckCircle2, ExternalLink, RefreshCw } from 'lucide-react';
import {
  checkLinkWithRetry,
  getApplicationLinks,
  getLinkRecord,
  linkRecordKey,
  saveLinkCheck,
  LINK_STATUS,
} from '../../services/linkHealthService';

export default function BrokenOfficialLinkReport({ services = [], linkHealthRecords = {} }) {
  const [checkingKey, setCheckingKey] = useState('');
  const [localResults, setLocalResults] = useState({});
  const [message, setMessage] = useState('');

  const rows = services.flatMap((service) => getApplicationLinks(service).map((link) => {
    const key = linkRecordKey(service.id, link);
    const record = localResults[key] || getLinkRecord(linkHealthRecords, service.id, link);
    const status = !link.url ? 'invalid' : record?.status || 'unverified';
    return { key, service, link, record, status };
  }));

  const recheck = async (row) => {
    if (!row.link.url) {
      setMessage('This stored value is not a valid HTTP or HTTPS URL and was not requested.');
      return;
    }
    setCheckingKey(row.key);
    setMessage('');
    try {
      const result = await checkLinkWithRetry(row.link.url, {}, 2);
      const saved = saveLinkCheck(row.key, result);
      setLocalResults((current) => ({ ...current, [row.key]: saved }));
      setMessage(
        result.status === 'unverified'
          ? 'The browser could not verify this portal. This is not proof that it is down; open it manually.'
          : `${LINK_STATUS[result.status]?.label || result.status} — review the result before changing service data.`
      );
    } catch (error) {
      setMessage(error.message || 'The link check could not be saved. Check maintainer permissions.');
    } finally {
      setCheckingKey('');
    }
  };

  const attention = rows.filter((row) => !row.link.url || ['invalid', 'unavailable', 'redirected', 'unverified'].includes(row.status));
  return (
    <section className="broken-official-link-report" aria-labelledby="broken-link-report-title">
      <header>
        <div>
          <h2 id="broken-link-report-title">Official link health report</h2>
          <p>Review stored service URLs. Browser checks may be blocked by a portal's CORS policy.</p>
        </div>
        <div className="broken-official-link-report__counts" aria-live="polite">
          <strong>{attention.length}</strong> needing review of {rows.length} links
        </div>
      </header>
      {rows.length === 0 ? (
        <p role="status">No official URLs are recorded for the listed service guides.</p>
      ) : (
        <div className="broken-official-link-report__table-wrap">
          <table>
            <caption className="sr-only">Official service link health and manual recheck actions</caption>
            <thead><tr><th scope="col">Service</th><th scope="col">Source</th><th scope="col">Status</th><th scope="col">Last checked</th><th scope="col">Action</th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.key}>
                  <td>{row.service.name}</td>
                  <td>
                    {row.link.url ? (
                      <a href={row.link.url} target="_blank" rel="noopener noreferrer">
                        {row.link.name} <ExternalLink size={12} aria-hidden="true" />
                      </a>
                    ) : <span>{row.link.name} — invalid URL</span>}
                  </td>
                  <td>
                    <span className={`broken-official-link-report__status broken-official-link-report__status--${row.status}`}>
                      {LINK_STATUS[row.status]?.label || row.status}
                    </span>
                    {row.record?.reason === 'blocked-or-network' || row.record?.reason === 'timeout' ? (
                      <small>Temporary or browser-blocked result</small>
                    ) : null}
                  </td>
                  <td>{row.record?.lastCheckedAt ? new Date(row.record.lastCheckedAt).toLocaleString() : 'Not checked'}</td>
                  <td>
                    <button type="button" disabled={checkingKey === row.key || !row.link.url} onClick={() => recheck(row)}>
                      <RefreshCw size={13} aria-hidden="true" /> {checkingKey === row.key ? 'Checking…' : 'Recheck'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="broken-official-link-report__caution">
        <AlertTriangle size={15} aria-hidden="true" />
        A CORS or network failure is shown as unable to verify, not as a permanently broken portal. Open the official link manually before deciding it needs replacement.
      </p>
      {message ? <p role="status" className="broken-official-link-report__message">{message}</p> : null}
      {attention.length === 0 && rows.length > 0 ? (
        <p className="broken-official-link-report__healthy"><CheckCircle2 size={15} aria-hidden="true" /> No current link-health findings need attention.</p>
      ) : null}
    </section>
  );
}
