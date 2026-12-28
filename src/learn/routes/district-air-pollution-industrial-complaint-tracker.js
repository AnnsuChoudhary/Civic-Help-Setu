export default [
  {
    path: 'district-air-pollution-industrial-complaint-tracker',
    title: 'District Air Pollution Industrial Complaint & Action-Taken Disclosure Tracker',
    summary:
      'Public workflow to prepare privacy-safe industrial air pollution complaint notes, route them to the right regulator (SPCB, CAQM, CPCB, district authority, or NGT/CPGRAMS), review evidence safety guidance, and follow published inspection or action-taken disclosures with visible source timestamps.',
    load: () =>
      import('../../features/districtAirPollutionTracker/DistrictAirPollutionTracker.jsx'),
  },
];
