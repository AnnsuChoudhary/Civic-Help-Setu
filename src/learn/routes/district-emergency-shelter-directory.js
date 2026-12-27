export default [
  {
    path: 'district-emergency-shelter-directory',
    title: 'District Emergency Shelter Accessibility, Pet Policy & Facility Status Directory',
    summary:
      'Verified directory framework of designated emergency shelters showing accessibility, sanitation, drinking water, medical support, pet policies, official source freshness indicators, and a privacy-safe local correction workflow.',
    load: () =>
      import(
        '../../features/districtEmergencyShelterDirectory/DistrictEmergencyShelterDirectory.jsx'
      ),
  },
];
