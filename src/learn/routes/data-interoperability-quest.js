export default [
  {
    path: 'data-interoperability-quest',
    title: 'Local Government Data Interoperability Quest',
    summary:
      'Match synthetic non-personal records for assets, projects, and service requests across departments to practise schema mapping, provenance, and duplicate resolution.',
    load: () => import('../../pages/DataInteropQuestPage.jsx'),
  },
  {
    path: 'data-interoperability-quest/:slug',
    load: () => import('../../pages/DataInteropQuestPage.jsx'),
  },
];
