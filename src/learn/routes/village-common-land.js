export default [
  {
    path: 'village-common-land',
    title: 'Village common land and grazing reserves',
    summary:
      'Find village maps and land records, compare parcel details and request a correction or inspection without making a title claim.',
    load: () => import('../../features/villageCommons/CommonLandGuide.jsx'),
  },
];
