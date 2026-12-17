export default [
  {
    path: 'bias-investigation',
    title: 'Civic Data Bias Investigation Game',
    summary:
      'Audit synthetic service usage datasets to detect sampling, coverage, and proxy bias, test competing explanations, and document evidence limits.',
    load: () => import('../../pages/CivicDataBiasGamePage.jsx'),
  },
  {
    path: 'bias-investigation/:slug',
    load: () => import('../../pages/CivicDataBiasGamePage.jsx'),
  },
];
