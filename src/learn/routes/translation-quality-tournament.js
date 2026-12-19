export default [
  {
    path: 'translation-quality-tournament',
    title: 'Civic Translation Quality Tournament',
    summary:
      'Compare machine-translated fictional notices against approved source text, identify dangerous ambiguity or dropped negations, and submit corrections for human review.',
    load: () => import('../../pages/TranslationTournamentPage.jsx'),
  },
  {
    path: 'translation-quality-tournament/:slug',
    load: () => import('../../pages/TranslationTournamentPage.jsx'),
  },
];
