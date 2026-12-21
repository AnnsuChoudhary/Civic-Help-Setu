/**
 * International Student Agent Fraud and Tuition Refund Evidence Builder Page
 * 
 * Page component that provides the full evidence builder experience for Indian
 * students documenting suspected overseas education-agent fraud or disputed
 * tuition refunds.
 * 
 * Features:
 * - Jurisdiction-aware incident classification
 * - Evidence collection and chronology generation
 * - Country-specific reporting route routing
 * - Source freshness validation
 * - Plain-language explanations of authority scopes
 * - Keyboard navigation and accessible forms
 * - Save/resume capability via localStorage
 * - Printable checklists and exportable timelines
 * - Low-bandwidth accessible design
 * - Error handling for offline/unsupported countries
 */

import React from 'react';
import EvidenceBuilder from '../components/EvidenceBuilder.jsx';

// Feature metadata
const FEATURE_METADATA = {
  title: 'International Student Agent Fraud & Tuition Refund Evidence Builder',
  description:
    'Help Indian students document suspected overseas education-agent fraud or disputed tuition refunds. Capture advertisements, agent credentials, offer letters, payment receipts, university correspondence, refund clauses, and complaint chronology.',
  version: '1.0.0',
  lastUpdated: '2024-01-15',
  status: 'active',
};

const InternationalStudentFraudPage = () => {
  return (
    <div className="page international-student-fraud-page">
      <header className="page-header">
        <div className="header-content">
          <h1>
            {FEATURE_METADATA.title}
          </h1>
          <p className="header-description">
            {FEATURE_METADATA.description}
          </p>
        </div>
      </header>

      <main className="page-main">
        <EvidenceBuilder />
      </main>

      <footer className="page-footer">
        <div className="footer-content">
          <p>
            <strong>Disclaimer:</strong> This platform helps you document and organize
            evidence for suspected education-agent fraud or tuition refund disputes.
            It does NOT file reports or contact any authorities on your behalf. All
            reporting actions remain under your control. For immediate financial or
            physical safety concerns, please contact emergency services or the
            authorities listed in the application directly.
          </p>
          <div className="footer-links">
            <a
              href="https://cybercrime.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-link"
            >
              National Cyber Crime Reporting Portal (1930)
            </a>
            <a
              href="https://sancharsaathi.gov.in/sfc"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-link"
            >
              Chakshu Portal (DoT)
            </a>
          </div>
          <p className="footer-small">
            • Data stored locally in your browser • No passwords, OTPs, or PINs
            requested • Save/resume supported • Review {FEATURE_METADATA.version}
          </p>
        </div>
      </footer>
    </div>
  );
};

export default InternationalStudentFraudPage;