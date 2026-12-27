import StandardPageHeader from '../components/common/StandardPageHeader';
import UntranslatedBadge from '../components/common/UntranslatedBadge';
import { useLanguage } from '../context/LanguageContext';
import Navigator from '../features/streetlightMonitor/Navigator';

export default function StreetlightMonitorPage() {
  const { t } = useLanguage();

  return (
    <main className="section slm-page-shell" aria-labelledby="slm-page-title">
      <div className="container" style={{ maxWidth: '1040px', margin: '0 auto', padding: '0 1rem' }}>
        <StandardPageHeader
          eyebrow={t('streetlightMonitor.eyebrow', 'Municipal Lighting & Service-Level Accountability')}
          badgeText={t('streetlightMonitor.badge', 'No account required · Private by default')}
          badgeType="accent"
          title={
            <span id="slm-page-title">
              {t('streetlightMonitor.title', 'Streetlight Failure Mapping & Repair Service-Level Monitor')}
            </span>
          }
          subtitle={t(
            'streetlightMonitor.subtitle',
            'Map broken streetlights, dark stretches, repeat outages, and accessibility impacts by ward; verify authoritative sources across Central, State, District, Municipal, and Institutional tiers; and prepare editable follow-up summaries privately.',
          )}
          align="left"
        />
        <UntranslatedBadge />
        <Navigator embeddedInPage />
      </div>
    </main>
  );
}
