export default [
  {
    path: 'forensics-lab',
    title: 'Civic Data Forensics Lab',
    summary: 'Trace fictional civic claims through gazette notices, budgets, meeting minutes, and open datasets.',
    load: () => import('../../pages/CivicDataForensicsLabPage.jsx'),
  },
  {
    path: 'forensics-lab/:slug',
    load: () => import('../../pages/CivicDataForensicsLabPage.jsx'),
  },
];
