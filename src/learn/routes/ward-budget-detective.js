export default [
  {
    path: 'ward-budget-detective',
    title: 'Ward Budget Detective',
    summary:
      'Compare fictional ward budgets, tender awards and completion reports. Find a missing record and practise a neutral public information request.',
    load: () => import('../../features/wardBudgetDetective/Detective.jsx'),
  },
];
