export default [
  {
    path: 'competitive-exam-accommodation-disability-support-navigator',
    title: 'Competitive Examination Accommodation and Disability Support Navigator',
    summary:
      'Jurisdiction-aware civic guide and privacy-safe local preparation tracker for competitive exam disability accommodations (scribe/reader, compensatory time, accessible formats, and venue access) across central, state, district, and local bodies with official source freshness and safe escalation options. Information and navigation aid only — not a government service or approval.',
    load: () =>
      import(
        '../../features/competitiveExamAccommodationNavigator/CompetitiveExamAccommodationNavigator.jsx'
      ),
  },
];
