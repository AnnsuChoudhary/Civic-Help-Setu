export default [{
  path: 'bus-accessibility-uptime',
  title: 'Public bus accessibility and assistance observations',
  summary: 'Inspect sourced accessibility guidance, prepare private observation summaries and review broad community trends.',
  load: () => import('../../features/busAccessibilityUptime/Workspace.jsx'),
}];
