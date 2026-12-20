import { useContext, useEffect } from 'react';
import { Store } from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import StreetVendorSimulator from '../components/vendorSimulator/StreetVendorSimulator';
import { STREET_VENDOR_SIMULATOR_PACK } from '../data/streetVendorSimulatorScenarios';
import { LanguageContext } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './StreetVendorSimulatorPage.css';

/**
 * Street Vendor Livelihood Simulator Page (#3543)
 *
 * Routes:
 * - /street-vendor-simulator
 * - /street-vendor-livelihood-simulator
 * - /vendor-permits-simulator
 */
export default function StreetVendorSimulatorPage({
  scenarioPack = STREET_VENDOR_SIMULATOR_PACK,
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
    document.title = 'Street Vendor Livelihood Simulator | Civic Help Setu';
  }, []);

  return (
    <div className="svs-page section">
      <div className="container">
        <StandardPageHeader
          eyebrow={t('vendorSim.eyebrow', 'Street Vending Permits & Public Space')}
          eyebrowIcon={<Store size={16} />}
          badgeText={t(
            'vendorSim.badge',
            'Synthetic • State/ULB Configurable • Untimed'
          )}
          badgeType="accent"
          title={t(
            'vendorSim.pageTitle',
            'Street Vendor Livelihood Simulator'
          )}
          subtitle={t(
            'vendorSim.pageSubtitle',
            'Practise navigating vendor certificates, vending zones, permit renewals, and relocation notices through evidence gathering, stakeholder dialogue, and State/ULB rules—using fictional scenarios.'
          )}
        />

        <StreetVendorSimulator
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
