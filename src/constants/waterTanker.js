export const REPORT_TYPES = [
  'missed_delivery',
  'allocation_irregularity',
  'short_quantity',
  'water_quality_issue',
  'tariff_overcharge',
  'outage_notice_correction',
  'stale_or_broken_link',
  'conflicting_rule_discrepancy',
  'booking_channel_broken',
  'unnotified_service_denial',
  'stale_helpline_number',
  'general_correction',
];

export const REPORT_TYPE_LABELS = {
  missed_delivery: 'Missed / Undelivered Scheduled Tanker',
  allocation_irregularity: 'Allocation Irregularity / Unfair Ward Prioritisation',
  short_quantity: 'Short Quantity / Less Than Booked Litres',
  water_quality_issue: 'Observed Water Quality / Seal Concern',
  tariff_overcharge: 'Tariff Overcharge / Demanded Above Statutory Rate',
  outage_notice_correction: 'Outage / Restoration Notice Changed or Inaccurate',
  stale_or_broken_link: 'Official Source Link Stale or Broken',
  conflicting_rule_discrepancy: 'Conflicting Official Circulars / Rules',
  booking_channel_broken: 'Official Booking Portal / App Unavailable or Broken',
  unnotified_service_denial: 'Unnotified Service Denial / Dry Run in Piped Area',
  stale_helpline_number: 'Helpline Number Out of Service or Stale',
  general_correction: 'General Directory Correction / New Depot Address',
};

export const REVIEW_STATUSES = [
  'pending_review',
  'approved',
  'needs_correction',
  'rejected',
  'retired',
];

export const SUPPORT_STATUSES = [
  'supported',
  'missing',
  'conflicting',
  'unverified',
  'unavailable',
];

export const SOURCE_FRESHNESS_INTERVALS_DAYS = Object.freeze({
  schedule: 30,
  helpline: 60,
  tariff: 90,
  escalation: 120,
  charter: 180,
});

export const WORKFLOW_AUTHORITY_MAP = Object.freeze([
  {
    step: 1,
    stage: 'Identify Official Authority & Published Schedule',
    level: 'municipal',
    levelLabel: 'Municipal / Statutory Water Board',
    responsibleBody: 'City Water Supply & Sewerage Board (e.g., DJB, BWSSB, CMWSSB, BMC, HMWSSB)',
    boundary: 'Civic Help Setu displays published schedules and flags missing/stale data; it does not dispatch tankers.',
  },
  {
    step: 2,
    stage: 'Check Eligibility, Quota & Statutory Tariff',
    level: 'state',
    levelLabel: 'State Government / Urban Development Dept',
    responsibleBody: 'State Urban Development / Water Tariff Notification Authority',
    boundary: 'Search matches or filters never imply eligibility; verify entitlement directly with the authority.',
  },
  {
    step: 3,
    stage: 'Submit Official Tanker Booking Request',
    level: 'municipal',
    levelLabel: 'Municipal Portal / Depot / Helpline',
    responsibleBody: 'Official board booking portal, mobile app, 1916/155313 helpline, or ward depot',
    boundary: 'External submission required — leaves Civic Help Setu. Never claim submitted here.',
  },
  {
    step: 4,
    stage: 'Prepare Sump, Access & Verify Delivery',
    level: 'institutional',
    levelLabel: 'Community / RWA / Institutional Facility',
    responsibleBody: 'Resident household, RWA, school, or PHC receiving water',
    boundary: 'Checklists and personal logs stay local on your device without requiring an account.',
  },
  {
    step: 5,
    stage: 'Document Missed Delivery or Irregularity (Optional)',
    level: 'district',
    levelLabel: 'District / Zonal Grievance Officer',
    responsibleBody: 'Assistant/Executive Engineer, Ward Officer, or District Emergency Control Room',
    boundary: 'Reports submitted here are citizen observations for moderation — not official complaints or verified findings.',
  },
  {
    step: 6,
    stage: 'Formal Escalation & Standards Oversight',
    level: 'central',
    levelLabel: 'Central / National Reference Frameworks',
    responsibleBody: 'State Public Grievance Portal (e.g. PGMS, Janaspandana, Aaple Sarkar) & BIS IS 10500 / CPGRAMS where applicable',
    boundary: 'Final formal grievance must be submitted on the official government portal.',
  },
]);

export const EVIDENCE_POLICY = Object.freeze({
  maxBytes: 5 * 1024 * 1024, // 5 MB
  allowedMimeTypes: Object.freeze(['image/jpeg', 'image/png', 'image/webp']),
  defaultVisibility: 'private',
  retentionNotice:
    'Optional evidence photos stay private on your device by default and are never published in public ward views. Metadata (EXIF, GPS, XMP, text chunks) is stripped client-side before preview. Remaining exposure: visible text, faces, vehicle plates, house numbers, or landmarks inside image pixels cannot be removed automatically — crop or blur them before attaching.',
});
