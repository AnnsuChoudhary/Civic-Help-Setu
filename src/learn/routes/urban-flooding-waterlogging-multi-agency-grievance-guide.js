export default [
  {
    path: 'urban-flooding-waterlogging-multi-agency-grievance-guide',
    title: 'Urban Flooding and Waterlogging Multi-Agency Grievance Guide',
    summary:
      'Coordinated civic guide for routing blocked drains, road flooding, unsafe electrical infrastructure, and recurring waterlogging to the right agencies, with emergency-vs-routine triage, evidence logs, repeat-complaint tracking, official source freshness, and privacy safeguards. Independent informational guide only — not a government portal.',
    load: () =>
      import(
        '../../features/urbanFloodingGrievanceGuide/UrbanFloodingGrievanceGuide.jsx'
      ),
  },
];
