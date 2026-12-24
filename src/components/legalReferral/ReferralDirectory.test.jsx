// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import ReferralDirectory from './ReferralDirectory';
import { findProviders, providers, reportText } from './referrals';

afterEach(cleanup);

it('limits local routes to the selected jurisdiction and service', () => {
  expect(findProviders('Delhi', 'mediation').map(p => p.id)).toEqual(['mediation']);
  expect(findProviders('Maharashtra', 'mediation')).toEqual([]);
  expect(findProviders('Other or unsure', 'aid').map(p => p.id)).toEqual(['nalsa']);
  expect(providers.every(p => p.source.startsWith('https://'))).toBe(true);
});

it('keeps appointment status self-reported and resets on jurisdiction change', () => {
  render(<ReferralDirectory />);
  fireEvent.click(screen.getByText('Prepare for NALSA'));
  fireEvent.click(screen.getByLabelText(/Identify the responsible authority/));
  fireEvent.change(screen.getByLabelText('Your private progress'), { target: { value: 'Referral requested' } });
  expect(screen.getByText(/Only the provider can confirm/)).toBeTruthy();
  fireEvent.change(screen.getByLabelText('State or territory'), { target: { value: 'Maharashtra' } });
  expect(screen.queryByLabelText('Your private progress')).toBeNull();
  fireEvent.change(screen.getByLabelText('Broad need'), { target: { value: 'mediation' } });
  expect(screen.getByText(/No verified listing/)).toBeTruthy();
});

it('prepares a source-linked correction without submitting personal data', () => {
  render(<ReferralDirectory />);
  fireEvent.click(screen.getAllByText('Report stale contact')[0]);
  expect(screen.getByLabelText('Correction message').value).toBe(reportText(providers[0]));
  expect(screen.queryByText('Open official source for contact instructions')).toBeNull();
  fireEvent.click(screen.getByLabelText('I reviewed the message'));
  expect(screen.getByText('Open official source for contact instructions').href).toBe(providers[0].source);
});
