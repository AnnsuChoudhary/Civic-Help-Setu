export default [
  {
    path: 'school-midday-meal-tracker',
    title: 'Government School Midday Meal Menu, Inspection & Food Safety Tracker',
    summary:
      'School- and block-level public information view for published PM POSHAN meal menus, inspection summaries vs community observations, food safety advisories, official complaint channels, and privacy-safe reference tracking.',
    load: () =>
      import('../../features/schoolMiddayMealTracker/SchoolMiddayMealTracker.jsx'),
  },
];
