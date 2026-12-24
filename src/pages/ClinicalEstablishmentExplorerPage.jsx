import { useEffect, useState } from 'react';
import ClinicalEstablishmentExplorer from '../features/3836-clinical-establishment-explorer/ClinicalEstablishmentExplorer.jsx';

export default function ClinicalEstablishmentExplorerPage({ offline: forcedOffline, initialTab } = {}) {
  const [networkOffline, setNetworkOffline] = useState(
    () => typeof navigator !== 'undefined' && navigator.onLine === false
  );

  useEffect(() => {
    document.title = 'Clinical Establishment Registration & Public Facility Disclosure Explorer | Civic Help Setu';
    const onOnline = () => setNetworkOffline(false);
    const onOffline = () => setNetworkOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const offline = typeof forcedOffline === 'boolean' ? forcedOffline : networkOffline;

  return (
    <main aria-label="Clinical Establishment Registration and Public Facility Disclosure Explorer">
      <ClinicalEstablishmentExplorer offlineOverride={offline} initialTab={initialTab} />
    </main>
  );
}
