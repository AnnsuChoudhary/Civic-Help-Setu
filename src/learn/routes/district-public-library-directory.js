export default [
  {
    path: 'district-public-library-directory',
    title: 'District Public Library Membership, Digital Resource Access & Facility Audit Directory',
    summary:
      'Accessible directory of public libraries showing managing authorities, membership rules, required documents, digital catalogues, opening notices, source freshness warnings, and a privacy-safe local feedback workflow for inaccessible or non-functional services.',
    load: () =>
      import('../../features/districtPublicLibraryDirectory/DistrictPublicLibraryDirectory.jsx'),
  },
];
