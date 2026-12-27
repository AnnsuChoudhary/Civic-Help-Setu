export default [
  {
    path: 'district-relief-material-donation-portal',
    title: 'District Relief Material Donation Acceptance and Inventory Disclosure Portal',
    summary:
      'Public directory of authorized relief collection points, accepted material rules, receipt practices, transparent inventory needs, official source timestamps, and anti-fraud safeguards.',
    load: () =>
      import(
        '../../features/districtReliefMaterialDonation/DistrictReliefMaterialDonationPortal.jsx'
      ),
  },
];
