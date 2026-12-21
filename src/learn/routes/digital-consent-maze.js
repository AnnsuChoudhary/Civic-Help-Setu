export default [
  {
    path: 'digital-consent-maze',
    title: 'Digital Consent Maze',
    summary:
      'Try fictional public-service apps. Choose what to share, spot suspicious requests and practise withdrawing consent.',
    load: () => import('../../features/consentMaze/Maze.jsx'),
  },
];
