export default [
  {
    path: 'traffic-echallan-review',
    title: 'Traffic e-challan evidence review',
    summary:
      'Compare vehicle, signage and payment records and prepare a private grievance checklist.',
    load: () => import('../../features/challanReview/Navigator.jsx'),
  },
];
