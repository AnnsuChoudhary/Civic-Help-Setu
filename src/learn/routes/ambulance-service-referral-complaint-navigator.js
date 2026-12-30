export default [
  {
    path: 'ambulance-service-referral-complaint-navigator',
    title: 'Ambulance Service Access, Referral Transfer & Complaint Navigator',
    summary:
      'Jurisdiction-aware guide covering central, state, district, and local-body roles (ERSS 112, NHM 108/102/JSSK, CATS, state fleets, private/paid disputes), status stages, document preparation, privacy-safe drafts, official escalation ladder, and source freshness provenance.',
    load: () =>
      import(
        '../../features/ambulanceServiceAccessNavigator/AmbulanceServiceAccessNavigator.jsx'
      ),
  },
];
