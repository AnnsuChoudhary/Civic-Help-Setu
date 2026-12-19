import { useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Compass } from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import SafeMigrationGame from '../components/safeMigration/SafeMigrationGame';
import { SAFE_MIGRATION_SCENARIO_PACK } from '../data/safeMigrationScenarios';
import { LanguageContext } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './SafeMigrationGamePage.css';

/**
 * Safe Migration Planning Game Page (#3553)
 *
 * Routes:
 * - /safe-migration-game
 * - /safe-migration-planner
 * - /migration-safety-game
 */
export default function SafeMigrationGamePage({
  scenarioPack = SAFE_MIGRATION_SCENARIO_PACK,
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
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'Safe Migration Planning Game | Civic Help Setu';
  }, []);

  const handleQuickExit = () => {
    navigate('/services', { replace: true });
  };

  return (
    <div className="smg-page section">
      <div className="container">
        <StandardPageHeader
          eyebrow={t('safeMigration.eyebrow', 'Pre-Travel Worker & Housing Safety')}
          eyebrowIcon={<Compass size={16} />}
          badgeText={t('safeMigration.badge', 'Synthetic • Untimed • Safe Exit')}
          badgeType="accent"
          title={t(
            'safeMigration.pageTitle',
            'Safe Migration Planning Game'
          )}
          subtitle={t(
            'safeMigration.pageSubtitle',
            'Practise verifying job contracts, housing terms, official registrations, document safety, and emergency helplines before travel using fictional scenarios.'
          )}
        />

        <SafeMigrationGame
          scenarioPack={scenarioPack}
          isPlainLanguage={isPlainLanguage}
          isOnline={isOnline}
          reducedMotion={reducedMotion}
          loading={loading}
          error={error}
          onRetry={onRetry}
          onQuickExit={handleQuickExit}
          t={t}
          referenceDate={referenceDate}
        />
      </div>
    </div>
  );
}
