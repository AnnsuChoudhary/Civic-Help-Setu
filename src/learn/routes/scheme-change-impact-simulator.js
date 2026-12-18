export default [
  {
    path: 'scheme-change-impact-simulator',
    title: 'Public Scheme Change-Impact Simulator',
    summary:
      'Explore how fictional scheme rule amendments change eligibility, required documents, deadlines, and pending applications while preserving prior versions and effective dates.',
    load: () => import('../../pages/SchemeChangeImpactSimulatorPage.jsx'),
  },
  {
    path: 'scheme-change-impact-simulator/:slug',
    load: () => import('../../pages/SchemeChangeImpactSimulatorPage.jsx'),
  },
];
