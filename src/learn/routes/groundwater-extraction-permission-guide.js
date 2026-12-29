/**
 * @file groundwater-extraction-permission-guide.js
 * @description Auto-discovered Learn route entry for Issue #7282.
 */

export default [
  {
    path: 'groundwater-extraction-permission-guide',
    title: 'Groundwater Extraction Permission and Borewell Compliance Guide',
    summary:
      'State-sensitive guide to groundwater authority permissions, registration, renewal, reporting obligations, cautious exemption explanations, official source verification dates, and suspected illegal extraction complaint procedures. Independent informational tool — no government affiliation or live filing.',
    load: () =>
      import(
        '../../features/groundwaterExtractionPermissionGuide/GroundwaterExtractionPermissionGuide.jsx'
      ),
  },
];
