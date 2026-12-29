/**
 * @file drinking-water-quality-testing-contamination-navigator.js
 * @description Auto-discovered Learn route entry for Issue #7281.
 */

export default [
  {
    path: 'drinking-water-quality-testing-contamination-navigator',
    title: 'Drinking Water Quality Testing and Contamination Response Navigator',
    summary:
      'State-aware guide for suspected unsafe public water: find verified testing authorities and NABL/government lab pathways, follow official sample-handling protocols, review health-emergency signposting and IS 10500 amendment notes, and log redacted reports and remediation follow-ups locally. Not a government portal; nothing is submitted externally.',
    load: () =>
      import(
        '../../features/drinkingWaterTestingNavigator/DrinkingWaterTestingNavigator.jsx'
      ),
  },
];
