import { useMemo, useState } from 'react';
import { BookOpen, Search, Library, Accessibility, ClipboardCheck, AlertCircle, ExternalLink } from 'lucide-react';
import './public-library-service-guide.css';

const FORMATS = [
  { value: 'all', label: 'All formats' },
  { value: 'print', label: 'Print' },
  { value: 'large-print', label: 'Large print' },
  { value: 'braille', label: 'Braille' },
  { value: 'audio', label: 'Audio' },
  { value: 'daisy', label: 'DAISY' },
  { value: 'digital', label: 'Digital / screen-reader compatible' }
];

export default function PublicLibraryServiceGuide({ guide }) {
  const [query, setQuery] = useState('');
  const [format, setFormat] = useState('all');
  const [authority, setAuthority] = useState('');
  const [requestTitle, setRequestTitle] = useState('');
  const [requestFormat, setRequestFormat] = useState('print');
  const [requestMessage, setRequestMessage] = useState('');
  const [correctionTitle, setCorrectionTitle] = useState('');
  const [correctionDetails, setCorrectionDetails] = useState('');
  const [correctionMessage, setCorrectionMessage] = useState('');

  const entries = Array.isArray(guide.catalogueEntries) ? guide.catalogueEntries : [];
  const visibleEntries = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return entries.filter((entry) => {
      const matchesQuery = !normalized || [entry.title, entry.author, entry.branch, entry.subject]
        .filter(Boolean).join(' ').toLowerCase().includes(normalized);
      const formats = Array.isArray(entry.formats) ? entry.formats : [];
      const matchesFormat = format === 'all' || formats.includes(format);
      return matchesQuery && matchesFormat;
    });
  }, [entries, query, format]);

  const submitRequestDraft = (event) => {
    event.preventDefault();
    if (!requestTitle.trim()) {
      setRequestMessage('Enter a title before preparing the request.');
      return;
    }
    setRequestMessage(`Request prepared for “${requestTitle.trim()}” in ${requestFormat} format. Submit it only through the selected library's official channel.`);
  };

  const submitCorrectionDraft = (event) => {
    event.preventDefault();
    if (!correctionTitle.trim() || !correctionDetails.trim()) {
      setCorrectionMessage('Enter the public catalogue title and describe the correction needed.');
      return;
    }
    setCorrectionMessage('Correction note prepared locally. Send it only through the library authority’s official feedback channel; do not include reader-account information.');
  };

  return (
    <main className="plsg-page" aria-labelledby="plsg-title">
      <header className="plsg-hero">
        <span className="plsg-eyebrow"><Library size={15} aria-hidden="true" /> Public library service guide</span>
        <h1 id="plsg-title">{guide.title}</h1>
        <p>{guide.summary}</p>
        <p className="plsg-caveat">{guide.focus}</p>
      </header>

      <section className="plsg-authority" aria-labelledby="plsg-authority-title">
        <h2 id="plsg-authority-title">Find the responsible library</h2>
        <p>Membership and catalogue services are managed by the library authority and branch. Enter the public authority name to keep it in view while you prepare your enquiry.</p>
        <label htmlFor="plsg-authority">Library authority / branch</label>
        <input id="plsg-authority" value={authority} onChange={(event) => setAuthority(event.target.value)} placeholder="e.g. District Public Library" />
        {authority.trim() && <p className="plsg-selected" role="status">Selected authority: {authority.trim()}. Confirm its official website and branch service area.</p>}
        <p className="plsg-jurisdiction">{guide.jurisdictionNote}</p>
      </section>

      <section className="plsg-section" aria-labelledby="plsg-membership-title">
        <h2 id="plsg-membership-title"><ClipboardCheck size={19} aria-hidden="true" /> Membership: what to confirm</h2>
        <div className="plsg-confirm-grid">
          {['Membership categories and age / student eligibility','Accepted identity or address proof and alternatives','Membership fee, deposit and payment receipt','Borrowing limit, loan period and renewal rules','Accessible application support and branch opening hours'].map((item) => (
            <div className="plsg-confirm-item" key={item}><span aria-hidden="true">✓</span><p>{item}</p><small>Confirm with the selected library</small></div>
          ))}
        </div>
      </section>

      <section className="plsg-section" aria-labelledby="plsg-catalogue-title">
        <h2 id="plsg-catalogue-title"><Search size={19} aria-hidden="true" /> Accessible collection discovery</h2>
        <p>Search only catalogue records supplied by the library authority. Format and availability are not inferred from a title or subject match.</p>
        <div className="plsg-search-row">
          <label className="plsg-search-field" htmlFor="plsg-query">Search title, author, subject or branch</label>
          <input id="plsg-query" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search verified catalogue records" />
          <label htmlFor="plsg-format">Accessible format</label>
          <select id="plsg-format" value={format} onChange={(event) => setFormat(event.target.value)}>
            {FORMATS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </div>
        {visibleEntries.length > 0 ? (
          <ul className="plsg-catalogue-list">
            {visibleEntries.map((entry) => (
              <li key={entry.id}>
                <div><strong>{entry.title}</strong><span>{entry.author || 'Author not listed'} · {entry.branch || 'Branch not listed'}</span></div>
                <div className="plsg-format-tags">{(entry.formats || []).map((item) => <span key={item}>{FORMATS.find((option) => option.value === item)?.label || item}</span>)}</div>
                <p>{entry.availabilityConfirmed ? entry.availabilityLabel : 'Availability not confirmed — contact the branch.'}</p>
              </li>
            ))}
          </ul>
        ) : (
          <div className="plsg-empty" role="status">
            <AlertCircle size={20} aria-hidden="true" />
            <div><strong>No verified catalogue records are connected yet.</strong><p>Search the selected library’s official catalogue or contact the branch. This guide will not claim that a title or accessible format is available without a confirming catalogue record.</p></div>
          </div>
        )}
      </section>

      <section className="plsg-section" aria-labelledby="plsg-accessibility-title">
        <h2 id="plsg-accessibility-title"><Accessibility size={19} aria-hidden="true" /> Accessible formats to ask about</h2>
        <div className="plsg-format-grid">
          {FORMATS.filter((item) => item.value !== 'all').map((item) => <div key={item.value}><strong>{item.label}</strong><span>Ask the library whether this format is held or can be requested.</span></div>)}
        </div>
      </section>

      <section className="plsg-section" aria-labelledby="plsg-request-title">
        <h2 id="plsg-request-title"><BookOpen size={19} aria-hidden="true" /> Prepare a title request</h2>
        <form onSubmit={submitRequestDraft} className="plsg-form">
          <label htmlFor="plsg-request-title-input">Public title or catalogue record</label>
          <input id="plsg-request-title-input" value={requestTitle} onChange={(event) => setRequestTitle(event.target.value)} maxLength={180} />
          <label htmlFor="plsg-request-format">Preferred format</label>
          <select id="plsg-request-format" value={requestFormat} onChange={(event) => setRequestFormat(event.target.value)}>
            {FORMATS.filter((item) => item.value !== 'all').map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
          <button type="submit">Prepare request note</button>
          {requestMessage && <p className="plsg-feedback" role="status">{requestMessage}</p>}
        </form>
      </section>

      <section className="plsg-section" aria-labelledby="plsg-correction-title">
        <h2 id="plsg-correction-title">Report an inaccurate catalogue record</h2>
        <form onSubmit={submitCorrectionDraft} className="plsg-form">
          <label htmlFor="plsg-correction-title-input">Public catalogue title / record</label>
          <input id="plsg-correction-title-input" value={correctionTitle} onChange={(event) => setCorrectionTitle(event.target.value)} maxLength={180} />
          <label htmlFor="plsg-correction-details">What appears inaccurate?</label>
          <textarea id="plsg-correction-details" rows={3} value={correctionDetails} onChange={(event) => setCorrectionDetails(event.target.value)} maxLength={600} placeholder="Describe a public catalogue discrepancy only." />
          <button type="submit">Prepare correction note</button>
          {correctionMessage && <p className="plsg-feedback" role="status">{correctionMessage}</p>}
        </form>
      </section>

      <section className="plsg-sources" aria-labelledby="plsg-sources-title">
        <h2 id="plsg-sources-title">Official sources to check</h2>
        <ul>{(guide.sourceHints || []).map((source) => <li key={source}><span>{source}</span></li>)}</ul>
      </section>
      <p className="plsg-privacy">Privacy: do not share membership passwords, account numbers or borrowing history. Requests and correction notes prepared here are local to this page and are not submitted automatically.</p>
    </main>
  );
}
