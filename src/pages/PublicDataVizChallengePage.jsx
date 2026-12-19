import { useContext, useEffect } from 'react';
import { BarChart2 } from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import PublicDataVizChallenge from '../components/dataVizChallenge/PublicDataVizChallenge';
import { DATA_VIZ_SCENARIO_PACK } from '../data/dataVizChallengeScenarios';
import { LanguageContext } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './PublicDataVizChallengePage.css';

/**
 * Public Data Visualisation Challenge Page (#3549)
 *
 * Routes:
 * - /public-data-viz-challenge
 * - /data-visualisation-challenge
 * - /data-viz-challenge
 */
export default function PublicDataVizChallengePage({
  scenarioPack = DATA_VIZ_SCENARIO_PACK,
  loading = false,
  error = null,
  onRetry = null,
  referenceDate = null,
}) {
  const languageCtx = useContext(LanguageContext);
  const t = languageCtx?.t || ((_key, fallback) => fallback);
  const isPlainLanguage = languageCtx?.isPlainLanguage ?? false;
  const { isOnline } = useNetwork();
  const [reducedMotion] = useReducedMotion();

  useEffect(() => {
    document.title = 'Public Data Visualisation Challenge | Civic Help Setu';
  }, []);

  return (
    <div className="dvc-page section">
      <div className="container">
        <StandardPageHeader
          eyebrow={t('dataVizChallenge.eyebrow', 'Civic Statistical Literacy Lab')}
          eyebrowIcon={<BarChart2 size={16} />}
          badgeText={t(
            'dataVizChallenge.badge',
            'Synthetic • Untimed • Interpretability & Honesty'
          )}
          badgeType="accent"
          title={t('dataVizChallenge.pageTitle', 'Public Data Visualisation Challenge')}
          subtitle={t(
            'dataVizChallenge.pageSubtitle',
            'Practise choosing honest chart types, zero-baseline scales, population denominators, subgroup disaggregation, and missing-data caveats for synthetic civic datasets—without misleading readers.'
          )}
        />

        <PublicDataVizChallenge
          scenarioPack={scenarioPack}
          isPlainLanguage={isPlainLanguage}
          isOnline={isOnline}
          reducedMotion={reducedMotion}
          loading={loading}
          error={error}
          onRetry={onRetry}
          t={t}
          referenceDate={referenceDate}
        />
      </div>
    </div>
  );
}
