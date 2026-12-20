import { useContext, useEffect } from 'react';
import { Scale } from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import PublicHearingRoleplayStudio from '../components/hearingRoleplay/PublicHearingRoleplayStudio';
import { PUBLIC_HEARING_ROLEPLAY_PACK } from '../data/publicHearingRoleplayScenarios';
import { LanguageContext } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './PublicHearingRoleplayStudioPage.css';

/**
 * Public Hearing Roleplay Studio: Negotiate a Community Decision (#3536)
 *
 * Routes:
 * - /public-hearing-roleplay-studio
 * - /public-hearing-studio
 * - /community-decision-roleplay
 */
export default function PublicHearingRoleplayStudioPage({
  scenarioPack = PUBLIC_HEARING_ROLEPLAY_PACK,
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
    document.title = 'Public Hearing Roleplay Studio | Civic Help Setu';
  }, []);

  return (
    <div className="phr-page section">
      <div className="container">
        <StandardPageHeader
          eyebrow={t(
            'hearingRoleplay.eyebrow',
            'Multi-Role Civic Deliberation & Fairness'
          )}
          eyebrowIcon={<Scale size={16} />}
          badgeText={t(
            'hearingRoleplay.badge',
            'Synthetic • Multi-Role • Untimed'
          )}
          badgeType="accent"
          title={t(
            'hearingRoleplay.pageTitle',
            'Public Hearing Roleplay Studio: Negotiate a Community Decision'
          )}
          subtitle={t(
            'hearingRoleplay.pageSubtitle',
            'Step into the shoes of residents, officials, disability advocates, vendors, and environmental groups to review a fictional proposal, submit verified evidence, and negotiate a documented outcome with fairness scoring.'
          )}
        />

        <PublicHearingRoleplayStudio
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
