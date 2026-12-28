export default [
  {
    path: 'urban-construction-dust-mitigation-monitor',
    title: 'Urban Construction Dust Mitigation & Roadside Compliance Monitor',
    summary:
      'Ward-level reference for applicable dust-control measures, construction-site notices, inspection records, corrective actions, and official complaint channels — keeping unverified citizen reports strictly separate from official findings.',
    load: () =>
      import('../../features/urbanConstructionDustMonitor/UrbanConstructionDustMonitor.jsx'),
  },
];
