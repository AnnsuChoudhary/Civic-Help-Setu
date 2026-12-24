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
      .language-selector-hint{box-sizing:border-box;display:grid;gap:.25rem;text-align:start;max-width:100%}
      .language-selector-hint span{display:block;max-width:100%;line-height:1.55;overflow-wrap:anywhere}
      .language-selector-hint strong{display:block;font-size:.76rem;line-height:1.4}
      .language-selector-hint:focus-within{outline:2px solid var(--accent-main);outline-offset:2px}
      @media(max-width:640px){.language-selector-hint{width:100%;max-width:22rem;font-size:.74rem}}
      @media(max-width:420px){.language-selector-hint{font-size:.7rem;padding:.5rem}}
      @media(prefers-contrast:more){.language-selector-hint{border:2px solid currentColor;color:var(--text-primary)}}
      @media(prefers-reduced-motion:reduce){.language-selector-hint *{scroll-behavior:auto!important;transition:none!important}}
      @media(forced-colors:active){.language-selector-hint{background:Canvas;color:CanvasText;border:1px solid CanvasText}}
    
.language-selector-hint{box-sizing:border-box;display:grid;gap:.25rem;max-width:100%;text-align:start}
.language-selector-hint span{display:block;max-width:100%;line-height:1.55;overflow-wrap:anywhere}
.language-selector-hint strong{font-size:.76rem;font-weight:800}
.language-selector-hint:focus-within{outline:2px solid var(--accent-main);outline-offset:2px}
@media(max-width:640px){.language-selector-hint{width:100%;max-width:22rem;font-size:.74rem}}
@media(max-width:420px){.language-selector-hint{font-size:.7rem;padding:.5rem}}
@media(prefers-contrast:more){.language-selector-hint{border:2px solid currentColor;color:var(--text-primary)}}
@media(prefers-reduced-motion:reduce){.language-selector-hint *{scroll-behavior:auto!important;transition:none!important}}
@media(forced-colors:active){.language-selector-hint{background:Canvas;color:CanvasText;border:1px solid CanvasText}}

.language-selector-hint{border-radius:.55rem}
.language-selector-hint span+span{margin-top:.15rem}
.language-selector-hint strong{color:var(--text-primary)}
@media(max-width:420px){.language-selector-hint{padding:.5rem}}
@media(prefers-contrast:more){.language-selector-hint{border-width:2px}}
@media(forced-colors:active){.language-selector-hint{forced-color-adjust:auto}}
`}</style>
    <span style={{fontWeight:700,color:'var(--text-primary)',marginBottom:'.2rem'}}>
      Interface language: {languageName}
    </span>
    <span>
      Language availability varies by page. This selection changes interface labels where
      translations are available; it does not confirm that every service guide or official
      document has been translated or reviewed.
    </span>
    <span>
      Service names, requirements and official instructions remain in the language supplied by
      their source. Check the original source when wording is important.
    </span>
    <span>
      You can return to the default interface language at any time using the language menu.
      A language label is not a translation-completeness badge for the page.
    </span>
    <span>
      Untranslated source documents remain identifiable by their original language. A selected
      interface language does not automatically translate linked government websites.
    </span>
    <span>
      Translation availability may differ between pages and linked documents. Use the original
      source for authoritative wording.
    </span>
  </div>
);

export default LanguageSelectorHint;
