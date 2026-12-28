export default [
  {
    path: 'urban-construction-dust-compliance-monitor',
    title: 'Urban Construction Dust Mitigation Inspection & Roadside Compliance Monitor',
    summary:
      'Ward-level reference for dust-control measures, construction-site notices, published inspection records, corrective actions, and official complaint channels — keeping unverified citizen reports clearly separate from official findings.',
    load: () =>
      import('../../features/dustMitigationComplianceMonitor/DustMitigationComplianceMonitor.jsx'),
  },
];
