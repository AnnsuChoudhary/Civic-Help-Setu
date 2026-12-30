export default [
  {
    path: 'public-building-energy-retrofit-grant-disclosure',
    title: 'Public building energy retrofit grants and verified savings disclosures',
    summary:
      'Connect energy audits, grant sanction orders, procurement awards, commissioning milestones, and post-retrofit performance reports with strict savings methodology guards, provenance, and moderation.',
    load: () =>
      import(
        '../../features/publicBuildingEnergyRetrofit/DisclosurePortal.jsx'
      ),
  },
];
