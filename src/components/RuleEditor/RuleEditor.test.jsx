import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { fireEvent, render, screen } from '@testing-library/react';
import { RuleEditor } from './RuleEditor';

describe('RuleEditor effective date range picker', () => {
  const initialRule = {
    id: 'date-range-rule',
    label: 'Age eligibility',
    expression: { left: 'age', operator: 'gte', right: 18 },
    effectiveDate: { start: '2026-01-15', end: '2026-12-31' },
    active: true,
  };

  it('exposes the date range control and its current selected start date', () => {
    const html = renderToStaticMarkup(<RuleEditor initialRule={initialRule} />);

    expect(html).toContain('Effective date range');
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-expanded="false"');
  });

  it('opens a labelled picker and displays the selected range before applying it', () => {
    render(<RuleEditor initialRule={initialRule} />);
    fireEvent.click(screen.getByRole('button', { name: /Active since/ }));

    expect(screen.getByRole('group', { name: 'Choose effective date range' })).toBeTruthy();
    expect(screen.getByLabelText('From').value).toBe('2026-01-15');
    expect(screen.getByLabelText('To (optional)').value).toBe('2026-12-31');
    expect(screen.getByText('Selected range')).toBeTruthy();
    expect(screen.getByLabelText('To (optional)').min).toBe('2026-01-15');
  });
});
