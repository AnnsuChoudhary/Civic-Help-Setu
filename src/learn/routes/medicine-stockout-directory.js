export default [
  {
    path: 'medicine-stockout-directory',
    title: 'Public Hospital Essential Medicine Stock-Out Reporting & Substitution Guidance Directory',
    summary:
      'Document hospital essential medicine unavailability, separate pharmacy stock info from prescriber-only clinical substitution decisions, verify 5-tier procurement and grievance portals, and prepare private evidence summaries.',
    load: () => import('../../features/medicineStockoutDirectory/Navigator.jsx'),
  },
];
