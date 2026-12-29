export default [{
  path: 'contractor-safety-register',
  title: 'Public works contractor safety register',
  summary: 'Inspect published incidents, corrective actions and findings, and prepare a separate community observation.',
  load: () => import('../../features/contractorSafetyRegister/Workspace.jsx'),
}];
