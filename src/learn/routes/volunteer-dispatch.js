export default [
  {
    path: 'volunteer-dispatch',
    title: 'Community Volunteer Dispatch Simulation',
    summary:
      'Match fictional volunteers to non-emergency civic drives while upholding consent, safeguarding, workload fairness, and audit trails.',
    load: () => import('../../pages/VolunteerDispatchSimulationPage.jsx'),
  },
  {
    path: 'volunteer-dispatch/:slug',
    load: () => import('../../pages/VolunteerDispatchSimulationPage.jsx'),
  },
];
