export default [
  {
    path: 'gig-worker-welfare',
    title: 'Gig worker welfare and social security',
    summary:
      'Compare platform registration, contribution rules, welfare options and grievance contacts by state.',
    load: () => import('../../features/gigNavigator/Navigator.jsx'),
  },
];
