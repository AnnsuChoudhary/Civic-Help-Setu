import { useContext, useEffect } from 'react';
import { Sun } from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import EnergyTransitionSimulator from '../components/energySimulator/EnergyTransitionSimulator';
import { ENERGY_TRANSITION_SCENARIO_PACK } from '../data/energyTransitionScenarios';
import { LanguageContext } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './CommunityEnergySimulatorPage.css';

/**
 * Community Energy Transition Simulator Page (#3548)
 *
 * Routes:
 * - /community-energy-simulator
 * - /energy-transition-simulator
 * - /local-power-mix
 */
export default function CommunityEnergySimulatorPage({
  scenarioPack = ENERGY_TRANSITION_SCENARIO_PACK,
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
    document.title = 'Community Energy Transition Simulator | Civic Help Setu';
  }, []);

  return (
    <div className="ces-page section">
      <div className="container">
        <StandardPageHeader
          eyebrow={t('energySim.eyebrow', 'Local Clean Energy & Tariff Equity')}
          eyebrowIcon={<Sun size={16} />}
          badgeText={t(
            'energySim.badge',
            'Synthetic • Explicit Assumptions • Untimed'
          )}
          badgeType="accent"
          title={t(
            'energySim.pageTitle',
            'Community Energy Transition Simulator'
          )}
          subtitle={t(
            'energySim.pageSubtitle',
            'Plan a fair local power mix balancing rooftop solar, grid reliability, affordability, land use, and energy access using transparent synthetic scenarios.'
          )}
        />

        <EnergyTransitionSimulator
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
