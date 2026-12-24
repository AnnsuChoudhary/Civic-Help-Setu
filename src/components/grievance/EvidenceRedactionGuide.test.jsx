// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import EvidenceRedactionGuide from './EvidenceRedactionGuide';

afterEach(cleanup);

describe('EvidenceRedactionGuide', () => {
  it('shows all core preparation steps and starts at zero', () => {
    render(<EvidenceRedactionGuide />);
    expect(screen.getByText(/0 of 7 preparation checks completed/i)).toBeTruthy();
    expect(screen.getByText(/remove unnecessary full identity numbers/i)).toBeTruthy();
    expect(screen.getByText(/remove passwords and authentication secrets/i)).toBeTruthy();
    expect(screen.getByText(/preserve an untouched original securely/i)).toBeTruthy();
  });

  it('updates checklist progress as steps are checked', () => {
    render(<EvidenceRedactionGuide />);
    fireEvent.click(screen.getByLabelText(/remove unnecessary full identity numbers/i));
    expect(screen.getByText(/1 of 7 preparation checks completed/i)).toBeTruthy();
  });

  it('allows the user to reset the checklist', () => {
    render(<EvidenceRedactionGuide />);
    fireEvent.click(screen.getByLabelText(/remove unnecessary full identity numbers/i));
    fireEvent.click(screen.getByRole('button', { name: /reset checklist/i }));
    expect(screen.getByText(/0 of 7 preparation checks completed/i)).toBeTruthy();
  });

  it('warns that the guide cannot guarantee a file is safe', () => {
    render(<EvidenceRedactionGuide />);
    expect(screen.getByText(/not a guarantee that a file is safe/i)).toBeTruthy();
  });
});
