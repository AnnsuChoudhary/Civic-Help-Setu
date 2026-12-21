import { useMemo, useState } from 'react';
import { Copy, ShieldCheck, ClipboardList } from 'lucide-react';
import {
  GRIEVANCE_ISSUE_TYPES,
  buildGrievanceWorksheetDraft,
  detectWorksheetPersonalData,
  validateGrievanceWorksheet,
} from '../services/grievancePreparationWorksheetService';

export default function GrievancePreparationWorksheet() {
  const [issueType, setIssueType] = useState(GRIEVANCE_ISSUE_TYPES[0].id);
  const [authority, setAuthority] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [summary, setSummary] = useState('');
  const [copied, setCopied] = useState(false);

  const input = { issueType, authority, eventDate, summary };
  const validation = useMemo(() => validateGrievanceWorksheet(input), [issueType, authority, eventDate, summary]);
  const personalData = useMemo(() => detectWorksheetPersonalData(summary), [summary]);
  const draft = validation.isValid ? buildGrievanceWorksheetDraft(input) : '';

  const handleCopy = async () => {
    if (!draft || !navigator?.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <main className="page-container" style={{ maxWidth: '900px', margin: '0 auto', padding: '1.5rem' }}>
      <header style={{ marginBottom: '1.25rem' }}>
        <h1 style={{ display: 'flex', alignItems: 'center', gap: '.55rem' }}>
          <ClipboardList aria-hidden="true" /> Grievance preparation worksheet
        </h1>
        <p>Organise the public-service issue and questions to ask before using the responsible authority's official grievance channel.</p>
      </header>

      <div role="note" style={{ padding: '1rem', border: '1px solid var(--border-main)', borderRadius: '.65rem', marginBottom: '1rem' }}>
        <strong><ShieldCheck size={16} aria-hidden="true" /> Privacy first</strong>
        <p style={{ margin: '.4rem 0 0' }}>This worksheet stays in this page's memory only. Do not enter names, phone numbers, email addresses, identity numbers, application references, or upload documents. Nothing is saved or submitted.</p>
      </div>

      <form onSubmit={(event) => event.preventDefault()} style={{ display: 'grid', gap: '1rem' }}>
        <div>
          <label htmlFor="grievance-issue-type">Issue type</label>
          <select id="grievance-issue-type" value={issueType} onChange={(event) => setIssueType(event.target.value)} style={{ display: 'block', width: '100%', padding: '.6rem' }}>
            {GRIEVANCE_ISSUE_TYPES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="grievance-authority">Responsible public authority (if known)</label>
          <input id="grievance-authority" maxLength={160} value={authority} onChange={(event) => setAuthority(event.target.value)} placeholder="Department or office name, not a person's name" style={{ display: 'block', width: '100%', padding: '.6rem' }} />
        </div>
        <div>
          <label htmlFor="grievance-date">Relevant date (optional)</label>
          <input id="grievance-date" type="date" value={eventDate} onChange={(event) => setEventDate(event.target.value)} style={{ display: 'block', padding: '.6rem' }} />
        </div>
        <div>
          <label htmlFor="grievance-summary">Describe the public-service issue (20–1,200 characters)</label>
          <textarea id="grievance-summary" rows={5} maxLength={1200} value={summary} onChange={(event) => setSummary(event.target.value)} placeholder="Describe what happened in general terms. Leave out personal and application details." style={{ display: 'block', width: '100%', padding: '.6rem' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '.5rem', fontSize: '.8rem' }}>
            <span>{summary.length}/1200 characters</span>
            <span>{personalData.length ? 'Remove personal data before continuing' : 'No common personal-data pattern detected'}</span>
          </div>
        </div>
      </form>

      {!validation.isValid && summary.length > 0 && (
        <div role="alert" style={{ marginTop: '1rem', padding: '.75rem', border: '1px solid #f59e0b', borderRadius: '.5rem' }}>
          <strong>Review before creating notes</strong>
          <ul>{validation.errors.map((error) => <li key={error}>{error}</li>)}</ul>
        </div>
      )}

      <section aria-labelledby="worksheet-preview-heading" style={{ marginTop: '1.25rem', padding: '1rem', border: '1px solid var(--border-main)', borderRadius: '.75rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.75rem', flexWrap: 'wrap' }}>
          <h2 id="worksheet-preview-heading">Preparation notes preview</h2>
          <button type="button" disabled={!validation.isValid} onClick={handleCopy}><Copy size={16} aria-hidden="true" /> {copied ? 'Copied' : 'Copy notes'}</button>
        </div>
        {draft ? <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', font: 'inherit' }}>{draft}</pre> : <p role="status">Complete the required fields with privacy-safe details to preview your worksheet.</p>}
      </section>
      <p style={{ fontSize: '.85rem', color: 'var(--text-secondary)' }}>Preparation aid only — not legal advice and not a complaint submission. Check the official portal or published contact details for the correct route.</p>
    </main>
  );
}
