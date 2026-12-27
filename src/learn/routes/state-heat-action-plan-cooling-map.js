export default [
  {
    path: 'state-heat-action-plan-cooling-map',
    title: 'State Heat Action Plan Ward Measures & Cooling Centre Map',
    summary:
      'Ward-level hub for published heat advisories, designated public cooling spaces, drinking water points, response measures, operating-status timestamps, and accessible alternatives across states without inventing live availability.',
    load: () =>
      import('../../features/stateHeatActionMap/StateHeatActionHub.jsx'),
  },
];
