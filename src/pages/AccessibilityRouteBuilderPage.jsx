import { useContext, useEffect } from 'react';
import { Accessibility } from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import AccessibilityRouteBuilderGame from '../components/accessibilityRoute/AccessibilityRouteBuilderGame';
import { ACCESSIBILITY_ROUTE_SCENARIO_PACK } from '../data/accessibilityRouteScenarios';
import { LanguageContext } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './AccessibilityRouteBuilderPage.css';

/**
 * Accessibility Route Builder Challenge Page (#3537)
 *
 * Routes:
 * - /accessibility-route-builder
 * - /accessibility-route-challenge
 * - /repair-public-journey
 */
export default function AccessibilityRouteBuilderPage({
  scenarioPack = ACCESSIBILITY_ROUTE_SCENARIO_PACK,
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
    document.title = 'Accessibility Route Builder Challenge | Civic Help Setu';
  }, []);

  return (
    <div className="arb-page section">
      <div className="container">
        <StandardPageHeader
          eyebrow={t('routeBuilder.eyebrow', 'Universal Design & Civic Journey Literacy')}
          eyebrowIcon={<Accessibility size={16} />}
          badgeText={t(
            'routeBuilder.badge',
            'Fictional Map • Untimed Practice • Multi-Need'
          )}
          badgeType="accent"
          title={t(
            'routeBuilder.pageTitle',
            'Accessibility Route Builder Challenge'
          )}
          subtitle={t(
            'routeBuilder.pageSubtitle',
            'Repair broken fictional public journeys—missing ramps, unsafe crossings, and inaccessible signage—and test routes across diverse access needs.'
          )}
        />

        <AccessibilityRouteBuilderGame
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
