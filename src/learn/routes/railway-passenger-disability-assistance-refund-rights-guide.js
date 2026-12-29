export default [
  {
    path: 'railway-passenger-disability-assistance-refund-rights-guide',
    title: 'Railway Passenger Disability Assistance and Refund Rights Guide',
    summary:
      'Plain-language guide separating Indian Railways policy from station-level availability, companion/escort concessions, cancellation/TDR refund rules, accessible contacts (139/RailMadad/CPGRAMS/CCPD), and official source freshness.',
    load: () =>
      import(
        '../../features/railwayPassengerDisabilityRightsGuide/RailwayPassengerDisabilityRightsGuide.jsx'
      ),
  },
];
