import { useContext, useEffect } from 'react';
import { School } from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import SchoolAuditQuest from '../components/schoolAudit/SchoolAuditQuest';
import { SCHOOL_AUDIT_SCENARIO_PACK } from '../data/schoolAuditScenarios';
import { LanguageContext } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './SchoolAuditQuestPage.css';

/**
 * School Infrastructure Audit Quest Page (#3541)
 *
 * Routes:
 * - /school-infrastructure-audit-quest
 * - /school-audit-quest
 * - /school-infrastructure-quest
 */
export default function SchoolAuditQuestPage({
  scenarioPack = SCHOOL_AUDIT_SCENARIO_PACK,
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
    document.title = 'School Infrastructure Audit Quest | Civic Help Setu';
  }, []);

  return (
    <div className="saq-page section">
      <div className="container">
        <StandardPageHeader
          eyebrow={t('schoolAudit.eyebrow', 'Public School Evidence & Grievance Literacy')}
          eyebrowIcon={<School size={16} />}
          badgeText={t(
            'schoolAudit.badge',
            'Fictional Schools • Child-Safe • Untimed'
          )}
          badgeType="accent"
          title={t(
            'schoolAudit.pageTitle',
            'School Infrastructure Audit Quest'
          )}
          subtitle={t(
            'schoolAudit.pageSubtitle',
            'Inspect a fictional school across toilets, drinking water, accessibility, campus safety, and learning resources to build a structured observation report and pick the right complaint channel.'
          )}
        />

        <SchoolAuditQuest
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
