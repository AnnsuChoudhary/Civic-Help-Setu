export default [
  {
    path: 'anganwadi-infrastructure-nutrition-gap-mapping',
    title: 'Anganwadi Infrastructure and Nutrition Service Gap Mapping',
    summary:
      'Jurisdiction-aware civic workflow for mapping Anganwadi infrastructure and nutrition service gaps across central, state, district, and local bodies — with source freshness checks, transparent data-quality notices, privacy-safe evidence preparation, process stages, and safe escalation options. Information and navigation aid only; not a government service or emergency dispatch system.',
    load: () =>
      import(
        '../../features/anganwadiGapMapping/AnganwadiGapMapping.jsx'
      ),
  },
];
