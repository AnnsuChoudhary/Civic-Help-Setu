const LanguageSelectorHint = ({ languageName = 'the selected language' }) => (
  <div className="language-selector-hint" role="note"

<style>{`
  .language-selector-hint{display:grid;gap:.15rem;text-align:start}
  .language-selector-hint span{overflow-wrap:anywhere}
  .language-selector-hint strong{font-size:.76rem;line-height:1.4}
  @media(max-width:640px){
    .language-selector-hint{max-width:min(100%,22rem);font-size:.74rem;line-height:1.55}
  }
  @media(prefers-contrast:more){
    .language-selector-hint{border-width:2px;color:var(--text-primary)}
  }
  @media(forced-colors:active){
    .language-selector-hint{border:1px solid CanvasText;color:CanvasText;background:Canvas}
  }
`}</style>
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

<style>{`
.language-selector-hint{box-sizing:border-box;max-width:100%}
.language-selector-hint span{display:block;overflow-wrap:anywhere}
.language-selector-hint span+span{margin-top:.25rem}
.language-selector-hint:focus-within{outline:2px solid var(--accent-main);outline-offset:2px}
@media(max-width:420px){
 .language-selector-hint{font-size:.7rem;padding:.5rem}
}
@media(prefers-reduced-motion:reduce){
 .language-selector-hint *{scroll-behavior:auto!important;transition:none!important}
}
@media(forced-colors:active){
 .language-selector-hint{forced-color-adjust:auto;border:1px solid CanvasText}
}
`}</style>
