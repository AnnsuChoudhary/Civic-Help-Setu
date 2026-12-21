export default [
  {
    path: 'climate-adaptation-town-planner',
    title: 'Climate Adaptation Town Planner',
    summary:
export default [
  {
    path: 'climate-adaptation-town-planner',
    title: 'Climate Adaptation Town Planner',
    summary:
      'Design an inclusive, climate-resilient fictional ward by placing shade, drainage, water points, accessible routes, and cooling spaces under budget and climate constraints, with scenario replay and localised adapters.',
    load: () => import('../../pages/ClimateAdaptationTownPlannerPage.jsx'),
  },
  {
    path: 'climate-adaptation-town-planner/:scenarioId',
    load: () => import('../../pages/ClimateAdaptationTownPlannerPage.jsx'),
  },
];
