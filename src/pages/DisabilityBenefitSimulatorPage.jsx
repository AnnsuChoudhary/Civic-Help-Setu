import { useContext, useEffect } from 'react';
import { Accessibility } from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import DisabilityBenefitSimulator from '../components/disabilitySimulator/DisabilityBenefitSimulator';
import { DISABILITY_BENEFIT_SCENARIO_PACK } from '../data/disabilityJourneyScenarios';
import { LanguageContext } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './DisabilityBenefitSimulatorPage.css';

/**
 * Disability Benefit Journey Simulator Page (#3554)
 *
 * Routes:
 * - /disability-benefit-simulator
 * - /disability-journey-simulator
 */
export default function DisabilityBenefitSimulatorPage({
  scenarioPack = DISABILITY_BENEFIT_SCENARIO_PACK,
  loading = false,
  error = null,
}) {
  const languageCtx = useContext(LanguageContext);
  const t = languageCtx?.t || ((_key, fallback) => fallback);
  const isPlainLanguage = languageCtx?.isPlainLanguage ?? false;
  const { isOnline } = useNetwork();
  const [reducedMotion] = useReducedMotion();

  useEffect(() => {
    document.title = 'Disability Benefit Journey Simulator | Civic Help Setu';
  }, []);

  return (
    <div className="dbs-page section">
      <div className="container">
        <StandardPageHeader
          eyebrow={t('disabilitySimulator.eyebrow', 'Process Barrier Practice')}
          eyebrowIcon={<Accessibility size={16} />}
          badgeText={t('disabilitySimulator.badge', 'Synthetic & Untimed')}
          badgeType="accent"
          title={t(
            'disabilitySimulator.pageTitle',
            'Disability Benefit Journey Simulator'
          )}
          subtitle={t(
            'disabilitySimulator.pageSubtitle',
            'Practise finding and fixing certificate, accommodation, application status, and appeal process barriers using configurable state rules and synthetic sample cases.'
          )}
        />

        <DisabilityBenefitSimulator
          scenarioPack={scenarioPack}
          isPlainLanguage={isPlainLanguage}
          isOnline={isOnline}
          reducedMotion={reducedMotion}
          loading={loading}
          error={error}
          t={t}
        />
      </div>
    </div>
  );
}
