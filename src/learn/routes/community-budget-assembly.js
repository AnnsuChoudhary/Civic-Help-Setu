export default [
  {
    path: 'community-budget-assembly',
    title: 'Community Budget Assembly Game',
    summary:
      'Untimed participatory ward budgeting game: scrutinise fictional proposals, balance cost estimates and equity impact under limited funds, cast an anonymous practice ballot, and review transparent decision logs.',
    load: () => import('../../pages/CommunityBudgetGamePage.jsx'),
  },
  {
    path: 'community-budget-assembly/:scenarioId',
    load: () => import('../../pages/CommunityBudgetGamePage.jsx'),
  },
];
