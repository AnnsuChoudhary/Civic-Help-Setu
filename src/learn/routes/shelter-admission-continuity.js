export default [{
  path: 'shelter-admission-continuity',
  title: 'Shelter admission document and continuity planner',
  summary: 'Find public shelter guidance and prepare a private enquiry when a document is missing.',
  load: () => import('../../features/shelterAdmissionContinuity/Workspace.jsx'),
}];
