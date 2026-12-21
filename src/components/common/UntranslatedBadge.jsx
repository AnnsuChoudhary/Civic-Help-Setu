import { useLanguage } from '../../context/LanguageContext';
import { getServiceFallbackStatus } from '../../utils/translationCoverage';

const UntranslatedBadge = () => {
  const { language } = useLanguage();
  const status = getServiceFallbackStatus(language);
  if (!status.usesEnglishServiceFallback) return null;

  const coverage = status.interfaceCoverage;
  const message = `Service guidance remains in English. ${coverage.percent}% of interface labels are available in the selected language.`;

  return (
    <aside
      className="untranslated-badge"
      role="note"
      aria-label={message}
      title={message}
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: '0.35rem 0.65rem',
        marginBottom: '0.75rem',
        padding: '0.5rem 0.7rem',
        borderRadius: '0.65rem',
        border: '1px dashed var(--border-main)',
        background: 'var(--glass-bg)',
        color: 'var(--text-secondary)',
        fontSize: '0.8rem',
      }}
    >
      <strong>Service guidance shown in English</strong>
      <span aria-hidden="true">·</span>
      <span>{coverage.percent}% interface translation coverage</span>
      <span>Original official wording is not replaced by an unreviewed translation.</span>
    </aside>
  );
};

export default UntranslatedBadge;
