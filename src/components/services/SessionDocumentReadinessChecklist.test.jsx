import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import SessionDocumentReadinessChecklist from './SessionDocumentReadinessChecklist';

describe('SessionDocumentReadinessChecklist', () => {
  it('renders the document list and progress summary', () => {
    const html = renderToStaticMarkup(<SessionDocumentReadinessChecklist service={{
      id: 'demo',
      documents: ['Identity proof', 'Address proof'],
      documentRequirements: {
        'Identity proof': { type: 'required' },
        'Address proof': { type: 'optional' },
      },
    }} />);
    expect(html).toContain('Document readiness checklist');
    expect(html).toContain('Identity proof');
    expect(html).toContain('Address proof');
    expect(html).toContain('0 of 2 prepared');
    expect(html).toContain('Preparation suggestion; not a mandatory requirement.');
  });

  it('renders conditional notes and unverified guidance', () => {
    const html = renderToStaticMarkup(<SessionDocumentReadinessChecklist service={{
      documents: ['Income proof', 'Other record'],
      documentRequirements: {
        'Income proof': { type: 'conditional', condition: 'When applying for a fee waiver.' },
      },
    }} />);
    expect(html).toContain('When applying for a fee waiver.');
    expect(html).toContain('Check whether this item applies');
  });

  it('renders no checklist when no documents are recorded', () => {
    expect(renderToStaticMarkup(<SessionDocumentReadinessChecklist service={{ documents: [] }} />)).toBe('');
  });

  it('clearly states the session-only and non-official nature of the checklist', () => {
    const html = renderToStaticMarkup(<SessionDocumentReadinessChecklist service={{ documents: ['Form'] }} />);
    expect(html).toContain('stay only in this page session');
    expect(html).toContain('not an official submission');
  });
});
