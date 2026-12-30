export default [{
  path: 'municipal-construction-debris-tracker',
  title: 'Municipal construction debris permit and evidence tracker',
  summary: 'Find sourced permit and pickup guidance, prepare private receipt checklists and refer broad dumping observations for site review.',
  load: () => import('../../features/municipalConstructionDebrisTracker/Workspace.jsx'),
}];
