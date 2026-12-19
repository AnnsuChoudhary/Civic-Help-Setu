export default [
  {
    path: 'impact-evaluation-lab',
    title: 'Civic Impact Evaluation Lab',
    summary: 'Design before/after and comparison evaluations on synthetic civic datasets, spot confounders, audit reproducible math, and pass anti-overclaim checks.',
    load: () => import('../../pages/ImpactEvaluationLabPage.jsx'),
  },
  {
    path: 'impact-evaluation-lab/:slug',
    load: () => import('../../pages/ImpactEvaluationLabPage.jsx'),
  },
];
