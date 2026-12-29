export default [{
  path: 'hospital-medicine-stockout',
  title: 'Hospital medicine stock and procurement',
  summary: 'Inspect sourced stock snapshots and procurement records, and prepare a private planning estimate.',
  load: () => import('../../features/hospitalMedicineStockout/Workspace.jsx'),
}];
