export default [
  {
    path: 'biodiversity-management-committee-pbr-directory',
    title: 'District Biodiversity Management Committee and People’s Biodiversity Register Directory',
    summary:
      'Searchable directory of Biodiversity Management Committees (BMCs), People’s Biodiversity Registers (PBRs), state and department variations, official access/correction workflows, source dates, and responsible handling of community knowledge.',
    load: () =>
      import('../../features/biodiversityPbrDirectory/BiodiversityPbrDirectory.jsx'),
  },
];
