export default [
  {
    path: 'climate-adaptation-town-planner',
    title: 'Climate Adaptation Town Planner',
    summary:
      'Design an inclusive ward. Spend a limited budget on shade, water, drainage, accessible routes and cooling spaces in two fictional neighbourhood challenges.',
    load: () => import('../../features/climatePlanner/Planner.jsx'),
  },
];
