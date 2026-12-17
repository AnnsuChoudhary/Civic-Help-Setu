export default [
  {
    path: 'kiosk-usability',
    title: 'Public Digital Kiosk Usability Challenge',
    summary:
      'Test-lab game with fictional kiosk screens: spot confusing labels, inaccessible controls, language barriers, and privacy risks, then propose measurable usability fixes.',
    load: () => import('../../pages/KioskUsabilityChallengePage.jsx'),
  },
  {
    path: 'kiosk-usability/:slug',
    load: () => import('../../pages/KioskUsabilityChallengePage.jsx'),
  },
];
