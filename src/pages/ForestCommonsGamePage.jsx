import { useContext, useEffect } from 'react';
import { Trees } from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import ForestCommonsGame from '../components/forestCommons/ForestCommonsGame';
import { FOREST_COMMONS_SCENARIO_PACK } from '../data/forestCommonsScenarios';
import { LanguageContext } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './ForestCommonsGamePage.css';

/**
 * Forest Commons Stewardship Game Page (#3544)
 *
 * Routes:
 * - /forest-commons-game
 * - /forest-commons-stewardship
 * - /forest-rights-map-game
 */
export default function ForestCommonsGamePage({
  scenarioPack = FOREST_COMMONS_SCENARIO_PACK,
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
    document.title = 'Forest Commons Stewardship Game | Civic Help Setu';
  }, []);

  return (
    <div className="fcg-page section">
      <div className="container">
        <StandardPageHeader
          eyebrow={t('forestGame.eyebrow', 'Forest Commons & Ecological Stewardship')}
          eyebrowIcon={<Trees size={16} />}
          badgeText={t(
            'forestGame.badge',
            'Fictional Villages • Rights vs. Duties • Untimed'
          )}
          badgeType="accent"
          title={t(
            'forestGame.pageTitle',
            'Forest Commons Stewardship Game: Map Rights, Duties and Ecology'
          )}
          subtitle={t(
            'forestGame.pageSubtitle',
            'Collaborate across fictional forest villages to distinguish individual and community forest rights from Section 5 conservation duties using dated official references.'
          )}
        />

        <ForestCommonsGame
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
