export default [
  {
    path: 'municipal-vector-control',
    title: 'Mosquito control and repeat-site follow-up',
    summary:
      'Find municipal reporting channels and keep a private timeline of standing water, requests and action evidence.',
    load: () => import('../../features/vectorControl/Navigator.jsx'),
  },
];
