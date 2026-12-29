export default [{
  path: 'district-renewable-disclosure',
  title: 'District renewable energy asset disclosures',
  summary: 'Inspect sourced public asset generation and maintenance records and prepare a private follow-up.',
  load: () => import('../../features/districtRenewableDisclosure/Workspace.jsx'),
}];
