import { useState } from 'react';

/** Copies only the current guide URL, with a keyboard-selectable fallback. */
export default function CopyGuideLinkButton({ serviceName = 'this guide' }) {
  const [message, setMessage] = useState('');
  const [fallbackUrl, setFallbackUrl] = useState('');

  const copyLink = async () => {
    const url = window.location.href;
    setFallbackUrl('');
    try {
      if (navigator.clipboard?.writeText && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
        setMessage('Link copied. Share the guide URL, not private form answers.');
        return;
      }
      throw new Error('Clipboard API unavailable');
    } catch {
      setFallbackUrl(url);
      setMessage('Copy was blocked. Select the URL below and copy it manually.');
    }
  };

  return (
    <div className="copy-guide-link-control" style={{ display: 'inline-flex', flexDirection: 'column', gap: '0.35rem' }}>
      <button type="button" className="btn btn-secondary" onClick={copyLink} aria-label={`Copy link to ${serviceName}`}>
        Copy guide link
      </button>
      <span role="status" aria-live="polite" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{message}</span>
      {fallbackUrl && (
        <label style={{ display: 'block', maxWidth: 'min(32rem, 90vw)', fontSize: '0.78rem' }}>
          Select this guide URL
          <input
            type="text"
            readOnly
            value={fallbackUrl}
            onFocus={(event) => event.target.select()}
            aria-label="Guide URL to copy manually"
            style={{ display: 'block', width: '100%', marginTop: '0.25rem' }}
          />
        </label>
      )}
    </div>
  );
}
