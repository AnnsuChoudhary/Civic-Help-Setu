import { useContext, useEffect } from 'react';
import { ShieldAlert } from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import CyberEscapeRoom from '../components/cyberEscape/CyberEscapeRoom';
import { CYBER_SAFETY_SCENARIO_PACK } from '../data/cyberSafetyScenarios';
import { LanguageContext } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './CyberSafetyEscapeRoomPage.css';

/**
 * Civic Cyber-Safety Escape Room Page (#3539)
 *
 * Routes:
 * - /cyber-safety-escape-room
 * - /defend-service-account
 * - /cyber-escape-room
 */
export default function CyberSafetyEscapeRoomPage({
  scenarioPack = CYBER_SAFETY_SCENARIO_PACK,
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
    document.title = 'Civic Cyber-Safety Escape Room | Civic Help Setu';
  }, []);

  return (
    <div className="cse-page section">
      <div className="container">
        <StandardPageHeader
          eyebrow={t('cyberEscape.eyebrow', 'Citizen Cyber-Safety & Scam Defense')}
          eyebrowIcon={<ShieldAlert size={16} />}
          badgeText={t(
            'cyberEscape.badge',
            'Mock Screens Only • Zero Personal Data • Untimed'
          )}
          badgeType="accent"
          title={t(
            'cyberEscape.pageTitle',
            'Civic Cyber-Safety Escape Room: Defend a Fictional Service Account'
          )}
          subtitle={t(
            'cyberEscape.pageSubtitle',
            'Navigate five interactive defense rooms covering phishing, OTP theft, fake portals, impersonation, and safe reporting using synthetic mock screens and verified official guidance.'
          )}
        />

        <CyberEscapeRoom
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
