export default [
  {
    path: 'ward-boundary-simulator',
    title: 'Municipal Boundary Change Impact Simulator',
    summary:
      'Compare before/after fictional ward boundaries and track how splits, mergers, and annexations affect service jurisdictions, polling booths, waste routes, and open grievances.',
    load: () => import('../../pages/WardBoundarySimulatorPage.jsx'),
  },
  {
    path: 'ward-boundary-simulator/:slug',
    load: () => import('../../pages/WardBoundarySimulatorPage.jsx'),
  },
];
