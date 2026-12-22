import { createElement as h } from 'react';
import MsmeExportReadinessNavigator from '../../components/MsmeExportReadinessNavigator.jsx';

const journey = {
  issue: 4026,
  id: 'msme-export-readiness-navigator-4026',
  title: 'Indian MSME Export Readiness and Official Trade Support Navigator',
  category: 'Trade & Business',
  summary: 'Guided checklist, official starting points, and session-only planner for Indian MSME Export Readiness and Official Trade Support Navigator.',
  lastVerified: '2026-12-22',
  status: 'active',
  tasks: [
    'Review jurisdiction-specific requirements on the official government or regulator portal.',
    'Confirm applicable eligibility, deadlines, fees, and documentation before taking action.',
    'Prepare non-sensitive supporting records and keep reference numbers securely.',
    'Distinguish official statutory requirements from general informational guidance.',
    'Avoid sharing passwords, full payment credentials, Aadhaar, or passport numbers online.'
  ],
  caution: 'This tool provides general informational guidance only. Verify current rules with the competent official authority. No approval, eligibility, or legal outcome is guaranteed.',
  resources: [
    {
      name: 'DGFT (Directorate General of Foreign Trade)',
      jurisdiction: 'Verify destination applicability',
      url: 'https://www.dgft.gov.in/',
      note: 'Confirm current scope, eligibility, and procedure on the official portal.'
    }
  ],
  workflow: {
    title: 'Indian MSME Export Readiness and Official Trade Support Navigator planner',
    description: 'Record non-sensitive case details to generate a printable preparation checklist.',
    fields: [
      { id: 'jurisdiction', label: 'Country / jurisdiction', type: 'text', required: true },
      { id: 'goal', label: 'Primary goal or issue type', type: 'text', required: true },
      { id: 'targetDate', label: 'Relevant date or deadline', type: 'date', required: false },
      { id: 'authorityChecked', label: 'Official portal checked?', type: 'select', options: ['Yes — verified', 'Partially checked', 'Not yet checked'], required: false }
    ],
    documents: [
      'Official portal guidance reference URL',
      'Written correspondence, notices, or receipts (non-sensitive summary)',
      'Checklist of jurisdiction-specific supporting documents'
    ],
    actions: [
      'Confirm current deadlines and requirements directly with the official authority.',
      'Keep entered values non-sensitive; do not enter passport numbers, bank credentials, or Aadhaar.'
    ]
  },

  tool: function Issue4006Tool() {
    return h(MsmeExportReadinessNavigator);
  }
};

export default journey;
