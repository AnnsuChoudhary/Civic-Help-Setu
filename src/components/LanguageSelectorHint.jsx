const LanguageSelectorHint = ({ languageName = 'the selected language' }) => (
  <div className="language-selector-hint" role="note"
    aria-label="Language availability and translation scope"
    style={{
      maxWidth:'22rem',margin:'0.4rem 0 0',padding:'0.55rem 0.65rem',
      color:'var(--text-secondary)',fontSize:'0.72rem',lineHeight:1.5,
      overflowWrap:'anywhere',border:'1px solid var(--border-light)',
      borderRadius:'0.55rem',background:'var(--glass-bg)'
    }}>
    <span style={{display:'block',fontWeight:700,color:'var(--text-primary)',marginBottom:'0.2rem'}}>
      Interface language: {languageName}
    </span>
    <span>
      Language availability varies by page. This selection changes interface labels where
      translations are available; it does not confirm that every service guide or official
      document has been translated or reviewed.
    </span>
    <span style={{display:'block',marginTop:'0.35rem'}}>
      Service names, requirements and official instructions remain in the language supplied by
      their source. Check the original source when wording is important.
    </span>
    <span style={{display:'block',marginTop:'0.35rem'}}>
      You can return to the default interface language at any time using the language menu.
    </span>
  </div>
);
export default LanguageSelectorHint;
