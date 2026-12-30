// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import MedicineStockoutDirectoryPage from './MedicineStockoutDirectoryPage.jsx';

describe('MedicineStockoutDirectoryPage (#4302)', () => {
  it('renders the Public Hospital Essential Medicine Stock-Out Directory workspace', () => {
    render(
      <MemoryRouter>
        <MedicineStockoutDirectoryPage />
      </MemoryRouter>
    );

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Public Hospital Essential Medicine Stock-Out Reporting & Substitution Guidance Directory/i,
      })
    ).toBeTruthy();
    expect(screen.getByRole('main')).toBeTruthy();
  });
});
