export default [
  {
    path: 'heat-equity-detective',
    title: 'Urban Heat Equity Detective',
    summary:
      'Investigate synthetic heat, tree cover, housing, and cooling-access maps to detect aggregation blind spots and plan privacy-safe outreach.',
    load: () => import('../../pages/UrbanHeatEquityDetectivePage.jsx'),
  },
  {
    path: 'heat-equity-detective/:slug',
    load: () => import('../../pages/UrbanHeatEquityDetectivePage.jsx'),
  },
];
