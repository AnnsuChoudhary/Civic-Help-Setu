export default [
  {
    path: '5232-public-city-footpath-continuity-crossing-gap-map',
    title: 'Public City Footpath Continuity & Accessible Crossing Gap Mapping Tool',
    summary:
      'Route-segment workspace for mapping footpath continuity, individual accessible crossing features, separated verified vs community observations, duplicate reports, and municipal repair commitments while protecting reporter locations.',
    load: () =>
      import(
        '../../features/5232-public-city-footpath-continuity-crossing-gap-map/FootpathContinuityMapWorkspace.jsx'
      ),
  },
];
