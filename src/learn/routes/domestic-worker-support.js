export default [
  {
    path: 'domestic-worker-support',
    title: 'Domestic worker support and wage grievances',
    summary: 'Find registration, welfare and legal aid contacts or prepare a private wage enquiry.',
    load: () => import('../../features/domesticWorker/Navigator.jsx'),
  },
];
