import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Trees } from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import ClimateTownPlannerGame from '../components/climatePlanner/ClimateTownPlannerGame';
import { CLIMATE_PLANNER_SCENARIO_PACK } from '../data/climatePlannerScenarios';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useOptionalAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './ClimateAdaptationTownPlannerPage.css';

/**
 * Climate Adaptation Town Planner: Design an Inclusive Resilient Ward (#3534)
 *
 * Routes (via src/learn/routes/climate-adaptation-town-planner.js):
 * - /learn/climate-adaptation-town-planner
 * - /learn/climate-adaptation-town-planner/:scenarioId
 */
export default function ClimateAdaptationTownPlannerPage({
  scenarioPack = CLIMATE_PLANNER_SCENARIO_PACK,
  loading = false,
  error = null,
  onRetry = null,
  onResetPack = null,
  referenceDate = null,
  initialScreenPhase = 'entry',
  initialSession = null,
  storage = undefined,
}) {
  const { scenarioId } = useParams();
  const { language, t, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const { isOnline } = useNetwork();
  const auth = useOptionalAuth();
  const [reducedMotion] = useReducedMotion();

  useEffect(() => {
    document.title = 'Climate Adaptation Town Planner | Civic Help Setu';
  }, []);

  return (
    <div className="ctp-page section">
      <div className="container">
        <StandardPageHeader
          eyebrow={t(
            'climateTownPlanner.eyebrow',
            'Inclusive Urban Resilience Simulation'
          )}
          eyebrowIcon={<Trees size={16} />}
          badgeText={t(
            'climateTownPlanner.badge',
            'Fictional Ward • Untimed Practice • Localised Adapters'
          )}
          badgeType="accent"
          title={t(
            'climateTownPlanner.pageTitle',
            'Climate Adaptation Town Planner'
          )}
          subtitle={t(
            'climateTownPlanner.pageSubtitle',
            'Place shade, drainage, drinking water points, accessible routes, and cooling spaces across a synthetic ward under budget and climate constraints.'
          )}
        />

        <ClimateTownPlannerGame
          scenarioPack={scenarioPack}
          initialScenarioSlug={scenarioId || null}
          isPlainLanguage={isPlainLanguage}
          onTogglePlainLanguage={togglePlainLanguage}
          isOnline={isOnline}
          reducedMotion={reducedMotion}
          loading={loading}
          error={error}
          onRetry={onRetry}
          onResetPack={onResetPack}
          actor={auth?.user || null}
          storage={storage}
          t={t}
          language={language}
          referenceDate={referenceDate}
          initialScreenPhase={initialScreenPhase}
          initialSession={initialSession}
        />
      </div>
    </div>
  );
}
