export default [
  {
    path: 'supply-chain-resilience-game',
    title: 'Civic Supply Chain Resilience Game',
    summary:
      'Untimed synthetic simulation for keeping medicine, drinking water, and sanitation supplies running during disruptions—modeling inventory buffers, distribution equity, and escalation without clinical advice.',
    load: () => import('../../pages/SupplyChainResilienceGamePage.jsx'),
  },
  {
    path: 'supply-chain-resilience-game/:scenarioId',
    load: () => import('../../pages/SupplyChainResilienceGamePage.jsx'),
  },
];
