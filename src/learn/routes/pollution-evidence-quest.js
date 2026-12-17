export default [
  {
    path: 'pollution-evidence-quest',
    title: 'Citizen Science Pollution Evidence Quest',
    summary:
      'Validate synthetic air, water, and noise observations for calibration gaps, sampling bias, and missing metadata before responsible reporting.',
    load: () => import('../../pages/PollutionEvidenceQuestPage.jsx'),
  },
  {
    path: 'pollution-evidence-quest/:slug',
    load: () => import('../../pages/PollutionEvidenceQuestPage.jsx'),
  },
];
