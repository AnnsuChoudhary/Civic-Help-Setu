export default [
  {
    path: 'construction-worker-claims',
    title: 'Construction worker registration and benefit claims',
    summary: 'Compare your documents with a welfare board response and prepare a follow-up plan.',
    load: () => import('../../features/boardClaims/Navigator.jsx'),
  },
];
