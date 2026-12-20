export default [
  {
    path: 'community-mediation-arena',
    title: 'Community Mediation Practice Arena',
    summary:
      'Untimed fictional civic mediation exercises covering ground rules, turn-taking, accessibility accommodations, power-imbalance safeguards, and non-binding local agreements.',
    load: () => import('../../pages/CommunityMediationArenaPage.jsx'),
  },
  {
    path: 'community-mediation-arena/:slug',
    load: () => import('../../pages/CommunityMediationArenaPage.jsx'),
  },
];
