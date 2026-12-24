// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import ExternalPortalLinkNotice from './ExternalPortalLinkNotice';

afterEach(cleanup);

describe('ExternalPortalLinkNotice', () => {
  it('explains that the visitor leaves Civic Help Setu', () => {
    render(<ExternalPortalLinkNotice serviceName="Birth certificate" />);
    expect(screen.getByRole('note', { name: /external website link information/i })).toBeTruthy();
    expect(screen.getByText(/External portal link:/i)).toBeTruthy();
    expect(screen.getByText(/Birth certificate/)).toBeTruthy();
    expect(screen.getByText(/Check the destination address/)).toBeTruthy();
  });

  it('does not claim every destination is operated by government', () => {
    render(<ExternalPortalLinkNotice />);
    expect(screen.getByText(/destination listed for this service/i)).toBeTruthy();
    expect(screen.queryByText(/verified government portal/i)).toBeNull();
  });

  it('renders a default service label when no name is supplied', () => {
    render(<ExternalPortalLinkNotice />);
    expect(screen.getByText(/for this service/i)).toBeTruthy();
  });
});
