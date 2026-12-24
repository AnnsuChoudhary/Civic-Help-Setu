export default [
  {
    path: 'air-pollution-orders',
    title: 'Air-pollution emergency orders',
    summary:
      'Review the November 2026 Delhi NCR Stage III checklist by date, district and activity.',
    load: () => import('../../features/airPollutionOrders/OrderGuide.jsx'),
  },
];
