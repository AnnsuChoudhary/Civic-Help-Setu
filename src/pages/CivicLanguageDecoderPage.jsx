import { useContext, useEffect } from 'react';
import { Languages } from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import CivicLanguageDecoder from '../components/languageDecoder/CivicLanguageDecoder';
import { CIVIC_LANGUAGE_DECODER_PACK } from '../data/civicLanguageDecoderScenarios';
import { LanguageContext } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './CivicLanguageDecoderPage.css';

/**
 * Civic Language Decoder Page (#3546)
 *
 * Routes:
 * - /civic-language-decoder
 * - /language-decoder
 * - /notice-decoder
 */
export default function CivicLanguageDecoderPage({
  scenarioPack = CIVIC_LANGUAGE_DECODER_PACK,
  loading = false,
  error = null,
  onRetry = null,
  onResetPack = null,
  referenceDate = null,
  initialScreenPhase = 'entry',
  initialSession = null,
}) {
  const languageCtx = useContext(LanguageContext);
  const t = languageCtx?.t || ((_key, fallback) => fallback);
  const isPlainLanguage = languageCtx?.isPlainLanguage ?? false;
  const { isOnline } = useNetwork();
  const authCtx = useAuth();
  const actor = authCtx?.user || null;
  const [reducedMotion] = useReducedMotion();

  useEffect(() => {
    document.title = 'Civic Language Decoder | Civic Help Setu';
  }, []);

  return (
    <div className="cld-page section">
      <div className="container">
        <StandardPageHeader
          eyebrow={t('languageDecoder.eyebrow', 'Notice Literacy & Plain Language')}
          eyebrowIcon={<Languages size={16} />}
          badgeText={t(
            'languageDecoder.badge',
            'Fictional Notices • Untimed Practice • Reviewed Guide'
          )}
          badgeType="accent"
          title={t('languageDecoder.pageTitle', 'Civic Language Decoder')}
          subtitle={t(
            'languageDecoder.pageSubtitle',
            'Decode fictional bureaucratic notices to pinpoint deadlines, safe required actions, and appeal routes—then compare your answers against a reviewed plain-language explanation.'
          )}
        />

        <CivicLanguageDecoder
          scenarioPack={scenarioPack}
          isPlainLanguage={isPlainLanguage}
          isOnline={isOnline}
          reducedMotion={reducedMotion}
          loading={loading}
          error={error}
          onRetry={onRetry}
          onResetPack={onResetPack}
          actor={actor}
          t={t}
          referenceDate={referenceDate}
          initialScreenPhase={initialScreenPhase}
          initialSession={initialSession}
        />
      </div>
    </div>
  );
}
