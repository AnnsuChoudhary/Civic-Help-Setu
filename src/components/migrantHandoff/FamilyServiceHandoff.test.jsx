// @vitest-environment jsdom
import { useState } from 'react';
import { describe, expect, it, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import FamilyServiceHandoff from './FamilyServiceHandoff';
import { initialHandoff } from '../../services/familyServiceHandoff';

afterEach(cleanup);

function Workspace({ language = 'en' }) {
  const [state, setState] = useState(initialHandoff);
  return <FamilyServiceHandoff origin="Odisha" destination="Maharashtra" language={language}
    state={state} onChange={setState} consent={false} onToggleConsent={vi.fn()} />;
}

describe('family handoff workspace', () => {
  it('shows sources, records a local event and flags a source for review', () => {
    render(<Workspace />);
    expect(screen.getByText(/Conditional pathway/, { selector: 'strong' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'TPDS (Control) Order, 2015' })).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Check pending work with the prior office'));
    fireEvent.click(screen.getByRole('button', { name: 'Add event' }));
    expect(screen.getAllByText(/Planned/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Record review request' }));
    expect(screen.getByText(/human review required/, { selector: 'strong' })).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/Public service/), { target: { value: 'board' } });
    expect(screen.getByText(/Portability unknown/, { selector: 'strong' })).toBeTruthy();
  });

  it('renders localized controls and privacy-safe exports', () => {
    const { container } = render(<Workspace language="hi" />);
    expect(container.querySelector('[lang="hi"]')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'यह हैंडओवर कार्यक्षेत्र साफ करें' })).toBeTruthy();
    const print = container.querySelector('.family-print');
    expect(print.textContent).toContain('https://dfpd.gov.in');
    expect(within(container).getByRole('button', { name: /सहेजें/ })).toBeTruthy();
  });
});
