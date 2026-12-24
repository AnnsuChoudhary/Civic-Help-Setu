// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import ContractTrace from './ContractTrace';
afterEach(cleanup);

it('links the curated award and explains unavailable stages', () => {
  render(<ContractTrace />);
  expect(screen.getByRole('link', { name: /National Highways Authority/ }).href).toContain('nhai.gov.in');
  expect(screen.getByText(/project grouping inferred/)).toBeTruthy();
  expect(screen.getByText(/Unavailable in this workspace/)).toBeTruthy();
  fireEvent.click(screen.getByText('Import a public record for review'));
  expect(screen.getByLabelText('Record manifest (.json)')).toBeTruthy();
});
