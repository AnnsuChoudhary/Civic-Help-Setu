const EDITABLE_SELECTOR = 'input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="textbox"]';

export function isEditableTarget(target) {
  return Boolean(target?.closest?.(EDITABLE_SELECTOR));
}

export function shouldToggleCommandPalette(event) {
  return Boolean(
    event &&
    (event.metaKey || event.ctrlKey) &&
    event.shiftKey &&
    !event.altKey &&
    String(event.key).toLowerCase() === 'k' &&
    !isEditableTarget(event.target)
  );
}

export function shouldOpenShortcutHelp(event) {
  return Boolean(
    event &&
    event.key === '?' &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !isEditableTarget(event.target)
  );
}
