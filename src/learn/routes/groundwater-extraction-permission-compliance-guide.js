export default [
  {
    path: 'groundwater-extraction-permission-compliance-guide',
    title: 'Groundwater Extraction Permission and Borewell Compliance Guide',
    summary:
      'Jurisdiction-aware workflow across central, state, district, and local-body groundwater authorities (CGWA Bhu-Neer, KGWA, GSDA, UPGWD, DJB, CMWSSB, WALTA, Kerala GWD) to compare permission pathways, plan NOC renewals and reporting obligations, check source freshness, and prepare privacy-minimized checklists or safe updates.',
    load: () =>
      import(
        '../../features/groundwaterExtractionComplianceGuide/GroundwaterExtractionComplianceGuide.jsx'
      ),
  },
];