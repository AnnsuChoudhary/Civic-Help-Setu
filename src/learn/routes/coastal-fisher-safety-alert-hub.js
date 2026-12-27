export default [
  {
    path: 'coastal-fisher-safety-alert-hub',
    title: 'State Coastal Fisher Safety Alert, Weather Advisory & Harbour Closure Hub',
    summary:
      'Unified reference to official coastal safety alerts, harbour closures, fisheries advisories, and authorized emergency contacts with clear issue/expiry times, source traceability, state/district routing, and privacy-safe reference tracking.',
    load: () =>
      import('../../features/coastalFisherSafetyHub/CoastalFisherSafetyHub.jsx'),
  },
];
