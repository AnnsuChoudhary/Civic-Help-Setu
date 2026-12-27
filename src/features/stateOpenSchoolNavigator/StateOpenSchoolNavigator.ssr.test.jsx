import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import StateOpenSchoolNavigator from './StateOpenSchoolNavigator.jsx';

const allRouteModules = import.meta.glob('../../learn/routes/*.js', { eager: true });

describe('StateOpenSchoolNavigator SSR & LearnRoutes registration', () => {
  it('registers uniquely in LearnRoutes auto-discovery', () => {
    const defs = Object.values(allRouteModules).flatMap((m) => m.default || []);
    const matches = defs.filter((d) => d.path === 'state-open-school-navigator');
    expect(matches).toHaveLength(1);
    expect(matches[0].title).toContain(
      'State Open School Admission, Subject Change and Practical Examination Navigator',
    );
    expect(typeof matches[0].load).toBe('function');
  });

  it('renders cleanly during SSR without window or localStorage', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <StateOpenSchoolNavigator />
      </MemoryRouter>,
    );

    expect((html.match(/<h1/g) || []).length).toBe(1);
    expect(html).toContain(
      'State Open School Admission, Subject Change and Practical Examination Navigator',
    );
    expect(html).toContain('does not submit applications or verify eligibility');
    expect(html).toContain('https://www.nios.ac.in/');
    expect(html).toContain('https://www.cobse.org.in/');
  });
});
