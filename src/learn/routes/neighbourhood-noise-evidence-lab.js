export default [
  {
    path: 'neighbourhood-noise-evidence-lab',
    title: 'Neighbourhood Noise Evidence Lab',
    summary:
      'Untimed civic learning lab teaching lawful, safe, and privacy-respecting noise documentation using fictional time logs, location context, rule lookups, and responsible complaint timelines.',
    load: () => import('../../pages/NoiseEvidenceLabPage.jsx'),
  },
  {
    path: 'neighbourhood-noise-evidence-lab/:scenarioId',
    load: () => import('../../pages/NoiseEvidenceLabPage.jsx'),
  },
];
