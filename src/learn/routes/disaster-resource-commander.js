export default [
  {
    path: 'disaster-resource-commander',
    title: 'Disaster Resource Commander',
    summary:
      'Balance fictional requests for shelter, water, transport and accessible messages as flood, heat and cyclone conditions change.',
    load: () => import('../../features/disasterCommander/Commander.jsx'),
  },
];
