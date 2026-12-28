export default [
  {
    path: 'plastic-waste-epr-certificate-verification-guide',
    title: 'State Plastic Waste EPR Certificate Verification Guide',
    summary:
      'Plain-language guide for checking producer, importer, brand-owner, and processor EPR disclosures using official CPCB and SPCB/PCC portals, with role-specific pathways, dated sources, and privacy-safe notes.',
    load: () =>
      import('../../features/plasticWasteEprGuide/PlasticWasteEprGuide.jsx'),
  },
];
