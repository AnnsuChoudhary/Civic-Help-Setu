export default [
  {
    path: 'school-lottery-review',
    title: 'School admission lottery and appeal preparation',
    summary:
      'Compare a receipt with a published result and prepare a private request for clarification.',
    load: () => import('../../features/admissionLottery/Navigator.jsx'),
  },
];
