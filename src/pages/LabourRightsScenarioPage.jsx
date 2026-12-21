import { useContext, useEffect } from 'react';
import { Briefcase } from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import LabourRightsScenarioEngine from '../components/labourRights/LabourRightsScenarioEngine';
import { LABOUR_RIGHTS_SCENARIO_PACK } from '../data/labourRightsScenarios';
import { resolveStorageScope } from '../services/labourRightsStorage';
import { LanguageContext } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './LabourRightsScenarioPage.css';

/**
 * Labour Rights Workplace Scenario Engine Page (#3542)
 *
 * Routes:
 * - /labour-rights-scenario
 * - /labour-rights-game
 * - /workplace-rights-simulator
 */
export default function LabourRightsScenarioPage({
  scenarioPack = LABOUR_RIGHTS_SCENARIO_PACK,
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
  const actorScope = resolveStorageScope(actor);

  useEffect(() => {
    document.title = 'Labour Rights Workplace Scenario Engine | Civic Help Setu';
  }, []);

  return (
    <div className="lrs-page section">
      <div className="container">
        <StandardPageHeader
          eyebrow={t('labourRights.eyebrow', 'Workplace Rights & Safe Redressal')}
          eyebrowIcon={<Briefcase size={16} />}
          badgeText={t(
            'labourRights.badge',
            'Educational • Fictional Scenarios • Untimed'
          )}
          badgeType="accent"
          title={t(
            'labourRights.pageTitle',
            'Labour Rights Workplace Scenario Engine'
          )}
          subtitle={t(
            'labourRights.pageSubtitle',
            'Choose safe next steps across fictional workplace scenarios covering delayed wages, unsafe conditions, contract ambiguity, and grievance documentation — with jurisdiction-aware official links.'
          )}
        />

        <LabourRightsScenarioEngine
          key={actorScope}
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
