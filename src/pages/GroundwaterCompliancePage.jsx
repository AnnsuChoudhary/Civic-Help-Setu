import { useEffect, useState } from 'react';
import GroundwaterCompliance from '../components/groundwater/GroundwaterCompliance.jsx';

export default function GroundwaterCompliancePage({ offline: forcedOffline }) {
  const [networkOffline, setNetworkOffline] = useState(
    () => typeof navigator !== 'undefined' && navigator.onLine === false,
  );

  useEffect(() => {
    document.title = 'Groundwater Extraction Permission & Borewell Compliance | Civic Help Setu';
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
    <main aria-label="Groundwater Extraction Permission and Borewell Compliance">
      <GroundwaterCompliance offline={offline} />
    </main>
  );
}
