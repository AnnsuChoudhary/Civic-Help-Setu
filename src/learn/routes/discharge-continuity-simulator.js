export default [
  {
    path: 'discharge-continuity-simulator',
    title: 'Public Hospital Discharge Continuity Simulator',
    summary:
      'Practise coordinating accessible transport, follow-up appointment logistics, public entitlements, and document handoffs using fictional hospital discharge scenarios (no clinical advice).',
    load: () => import('../../pages/DischargeContinuitySimulatorPage.jsx'),
  },
  {
    path: 'discharge-continuity-simulator/:slug',
    load: () => import('../../pages/DischargeContinuitySimulatorPage.jsx'),
  },
];
