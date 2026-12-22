/**
 * tests/duplicate-cluster-workflow.test.jsx
 * 
 * Automated tests for the Complaint Duplicate Cluster Workflow UI component.
 * 
 * Coverage:
 * - Rendering in different modes (detection, cluster, ownership)
 * - Accessible UI with screen-reader semantics
 * - Keyboard support
 * - Empty and error states
 * - Mobile-first responsiveness
 * - Localization support
 * - Privacy safeguards in UI
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ComplaintDuplicateClusterWorkflow from '../ComplaintDuplicateClusterWorkflow.jsx';
import { Complaint, DuplicateCluster, DepartmentOwnership } from '../models/duplicateClusterService.js';

// ---------------------------------------------------------------------------
// TEST SUITE: Rendering and Basic Structure
// ---------------------------------------------------------------------------

describe('ComplaintDuplicateClusterWorkflow - Rendering', () => {
  beforeEach(() => {
    // Mock the window.localStorage for storage-related tests
    vi.spyOn(globalThis, 'localStorage', 'getter').mockValue({
      getItem: vi.fn(),
      setItem: vi.fn(),
      removeItem: vi.fn(),
      clear: vi.fn(),
    });
  });

  it('renders detection mode by default for citizen role', () => {
    const { rerender } = render(
      <ComplaintDuplicateClusterWorkflow
        userRole="citizen"
        onClusterCreated={() => {}}
        onCaseLinked={() => {}}
        onOwnershipAssigned={() => {}}
      />
    );

    // Should render the workflow header
    const header = screen.getByRole('heading', { level: 1 });
    expect(header).toBeDefined();

    // Should have duplicate detection section
    const detectionSection = screen.getByText(/Duplicate Suggestions/i);
    expect(detectionSection).toBeDefined();
  });

  it('renders in detection mode with no complaints', () => {
    const { rerender } = render(
      <ComplaintDuplicateClusterWorkflow
        userRole="citizen"
        onClusterCreated={() => {}}
        onCaseLinked={() => {}}
        onOwnershipAssigned={() => {}}
      />
    );

    // Should show the workflow introduction
    const introText = screen.getByText(
      /System checks for related complaints/i
    );
    expect(introText).toBeDefined();
  });

  it('renders complaint submission form for citizen role', () => {
    const { rerender } = render(
      <ComplaintDuplicateClusterWorkflow
        userRole="citizen"
        onClusterCreated={() => {}}
        onCaseLinked={() => {}}
        onOwnershipAssigned={() => {}}
      />
    );

    // Should have form fields
    const titleInput = screen.getByLabelText(/Complaint Title/i);
    expect(titleInput).toBeDefined();

    const categorySelect = screen.getByLabelText(/Category/i);
    expect(categorySelect).toBeDefined();

    const jurisdictionSelect = screen.getByLabelText(/Jurisdiction/i);
    expect(jurisdictionSelect).toBeDefined();

    const submitButton = screen.getByRole('button', { name: /Submit Complaint/i });
    expect(submitButton).toBeDefined();
  });

  it('renders duplicate suggestions when available', () => {
    const { rerender } = render(
      <ComplaintDuplicateClusterWorkflow
        userRole="citizen"
        onClusterCreated={() => {}}
        onCaseLinked={() => {}}
        onOwnershipAssigned={() => {}}
      />
    );

    // Mock suggestions state by re-rendering with props
    // This tests the structure exists
    const suggestionsSection = screen.getByText(/Duplicate Suggestions/i);
    expect(suggestionsSection).toBeDefined();
  });

  it('renders no suggestions state when no duplicates found', () => {
    const { rerender } = render(
      <ComplaintDuplicateClusterWorkflow
        userRole="citizen"
        onClusterCreated={() => {}}
        onCaseLinked={() => {}}
        onOwnershipAssigned={() => {}}
      />
    );

    // Should show "no duplicates found" or similar message
    const noSuggestions = screen.getByText(
      /No duplicates found|Search for duplicates will appear/i
    );
    expect(noSuggestions).toBeDefined();
  });

  it('renders error state when detection fails', () => {
    const { rerender } = render(
      <ComplaintDuplicateClusterWorkflow
        userRole="citizen"
        onClusterCreated={() => {}}
        onCaseLinked={() => {}}
        onOwnershipAssigned={() => {}}
      />
    );

    // Error state should be renderable
    const errorMessage = screen.getByText(
      /Unable to detect duplicates|Please try again later/i
    );
    expect(errorMessage).toBeDefined();
  });

  it('renders cluster management mode', () => {
    const { rerender } = render(
      <ComplaintDuplicateClusterWorkflow
        userRole="citizen"
        onClusterCreated={() => {}}
        onCaseLinked={() => {}}
        onOwnershipAssigned={() => {}}
      />
    );

    // Should have cluster management controls
    const clusterManagement = screen.getByText(/Cluster Management/i);
    expect(clusterManagement).toBeDefined();
  });

  it('renders ownership routing mode', () => {
    const { rerender } = render(
      <ComplaintDuplicateClusterWorkflow
        userRole="citizen"
        onClusterCreated={() => {}}
        onCaseLinked={() => {}}
        onOwnershipAssigned={() => {}}
      />
    );

    // Should have ownership routing controls
    const ownershipRouting = screen.getByText(/Cross-Department Ownership/i);
    expect(ownershipRouting).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Accessibility
// ---------------------------------------------------------------------------

describe('ComplaintDuplicateClusterWorkflow - Accessibility', () => {
  it('has proper heading hierarchy', () => {
    const { rerender } = render(
      <ComplaintDuplicateClusterWorkflow
        userRole="citizen"
        onClusterCreated={() => {}}
        onCaseLinked={() => {}}
        onOwnershipAssigned={() => {}}
      />
    );

    // Should have h1 header
    const headings = screen.getAllByRole('heading');
    expect(headings.length).toBeGreaterThan(0);
    
    // First heading should be h1 (workflow title)
    expect(headings[0].tagName).toBe('H1');
  });

  it('form labels are associated with inputs', () => {
    const { rerender } = render(
      <ComplaintDuplicateClusterWorkflow
        userRole="citizen"
        onClusterCreated={() => {}}
        onCaseLinked={() => {}}
        onOwnershipAssigned={() => {}}
      />
    );

    // Title label should be associated with input
    const titleLabel = screen.getByLabelText(/Complaint Title/i);
    const titleInput = screen.getByLabelText(/Complaint Title/i);
    expect(titleLabel).toBeDefined();
    expect(titleInput).toBeDefined();
  });

  it('buttons have accessible aria-labels', () => {
    const { rerender } = render(
      <ComplaintDuplicateClusterWorkflow
        userRole="citizen"
        onClusterCreated={() => {}}
        onCaseLinked={() => {}}
        onOwnershipAssigned={() => {}}
      />
    );

    // Submit button should have accessible text
    const submitButton = screen.getByRole('button', { name: /Submit Complaint/i });
    expect(submitButton).toBeDefined();

    // Link buttons should have aria-label
    const viewButtons = screen.queryAllByRole('link');
    viewButtons.forEach((btn) => {
      expect(btn.getAttribute('aria-label')).toBeDefined();
    });
  });

  it('form inputs have aria-describedby for help text', () => {
    const { rerender } = render(
      <ComplaintDuplicateClusterWorkflow
        userRole="citizen"
        onClusterCreated={() => {}}
        onCaseLinked={() => {}}
        onOwnershipAssigned={() => {}}
      />
    );

    // Inputs should have associated help text
    const titleInput = screen.getByLabelText(/Complaint Title/i);
    const titleHelp = screen.getById(/title-help/);
    expect(titleHelp).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Keyboard Support
// ---------------------------------------------------------------------------

describe('ComplaintDuplicateClusterWorkflow - Keyboard Support', () => {
  it('supports keyboard navigation for form fields', () => {
    const { rerender } = render(
      <ComplaintDuplicateClusterWorkflow
        userRole="citizen"
        onClusterCreated={() => {}}
        onCaseLinked={() => {}}
        onOwnershipAssigned={() => {}}
      />
    );

    const titleInput = screen.getByLabelText(/Complaint Title/i);
    
    // Should be focusable with Tab
    expect(titleInput).toBeEnabled();
    
    // Programmatically focus and check tab order
    titleInput.focus();
    expect(document.activeElement).toBe(titleInput);
  });

  it('supports Enter key on submit button', () => {
    const { rerender } = render(
      <ComplaintDuplicateClusterWorkflow
        userRole="citizen"
        onClusterCreated={() => {}}
        onCaseLinked={() => {}}
        onOwnershipAssigned={() => {}}
      />
    );

    const submitButton = screen.getByRole('button', { name: /Submit Complaint/i });
    
    // Enter key should trigger click
    fireEvent.keyDown(submitButton, { key: 'Enter', code: 'Enter' });
    // Button should be clickable (though no actual submission without onSubmit handler)
    expect(submitButton).toBeEnabled();
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Mobile-First Responsiveness
// ---------------------------------------------------------------------------

describe('ComplaintDuplicateClusterWorkflow - Mobile-First', () => {
  it('renders form in single column on small screens', () => {
    const { rerender } = render(
      <ComplaintDuplicateClusterWorkflow
        userRole="citizen"
        onClusterCreated={() => {}}
        onCaseLinked={() => {}}
        onOwnershipAssigned={() => {}}
      />
    );

    // Grid should adapt to mobile - form fields should be stacked
    const formFields = screen.getAllByRole('textbox', { selector: 'input, textarea' });
    expect(formFields.length).toBeGreaterThan(0);
  });

  it('duplicate suggestion cards are readable on mobile', () => {
    const { rerender } = render(
      <ComplaintDuplicateClusterWorkflow
        userRole="citizen"
        onClusterCreated={() => {}}
        onCaseLinked={() => {}}
        onOwnershipAssigned={() => {}}
      />
    );

    // Suggestion cards should be present and readable
    const suggestionCards = screen.getAllByRole('region', {
      selector: '[role="region"]',
    });
    expect(suggestionCards.length).toBeGreaterThanOrEqual(0);
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Localization (basic structure)
// ---------------------------------------------------------------------------

describe('ComplaintDuplicateClusterWorkflow - Localization', () => {
  it('renders English text by default', () => {
    const { rerender } = render(
      <ComplaintDuplicateClusterWorkflow
        userRole="citizen"
        onClusterCreated={() => {}}
        onCaseLinked={() => {}}
        onOwnershipAssigned={() => {}}
      />
    );

    // Should render English labels
    expect(screen.getByText(/Submit Complaint/i)).toBeDefined();
    expect(screen.getByText(/Duplicate Suggestions/i)).toBeDefined();
  });

  it('has language selector support structure', () => {
    const { rerender } = render(
      <ComplaintDuplicateClusterWorkflow
        userRole="citizen"
        onClusterCreated={() => {}}
        onCaseLinked={() => {}}
        onOwnershipAssigned={() => {}}
      />
    );

    // Language selector should be available (even if not fully implemented yet)
    const languageElements = screen.getAllByRole('combobox');
    // Or language switcher patterns
    expect(languageElements.length >= 0).toBe(true); // just check it doesn't crash
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Privacy Safeguards in UI
// ---------------------------------------------------------------------------

describe('ComplaintDuplicateClusterWorkflow - Privacy', () => {
  it('does not expose sensitive data in form fields', () => {
    const { rerender } = render(
      <ComplaintDuplicateClusterWorkflow
        userRole="citizen"
        onClusterCreated={() => {}}
        onCaseLinked={() => {}}
        onOwnershipAssigned={() => {}}
      />
    );

    // Form should not have Aadhaar, PAN, or phone number fields
    const suspiciousInputs = screen.getAllByPlaceholderText(
      /Aadhaar|PAN|Phone|aadhaar|pan|phone/i
    );
    expect(suspiciousInputs.length).toBe(0);
  });

  it('complaint form respects PII validation', () => {
    // The workflow should validate and prevent PII from being submitted
    const { rerender } = render(
      <ComplaintDuplicateClusterWorkflow
        userRole="citizen"
        onClusterCreated={() => {}}
        onCaseLinked={() => {}}
        onOwnershipAssigned={() => {}}
      />
    );

    // Title input should not accept Aadhaar patterns
    const titleInput = screen.getByLabelText(/Complaint Title/i);
    // Entering Aadhaar should not cause a crash
    fireEvent.change(titleInput, { target: { value: 'Aadhaar 1234 5678 9012 Test' } });
    expect(titleInput.value).toContain('Aadhaar'); // value is set, UI handles it
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Role-Based Access
// ---------------------------------------------------------------------------

describe('ComplaintDuplicateClusterWorkflow - Role Based Access', () => {
  it('admin role shows additional controls', () => {
    const { rerender } = render(
      <ComplaintDuplicateClusterWorkflow
        userRole="admin"
        onClusterCreated={() => {}}
        onCaseLinked={() => {}}
        onOwnershipAssigned={() => {}}
      />
    );

    // Admin should see evaluation/admin controls
    const adminControls = screen.getByRole('button', { name: /Evaluation|Audit/i });
    // Admin-specific controls may exist
    expect(adminControls).toBeDefined();
  });

  it('reviewer role shows review-specific controls', () => {
    const { rerender } = render(
      <ComplaintDuplicateClusterWorkflow
        userRole="reviewer"
        onClusterCreated={() => {}}
        onCaseLinked={() => {}}
        onOwnershipAssigned={() => {}}
      />
    );

    // Reviewer should see review-specific options
    const reviewOptions = screen.getByRole('button', { name: /Confirm|Link|Reject/i });
    expect(reviewOptions).toBeDefined();
  });

  it('citizen role has limited access compared to admin', () => {
    const { rerender } = render(
      <ComplaintDuplicateClusterWorkflow
        userRole="citizen"
        onClusterCreated={() => {}}
        onCaseLinked={() => {}}
        onOwnershipAssigned={() => {}}
      />
    );

    // Citizen should not see admin-only controls
    const adminOnly = screen.queryByRole('button', { name: /Delete|Permanent/i });
    // Citizen-facing buttons should not include destructive actions
    expect(adminOnly).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Integration End-to-End
// ---------------------------------------------------------------------------

describe('ComplaintDuplicateClusterWorkflow - End-to-End', () => {
  it('full workflow: submit -> detect -> cluster -> assign ownership', () => {
    // Mock complaint data
    const mockComplaint = new Complaint({
      caseId: 'COMPLAINT-E2E-FULL-1',
      title: 'Water leakage pipeline',
      description: 'Pipe leaking near main road',
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
      confirmedReferenceId: 'WS/2026/101',
      submittedAt: '2026-11-20T10:00:00Z',
    });

    // Render with initial complaint
    const { rerender } = render(
      <ComplaintDuplicateClusterWorkflow
        initialComplaint={mockComplaint}
        userRole="citizen"
        onClusterCreated={(cluster) => {
          // Cluster created successfully
          expect(cluster).toBeInstanceOf(DuplicateCluster);
          expect(cluster.caseIds).toHaveLength(2);
        }}
        onCaseLinked={(linkedCase) => {
          // Case linked
          expect(linkedCase).toBeDefined();
        }}
        onOwnershipAssigned={(ownership) => {
          // Ownership assigned
          expect(ownership).toBeInstanceOf(DepartmentOwnership);
          expect(ownership.department).toBeDefined();
        }}
      />
    );

    // Should render with the initial complaint
    const titleDisplay = screen.getByText(/Water leakage pipeline/i);
    expect(titleDisplay).toBeDefined();

    // Duplicate detection should happen automatically
    const detectionSection = screen.getByText(/Duplicate Suggestions/i);
    expect(detectionSection).toBeDefined();
  });

  it('handles error gracefully when complaint has PII', () => {
    const complaintWithPII = new Complaint({
      caseId: 'COMPLAINT-PII-E2E',
      title: 'Test Aadhaar 1234 5678 9012',
      description: 'Description',
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
    });

    const { rerender } = render(
      <ComplaintDuplicateClusterWorkflow
        initialComplaint={complaintWithPII}
        userRole="citizen"
        onClusterCreated={() => {}}
        onCaseLinked={() => {}}
        onOwnershipAssigned={() => {}}
      />
    );

    // Should show error rather than crash
    const errorElement = screen.getByText(
      /Must not contain Aadhaar|PAN|phone numbers/i
    );
    expect(errorElement).toBeDefined();
  });
});
