export default [
  {
    path: 'public-transport-accessibility-audit',
    title: 'Public Transport Accessibility Audit and Complaint Workflow',
    summary:
      'Report inaccessible stations, buses, bus stops, ticket counters, lifts, and passenger information systems; route complaints to the right operator or disability commissioner; prepare accessible evidence; and track follow-ups with verified official source metadata.',
    load: () =>
      import(
        '../../features/publicTransportAccessibilityAudit/PublicTransportAccessibilityAudit.jsx'
      ),
  },
];
