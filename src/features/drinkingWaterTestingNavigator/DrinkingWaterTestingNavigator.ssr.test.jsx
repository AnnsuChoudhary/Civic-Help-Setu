import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import DrinkingWaterTestingNavigator from './DrinkingWaterTestingNavigator.jsx';

describe('DrinkingWaterTestingNavigator SSR safety', () => {
  it('renders cleanly on the server without window/localStorage errors', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <DrinkingWaterTestingNavigator />
      </MemoryRouter>,
    );
    expect(html).toContain('Drinking Water Quality Testing and Contamination Response Navigator');
    expect(html).toContain('Independent Informational Guide');
    expect(html).toContain('IS 10500');
  });
});
