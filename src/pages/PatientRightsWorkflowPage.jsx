import { useEffect, useState } from 'react';
import PatientRightsWorkflow from '../features/3835-patient-rights-medical-records/PatientRightsWorkflow.jsx';

export default function PatientRightsWorkflowPage({ offline: forcedOffline, initialTab } = {}) {
  const [networkOffline, setNetworkOffline] = useState(
    () => typeof navigator !== 'undefined' && navigator.onLine === false
  );

  useEffect(() => {
    document.title = 'Public Hospital Patient Rights & Medical Record Access Workflow | Civic Help Setu';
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
    <main aria-label="Public Hospital Patient Rights and Medical Record Access Request Workflow">
      <PatientRightsWorkflow offlineOverride={offline} initialTab={initialTab} />
    </main>
  );
}
