import { useContext, useEffect } from 'react';
import { ShieldCheck } from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import MisinformationTriageArena from '../components/misinformationTriage/MisinformationTriageArena';
import { TRIAGE_SCENARIO_PACK } from '../data/misinformationTriageScenarios';
import { LanguageContext } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './MisinformationTriageArenaPage.css';

/**
 * Civic Misinformation Triage Arena Page (#3535)
 *
 * Routes:
 * - /misinformation-triage-arena
 * - /civic-misinformation-triage
 * - /verify-before-you-share
 */
export default function MisinformationTriageArenaPage({
  scenarioPack = TRIAGE_SCENARIO_PACK,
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
    document.title = 'Civic Misinformation Triage Arena | Civic Help Setu';
  }, []);

  return (
    <div className="mta-page section">
      <div className="container">
        <StandardPageHeader
          eyebrow={t('triageArena.eyebrow', 'Civic Information Literacy & Source Triage')}
          eyebrowIcon={<ShieldCheck size={16} />}
          badgeText={t(
            'triageArena.badge',
            'Fictional • Non-Punitive Timer • Practice Mode'
          )}
          badgeType="accent"
          title={t(
            'triageArena.pageTitle',
            'Civic Misinformation Triage Arena: Verify Before You Share'
          )}
          subtitle={t(
            'triageArena.pageSubtitle',
            'Classify fictional viral civic messages, inspect sources, dates, and missing context, and choose safe verification steps—with zero real personal data required.'
          )}
        />

        <MisinformationTriageArena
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
