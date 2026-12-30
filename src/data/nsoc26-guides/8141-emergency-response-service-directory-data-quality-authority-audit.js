import EmergencyResponseDirectoryAuditWorkspace from '../../components/nsoc26-guides/EmergencyResponseDirectoryAuditWorkspace.jsx';

export default {
  id: '8141-emergency-response-service-directory-data-quality-authority-audit',
  title: '[NSOC26][level3][feature] Emergency response service directory data quality and authority audit dashboard',
  summary: 'A directory-governance workspace for checking emergency service records for source ownership, verification freshness, expiry, unsafe URLs and possible duplicates before public information is relied upon.',
  focus: 'Includes searchable findings, category filters, CSV export and a session-only review activity preview. Bundled records are synthetic and must be replaced by approved source data before operational use.',
  jurisdictionNote: 'Emergency service ownership varies by State/UT, district, municipality and service provider. Confirm each record with the competent authority. This preview does not provide authenticated role enforcement, durable audit storage or live directory synchronization.',
  checklist: [], steps: [], scenarios: [], sourceHints: [],
  workspace: EmergencyResponseDirectoryAuditWorkspace,
};
