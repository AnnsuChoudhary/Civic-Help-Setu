export default [
  {
    path: 'civic-rights-escape-room',
    title: 'Civic Rights Escape Room',
    summary:
      'High-difficulty branching escape rooms across service denial, records access, consumer disputes, and local infrastructure using fictional cases and verified statutory citations.',
    load: () => import('../../pages/CivicRightsEscapeRoomPage.jsx'),
  },
  {
    path: 'civic-rights-escape-room/:slug',
    load: () => import('../../pages/CivicRightsEscapeRoomPage.jsx'),
  },
];
