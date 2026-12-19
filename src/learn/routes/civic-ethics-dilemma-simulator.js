export default [
  {
    path: 'civic-ethics-dilemma-simulator',
    title: 'Civic Ethics Dilemma Simulator',
    summary:
      'Practice balancing transparency, privacy, and public interest through synthetic branching scenarios, redaction decisions, and non-competitive learning feedback.',
    load: () => import('../../pages/CivicEthicsDilemmaSimulatorPage.jsx'),
  },
  {
    path: 'civic-ethics-dilemma-simulator/:slug',
    load: () => import('../../pages/CivicEthicsDilemmaSimulatorPage.jsx'),
  },
];
