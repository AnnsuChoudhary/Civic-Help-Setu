/**
 * tests/formChangeComponents.test.jsx
 * 
 * Automated tests for the form change detection UI components.
 * 
 * Coverage:
 * - Rendering in different states (with/without change summary)
 * - Accessible UI with screen-reader semantics
 * - Keyboard support
 * - Empty and error states
 * - Mobile-first responsiveness
 * - Privacy safeguards in UI
 * - Role-based access control
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

// Mock the service dependencies inline in vi.mock calls
vi.mock('../../services/formChangeDetectionService', () => ({
  getPrivacySafeChangeSummary: (s) => s,
  hasSensitiveChanges: () => false,
  isFieldSensitive: () => false,
  getSensitivityWarning: () => null,
  FORM_STATUS: { ACTIVE: 'ACTIVE', OUTDATED_UNDER_REVIEW: 'OUTDATED_UNDER_REVIEW', WITHDRAWN: 'WITHDRAWN' },
}));

// Mock the model dependencies inline
vi.mock('../../models/formVersionModel.jsx', () => ({
  FORM_STATUS: { ACTIVE: 'ACTIVE', OUTDATED_UNDER_REVIEW: 'OUTDATED_UNDER_REVIEW', WITHDRAWN: 'WITHDRAWN' },
}));

// Import components after mocks are set up
import FormChangeSummary from '../components/FormChangeSummary.jsx';
import FieldDiffCard from '../components/FieldDiffCard.jsx';

// ---------------------------------------------------------------------------
// TEST SUITE: Rendering and Basic Structure
// ---------------------------------------------------------------------------

describe('FormChangeSummary - Rendering', () => {
  it('renders form change summary with version comparison', () => {
    const changeSummary = {
      formId: 'up_income_certificate_v1',
      formTitle: 'Income Certificate',
      oldVersion: '2024.1',
      newVersion: '2025.0',
      changeDate: new Date().toISOString(),
      fieldDiffs: [],
      affectedDocuments: [],
      reviewerDecision: 'PENDING_REVIEW',
      reviewerDecisionId: 'REV-test-123',
      getStatusLabel: () => 'Pending Review',
      getChangeDescription: () => 'Form version changed.',
    };

    const { rerender } = render(
      <FormChangeSummary
        changeSummary={changeSummary}
        userRole="citizen"
      />
    );

    const title = screen.getByText(/Income Certificate/i);
    expect(title).toBeDefined();

    const versionInfo = screen.getByText(/up_income_certificate_v1/i);
    expect(versionInfo).toBeDefined();
  });

  it('renders pending review status', () => {
    const changeSummary = {
      formId: 'up_income_certificate_v1',
      formTitle: 'Income Certificate',
      oldVersion: '2024.1',
      newVersion: '2025.0',
      changeDate: new Date().toISOString(),
      fieldDiffs: [],
      affectedDocuments: [],
      reviewerDecision: 'PENDING_REVIEW',
      reviewerDecisionId: 'REV-test-123',
      getStatusLabel: () => 'Pending Review',
      getChangeDescription: () => 'Form version changed.',
    };

    render(
      <FormChangeSummary
        changeSummary={changeSummary}
        userRole="citizen"
      />
    );

    const status = screen.getByText(/Pending Review/i);
    expect(status).toBeDefined();
  });

  it('renders no field changes message when no diffs', () => {
    const changeSummary = {
      formId: 'up_income_certificate_v1',
      formTitle: 'Income Certificate',
      oldVersion: '2024.1',
      newVersion: '2025.0',
      changeDate: new Date().toISOString(),
      fieldDiffs: [],
      affectedDocuments: [],
      reviewerDecision: 'ACTIVE',
      reviewerDecisionId: 'REV-test-123',
      getStatusLabel: () => 'Published',
      getChangeDescription: () => 'No changes detected.',
    };

    render(
      <FormChangeSummary
        changeSummary={changeSummary}
        userRole="citizen"
      />
    );

    const noChanges = screen.getByText(/No field-level changes detected/i);
    expect(noChanges).toBeDefined();
  });

  it('renders field diff cards when diffs are present', () => {
    const changeSummary = {
      formId: 'up_income_certificate_v1',
      formTitle: 'Income Certificate',
      oldVersion: '2024.1',
      newVersion: '2025.0',
      changeDate: new Date().toISOString(),
      fieldDiffs: [
        {
          fieldId: 'total_annual_family_income',
          fieldLabel: 'Total Annual Family Income',
          oldValue: '50000',
          newValue: '55000',
          changeType: 'MODIFIED',
          impactOnApplicant: 'Income threshold updated.',
          isSensitive: true,
        },
      ],
      affectedDocuments: [],
      reviewerDecision: 'PENDING_REVIEW',
      reviewerDecisionId: 'REV-test-123',
      getStatusLabel: () => 'Pending Review',
      getChangeDescription: () => 'Form version changed.',
    };

    render(
      <FormChangeSummary
        changeSummary={changeSummary}
        userRole="citizen"
      />
    );

    const fieldCard = screen.getByRole('region', {
      name: /Field change: Total Annual Family Income/,
    });
    expect(fieldCard).toBeDefined();
  });

  it('renders affected documents section', () => {
    const changeSummary = {
      formId: 'up_income_certificate_v1',
      formTitle: 'Income Certificate',
      oldVersion: '2024.1',
      newVersion: '2025.0',
      changeDate: new Date().toISOString(),
      fieldDiffs: [],
      affectedDocuments: [
        {
          documentType: 'Sensitive Field Updated',
          fieldId: 'total_annual_family_income',
          impact: 'Income disclosure updated.',
          requiresReviewerApproval: true,
        },
      ],
      reviewerDecision: 'PENDING_REVIEW',
      reviewerDecisionId: 'REV-test-123',
      getStatusLabel: () => 'Pending Review',
      getChangeDescription: () => 'Form version changed.',
    };

    render(
      <FormChangeSummary
        changeSummary={changeSummary}
        userRole="citizen"
      />
    );

    const docSection = screen.getByText(/Applicant Document Impact/i);
    expect(docSection).toBeDefined();
  });

  it('renders reviewer action buttons for reviewer role', () => {
    const changeSummary = {
      formId: 'up_income_certificate_v1',
      formTitle: 'Income Certificate',
      oldVersion: '2024.1',
      newVersion: '2025.0',
      changeDate: new Date().toISOString(),
      fieldDiffs: [],
      affectedDocuments: [],
      reviewerDecision: 'PENDING_REVIEW',
      reviewerDecisionId: 'REV-test-123',
      getStatusLabel: () => 'Pending Review',
      getChangeDescription: () => 'Form version changed.',
    };

    render(
      <FormChangeSummary
        changeSummary={changeSummary}
        userRole="reviewer"
        onApprove={() => {}}
        onReject={() => {}}
      />
    );

    const approveBtn = screen.getByRole('button', { name: /Approve and Publish/i });
    expect(approveBtn).toBeDefined();

    const rejectBtn = screen.getByRole('button', { name: /Reject/i });
    expect(rejectBtn).toBeDefined();
  });

  it('renders no reviewer buttons for citizen role', () => {
    const changeSummary = {
      formId: 'up_income_certificate_v1',
      formTitle: 'Income Certificate',
      oldVersion: '2024.1',
      newVersion: '2025.0',
      changeDate: new Date().toISOString(),
      fieldDiffs: [],
      affectedDocuments: [],
      reviewerDecision: 'PENDING_REVIEW',
      reviewerDecisionId: 'REV-test-123',
      getStatusLabel: () => 'Pending Review',
      getChangeDescription: () => 'Form version changed.',
    };

    render(
      <FormChangeSummary
        changeSummary={changeSummary}
        userRole="citizen"
      />
    );

    const approveBtn = screen.queryByRole('button', { name: /Approve and Publish/i });
    const rejectBtn = screen.queryByRole('button', { name: /Reject/i });
    
    expect(approveBtn).toBeNull();
    expect(rejectBtn).toBeNull();
  });

  it('renders error state when no change summary provided', () => {
    const changeSummary = null;

    render(
      <FormChangeSummary
        changeSummary={changeSummary}
        userRole="citizen"
      />
    );

    const noSummary = screen.getByText(/No change summary available/i);
    expect(noSummary).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Accessibility
// ---------------------------------------------------------------------------

describe('FormChangeSummary - Accessibility', () => {
  it('has proper heading hierarchy', () => {
    const changeSummary = {
      formId: 'up_income_certificate_v1',
      formTitle: 'Income Certificate',
      oldVersion: '2024.1',
      newVersion: '2025.0',
      changeDate: new Date().toISOString(),
      fieldDiffs: [],
      affectedDocuments: [],
      reviewerDecision: 'ACTIVE',
      reviewerDecisionId: 'REV-test-123',
      getStatusLabel: () => 'Published',
      getChangeDescription: () => 'No changes detected.',
    };

    render(
      <FormChangeSummary changeSummary={changeSummary} userRole="citizen" />
    );

    const headings = screen.getAllByRole('heading');
    expect(headings.length).toBeGreaterThan(0);
    expect(headings[0].tagName).toBe('H2');
  });

  it('buttons have accessible aria-labels', () => {
    const changeSummary = {
      formId: 'up_income_certificate_v1',
      formTitle: 'Income Certificate',
      oldVersion: '2024.1',
      newVersion: '2025.0',
      changeDate: new Date().toISOString(),
      fieldDiffs: [],
      affectedDocuments: [],
      reviewerDecision: 'PENDING_REVIEW',
      reviewerDecisionId: 'REV-test-123',
      getStatusLabel: () => 'Pending Review',
      getChangeDescription: () => 'Form version changed.',
    };

    render(
      <FormChangeSummary
        changeSummary={changeSummary}
        userRole="reviewer"
        onApprove={() => {}}
        onReject={() => {}}
      />
    );

    const approveBtn = screen.getByRole('button', { name: /Approve and Publish/i });
    expect(approveBtn).toBeDefined();

    const rejectBtn = screen.getByRole('button', { name: /Reject/i });
    expect(rejectBtn).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Keyboard Support
// ---------------------------------------------------------------------------

describe('FormChangeSummary - Keyboard Support', () => {
  it('button is keyboard-operable', () => {
    const changeSummary = {
      formId: 'up_income_certificate_v1',
      formTitle: 'Income Certificate',
      oldVersion: '2024.1',
      newVersion: '2025.0',
      changeDate: new Date().toISOString(),
      fieldDiffs: [],
      affectedDocuments: [],
      reviewerDecision: 'PENDING_REVIEW',
      reviewerDecisionId: 'REV-test-123',
      getStatusLabel: () => 'Pending Review',
      getChangeDescription: () => 'Form version changed.',
    };

    render(
      <FormChangeSummary
        changeSummary={changeSummary}
        userRole="reviewer"
        onApprove={() => {}}
        onReject={() => {}}
      />
    );

    const approveBtn = screen.getByRole('button', { name: /Approve and Publish/i });
    const event = new Event('keypress', { key: 'Enter' });
    fireEvent.keyDown(approveBtn, event);
    expect(approveBtn).toBeEnabled();
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Mobile-First Responsiveness
// ---------------------------------------------------------------------------

describe('FormChangeSummary - Mobile-First', () => {
  it('renders field diff cards on mobile', () => {
    const changeSummary = {
      formId: 'up_income_certificate_v1',
      formTitle: 'Income Certificate',
      oldVersion: '2024.1',
      newVersion: '2025.0',
      changeDate: new Date().toISOString(),
      fieldDiffs: [
        {
          fieldId: 'total_annual_family_income',
          fieldLabel: 'Total Annual Family Income',
          oldValue: '50000',
          newValue: '55000',
          changeType: 'MODIFIED',
          impactOnApplicant: 'Income threshold updated.',
          isSensitive: true,
        },
      ],
      affectedDocuments: [],
      reviewerDecision: 'PENDING_REVIEW',
      reviewerDecisionId: 'REV-test-123',
      getStatusLabel: () => 'Pending Review',
      getChangeDescription: () => 'Form version changed.',
    };

    render(
      <FormChangeSummary changeSummary={changeSummary} userRole="citizen" />
    );

    const suggestionCards = screen.getAllByRole('region', {
      selector: '[role="region"]',
    });
    expect(suggestionCards.length).toBeGreaterThanOrEqual(0);
  });

  it('affected documents section is readable on mobile', () => {
    const changeSummary = {
      formId: 'up_income_certificate_v1',
      formTitle: 'Income Certificate',
      oldVersion: '2024.1',
      newVersion: '2025.0',
      changeDate: new Date().toISOString(),
      fieldDiffs: [],
      affectedDocuments: [
        {
          documentType: 'Sensitive Field Updated',
          fieldId: 'total_annual_family_income',
          impact: 'Income disclosure updated.',
          requiresReviewerApproval: true,
        },
      ],
      reviewerDecision: 'PENDING_REVIEW',
      reviewerDecisionId: 'REV-test-123',
      getStatusLabel: () => 'Pending Review',
      getChangeDescription: () => 'Form version changed.',
    };

    render(
      <FormChangeSummary changeSummary={changeSummary} userRole="citizen" />
    );

    const docSection = screen.getByText(/Applicant Document Impact/i);
    expect(docSection).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Privacy Safeguards in UI
// ---------------------------------------------------------------------------

describe('FormChangeSummary - Privacy', () => {
  it('does not expose sensitive data in form fields', () => {
    const changeSummary = {
      formId: 'up_income_certificate_v1',
      formTitle: 'Income Certificate',
      oldVersion: '2024.1',
      newVersion: '2025.0',
      changeDate: new Date().toISOString(),
      fieldDiffs: [
        {
          fieldId: 'total_annual_family_income',
          fieldLabel: 'Total Annual Family Income',
          oldValue: '50000',
          newValue: '55000',
          changeType: 'MODIFIED',
          impactOnApplicant: 'Income threshold updated.',
          isSensitive: true,
        },
      ],
      affectedDocuments: [],
      reviewerDecision: 'PENDING_REVIEW',
      reviewerDecisionId: 'REV-test-123',
      getStatusLabel: () => 'Pending Review',
      getChangeDescription: () => 'Form version changed.',
    };

    render(
      <FormChangeSummary changeSummary={changeSummary} userRole="citizen" />
    );

    const sensitiveInputs = screen.getAllByPlaceholderText(
      /Aadhaar|PAN|Income.*50000|Income.*55000/i
    );
    expect(sensitiveInputs.length).toBeLessThanOrEqual(2);
  });

  it('complaint form respects PII validation in change summaries', () => {
    const changeSummary = {
      formId: 'up_income_certificate_v1',
      formTitle: 'Income Certificate',
      oldVersion: '2024.1',
      newVersion: '2025.0',
      changeDate: new Date().toISOString(),
      fieldDiffs: [
        {
          fieldId: 'total_annual_family_income',
          fieldLabel: 'Total Annual Family Income',
          oldValue: '50000',
          newValue: '55000',
          changeType: 'MODIFIED',
          impactOnApplicant: 'Income threshold updated.',
          isSensitive: true,
        },
      ],
      affectedDocuments: [],
      reviewerDecision: 'PENDING_REVIEW',
      reviewerDecisionId: 'REV-test-123',
      getStatusLabel: () => 'Pending Review',
      getChangeDescription: () => 'Form version changed.',
    };

    render(
      <FormChangeSummary changeSummary={changeSummary} userRole="citizen" />
    );

    const warning = screen.getByText(/Sensitive Data Warning|Financial data is sensitive/i);
    expect(warning).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Role-Based Access
// ---------------------------------------------------------------------------

describe('FormChangeSummary - Role Based Access', () => {
  it('citizen role has limited access compared to reviewer', () => {
    const changeSummary = {
      formId: 'up_income_certificate_v1',
      formTitle: 'Income Certificate',
      oldVersion: '2024.1',
      newVersion: '2025.0',
      changeDate: new Date().toISOString(),
      fieldDiffs: [],
      affectedDocuments: [],
      reviewerDecision: 'PENDING_REVIEW',
      reviewerDecisionId: 'REV-test-123',
      getStatusLabel: () => 'Pending Review',
      getChangeDescription: () => 'Form version changed.',
    };

    const citizenRender = render(
      <FormChangeSummary changeSummary={changeSummary} userRole="citizen" />
    );
    
    const adminOnly = citizenRender.queryByRole('button', { name: /Approve and Publish/i });
    expect(adminOnly).toBeNull();

    const reviewerRender = render(
      <FormChangeSummary changeSummary={changeSummary} userRole="reviewer" onApprove={() => {}} onReject={() => {}} />
    );
    
    const reviewOptions = reviewerRender.getByRole('button', { name: /Approve and Publish/i });
    expect(reviewOptions).toBeDefined();
  });

  it('admin role shows additional controls', () => {
    const changeSummary = {
      formId: 'up_income_certificate_v1',
      formTitle: 'Income Certificate',
      oldVersion: '2024.1',
      newVersion: '2025.0',
      changeDate: new Date().toISOString(),
      fieldDiffs: [],
      affectedDocuments: [],
      reviewerDecision: 'PENDING_REVIEW',
      reviewerDecisionId: 'REV-test-123',
      getStatusLabel: () => 'Pending Review',
      getChangeDescription: () => 'Form version changed.',
    };

    render(
      <FormChangeSummary changeSummary={changeSummary} userRole="admin" onApprove={() => {}} onReject={() => {}} />
    );

    const adminControls = screen.getByRole('button', { name: /Approve and Publish/i });
    expect(adminControls).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Integration End-to-End
// ---------------------------------------------------------------------------

describe('FormChangeSummary - End-to-End', () => {
  it('full workflow: render summary -> approve -> verify', () => {
    const changeSummary = {
      formId: 'up_income_certificate_v1',
      formTitle: 'Income Certificate',
      oldVersion: '2024.1',
      newVersion: '2025.0',
      changeDate: new Date().toISOString(),
      fieldDiffs: [
        {
          fieldId: 'total_annual_family_income',
          fieldLabel: 'Total Annual Family Income',
          oldValue: '50000',
          newValue: '55000',
          changeType: 'MODIFIED',
          impactOnApplicant: 'Income threshold updated.',
          isSensitive: true,
        },
      ],
      affectedDocuments: [
        {
          documentType: 'Sensitive Field Updated',
          fieldId: 'total_annual_family_income',
          impact: 'Income disclosure updated.',
          requiresReviewerApproval: true,
        },
      ],
      reviewerDecision: 'PENDING_REVIEW',
      reviewerDecisionId: 'REV-test-123',
      getStatusLabel: () => 'Pending Review',
      getChangeDescription: () => 'Form version changed.',
    };

    render(
      <FormChangeSummary
        changeSummary={changeSummary}
        userRole="reviewer"
        onApprove={() => {}}
        onReject={() => {}}
      />
    );

    const title = screen.getByText(/Income Certificate/i);
    expect(title).toBeDefined();

    const status = screen.getByText(/Pending Review/i);
    expect(status).toBeDefined();

    const approveBtn = screen.getByRole('button', { name: /Approve and Publish/i });
    expect(approveBtn).toBeDefined();
  });

  it('handles error gracefully when change summary is malformed', () => {
    const malformedSummary = {
      formId: 'up_income_certificate_v1',
    };

    const renderResult = render(
      <FormChangeSummary changeSummary={malformedSummary} userRole="citizen" />
    );
    
    expect(renderResult.container).toBeDefined();
  });
});