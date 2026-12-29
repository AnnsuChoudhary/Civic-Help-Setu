export default [
  {
    path: 'groundwater-extraction-permission-compliance-guide',
    title: 'Groundwater Extraction Permission and Borewell Compliance Guide',
    summary:
      'Step-by-step guide to identify central (CGWA), state (SGWA), and district groundwater regulators, compare national vs. state permission pathways by use category, plan NOC renewals and reporting obligations, review official source freshness, and report outdated information safely.',
    load: () =>
      import(
        '../../features/groundwaterExtractionComplianceGuide/GroundwaterExtractionComplianceGuide.jsx'
      ),
  },
];
