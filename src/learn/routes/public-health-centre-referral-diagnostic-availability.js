export default [{
  path: 'public-health-centre-referral-diagnostic-availability',
  title: 'Diagnostic Test Price and Public Facility Availability Comparison Portal',
  summary: 'Compare official public-facility diagnostic listings and dated prices, with clear warnings for stale information and unconfirmed availability.',
  load: () => import('../../features/public-health-centre-referral-diagnostic-availability/Workspace.jsx'),
}];
