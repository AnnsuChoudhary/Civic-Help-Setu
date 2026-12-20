import { useContext, useEffect } from 'react';
import { Bus } from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import TransitNetworkRescueGame from '../components/transitRescue/TransitNetworkRescueGame';
import { TRANSIT_RESCUE_SCENARIO_PACK } from '../data/transitRescueScenarios';
import { LanguageContext } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './PublicTransitRescuePage.css';

/**
 * Public Transit Network Rescue Page (#3545)
 *
 * Routes:
 * - /transit-rescue-game
 * - /public-transit-rescue
 * - /last-mile-journey-puzzle
 */
export default function PublicTransitRescuePage({
  scenarioPack = TRANSIT_RESCUE_SCENARIO_PACK,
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
    document.title = 'Public Transit Network Rescue | Civic Help Setu';
  }, []);

  return (
    <div className="ptr-page section">
      <div className="container">
        <StandardPageHeader
          eyebrow={t('transitRescue.eyebrow', 'Equitable Mobility & Last-Mile Access')}
          eyebrowIcon={<Bus size={16} />}
          badgeText={t(
            'transitRescue.badge',
            'Fictional Routes • Untimed Practice • Accessibility First'
          )}
          badgeType="accent"
          title={t(
            'transitRescue.pageTitle',
            'Public Transit Network Rescue: Design an Equitable Last-Mile Journey'
          )}
          subtitle={t(
            'transitRescue.pageSubtitle',
            'Connect fictional buses, metro links, fares, and transfer windows while protecting affordability, reliability, and step-free inclusion—and learn official service-complaint routes.'
          )}
        />

        <TransitNetworkRescueGame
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
