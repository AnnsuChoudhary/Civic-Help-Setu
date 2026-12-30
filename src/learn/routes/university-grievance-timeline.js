export default [{
  path: 'university-grievance-timeline',
  title: 'Public University Student Grievance Routing and Resolution Timeline',
  summary: 'Find the relevant university grievance channel, track dated events and prepare a private, source-cited enquiry.',
  load: () => import('../../features/universityGrievanceTimeline/Workspace.jsx'),
}];
