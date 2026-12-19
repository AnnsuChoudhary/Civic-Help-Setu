export default [
  {
    path: 'service-reliability-quest',
    title: 'Digital Public Service Reliability Quest',
    summary:
      'Untimed debugging game with synthetic scenarios: diagnose browser, network, portal outage, missing field, or backend status failures, then choose safe retries and official support paths.',
    load: () => import('../../pages/ServiceReliabilityQuestPage.jsx'),
  },
  {
    path: 'service-reliability-quest/:scenarioId',
    load: () => import('../../pages/ServiceReliabilityQuestPage.jsx'),
  },
];
