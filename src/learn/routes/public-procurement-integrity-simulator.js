export default [
  {
    path: 'public-procurement-integrity-simulator',
    title: 'Public Procurement Integrity Simulator',
    summary:
      'Follow a fictional tender from notice to audit. Check bids, handle conflicts of interest and trace your decisions through the final report.',
    load: () => import('../../features/procurementIntegrity/Simulator.jsx'),
  },
];
