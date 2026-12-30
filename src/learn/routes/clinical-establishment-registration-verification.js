export default [
  {
    path: 'clinical-establishment-registration-verification',
    title: 'Clinical Establishment Registration Verification & Complaint Evidence',
    summary:
      'Jurisdiction-aware guide covering Central CEA 2010 vs State Acts, district and local-body roles, verification distinctions (provisional/permanent, trade licence, NMC), privacy-safe complaint evidence preparation, safe escalation, and official source freshness.',
    load: () =>
      import(
        '../../features/clinicalEstablishmentRegistrationVerification/ClinicalEstablishmentRegistrationVerification.jsx'
      ),
  },
];
