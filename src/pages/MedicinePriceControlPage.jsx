import { useEffect, useState } from 'react';
import MedicinePriceControlBoard from '../features/3837-medicine-price-control-comparison/MedicinePriceControlBoard.jsx';

export default function MedicinePriceControlPage({ offline: forcedOffline, initialTab } = {}) {
  const [networkOffline, setNetworkOffline] = useState(
    () => typeof navigator !== 'undefined' && navigator.onLine === false
  );

  useEffect(() => {
    document.title = 'Medicine Price-Control & Essential Drug Comparison | Civic Help Setu';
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
    <main aria-label="Medicine Price-Control and Essential Drug Availability Source Comparison">
      <MedicinePriceControlBoard offlineOverride={offline} initialTab={initialTab} />
    </main>
  );
}
