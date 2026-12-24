const LanguageSelectorHint = ({ languageName = 'the selected language' }) => (
  <div
    className="language-selector-hint"
    role="note"
    aria-label="Language availability and translation scope"
    style={{
      maxWidth: '22rem',
      margin: '0.4rem 0 0',
      padding: '0.55rem 0.65rem',
      color: 'var(--text-secondary)',
      fontSize: '0.72rem',
      lineHeight: 1.5,
      overflowWrap: 'anywhere',
      border: '1px solid var(--border-light)',
      borderRadius: '0.55rem',
      background: 'var(--glass-bg)',
    }}
  >
    <style>{`
      .language-selector-hint{box-sizing:border-box;display:grid;gap:.2rem;text-align:start;max-width:100%}
      .language-selector-hint span{display:block;overflow-wrap:anywhere}
      .language-selector-hint span+span{margin-top:.2rem}
      .language-selector-hint:focus-within{outline:2px solid var(--accent-main);outline-offset:2px}
      @media(max-width:640px){.language-selector-hint{max-width:min(100%,22rem);font-size:.74rem;line-height:1.55}}
      @media(max-width:420px){.language-selector-hint{font-size:.7rem;padding:.5rem}}
      @media(prefers-contrast:more){.language-selector-hint{border-width:2px;color:var(--text-primary)}}
      @media(prefers-reduced-motion:reduce){.language-selector-hint *{scroll-behavior:auto!important;transition:none!important}}
      @media(forced-colors:active){.language-selector-hint{forced-color-adjust:auto;border:1px solid CanvasText;background:Canvas;color:CanvasText}}
    `}</style>
    <span className="language-selector-availability-label" aria-hidden="true">Translation coverage can vary by section.</span>
    <span style={{ display: 'block', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.2rem' }}>
      Interface language: {languageName}
    </span>
    <span>
      Language availability varies by page. This selection changes interface labels where
      translations are available; it does not confirm that every service guide or official
      document has been translated or reviewed.
    </span>
    <style>{`
      .language-selector-hint .language-selector-availability-label{font-size:.7rem;font-weight:700;color:var(--text-primary)}
      .language-selector-hint span{max-width:100%;line-height:1.55}
      .language-selector-hint strong{display:block}
      @media(max-width:560px){.language-selector-hint{width:100%;max-width:22rem}}
      @media(prefers-contrast:more){.language-selector-hint{border:2px solid currentColor}}
      @media(forced-colors:active){.language-selector-hint{background:Canvas;color:CanvasText;border-color:CanvasText}}
    `}</style>
    <span style={{ display: 'block', marginTop: '0.35rem' }}>
      Service names, requirements and official instructions remain in the language supplied by
      their source. Check the original source when wording is important.
    </span>
    <span style={{ display: 'block', marginTop: '0.35rem' }}>
      You can return to the default interface language at any time using the language menu.
      <span style={{display:'block',marginTop:'.25rem'}}>A language label is not a translation-completeness badge for the page.
        <span style={{display:'block',marginTop:'.25rem'}}>Untranslated source documents remain identifiable by their original language.</span>
        <span style={{display:'block',marginTop:'.25rem'}}>When a translation is not available, the original content remains the reference.</span>
        <span style={{display:'block',marginTop:'.25rem'}}>Check the source language before quoting or sharing an instruction.</span>
        <span style={{display:'block',marginTop:'.25rem'}}>A selected interface language does not automatically translate linked government websites.
        <span style={{display:'block',marginTop:'.25rem'}}>Open linked sources in their original language when checking official wording.
        <span style={{display:'block',marginTop:'.25rem'}}>Translation availability may differ between pages and linked documents.
        <span style={{display:'block',marginTop:'.25rem'}}>Use the original source for authoritative wording.</span></span></span></span>
        <span style={{display:'block',marginTop:'.25rem'}}>The language menu can be reopened to choose another supported interface language.</span></span>
      <span style={{display:'block',marginTop:'.35rem'}}>
        The language label describes the interface selection only; it is not a certification of
        the accuracy or legal status of translated source material.
      </span>
    </span>
  </div>
);

export default LanguageSelectorHint;
