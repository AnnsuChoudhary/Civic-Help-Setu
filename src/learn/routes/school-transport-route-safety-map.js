export default [
  {
    path: 'school-transport-route-safety-map',
    title: 'Public School Transport Route Safety & Service Reliability Coordination Map',
    summary:
      'Consolidated directory of publicly operated school transport routes, stop accessibility attributes, operator responsibility splits, and dated official disruption notices with strict provenance and zero student-level location collection.',
    load: () =>
      import(
        '../../features/schoolTransportSafetyMap/SafetyMapPortal.jsx'
      ),
  },
];
