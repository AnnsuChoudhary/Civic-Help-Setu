export default [
  {
    path: 'notice-deadline-planner',
    title: 'Government notice deadline planner challenge',
    summary:
      'Branching practice challenge to interpret fictional notices, verify jurisdiction-specific deadline rules, calculate configurable timelines, and build an action checklist.',
    load: () => import('../../pages/NoticeDeadlinePlannerPage.jsx'),
  },
  {
    path: 'notice-deadline-planner/:slug',
    load: () => import('../../pages/NoticeDeadlinePlannerPage.jsx'),
  },
];
