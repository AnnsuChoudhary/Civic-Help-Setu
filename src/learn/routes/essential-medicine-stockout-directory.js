export default [{
  path:'essential-medicine-stockout-directory',
  title:'Public Hospital Medicine Stock-Out Reporting and Guidance',
  summary:'Find official grievance information and prepare a private, factual medicine availability enquiry.',
  load:() => import('../../features/essentialMedicineStockout/Workspace.jsx'),
}];
