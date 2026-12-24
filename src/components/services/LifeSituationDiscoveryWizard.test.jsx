import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import LifeSituationDiscoveryWizard, { findServicesForSituation } from './LifeSituationDiscoveryWizard';

describe('findServicesForSituation', () => {
  const services = [
    { id: 'scholarship', name: 'Student Scholarship', category: 'Education', shortDescription: 'Scholarship support for college students' },
    { id: 'rental', name: 'Rental Housing Support', category: 'Housing', shortDescription: 'Affordable rental homes' },
    { id: 'income', name: 'Income Certificate', category: 'Certificates', shortDescription: 'Proof of income' },
  ];

  it('matches existing service records using broad life situation terms', () => {
    expect(findServicesForSituation(services, 'education').map((service) => service.id)).toContain('scholarship');
    expect(findServicesForSituation(services, 'housing').map((service) => service.id)).toContain('rental');
  });

  it('supports an optional category narrowing filter', () => {
    expect(findServicesForSituation(services, 'education', 'Education')).toHaveLength(1);
    expect(findServicesForSituation(services, 'education', 'Housing')).toHaveLength(0);
  });

  it('returns no matches for an unknown situation', () => {
    expect(findServicesForSituation(services, 'unknown')).toEqual([]);
  });
});

describe('LifeSituationDiscoveryWizard', () => {
  it('renders broad life situations without requesting personal details', () => {
    const html = renderToStaticMarkup(<LifeSituationDiscoveryWizard services={[]} />);
    expect(html).toContain('Education and training');
    expect(html).toContain('Housing and home');
    expect(html).toContain('No personal details are needed');
    expect(html).not.toContain('Date of birth');
    expect(html).not.toContain('Aadhaar number');
  });

  it('renders back, reset and progress controls', () => {
    const html = renderToStaticMarkup(<LifeSituationDiscoveryWizard services={[]} />);
    expect(html).toContain('Step 1 of 3');
    expect(html).toContain('Reset');
    expect(html).toContain('Next');
  });
});
