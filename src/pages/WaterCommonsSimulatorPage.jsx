import { useContext, useEffect } from 'react';
import { Droplets } from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import WaterCommonsSimulator from '../components/waterCommons/WaterCommonsSimulator';
import { WATER_COMMONS_SCENARIO_PACK } from '../data/waterCommonsScenarios';
import { LanguageContext } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './WaterCommonsSimulatorPage.css';

/**
 * Local Water Commons Simulation Page (#3538)
 *
 * Routes:
 * - /water-commons-simulator
 * - /water-commons
 * - /watershed-simulation
 */
export default function WaterCommonsSimulatorPage({
  scenarioPack = WATER_COMMONS_SCENARIO_PACK,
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
    document.title = 'Local Water Commons Simulation | Civic Help Setu';
  }, []);

  return (
    <div className="wcs-page section">
      <div className="container">
        <StandardPageHeader
          eyebrow={t('waterCommons.eyebrow', 'Watershed Stewardship & Water Equity')}
          eyebrowIcon={<Droplets size={16} />}
          badgeText={t(
            'waterCommons.badge',
            'Synthetic • Explicit Assumptions • Untimed'
          )}
          badgeType="accent"
          title={t(
            'waterCommons.pageTitle',
            'Local Water Commons Simulation: Demand, Quality & Equity'
          )}
          subtitle={t(
            'waterCommons.pageSubtitle',
            'Balance watershed recharge, groundwater extraction, pipe leakage, contamination alerts, and household demand using transparent synthetic scenarios and privacy-safe community reporting pathways.'
          )}
        />

        <WaterCommonsSimulator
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
