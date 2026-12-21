import { useContext, useEffect } from 'react';
import { Radio } from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import OutbreakInfoSimulator from '../components/outbreakSimulator/OutbreakInfoSimulator';
import { OUTBREAK_SIM_SCENARIO_PACK } from '../data/outbreakSimulatorScenarios';
import { LanguageContext } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './OutbreakInfoSimulatorPage.css';

/**
 * Public Health Outbreak Information Simulator: Separate Signal from Rumour (#3540)
 *
 * Routes:
 * - /outbreak-info-simulator
 * - /public-health-outbreak-simulator
 * - /signal-vs-rumour
 */
export default function OutbreakInfoSimulatorPage({
  scenarioPack = OUTBREAK_SIM_SCENARIO_PACK,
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
    document.title =
      'Public Health Outbreak Information Simulator | Civic Help Setu';
  }, []);

  return (
    <div className="ohs-page section">
      <div className="container">
        <StandardPageHeader
          eyebrow={t(
            'outbreakSim.eyebrow',
            'Public Health Literacy & Rumour Verification'
          )}
          eyebrowIcon={<Radio size={16} />}
          badgeText={t(
            'outbreakSim.badge',
            'Fictional • Non-Clinical • Untimed'
          )}
          badgeType="accent"
          title={t(
            'outbreakSim.pageTitle',
            'Public Health Outbreak Information Simulator: Separate Signal from Rumour'
          )}
          subtitle={t(
            'outbreakSim.pageSubtitle',
            'Practice interpreting anonymised reports, scientific uncertainty, and dated official health advisories—without diagnosis, treatment advice, or real personal data.'
          )}
        />

        <OutbreakInfoSimulator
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
