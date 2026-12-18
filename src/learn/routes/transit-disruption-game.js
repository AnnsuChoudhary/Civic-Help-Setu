export default [
  {
    path: 'transit-disruption-game',
    title: 'Public Transport Disruption Response Game',
    summary:
      'Untimed synthetic simulation for rerouting vulnerable commuters across accessible alternatives while protecting fares, preventing missed connections, and verifying alerts.',
    load: () => import('../../pages/TransitDisruptionGamePage.jsx'),
  },
  {
    path: 'transit-disruption-game/:scenarioId',
    load: () => import('../../pages/TransitDisruptionGamePage.jsx'),
  },
];
