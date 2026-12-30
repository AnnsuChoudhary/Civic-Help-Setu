export default [
  {
    path: 'inter-state-special-marriage-procedures',
    title: 'Marriage Registration Across State and Special Marriage Procedures',
    summary:
      'Jurisdiction-aware civic guide comparing Special Marriage Act (1954), Hindu Marriage Act (1955), and state/local-body marriage registration procedures across states—covering authority routing, 30-day residence/notice checks, inter-district notice forwarding, document preparation, status explanations, source freshness, privacy protection, and safe escalation. Information and navigation aid only, not a government service or legal determination.',
    load: () =>
      import(
        '../../features/interStateSpecialMarriage/InterStateSpecialMarriageWorkflow.jsx'
      ),
  },
];
