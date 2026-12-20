import { useContext, useEffect } from 'react';
import { FileSearch } from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import MunicipalContractMonitor from '../components/contractMonitor/MunicipalContractMonitor';
import { MUNICIPAL_CONTRACT_SCENARIO_PACK } from '../data/municipalContractScenarios';
import { LanguageContext } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './MunicipalContractMonitorPage.css';

/**
 * Municipal Contract Monitor Page (#3547)
 *
 * Routes:
 * - /municipal-contract-monitor
 * - /contract-monitor
 * - /contract-anomaly-simulator
 */
export default function MunicipalContractMonitorPage({
  scenarioPack = MUNICIPAL_CONTRACT_SCENARIO_PACK,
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
    document.title = 'Municipal Contract Monitor | Civic Help Setu';
  }, []);

  return (
    <div className="mcm-page section">
      <div className="container">
        <StandardPageHeader
          eyebrow={t('contractMonitor.eyebrow', 'Public Works Oversight & Audit Literacy')}
          eyebrowIcon={<FileSearch size={16} />}
          badgeText={t(
            'contractMonitor.badge',
            'Synthetic • Evidence-Backed • Untimed'
          )}
          badgeType="accent"
          title={t(
            'contractMonitor.pageTitle',
            'Municipal Contract Monitor: Delays & Scope Changes'
          )}
          subtitle={t(
            'contractMonitor.pageSubtitle',
            'Compare synthetic project estimates, milestones, change orders, site reports, and payment releases to flag discrepancies and prepare a neutral, evidence-backed follow-up.'
          )}
        />

        <MunicipalContractMonitor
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
