export default [{
  path: 'environmental-restoration-bond-explorer',
  title: 'Public Environmental Restoration Bond and Monitoring Explorer',
  summary: 'Trace published restoration commitments, monitoring references and bond recommendations to dated authority records.',
  load: () => import('../../features/environmentalRestorationBond/Explorer.jsx'),
}];
