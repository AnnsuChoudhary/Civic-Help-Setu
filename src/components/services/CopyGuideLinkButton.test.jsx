// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import CopyGuideLinkButton from './CopyGuideLinkButton';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('CopyGuideLinkButton', () => {
  it('copies only the current page URL when clipboard access is available', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true });
    render(<CopyGuideLinkButton serviceName="Water connection" />);
    fireEvent.click(screen.getByRole('button', { name: /copy link to water connection/i }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(window.location.href));
    expect(screen.getByRole('status').textContent).toMatch(/link copied/i);
  });

  it('provides a selectable URL fallback when clipboard access fails', async () => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn().mockRejectedValue(new Error('blocked')) } });
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true });
    render(<CopyGuideLinkButton />);
    fireEvent.click(screen.getByRole('button', { name: /copy link to this guide/i }));
    await waitFor(() => expect(screen.getByRole('textbox', { name: /guide url to copy manually/i })).toBeTruthy());
    expect(screen.getByRole('status').textContent).toMatch(/copy was blocked/i);
  });

  it('does not expose unrelated page text as the copied value', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true });
    render(<CopyGuideLinkButton />);
    fireEvent.click(screen.getByRole('button', { name: /copy link/i }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText.mock.calls[0][0]).toBe(window.location.href);
  });
});
