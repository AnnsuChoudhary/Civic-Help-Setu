export default [{
  path:'diagnostic-price-facility-comparison',
  title:'Diagnostic Test Price and Public Facility Availability Comparison',
  summary:'Compare dated institutional price listings, check availability caveats and prepare a private correction summary.',
  load:() => import('../../features/diagnosticPriceComparison/Workspace.jsx'),
}];
