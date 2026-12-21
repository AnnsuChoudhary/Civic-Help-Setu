import { describe, expect, it } from 'vitest';
import { isEditableTarget, shouldOpenShortcutHelp, shouldToggleCommandPalette } from './commandPaletteShortcuts';

const target = (selector) => ({
  closest: (value) => value === selector ? {} : null,
});

describe('command palette shortcut guards', () => {
  it('requires an explicit Ctrl/Cmd + Shift + K chord', () => {
    expect(shouldToggleCommandPalette({ ctrlKey: true, shiftKey: true, key: 'k', target: {} })).toBe(true);
    expect(shouldToggleCommandPalette({ metaKey: true, shiftKey: true, key: 'K', target: {} })).toBe(true);
    expect(shouldToggleCommandPalette({ ctrlKey: true, key: 'k', target: {} })).toBe(false);
    expect(shouldToggleCommandPalette({ ctrlKey: true, shiftKey: true, altKey: true, key: 'k', target: {} })).toBe(false);
  });

  it('does not steal shortcuts from editable controls', () => {
    expect(isEditableTarget(target('input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="textbox"]'))).toBe(true);
    expect(shouldToggleCommandPalette({ ctrlKey: true, shiftKey: true, key: 'k', target: target('input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="textbox"]') })).toBe(false);
    expect(shouldOpenShortcutHelp({ key: '?', target: target('input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="textbox"]') })).toBe(false);
  });

  it('opens shortcut help only for an unmodified question mark outside editable controls', () => {
    expect(shouldOpenShortcutHelp({ key: '?', target: {} })).toBe(true);
    expect(shouldOpenShortcutHelp({ key: '?', ctrlKey: true, target: {} })).toBe(false);
  });
});
