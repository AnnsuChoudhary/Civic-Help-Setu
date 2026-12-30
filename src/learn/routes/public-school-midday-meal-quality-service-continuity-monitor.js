export default [
  {
    path: 'public-school-midday-meal-quality-service-continuity-monitor',
    title: 'Public School Mid-Day Meal Quality and Service Continuity Monitor',
    summary:
      'Jurisdiction-aware civic workflow for monitoring public school mid-day meal quality and service continuity across central, state, district, and local bodies — with source freshness checks, transparent data-quality notices, privacy-safe evidence preparation, process stages, and safe escalation options. Information and navigation aid only; not a government service or emergency dispatch system.',
    load: () =>
      import(
        '../../features/middayMealContinuityMonitor/MiddayMealContinuityMonitor.jsx'
      ),
  },
];
