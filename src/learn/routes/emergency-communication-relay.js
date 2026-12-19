export default [
  {
    path: 'emergency-communication-relay',
    title: 'Civic Emergency Communication Relay Game',
    summary:
      'Untimed synthetic simulation for multilingual, accessible emergency alerts across SMS, audio, signage, and community networks without issuing real alerts.',
    load: () => import('../../pages/EmergencyRelayGamePage.jsx'),
  },
  {
    path: 'emergency-communication-relay/:scenarioId',
    load: () => import('../../pages/EmergencyRelayGamePage.jsx'),
  },
];
