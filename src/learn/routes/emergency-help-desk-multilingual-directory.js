export default [
  {
    path: 'emergency-help-desk-multilingual-directory',
    title: 'Emergency Help Desk Multilingual Interpretation Access Directory',
    summary:
      'Language-first directory of government emergency control rooms and public help desks listing supported languages, unconfirmed interpretation flags, text alternatives for voice channels, conflicting contact alerts, source freshness dates, and a privacy-safe local correction workflow.',
    load: () =>
      import(
        '../../features/emergencyHelpDeskMultilingualDirectory/EmergencyHelpDeskMultilingualDirectory.jsx'
      ),
  },
];
