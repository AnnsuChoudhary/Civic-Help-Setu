import { useEffect, useState } from 'react';
import OmbudspersonTracker from '../features/3834-university-student-grievance-ombudsperson/OmbudspersonTracker.jsx';

export default function UniversityGrievanceOmbudspersonPage({ offline: forcedOffline, initialTab } = {}) {
  const [networkOffline, setNetworkOffline] = useState(
    () => typeof navigator !== 'undefined' && navigator.onLine === false
  );

  useEffect(() => {
    document.title =
      'Public University Student Grievance & Ombudsperson Escalation Tracker | Civic Help Setu';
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
    <main aria-label="Public University Student Grievance Ombudsperson Escalation Tracker">
      <OmbudspersonTracker offlineOverride={offline} initialTab={initialTab} />
    </main>
  );
}
