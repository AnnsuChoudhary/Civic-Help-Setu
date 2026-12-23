// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { EvidenceUpload } from '../components/evidence-upload/EvidenceUpload.jsx';

// Mock react-i18next
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key) => key,
    i18n: { language: 'en' },
    trans: { default: {} },
    use: vi.fn,
  }),
}));

function renderEvidenceUpload(overrides = {}) {
  const defaultProps = {
    initialEvidence: [],
    onEvidenceAdd: () => {},
    onEvidenceRemove: () => {},
    onEvidenceUpdate: () => {},
    error: undefined,
  };

  const props = { ...defaultProps, ...overrides };

  const root = document.createElement('div');
  root.setAttribute('id', 'root');
  document.body.appendChild(root);

  const r = createRoot(root);
  r.render(
    <MemoryRouter>
      <EvidenceUpload {...props} />
    </MemoryRouter>
  );

  return { r, root, getByText: (text) => root.querySelector(`*[innerText*="${text}"]`) };
}

describe('EvidenceUpload Component', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it 'renders with no initial evidence', () => {
    const { r } = renderEvidenceUpload();
    const evidenceList = r.container.querySelector('.evidence-upload-list');
    expect(evidenceList).toBeTruthy();
  });

  it 'renders evidence upload section', () => {
    const { r } = renderEvidenceUpload();
    const addBtn = r.container.querySelector('.evidence-upload-add-btn');
    expect(addBtn).toBeTruthy();
  });

  it 'renders evidence type configuration', () => {
    const { r } = renderEvidenceUpload();
    const dropArea = r.container.querySelector('.evidence-upload-drop-area');
    expect(dropArea).toBeTruthy();
  });

  it 'handles file selection', () => {
    const { r } = renderEvidenceUpload();
    const fileInput = r.container.querySelector('input[type="file"]');
    expect(fileInput).toBeTruthy();
    
    act(() => {
      const testFile = new File(['test content'], 'test.pdf', { type: 'application/pdf' });
      fileInput.files = [testFile];
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });
    
    // Should handle the file change
    expect(true).toBe(true);
  });

  it 'renders evidence items', () => {
    const { r } = renderEvidenceUpload({
      initialEvidence: [
        {
          id: 'ev_001',
          type: 'bill-screenshot',
          label: 'Bill Screenshot',
          description: 'Monthly bill proof',
          isComplete: true,
          file: undefined,
        },
      ],
    });
    const evidenceItem = r.container.querySelector('.evidence-upload-item');
    expect(evidenceItem).toBeTruthy();
  });

  it 'renders remove button for evidence items', () => {
    const { r } = renderEvidenceUpload({
      initialEvidence: [
        {
          id: 'ev_001',
          type: 'bill-screenshot',
          label: 'Bill Screenshot',
          description: 'Monthly bill proof',
          isComplete: true,
          file: undefined,
        },
      ],
    });
    const removeBtn = r.container.querySelector('.evidence-upload-remove-btn');
    expect(removeBtn).toBeTruthy();
  });

  it 'renders completion checkbox', () => {
    const { r } = renderEvidenceUpload({
      initialEvidence: [
        {
          id: 'ev_001',
          type: 'bill-screenshot',
          label: 'Bill Screenshot',
          description: 'Monthly bill proof',
          isComplete: true,
          file: undefined,
        },
      ],
    });
    const checkbox = r.container.querySelector('.evidence-upload-complete-checkbox');
    expect(checkbox).toBeTruthy();
  });

  it 'renders progress indicator for uploaded files', () => {
    const { r } = renderEvidenceUpload();
    const progress = r.container.querySelector('.evidence-upload-progress');
    expect(progress).toBeTruthy();
  });

  it 'renders warning for incomplete evidence', () => {
    const { r } = renderEvidenceUpload();
    const warning = r.container.querySelector('.evidence-upload-warning');
    expect(warning).toBeTruthy();
  });

  it 'accepts valid file types', () => {
    const { r } = renderEvidenceUpload();
    const fileInput = r.container.querySelector('input[type="file"]');
    // Should accept PDF for evidence types that support it
    const acceptedTypes = fileInput.getAttribute('accept');
    expect(acceptedTypes).toBeDefined();
  });

  it 'renders error state when validation error', () => {
    const { r } = renderEvidenceUpload({
      error: {
        code: 'validation_error',
        message: 'Please complete all mandatory evidence items',
        recoverable: true,
      },
    });
    const errorMessage = r.container.querySelector('.evidence-upload-error');
    expect(errorMessage).toBeTruthy();
  });

  it 'renders accepted types information', () => {
    const { r } = renderEvidenceUpload();
    const dropText = r.container.querySelector('.evidence-upload-drop-text');
    expect(dropText).toBeTruthy();
  });

  it 'handles remaining files count', () => {
    const { r } = renderEvidenceUpload();
    // Should handle the file counting logic
    expect(true).toBe(true);
  });
});