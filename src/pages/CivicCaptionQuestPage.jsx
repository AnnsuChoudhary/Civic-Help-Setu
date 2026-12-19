import { useContext, useEffect } from 'react';
import { Captions } from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import CivicCaptionQuest from '../components/captionQuest/CivicCaptionQuest';
import { CAPTION_QUEST_SCENARIO_PACK } from '../data/captionQuestScenarios';
import { LanguageContext } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './CivicCaptionQuestPage.css';

/**
 * Civic Accessibility Caption Quest Page (#3551)
 *
 * Routes:
 * - /accessibility-caption-quest
 * - /notice-accessibility-quest
 * - /caption-quest
 */
export default function CivicCaptionQuestPage({
  scenarioPack = CAPTION_QUEST_SCENARIO_PACK,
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
    document.title = 'Civic Accessibility Caption Quest | Civic Help Setu';
  }, []);

  return (
    <div className="ccq-page section">
      <div className="container">
        <StandardPageHeader
          eyebrow={t('captionQuest.eyebrow', 'Accessible Public Notice Editing Lab')}
          eyebrowIcon={<Captions size={16} />}
          badgeText={t('captionQuest.badge', 'Synthetic • Untimed • Auto + Human Review')}
          badgeType="accent"
          title={t('captionQuest.pageTitle', 'Civic Accessibility Caption Quest')}
          subtitle={t(
            'captionQuest.pageSubtitle',
            'Practise repairing missing headings, reading order, alt text, video captions, plain language, and multilingual equivalents in synthetic public notices using automated checks plus human review.'
          )}
        />

        <CivicCaptionQuest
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
